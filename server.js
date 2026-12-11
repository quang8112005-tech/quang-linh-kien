const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const vm = require("node:vm");
const { DatabaseSync } = require("node:sqlite");
const ProductContent = require("./js/product-content.js");

const ROOT = __dirname;
const DATA_DIR = path.resolve(process.env.TECHPARTS_DATA_DIR || path.join(ROOT, ".data"));
const DB_PATH = path.join(DATA_DIR, "techpartsvn.sqlite3");
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_BODY_BYTES = 1024 * 1024;
const SHIPPING_FEES = { standard: 30000, express: 50000, pickup: 0 };
const LOGIN_ATTEMPTS = new Map();
const configuredFrontendOrigins = String(process.env.TECHPARTS_FRONTEND_ORIGINS ||
    "http://127.0.0.1:8766,http://localhost:8766")
    .split(",").map(value => value.trim()).filter(Boolean);
const FRONTEND_ORIGINS = new Set(configuredFrontendOrigins.map(value => {
    const origin = new URL(value);
    if (!["http:", "https:"].includes(origin.protocol) || origin.origin !== value.replace(/\/+$/, "")) {
        throw new Error("TECHPARTS_FRONTEND_ORIGINS must contain valid HTTP(S) origins.");
    }
    return origin.origin;
}));

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL COLLATE NOCASE UNIQUE,
        phone TEXT UNIQUE,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
        created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
        token_hash TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
    CREATE TABLE IF NOT EXISTS carts (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        items_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS addresses (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        value TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        UNIQUE(user_id, value)
    );
    CREATE TABLE IF NOT EXISTS orders (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id),
        data_json TEXT NOT NULL,
        status TEXT NOT NULL,
        payment_status TEXT NOT NULL,
        paid_at INTEGER,
        created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS orders_by_owner ON orders(user_id, created_at DESC);
    CREATE TABLE IF NOT EXISTS order_idempotency (
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        idempotency_key TEXT NOT NULL,
        request_hash TEXT NOT NULL,
        order_id TEXT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (user_id, idempotency_key)
    );
    CREATE TABLE IF NOT EXISTS products (
        sku TEXT PRIMARY KEY,
        data_json TEXT NOT NULL,
        updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS order_items (
        order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        product_sku TEXT REFERENCES products(sku) ON DELETE SET NULL,
        product_sku_snapshot TEXT NOT NULL,
        product_name TEXT NOT NULL,
        quantity INTEGER NOT NULL CHECK (quantity > 0),
        unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
        PRIMARY KEY (order_id, product_sku_snapshot)
    );
    CREATE INDEX IF NOT EXISTS order_items_purchase_lookup
        ON order_items(user_id, product_sku_snapshot, order_id);
    CREATE TABLE IF NOT EXISTS reviews (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        product_sku TEXT REFERENCES products(sku) ON DELETE SET NULL,
        product_sku_snapshot TEXT NOT NULL,
        product_name_snapshot TEXT NOT NULL,
        order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
        rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
        comment TEXT NOT NULL CHECK (length(comment) BETWEEN 1 AND 2000),
        status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible', 'hidden')),
        admin_reply TEXT NOT NULL DEFAULT '',
        reply_at INTEGER,
        created_at INTEGER NOT NULL,
        UNIQUE (user_id, product_sku_snapshot, order_id)
    );
    CREATE INDEX IF NOT EXISTS reviews_public_product
        ON reviews(product_sku_snapshot, status, created_at DESC);
    CREATE INDEX IF NOT EXISTS reviews_by_user ON reviews(user_id, created_at DESC);
`);

if (!db.prepare("PRAGMA table_info(users)").all().some(column => column.name === "account_status")) {
    db.exec("ALTER TABLE users ADD COLUMN account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'locked'))");
}

function seedCatalogFromProductStore() {
    const values = new Map();
    const localStorage = {
        getItem(key) { return values.has(key) ? values.get(key) : null; },
        setItem(key, value) { values.set(key, String(value)); },
        removeItem(key) { values.delete(key); }
    };
    const window = {
        location: { href: "http://localhost/" },
        TechPartsProductContent: ProductContent,
        dispatchEvent() {}
    };
    const sourcePath = path.join(ROOT, "js", "product-store.js");
    const source = fs.readFileSync(sourcePath, "utf8");
    vm.runInNewContext(source, { localStorage, window, URL }, { filename: sourcePath });
    const products = JSON.parse(values.get("products") || "[]");
    if (!products.length) throw new Error("The product catalog seed is empty.");
    return products;
}

function initializeCatalog() {
    const products = seedCatalogFromProductStore();
    const existing = db.prepare("SELECT sku, data_json FROM products").all();
    const now = Date.now();
    const seededBySku = new Map(products.map(product => [product.sku.toUpperCase(), product]));
    db.exec("BEGIN IMMEDIATE");
    try {
        if (!existing.length) {
            const insert = db.prepare("INSERT INTO products (sku, data_json, updated_at) VALUES (?, ?, ?)");
            products.forEach(product => insert.run(product.sku.toUpperCase(), JSON.stringify(product), now));
            db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('catalog_customized', 'false')").run();
        } else {
            const update = db.prepare("UPDATE products SET data_json = ?, updated_at = ? WHERE sku = ?");
            existing.forEach(row => {
                const product = parseCatalogProduct(row);
                if (!product || (product.productDetails && typeof product.productDetails === "object")) return;
                const seed = seededBySku.get(row.sku.toUpperCase());
                product.productDetails = seed && seed.productDetails
                    ? seed.productDetails
                    : ProductContent.create(product);
                update.run(JSON.stringify(product), now, row.sku);
            });
        }
        db.exec("COMMIT");
    } catch (error) {
        db.exec("ROLLBACK");
        throw error;
    }
}

initializeCatalog();

function hashPassword(password, salt = crypto.randomBytes(16)) {
    const derived = crypto.scryptSync(password, salt, 64);
    return "scrypt$" + salt.toString("hex") + "$" + derived.toString("hex");
}

function verifyPassword(password, stored) {
    const parts = String(stored || "").split("$");
    if (parts.length !== 3 || parts[0] !== "scrypt") return false;
    const salt = Buffer.from(parts[1], "hex");
    const expected = Buffer.from(parts[2], "hex");
    if (!salt.length || expected.length !== 64) return false;
    return crypto.timingSafeEqual(crypto.scryptSync(password, salt, 64), expected);
}

function publicUser(user) {
    return { id: user.id, name: user.name, email: user.email, phone: user.phone || "", role: user.role };
}

function bootstrapAdmin() {
    const email = String(process.env.TECHPARTS_ADMIN_EMAIL || "").trim().toLowerCase();
    const password = String(process.env.TECHPARTS_ADMIN_PASSWORD || "");
    if (!email && !password) {
        console.warn("Admin bootstrap is not configured; set TECHPARTS_ADMIN_EMAIL and TECHPARTS_ADMIN_PASSWORD before first admin use.");
        return;
    }
    if (!email || password.length < 12) {
        throw new Error("Set both TECHPARTS_ADMIN_EMAIL and TECHPARTS_ADMIN_PASSWORD (at least 12 characters).");
    }

    const existing = db.prepare("SELECT id, role FROM users WHERE email = ?").get(email);
    if (existing) {
        if (existing.role !== "admin") throw new Error("The configured admin email is already assigned to a customer account.");
        return;
    }
    db.prepare("INSERT INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, 'admin', ?)")
        .run(crypto.randomUUID(), "Admin", email, hashPassword(password), Date.now());
}

bootstrapAdmin();

function json(response, status, value, headers = {}) {
    const body = Buffer.from(JSON.stringify(value));
    response.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": body.length,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "same-origin",
        ...headers
    });
    response.end(body);
}

function fail(status, message) {
    const error = new Error(message);
    error.status = status;
    throw error;
}

function isUniqueConstraint(error) {
    return error && (error.code === "SQLITE_CONSTRAINT_UNIQUE" || error.errcode === 2067);
}

function readBody(request) {
    return new Promise((resolve, reject) => {
        let size = 0;
        const chunks = [];
        request.on("data", chunk => {
            size += chunk.length;
            if (size > MAX_BODY_BYTES) {
                reject(Object.assign(new Error("Request body is too large."), { status: 413 }));
                request.destroy();
                return;
            }
            chunks.push(chunk);
        });
        request.on("end", () => {
            if (!size) {
                resolve({});
                return;
            }
            try {
                resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
            } catch {
                reject(Object.assign(new Error("Invalid JSON request body."), { status: 400 }));
            }
        });
        request.on("error", reject);
    });
}

function requireSameOrigin(request) {
    const origin = request.headers.origin;
    if (!origin) fail(403, "Request origin is required.");
    let parsed;
    try {
        parsed = new URL(origin);
    } catch {
        fail(403, "Invalid request origin.");
    }
    const expectedProtocol = request.socket.encrypted || request.headers["x-forwarded-proto"] === "https" ? "https:" : "http:";
    const sameOrigin = parsed.protocol === expectedProtocol &&
        parsed.host.toLowerCase() === String(request.headers.host || "").toLowerCase();
    if (!sameOrigin && !FRONTEND_ORIGINS.has(parsed.origin)) {
        fail(403, "Cross-origin request rejected.");
    }
}

function addCorsHeaders(request, response) {
    const origin = request.headers.origin;
    if (!origin || !FRONTEND_ORIGINS.has(origin)) return false;
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Access-Control-Allow-Credentials", "true");
    response.setHeader("Vary", "Origin");
    return true;
}

function cookieValue(request, name) {
    const cookieHeader = request.headers.cookie || "";
    for (const part of cookieHeader.split(";")) {
        const separator = part.indexOf("=");
        if (separator < 0) continue;
        if (part.slice(0, separator).trim() === name) return decodeURIComponent(part.slice(separator + 1).trim());
    }
    return "";
}

function sessionUser(request) {
    const token = cookieValue(request, "techparts_session");
    if (!token) return null;
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const row = db.prepare(`
        SELECT users.* FROM sessions
        JOIN users ON users.id = sessions.user_id
        WHERE sessions.token_hash = ? AND sessions.expires_at > ?
    `).get(tokenHash, Date.now());
    return row || null;
}

function requireUser(request) {
    const user = sessionUser(request);
    if (!user) fail(401, "Please sign in to continue.");
    if (user.account_status === "locked") fail(403, "TĂ i khoáº£n Ä‘Ă£ bá»‹ khĂ³a. Vui lĂ²ng liĂªn há»‡ cá»­a hĂ ng.");
    return user;
}

function requireAdmin(request) {
    const user = requireUser(request);
    if (user.role !== "admin") fail(403, "Administrator access is required.");
    return user;
}

function sessionCookie(request, token, maxAge) {
    const secure = request.socket.encrypted || request.headers["x-forwarded-proto"] === "https";
    return "techparts_session=" + encodeURIComponent(token) +
        "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + maxAge + (secure ? "; Secure" : "");
}

function createSession(request, response, user) {
    const token = crypto.randomBytes(32).toString("base64url");
    const expiresAt = Date.now() + SESSION_TTL_MS;
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(Date.now());
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
        .run(crypto.createHash("sha256").update(token).digest("hex"), user.id, expiresAt);
    json(response, 200, { user: publicUser(user) }, {
        "Set-Cookie": sessionCookie(request, token, Math.floor(SESSION_TTL_MS / 1000))
    });
}

function loginAllowed(request, identifier) {
    const key = request.socket.remoteAddress + ":" + identifier.toLowerCase();
    const now = Date.now();
    const entry = LOGIN_ATTEMPTS.get(key) || { count: 0, resetAt: now + 15 * 60 * 1000 };
    if (entry.resetAt <= now) {
        entry.count = 0;
        entry.resetAt = now + 15 * 60 * 1000;
    }
    if (entry.count >= 10) return false;
    entry.count += 1;
    LOGIN_ATTEMPTS.set(key, entry);
    return true;
}

function parseCatalogProduct(row) {
    try {
        return JSON.parse(row.data_json);
    } catch (error) {
        console.error("Invalid catalog JSON for SKU", row.sku, error);
        return null;
    }
}

function getCatalogProduct(sku) {
    const row = db.prepare("SELECT sku, data_json FROM products WHERE sku = ?").get(String(sku || "").toUpperCase());
    return row ? parseCatalogProduct(row) : null;
}

function readCatalog() {
    const products = db.prepare("SELECT sku, data_json FROM products ORDER BY json_extract(data_json, '$.displayOrder'), sku")
        .all().map(parseCatalogProduct).filter(Boolean);
    const ratingRows = db.prepare(`
        SELECT product_sku_snapshot AS sku, AVG(rating) AS average_rating, COUNT(*) AS review_count
        FROM reviews
        WHERE status = 'visible'
        GROUP BY product_sku_snapshot
    `).all();
    const ratings = new Map(ratingRows.map(row => [row.sku, row]));
    return products.map(product => {
        const summary = ratings.get(product.sku);
        return {
            ...product,
            rating: summary ? Number(Number(summary.average_rating).toFixed(2)) : 0,
            reviewCount: summary ? Number(summary.review_count) : 0
        };
    });
}

function normalizeProductDetails(details, product) {
    const fallback = ProductContent.create(product);
    const source = details && typeof details === "object" && !Array.isArray(details) ? details : {};
    const readText = (key, maxLength) => {
        const value = typeof source[key] === "string" ? source[key].trim().slice(0, maxLength) : "";
        return value || fallback[key];
    };
    const readList = key => Array.isArray(source[key])
        ? source[key].filter(value => typeof value === "string").map(value => value.trim().slice(0, 500)).filter(Boolean).slice(0, 20)
        : fallback[key];
    const specifications = Array.isArray(source.specifications)
        ? source.specifications.filter(row => row && typeof row === "object")
            .map(row => ({
                label: String(row.label || "").trim().slice(0, 120),
                value: String(row.value || "").trim().slice(0, 500)
            }))
            .filter(row => row.label && row.value)
            .slice(0, 40)
        : fallback.specifications;
    return {
        model: readText("model", 160),
        overview: readText("overview", 5000),
        highlights: readList("highlights"),
        specifications: specifications.length ? specifications : fallback.specifications,
        technology: readList("technology"),
        advantages: readList("advantages"),
        suitableFor: readText("suitableFor", 1000),
        targetCustomers: readText("targetCustomers", 1000),
        warranty: readText("warranty", 500)
    };
}

function validateCatalog(products) {
    if (!Array.isArray(products) || !products.length || products.length > 1000) fail(400, "Invalid product catalog.");
    const seenSkus = new Set();
    const seenImages = new Set();
    let featuredCount = 0;
    const normalized = products.map(source => {
        const sku = String(source && source.sku || "").trim().toUpperCase();
        const name = String(source && source.name || "").trim();
        const category = String(source && source.category || "other").trim().toLowerCase();
        const brand = String(source && source.brand || "").trim();
        const img = String(source && source.img || "").trim();
        const originalPrice = Number(source && source.originalPrice);
        const salePrice = Number(source && (source.salePrice ?? source.price));
        const stock = Number(source && source.stock);
        const rating = Number(source && source.rating || 0);
        const reviewCount = Number(source && source.reviewCount || 0);
        const soldCount = Number(source && source.soldCount || 0);
        const displayOrder = Number(source && source.displayOrder || 0);
        if (!/^[A-Z0-9_-]{3,40}$/.test(sku) || seenSkus.has(sku) || name.length < 1 || name.length > 120 ||
            !category || category.length > 80 || brand.length > 80 || !img || img.length > 2048 ||
            !Number.isSafeInteger(originalPrice) || originalPrice < 0 || originalPrice > 100000000000 ||
            !Number.isSafeInteger(salePrice) || salePrice < 0 || salePrice > originalPrice ||
            !Number.isSafeInteger(stock) || stock < 0 || !Number.isFinite(rating) || rating < 0 || rating > 5 ||
            !Number.isSafeInteger(reviewCount) || reviewCount < 0 || !Number.isSafeInteger(soldCount) || soldCount < 0 ||
            !Number.isSafeInteger(displayOrder) || displayOrder < 0) {
            fail(400, "Catalog contains invalid product data.");
        }
        if (!/^\/?assets\/images\/products\/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:svg|png|jpe?g|webp)$/i.test(img) &&
            !/^https?:\/\//i.test(img) && !/^data:image\/svg\+xml;charset=UTF-8,/i.test(img)) {
            fail(400, "Product image must be a local product image or an HTTP(S) URL.");
        }
        const imageKey = new URL(img, "http://localhost/").href;
        if (seenImages.has(imageKey)) fail(400, "Each product must use a unique image.");
        seenSkus.add(sku);
        seenImages.add(imageKey);
        const active = source.active !== false;
        const featured = source.featured === true;
        if (active && featured) featuredCount += 1;
        return {
            id: sku,
            sku,
            name,
            category,
            brand,
            img,
            originalPrice,
            salePrice,
            price: salePrice,
            stock,
            status: stock > 0 ? "in_stock" : "out_of_stock",
            desc: String(source.desc || source.description || "").trim().slice(0, 2000),
            productDetails: normalizeProductDetails(source.productDetails, {
                sku,
                name,
                category,
                brand,
                desc: String(source.desc || source.description || "").trim().slice(0, 2000)
            }),
            rating,
            reviewCount,
            soldCount,
            featured,
            isNew: source.isNew === true,
            displayOrder,
            active
        };
    });
    if (featuredCount > 6) fail(400, "Choose no more than six featured products.");
    return normalized;
}

function saveCatalog(products) {
    const submitted = Array.isArray(products) ? products.map(source => {
        if (!source || typeof source !== "object" || Object.prototype.hasOwnProperty.call(source, "productDetails")) {
            return source;
        }
        const sku = String(source.sku || "").trim().toUpperCase();
        const existing = sku ? getCatalogProduct(sku) : null;
        return existing ? { ...source, productDetails: existing.productDetails } : source;
    }) : products;
    const normalized = validateCatalog(submitted);
    const upsert = db.prepare(`
        INSERT INTO products (sku, data_json, updated_at) VALUES (?, ?, ?)
        ON CONFLICT(sku) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at
    `);
    const existing = db.prepare("SELECT sku FROM products").all().map(row => row.sku);
    const incoming = new Set(normalized.map(product => product.sku));
    const now = Date.now();
    db.exec("BEGIN IMMEDIATE");
    try {
        normalized.forEach(product => upsert.run(product.sku, JSON.stringify(product), now));
        existing.filter(sku => !incoming.has(sku)).forEach(sku => {
            db.prepare("DELETE FROM products WHERE sku = ?").run(sku);
        });
        db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('catalog_customized', 'true')").run();
        db.exec("COMMIT");
    } catch (error) {
        db.exec("ROLLBACK");
        throw error;
    }
    return readCatalog();
}

function adjustCatalogStock(items, delta) {
    const update = db.prepare("UPDATE products SET data_json = ?, updated_at = ? WHERE sku = ?");
    for (const item of items) {
        const product = getCatalogProduct(item.sku);
        if (!product) continue;
        const stock = Number(product.stock) + delta * Number(item.quantity);
        if (stock < 0) fail(409, "One or more products no longer have enough stock.");
        product.stock = stock;
        product.status = stock > 0 ? "in_stock" : "out_of_stock";
        update.run(JSON.stringify(product), Date.now(), product.sku);
    }
}

function normalizedCartItems(items) {
    if (!Array.isArray(items) || items.length > 100) fail(400, "Invalid cart contents.");
    const seen = new Set();
    return items.map(item => {
        const sku = String(item && item.sku || "").trim().slice(0, 100);
        const quantity = Number(item && item.quantity);
        const product = getCatalogProduct(sku);
        if (!product || product.active === false || !Number.isSafeInteger(quantity) ||
            quantity < 1 || quantity > 99 || seen.has(sku.toUpperCase())) {
            fail(400, "Cart contains invalid items.");
        }
        seen.add(sku.toUpperCase());
        return { ...product, quantity, updatedAt: new Date().toISOString() };
    });
}

function loadCart(userId) {
    const row = db.prepare("SELECT items_json FROM carts WHERE user_id = ?").get(userId);
    if (!row) return [];
    try {
        const items = JSON.parse(row.items_json);
        return Array.isArray(items) ? items.map(item => {
            const product = getCatalogProduct(item.sku);
            return product
                ? { ...product, quantity: item.quantity, updatedAt: item.updatedAt }
                : { ...item, active: false, stock: 0, unavailable: true };
        }) : [];
    } catch {
        console.error("Invalid cart JSON for user", userId);
        return [];
    }
}

function saveCart(userId, items) {
    db.prepare(`
        INSERT INTO carts (user_id, items_json, updated_at) VALUES (?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET items_json = excluded.items_json, updated_at = excluded.updated_at
    `).run(userId, JSON.stringify(items), Date.now());
}

function parseOrder(row) {
    try {
        return JSON.parse(row.data_json);
    } catch {
        console.error("Invalid order JSON", row.id);
        return null;
    }
}

function loadOrders(userId) {
    return db.prepare("SELECT id, data_json FROM orders WHERE user_id = ? ORDER BY created_at DESC")
        .all(userId).map(parseOrder).filter(Boolean);
}

function loadOrder(id, user) {
    const row = user.role === "admin"
        ? db.prepare("SELECT id, data_json FROM orders WHERE id = ?").get(id)
        : db.prepare("SELECT id, data_json FROM orders WHERE id = ? AND user_id = ?").get(id, user.id);
    return row ? parseOrder(row) : null;
}

function updateOrder(order) {
    db.prepare("UPDATE orders SET data_json = ?, status = ?, payment_status = ?, paid_at = ? WHERE id = ?")
        .run(JSON.stringify(order), order.status, order.paymentStatus, order.paidAt ? Date.parse(order.paidAt) || Date.now() : null, order.id);
}

function updateOrderWithStock(order, previousStatus) {
    db.exec("BEGIN IMMEDIATE");
    try {
        if (previousStatus !== "ÄĂ£ há»§y" && order.status === "ÄĂ£ há»§y" && order.paymentStatus !== "ÄĂ£ thanh toĂ¡n") {
            adjustCatalogStock(order.products || [], 1);
        }
        updateOrder(order);
        db.exec("COMMIT");
    } catch (error) {
        db.exec("ROLLBACK");
        throw error;
    }
}

function migrateOrderItems() {
    const orders = db.prepare("SELECT id, user_id, data_json FROM orders").all();
    const insert = db.prepare(`
        INSERT OR IGNORE INTO order_items
            (order_id, user_id, product_sku, product_sku_snapshot, product_name, quantity, unit_price)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    db.exec("BEGIN IMMEDIATE");
    try {
        for (const row of orders) {
            const order = parseOrder(row);
            if (!order || !Array.isArray(order.products)) continue;
            for (const item of order.products) {
                const sku = String(item && item.sku || "").trim().toUpperCase();
                const quantity = Number(item && item.quantity);
                const unitPrice = Number(item && (item.price ?? item.salePrice ?? item.unitPrice));
                const productName = String(item && item.name || sku).trim().slice(0, 120);
                if (!sku || !Number.isSafeInteger(quantity) || quantity < 1 ||
                    !Number.isSafeInteger(unitPrice) || unitPrice < 0 || !productName) continue;
                insert.run(row.id, row.user_id, getCatalogProduct(sku) ? sku : null, sku, productName, quantity, unitPrice);
            }
        }
        db.exec("COMMIT");
    } catch (error) {
        db.exec("ROLLBACK");
        throw error;
    }
}

migrateOrderItems();

function eligibleReviewOrders(userId, sku) {
    const delivered = db.prepare(`
        SELECT orders.id, orders.data_json
        FROM orders
        JOIN order_items ON order_items.order_id = orders.id
        WHERE orders.user_id = ? AND orders.status = 'ÄĂ£ giao'
            AND order_items.product_sku_snapshot = ?
        ORDER BY orders.created_at DESC
    `).all(userId, sku);
    const existing = new Set(db.prepare(`
        SELECT order_id FROM reviews
        WHERE user_id = ? AND product_sku_snapshot = ?
    `).all(userId, sku).map(row => row.order_id));
    const deliveredOrderIds = delivered.map(row => row.id);
    return {
        deliveredCount: delivered.length,
        eligibleOrders: delivered.filter(row => !existing.has(row.id)).map(row => {
            const order = parseOrder(row);
            return { id: row.id, date: order ? order.date : "" };
        }),
        deliveredOrderIds
    };
}

function orderId() {
    return "DH" + Date.now().toString(36).toUpperCase() + crypto.randomBytes(4).toString("hex").toUpperCase();
}

function handleApi(request, response, url) {
    return (async () => {
        const method = request.method;
        const pathname = url.pathname;
        const mutating = ["POST", "PUT", "PATCH", "DELETE"].includes(method);
        if (mutating) requireSameOrigin(request);

        if (method === "GET" && pathname === "/api/health") {
            json(response, 200, { status: "ok" });
            return;
        }

        if (method === "GET" && pathname === "/api/products") {
            json(response, 200, { products: readCatalog().filter(product => product.active !== false) });
            return;
        }

        if (method === "GET" && pathname === "/api/admin/products") {
            requireAdmin(request);
            const customized = db.prepare("SELECT value FROM app_settings WHERE key = 'catalog_customized'").get();
            json(response, 200, { products: readCatalog(), customized: customized && customized.value === "true" });
            return;
        }

        if (method === "PUT" && pathname === "/api/admin/products") {
            requireAdmin(request);
            const body = await readBody(request);
            json(response, 200, { products: saveCatalog(body.products), customized: true });
            return;
        }

        if (method === "GET" && pathname === "/api/reviews/eligibility") {
            const sku = String(url.searchParams.get("sku") || "").trim().toUpperCase();
            if (!sku) fail(400, "A product SKU is required.");
            if (!getCatalogProduct(sku)) fail(404, "Product not found.");
            const user = sessionUser(request);
            if (!user) {
                json(response, 200, { eligible: false, reason: "login_required", orders: [] });
                return;
            }
            if (user.account_status === "locked") fail(403, "TĂ i khoáº£n Ä‘Ă£ bá»‹ khĂ³a. Vui lĂ²ng liĂªn há»‡ cá»­a hĂ ng.");
            if (user.role !== "user") {
                json(response, 200, { eligible: false, reason: "customer_account_required", orders: [] });
                return;
            }
            const eligibility = eligibleReviewOrders(user.id, sku);
            json(response, 200, {
                eligible: eligibility.eligibleOrders.length > 0,
                reason: eligibility.eligibleOrders.length
                    ? ""
                    : eligibility.deliveredCount
                        ? "already_reviewed"
                        : "not_eligible",
                orders: eligibility.eligibleOrders
            });
            return;
        }

        if (method === "GET" && pathname === "/api/reviews/mine") {
            const user = requireUser(request);
            if (user.role !== "user") fail(403, "Customer accounts only.");
            const reviews = db.prepare(`
                SELECT id, product_sku_snapshot AS productSku, product_name_snapshot AS productName,
                    order_id AS orderId, rating, comment, status, admin_reply AS adminReply,
                    created_at AS createdAt
                FROM reviews
                WHERE user_id = ?
                ORDER BY created_at DESC
            `).all(user.id);
            json(response, 200, { reviews });
            return;
        }

        if (method === "GET" && pathname === "/api/reviews") {
            const sku = String(url.searchParams.get("sku") || "").trim().toUpperCase();
            if (!sku) fail(400, "A product SKU is required.");
            if (!getCatalogProduct(sku)) fail(404, "Product not found.");
            const rows = db.prepare(`
                SELECT reviews.id, reviews.product_sku_snapshot AS productSku,
                    reviews.product_name_snapshot AS productName, reviews.rating, reviews.comment,
                    reviews.admin_reply AS adminReply, reviews.created_at AS createdAt, users.name AS reviewerName
                FROM reviews
                JOIN users ON users.id = reviews.user_id
                WHERE reviews.product_sku_snapshot = ? AND reviews.status = 'visible'
                ORDER BY reviews.created_at DESC, reviews.id DESC
            `).all(sku);
            const summary = db.prepare(`
                SELECT AVG(rating) AS averageRating, COUNT(*) AS reviewCount
                FROM reviews
                WHERE product_sku_snapshot = ? AND status = 'visible'
            `).get(sku);
            json(response, 200, {
                productSku: sku,
                averageRating: summary.reviewCount ? Number(Number(summary.averageRating).toFixed(2)) : 0,
                reviewCount: Number(summary.reviewCount),
                reviews: rows.map(review => ({ ...review, verifiedPurchase: true }))
            });
            return;
        }

        if (method === "POST" && pathname === "/api/reviews") {
            const user = requireUser(request);
            if (user.role !== "user") fail(403, "Customer accounts only.");
            const body = await readBody(request);
            const sku = String(body.productSku || "").trim().toUpperCase();
            const orderId = String(body.orderId || "").trim();
            const rating = Number(body.rating);
            const comment = String(body.comment || "").trim();
            const product = getCatalogProduct(sku);
            if (!product) fail(404, "Product not found.");
            if (!orderId || !Number.isInteger(rating) || rating < 1 || rating > 5 ||
                comment.length < 1 || comment.length > 2000) {
                fail(400, "Choose a rating from 1 to 5 and enter a comment of up to 2000 characters.");
            }
            const eligible = eligibleReviewOrders(user.id, sku).eligibleOrders.some(order => order.id === orderId);
            if (!eligible) {
                const deliveredOrder = db.prepare(`
                    SELECT 1 FROM orders
                    JOIN order_items ON order_items.order_id = orders.id
                    WHERE orders.id = ? AND orders.user_id = ? AND orders.status = 'ÄĂ£ giao'
                        AND order_items.product_sku_snapshot = ?
                `).get(orderId, user.id, sku);
                if (!deliveredOrder) fail(403, "Chá»‰ khĂ¡ch Ä‘Ă£ nháº­n sáº£n pháº©m trong Ä‘Æ¡n hĂ ng má»›i Ä‘Æ°á»£c Ä‘Ă¡nh giĂ¡.");
                fail(409, "Báº¡n Ä‘Ă£ Ä‘Ă¡nh giĂ¡ sáº£n pháº©m nĂ y trong Ä‘Æ¡n hĂ ng.");
            }
            const id = "RV" + crypto.randomBytes(12).toString("hex").toUpperCase();
            const createdAt = Date.now();
            try {
                db.prepare(`
                    INSERT INTO reviews
                        (id, user_id, product_sku, product_sku_snapshot, product_name_snapshot,
                            order_id, rating, comment, status, created_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'visible', ?)
                `).run(id, user.id, sku, sku, product.name, orderId, rating, comment, createdAt);
            } catch (error) {
                if (isUniqueConstraint(error)) fail(409, "Báº¡n Ä‘Ă£ Ä‘Ă¡nh giĂ¡ sáº£n pháº©m nĂ y trong Ä‘Æ¡n hĂ ng.");
                throw error;
            }
            json(response, 201, {
                review: {
                    id,
                    productSku: sku,
                    productName: product.name,
                    orderId,
                    rating,
                    comment,
                    status: "visible",
                    createdAt,
                    reviewerName: user.name,
                    verifiedPurchase: true
                }
            });
            return;
        }

        if (method === "GET" && pathname === "/api/admin/reviews") {
            requireAdmin(request);
            const reviews = db.prepare(`
                SELECT reviews.id, reviews.user_id AS userId, users.name AS customerName,
                    users.email, users.phone, reviews.product_sku_snapshot AS productSku,
                    reviews.product_name_snapshot AS productName, reviews.order_id AS orderId,
                    reviews.rating, reviews.comment, reviews.status, reviews.admin_reply AS adminReply,
                    reviews.created_at AS createdAt
                FROM reviews
                JOIN users ON users.id = reviews.user_id
                ORDER BY reviews.created_at DESC, reviews.id DESC
            `).all();
            json(response, 200, { reviews });
            return;
        }

        const adminReviewMatch = pathname.match(/^\/api\/admin\/reviews\/([^/]+)$/);
        if (adminReviewMatch) {
            requireAdmin(request);
            const id = decodeURIComponent(adminReviewMatch[1]);
            const existing = db.prepare("SELECT id FROM reviews WHERE id = ?").get(id);
            if (!existing) fail(404, "Review not found.");
            if (method === "PATCH") {
                const body = await readBody(request);
                if (body.action === "hide" || body.action === "restore") {
                    db.prepare("UPDATE reviews SET status = ? WHERE id = ?")
                        .run(body.action === "hide" ? "hidden" : "visible", id);
                } else if (body.action === "reply") {
                    const reply = String(body.reply || "").trim().slice(0, 1000);
                    if (!reply) fail(400, "Enter a reply before saving.");
                    db.prepare("UPDATE reviews SET admin_reply = ?, reply_at = ? WHERE id = ?")
                        .run(reply, Date.now(), id);
                } else {
                    fail(400, "Unknown review action.");
                }
                json(response, 200, { ok: true });
                return;
            }
            if (method === "DELETE") {
                db.prepare("DELETE FROM reviews WHERE id = ?").run(id);
                json(response, 200, { ok: true });
                return;
            }
        }

        if (method === "GET" && pathname === "/api/admin/users") {
            requireAdmin(request);
            const query = String(url.searchParams.get("q") || "").trim().toLowerCase();
            const customers = db.prepare(`
                SELECT id, name, email, phone, created_at AS createdAt, account_status AS status
                FROM users
                WHERE role = 'user'
                ORDER BY created_at DESC
            `).all();
            const orderStats = new Map();
            db.prepare("SELECT user_id, status, payment_status, data_json FROM orders").all().forEach(row => {
                const stats = orderStats.get(row.user_id) || { orderCount: 0, totalSpent: 0 };
                stats.orderCount += 1;
                const order = parseOrder(row);
                if (order && order.status !== "ÄĂ£ há»§y" &&
                    (order.paymentStatus === "ÄĂ£ thanh toĂ¡n" || order.status === "ÄĂ£ giao")) {
                    stats.totalSpent += Math.max(0, Number(order.totalAmount) || 0);
                }
                orderStats.set(row.user_id, stats);
            });
            const reviewCounts = new Map(db.prepare("SELECT user_id, COUNT(*) AS count FROM reviews GROUP BY user_id")
                .all().map(row => [row.user_id, Number(row.count)]));
            const users = customers.filter(customer => !query ||
                [customer.name, customer.email, customer.phone].some(value => String(value || "").toLowerCase().includes(query)))
                .map(customer => {
                    const stats = orderStats.get(customer.id) || { orderCount: 0, totalSpent: 0 };
                    return { ...customer, ...stats, reviewCount: reviewCounts.get(customer.id) || 0 };
                });
            json(response, 200, { users });
            return;
        }

        const adminUserMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
        if (adminUserMatch) {
            requireAdmin(request);
            const id = decodeURIComponent(adminUserMatch[1]);
            const customer = db.prepare(`
                SELECT id, name, email, phone, created_at AS createdAt, account_status AS status
                FROM users WHERE id = ? AND role = 'user'
            `).get(id);
            if (!customer) fail(404, "Customer not found.");
            if (method === "GET") {
                const orders = db.prepare("SELECT id, data_json FROM orders WHERE user_id = ? ORDER BY created_at DESC")
                    .all(id).map(parseOrder).filter(Boolean);
                const reviews = db.prepare(`
                    SELECT id, product_sku_snapshot AS productSku, product_name_snapshot AS productName,
                        order_id AS orderId, rating, comment, status, admin_reply AS adminReply, created_at AS createdAt
                    FROM reviews WHERE user_id = ? ORDER BY created_at DESC
                `).all(id);
                const totalSpent = orders.reduce((sum, order) => {
                    const completed = order.status !== "ÄĂ£ há»§y" &&
                        (order.paymentStatus === "ÄĂ£ thanh toĂ¡n" || order.status === "ÄĂ£ giao");
                    return completed ? sum + Math.max(0, Number(order.totalAmount) || 0) : sum;
                }, 0);
                json(response, 200, {
                    user: { ...customer, orderCount: orders.length, totalSpent, reviewCount: reviews.length },
                    orders,
                    reviews
                });
                return;
            }
            if (method === "PATCH") {
                const body = await readBody(request);
                if (!["active", "locked"].includes(body.status)) fail(400, "Invalid customer account status.");
                db.prepare("UPDATE users SET account_status = ? WHERE id = ? AND role = 'user'").run(body.status, id);
                if (body.status === "locked") db.prepare("DELETE FROM sessions WHERE user_id = ?").run(id);
                json(response, 200, { user: { ...customer, status: body.status } });
                return;
            }
        }

        if (method === "POST" && pathname === "/api/register") {
            const body = await readBody(request);
            const name = String(body.name || "").trim().slice(0, 120);
            const email = String(body.email || "").trim().toLowerCase();
            const phone = String(body.phone || "").replace(/\s/g, "").slice(0, 30) || null;
            const password = String(body.password || "");
            if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
                !phone || !/^0\d{9}$/.test(phone) ||
                password.length < 8 || password.length > 256) {
                fail(400, "Enter a valid name, email, 10-digit phone number, and password with at least 8 characters.");
            }
            try {
                const user = {
                    id: crypto.randomUUID(),
                    name,
                    email,
                    phone,
                    role: "user"
                };
                db.prepare("INSERT INTO users (id, name, email, phone, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, 'user', ?)")
                    .run(user.id, user.name, user.email, user.phone, hashPassword(password), Date.now());
                createSession(request, response, user);
            } catch (error) {
                if (isUniqueConstraint(error)) fail(409, "Email or phone is already registered.");
                throw error;
            }
            return;
        }

        if (method === "POST" && pathname === "/api/login") {
            const body = await readBody(request);
            const identifier = String(body.identifier || "").trim();
            const password = String(body.password || "");
            if (!identifier || !password) fail(400, "Enter your email/phone and password.");
            if (!loginAllowed(request, identifier)) fail(429, "Too many sign-in attempts. Try again later.");
            const user = db.prepare("SELECT * FROM users WHERE email = ? COLLATE NOCASE OR phone = ?")
                .get(identifier, identifier.replace(/\s/g, ""));
            if (!user || !verifyPassword(password, user.password_hash)) fail(401, "Email/sá»‘ Ä‘iá»‡n thoáº¡i hoáº·c máº­t kháº©u khĂ´ng chĂ­nh xĂ¡c.");
            if (user.account_status === "locked") fail(403, "TĂ i khoáº£n Ä‘Ă£ bá»‹ khĂ³a. Vui lĂ²ng liĂªn há»‡ cá»­a hĂ ng.");
            createSession(request, response, user);
            return;
        }

        if (method === "POST" && pathname === "/api/logout") {
            const token = cookieValue(request, "techparts_session");
            if (token) db.prepare("DELETE FROM sessions WHERE token_hash = ?")
                .run(crypto.createHash("sha256").update(token).digest("hex"));
            json(response, 200, { ok: true }, { "Set-Cookie": sessionCookie(request, "", 0) });
            return;
        }

        if (method === "GET" && pathname === "/api/me") {
            const user = requireUser(request);
            json(response, 200, { user: publicUser(user) });
            return;
        }

        if (method === "PATCH" && pathname === "/api/profile") {
            const user = requireUser(request);
            const body = await readBody(request);
            const name = String(body.name || "").trim().slice(0, 120);
            const email = String(body.email || "").trim().toLowerCase();
            const phone = String(body.phone || "").replace(/\s/g, "").slice(0, 30) || null;
            if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, "Enter a valid name and email.");
            try {
                db.prepare("UPDATE users SET name = ?, email = ?, phone = ? WHERE id = ?").run(name, email, phone, user.id);
            } catch (error) {
                if (isUniqueConstraint(error)) fail(409, "Email or phone is already registered.");
                throw error;
            }
            const updated = db.prepare("SELECT * FROM users WHERE id = ?").get(user.id);
            json(response, 200, { user: publicUser(updated) });
            return;
        }

        if (method === "POST" && pathname === "/api/password") {
            const user = requireUser(request);
            const body = await readBody(request);
            if (!verifyPassword(String(body.currentPassword || ""), user.password_hash)) fail(400, "Current password is incorrect.");
            const password = String(body.newPassword || "");
            if (password.length < 8 || password.length > 256) fail(400, "New password must contain at least 8 characters.");
            db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(hashPassword(password), user.id);
            db.prepare("DELETE FROM sessions WHERE user_id = ?").run(user.id);
            createSession(request, response, db.prepare("SELECT * FROM users WHERE id = ?").get(user.id));
            return;
        }

        if (method === "GET" && pathname === "/api/addresses") {
            const user = requireUser(request);
            const addresses = db.prepare("SELECT id, value FROM addresses WHERE user_id = ? ORDER BY created_at DESC")
                .all(user.id);
            json(response, 200, { addresses });
            return;
        }

        if (method === "POST" && pathname === "/api/addresses") {
            const user = requireUser(request);
            const address = String((await readBody(request)).address || "").trim().slice(0, 500);
            if (address.length < 5) fail(400, "Enter a valid address.");
            const existing = db.prepare("SELECT id, value FROM addresses WHERE user_id = ? AND value = ?").get(user.id, address);
            if (existing) {
                json(response, 200, { address: existing });
                return;
            }
            const record = { id: crypto.randomUUID(), value: address };
            db.prepare("INSERT INTO addresses (id, user_id, value, created_at) VALUES (?, ?, ?, ?)")
                .run(record.id, user.id, record.value, Date.now());
            json(response, 201, { address: record });
            return;
        }

        const addressMatch = pathname.match(/^\/api\/addresses\/([^/]+)$/);
        if (method === "DELETE" && addressMatch) {
            const user = requireUser(request);
            const result = db.prepare("DELETE FROM addresses WHERE id = ? AND user_id = ?")
                .run(decodeURIComponent(addressMatch[1]), user.id);
            if (!result.changes) fail(404, "Address not found.");
            json(response, 200, { ok: true });
            return;
        }

        if (method === "GET" && pathname === "/api/cart") {
            const user = requireUser(request);
            if (user.role !== "user") fail(403, "Customer cart access is not available for administrators.");
            json(response, 200, { items: loadCart(user.id) });
            return;
        }

        if (method === "PUT" && pathname === "/api/cart") {
            const user = requireUser(request);
            if (user.role !== "user") fail(403, "Customer cart access is not available for administrators.");
            const items = normalizedCartItems((await readBody(request)).items);
            saveCart(user.id, items);
            json(response, 200, { items });
            return;
        }

        if (method === "POST" && pathname === "/api/cart/merge-guest") {
            const user = requireUser(request);
            if (user.role !== "user") fail(403, "Customer cart access is not available for administrators.");
            const body = await readBody(request);
            const incoming = normalizedCartItems(body.items);
            const existing = loadCart(user.id);
            incoming.forEach(item => {
                const current = existing.find(entry => entry.sku === item.sku);
                if (current) current.quantity = Math.min(99, current.quantity + item.quantity);
                else existing.push(item);
            });
            saveCart(user.id, existing);
            json(response, 200, { items: existing });
            return;
        }

        if (method === "POST" && pathname === "/api/orders") {
            const user = requireUser(request);
            if (user.role !== "user") fail(403, "Only customer accounts can place orders.");
            const body = await readBody(request);
            const idempotencyKey = String(body.idempotencyKey || request.headers["idempotency-key"] || "").trim();
            if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(idempotencyKey)) {
                fail(400, "Refresh checkout and try placing the order again.");
            }
            if (!Array.isArray(body.items) || !body.items.length || body.items.length > 100) {
                fail(400, "Select between 1 and 100 cart items.");
            }
            const requested = body.items.map(item => ({
                sku: String(item && item.sku || "").trim(),
                quantity: Number(item && item.quantity)
            }));
            const recipient = String(body.recipientName || "").trim().slice(0, 120);
            const phone = String(body.phone || "").replace(/\s/g, "");
            const address = String(body.address || "").trim().slice(0, 500);
            const shippingMethod = String(body.shippingMethod || "");
            const paymentMethod = String(body.paymentMethod || "");
            const promoCode = String(body.promoCode || "").trim().toUpperCase().slice(0, 50);
            const requestedDiscount = Number(body.promoDiscount);
            const requestHash = crypto.createHash("sha256").update(JSON.stringify({
                items: requested.slice().sort((left, right) => left.sku.localeCompare(right.sku)),
                recipient,
                phone,
                address,
                shippingMethod,
                paymentMethod,
                promoCode,
                requestedDiscount: Number.isFinite(requestedDiscount) ? requestedDiscount : null
            })).digest("hex");
            let order;
            db.exec("BEGIN IMMEDIATE");
            try {
                const previousRequest = db.prepare(`
                    SELECT order_idempotency.request_hash, order_idempotency.order_id, orders.data_json
                    FROM order_idempotency
                    JOIN orders ON orders.id = order_idempotency.order_id
                    WHERE order_idempotency.user_id = ? AND order_idempotency.idempotency_key = ?
                `).get(user.id, idempotencyKey);
                if (previousRequest) {
                    if (previousRequest.request_hash !== requestHash) {
                        fail(409, "This checkout request was already used for a different order.");
                    }
                    const previousOrder = parseOrder({ id: previousRequest.order_id, data_json: previousRequest.data_json });
                    if (!previousOrder) fail(500, "The existing order could not be loaded.");
                    db.exec("COMMIT");
                    json(response, 200, { order: previousOrder, duplicate: true });
                    return;
                }

                const cart = loadCart(user.id);
                const requestedSkus = new Set();
                const selected = requested.map(item => {
                    const stored = cart.find(entry => entry.sku === item.sku);
                    const product = getCatalogProduct(item.sku);
                    if (!stored || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > stored.quantity) {
                        fail(400, "Selected cart items are no longer available.");
                    }
                    if (!product || product.active === false || item.quantity > Number(product.stock) || requestedSkus.has(item.sku)) {
                        fail(409, "One or more products are no longer available in the requested quantity.");
                    }
                    requestedSkus.add(item.sku);
                    return { ...product, quantity: item.quantity };
                });
                if (recipient.length < 2 || !/^0\d{9}$/.test(phone) || address.length < 5 ||
                    !Object.prototype.hasOwnProperty.call(SHIPPING_FEES, shippingMethod) ||
                    !["COD", "Banking"].includes(paymentMethod)) {
                    fail(400, "Check the recipient, phone, address, shipping, and payment details.");
                }
                const subtotal = selected.reduce((sum, item) => sum + item.price * item.quantity, 0);
                const originalTotal = selected.reduce((sum, item) => sum + Math.max(item.price, item.originalPrice) * item.quantity, 0);
                const promoDiscount = promoCode === "GIAM10" && requestedDiscount === 10 ? 10 : 0;
                const promoAmount = Math.round(subtotal * promoDiscount / 100);
                const shippingFee = SHIPPING_FEES[shippingMethod];
                const totalAmount = Math.max(0, subtotal + shippingFee - promoAmount);
                const timestamp = new Date().toISOString();
                const id = orderId();
                const initialStatus = "Chá» xĂ¡c nháº­n";
                const paymentStatus = paymentMethod === "Banking" ? "Chá» thanh toĂ¡n" : "Chá» xĂ¡c nháº­n";
                order = {
                    id,
                    date: new Date().toLocaleString("vi-VN"),
                    userId: user.id,
                    userKey: user.id,
                    customerName: recipient,
                    buyerName: user.name,
                    products: selected,
                    phone,
                    address,
                    paymentMethod,
                    paymentStatus,
                    paymentHistory: [{ status: paymentStatus, date: timestamp, note: "ÄÆ¡n hĂ ng Ä‘Æ°á»£c ghi nháº­n; chá» cá»­a hĂ ng xĂ¡c nháº­n" }],
                    shippingMethod: shippingMethod,
                    shippingFee,
                    total: totalAmount.toLocaleString("vi-VN") + "Ä‘",
                    totalAmount,
                    savings: Math.max(0, originalTotal - subtotal) + promoAmount,
                    promoDiscount,
                    promoCode: promoDiscount ? promoCode : "",
                    status: initialStatus,
                    statusHistory: [{ status: initialStatus, date: timestamp, note: "ÄÆ¡n hĂ ng Ä‘Æ°á»£c ghi nháº­n; chá» cá»­a hĂ ng xĂ¡c nháº­n" }]
                };
                adjustCatalogStock(selected, -1);
                db.prepare("INSERT INTO orders (id, user_id, data_json, status, payment_status, created_at) VALUES (?, ?, ?, ?, ?, ?)")
                    .run(id, user.id, JSON.stringify(order), order.status, order.paymentStatus, Date.now());
                const insertOrderItem = db.prepare(`
                    INSERT INTO order_items
                        (order_id, user_id, product_sku, product_sku_snapshot, product_name, quantity, unit_price)
                    VALUES (?, ?, ?, ?, ?, ?, ?)
                `);
                selected.forEach(item => insertOrderItem.run(
                    id,
                    user.id,
                    item.sku.toUpperCase(),
                    item.sku.toUpperCase(),
                    String(item.name || item.sku),
                    item.quantity,
                    Number(item.salePrice || item.price)
                ));
                db.prepare("INSERT INTO order_idempotency (user_id, idempotency_key, request_hash, order_id, created_at) VALUES (?, ?, ?, ?, ?)")
                    .run(user.id, idempotencyKey, requestHash, id, Date.now());
                const remaining = cart.map(item => {
                    const purchase = selected.find(entry => entry.sku === item.sku);
                    return purchase ? { ...item, quantity: item.quantity - purchase.quantity } : item;
                }).filter(item => item.quantity > 0);
                saveCart(user.id, remaining);
                db.exec("COMMIT");
            } catch (error) {
                db.exec("ROLLBACK");
                throw error;
            }
            json(response, 201, { order });
            return;
        }

        if (method === "GET" && pathname === "/api/orders") {
            const user = requireUser(request);
            if (user.role !== "user") fail(403, "Use administrator order management for all orders.");
            json(response, 200, { orders: loadOrders(user.id) });
            return;
        }

        const orderMatch = pathname.match(/^\/api\/orders\/([^/]+)(?:\/(cancel|payment-notice))?$/);
        if (orderMatch) {
            const user = requireUser(request);
            const id = decodeURIComponent(orderMatch[1]);
            const action = orderMatch[2];
            const order = loadOrder(id, user);
            if (!order) fail(404, "Order not found.");
            if (method === "GET" && !action) {
                json(response, 200, { order });
                return;
            }
            if (method === "POST" && action === "cancel") {
                if (user.role !== "user") fail(403, "Only the order owner can request cancellation.");
                if (!["Chá» xĂ¡c nháº­n", "Äang xá»­ lĂ½"].includes(order.status) || order.paymentStatus === "ÄĂ£ thanh toĂ¡n") {
                    fail(409, "This order can no longer be cancelled.");
                }
                const body = await readBody(request);
                const reason = String(body.reason || "").trim().slice(0, 500);
                if (!reason) fail(400, "A cancellation reason is required.");
                const previousStatus = order.status;
                order.status = "ÄĂ£ há»§y";
                order.paymentStatus = "ÄĂ£ há»§y";
                order.cancelReason = reason;
                order.statusHistory.push({ status: "ÄĂ£ há»§y", date: new Date().toLocaleString("vi-VN"), note: reason });
                order.paymentHistory.push({ status: "ÄĂ£ há»§y", date: new Date().toLocaleString("vi-VN"), note: reason });
                updateOrderWithStock(order, previousStatus);
                json(response, 200, { order });
                return;
            }
            if (method === "POST" && action === "payment-notice") {
                if (user.role !== "user") fail(403, "Only the order owner can report payment.");
                if (order.paymentMethod !== "Banking" || order.paymentStatus !== "Chá» thanh toĂ¡n" || order.status === "ÄĂ£ há»§y") {
                    fail(409, "This order is not awaiting a payment report.");
                }
                order.paymentStatus = "Chá» xĂ¡c nháº­n";
                order.paymentHistory.push({ status: "Chá» xĂ¡c nháº­n", date: new Date().toLocaleString("vi-VN"), note: "KhĂ¡ch hĂ ng bĂ¡o Ä‘Ă£ thanh toĂ¡n; cáº§n Admin Ä‘á»‘i soĂ¡t" });
                updateOrder(order);
                json(response, 200, { order });
                return;
            }
        }

        if (method === "GET" && pathname === "/api/admin/orders") {
            requireAdmin(request);
            const orders = db.prepare("SELECT data_json FROM orders ORDER BY created_at DESC").all()
                .map(row => {
                    try { return JSON.parse(row.data_json); }
                    catch { return null; }
                }).filter(Boolean);
            json(response, 200, { orders });
            return;
        }

        const adminOrderMatch = pathname.match(/^\/api\/admin\/orders\/([^/]+)$/);
        if (adminOrderMatch) {
            requireAdmin(request);
            const id = decodeURIComponent(adminOrderMatch[1]);
            const row = db.prepare("SELECT data_json FROM orders WHERE id = ?").get(id);
            if (!row) fail(404, "Order not found.");
            if (method === "DELETE") {
                const order = JSON.parse(row.data_json);
                if (order.paymentStatus === "ÄĂ£ thanh toĂ¡n") fail(409, "Paid orders cannot be deleted.");
                db.exec("BEGIN IMMEDIATE");
                try {
                    if (order.status !== "ÄĂ£ há»§y") adjustCatalogStock(order.products || [], 1);
                    db.prepare("DELETE FROM orders WHERE id = ?").run(id);
                    db.exec("COMMIT");
                } catch (error) {
                    db.exec("ROLLBACK");
                    throw error;
                }
                json(response, 200, { ok: true });
                return;
            }
            if (method === "PATCH") {
                const body = await readBody(request);
                const order = JSON.parse(row.data_json);
                const previousStatus = order.status;
                const timestamp = new Date().toLocaleString("vi-VN");
                if (body.action === "confirm-payment") {
                    if (order.paymentStatus === "ÄĂ£ thanh toĂ¡n" || order.paymentStatus === "ÄĂ£ há»§y" || order.status === "ÄĂ£ há»§y" ||
                        (order.paymentMethod === "Banking" && order.paymentStatus !== "Chá» xĂ¡c nháº­n")) {
                        fail(409, "This payment cannot be confirmed.");
                    }
                    order.paymentStatus = "ÄĂ£ thanh toĂ¡n";
                    order.paidAt = new Date().toISOString();
                    order.paymentHistory.push({ status: "ÄĂ£ thanh toĂ¡n", date: timestamp, note: "Admin Ä‘Ă£ Ä‘á»‘i soĂ¡t vĂ  xĂ¡c nháº­n" });
                } else if (body.action === "reject-payment") {
                    if (order.paymentStatus === "ÄĂ£ thanh toĂ¡n" || order.paymentStatus === "ÄĂ£ há»§y" || order.status === "ÄĂ£ há»§y") {
                        fail(409, "This payment cannot be rejected.");
                    }
                    order.paymentStatus = "ÄĂ£ há»§y";
                    order.status = "ÄĂ£ há»§y";
                    order.cancelReason = "YĂªu cáº§u thanh toĂ¡n bá»‹ tá»« chá»‘i bá»Ÿi quáº£n trá»‹ viĂªn";
                    order.paymentHistory.push({ status: "ÄĂ£ há»§y", date: timestamp, note: order.cancelReason });
                    order.statusHistory.push({ status: "ÄĂ£ há»§y", date: timestamp, note: order.cancelReason });
                } else if (body.action === "set-status") {
                    const allowed = ["Chá» xĂ¡c nháº­n", "ÄĂ£ xĂ¡c nháº­n", "Äang chuáº©n bá»‹ hĂ ng", "Äang giao", "ÄĂ£ giao", "ÄĂ£ há»§y", "Äang xá»­ lĂ½"];
                    if (!allowed.includes(body.status)) fail(400, "Invalid order status.");
                    if (order.paymentStatus === "ÄĂ£ thanh toĂ¡n" && body.status === "ÄĂ£ há»§y") fail(409, "Paid orders require a separate refund workflow.");
                    if (order.status === "ÄĂ£ há»§y" && body.status !== "ÄĂ£ há»§y") fail(409, "Cancelled orders cannot be reopened.");
                    order.status = body.status;
                    order.statusHistory.push({ status: body.status, date: timestamp, note: "Cáº­p nháº­t bá»Ÿi quáº£n trá»‹ viĂªn" });
                    if (body.status === "ÄĂ£ há»§y" && order.paymentStatus !== "ÄĂ£ thanh toĂ¡n") {
                        order.paymentStatus = "ÄĂ£ há»§y";
                        order.paymentHistory.push({ status: "ÄĂ£ há»§y", date: timestamp, note: "ÄÆ¡n hĂ ng bá»‹ quáº£n trá»‹ viĂªn há»§y" });
                    }
                } else {
                    fail(400, "Unknown order action.");
                }
                updateOrderWithStock(order, previousStatus);
                json(response, 200, { order });
                return;
            }
        }

        if (method === "GET" && pathname === "/api/admin/stats") {
            requireAdmin(request);
            const rows = db.prepare("SELECT data_json FROM orders").all();
            const orders = rows.map(row => {
                try { return JSON.parse(row.data_json); }
                catch { return null; }
            }).filter(Boolean);
            const paid = orders.filter(order => order.paymentStatus === "ÄĂ£ thanh toĂ¡n" && order.status !== "ÄĂ£ há»§y");
            const today = new Date();
            const sameDay = value => {
                const date = new Date(value || "");
                return !Number.isNaN(date.getTime()) &&
                    date.getFullYear() === today.getFullYear() &&
                    date.getMonth() === today.getMonth() &&
                    date.getDate() === today.getDate();
            };
            const sameMonth = value => {
                const date = new Date(value || "");
                return !Number.isNaN(date.getTime()) &&
                    date.getFullYear() === today.getFullYear() &&
                    date.getMonth() === today.getMonth();
            };
            const amount = order => Number(order.totalAmount || 0);
            json(response, 200, {
                orderCount: orders.length,
                paidOrderCount: paid.length,
                totalRevenue: paid.reduce((sum, order) => sum + amount(order), 0),
                todayRevenue: paid.filter(order => sameDay(order.paidAt)).reduce((sum, order) => sum + amount(order), 0),
                monthRevenue: paid.filter(order => sameMonth(order.paidAt)).reduce((sum, order) => sum + amount(order), 0)
            });
            return;
        }

        json(response, 404, { error: "API endpoint not found." });
    })();
}

const MIME_TYPES = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".ico": "image/x-icon",
    ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".jpg": "image/svg+xml",
    ".webp": "image/webp"
};

const server = http.createServer((request, response) => {
    let url;
    try {
        url = new URL(request.url, "http://" + (request.headers.host || "localhost"));
    } catch {
        json(response, 400, { error: "Invalid request URL." });
        return;
    }
    if (url.pathname.startsWith("/api/")) {
        const corsAllowed = addCorsHeaders(request, response);
        if (request.method === "OPTIONS") {
            if (!corsAllowed) {
                json(response, 403, { error: "Cross-origin request rejected." });
                return;
            }
            response.writeHead(204, {
                "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
                "Access-Control-Allow-Headers": "Accept, Content-Type",
                "Access-Control-Max-Age": "600"
            });
            response.end();
            return;
        }
        handleApi(request, response, url).catch(error => {
            const status = Number(error.status) || 500;
            if (status >= 500) console.error("API request failed:", error);
            if (!response.headersSent) json(response, status, { error: status >= 500 ? "Internal server error." : error.message });
            else response.destroy();
        });
        return;
    }
    if (request.method === "GET" && ["/order-detail.html", "/purchase-history.html"].includes(url.pathname)) {
        const user = sessionUser(request);
        const requestedOrderId = url.searchParams.get("orderId") || url.searchParams.get("id") || "";
        const orderTarget = /^[A-Za-z0-9-]{1,80}$/.test(requestedOrderId)
            ? "order-confirmation.html?orderId=" + encodeURIComponent(requestedOrderId)
            : "";
        let destination;
        if (!user) {
            const next = url.pathname === "/purchase-history.html" || !orderTarget ? "orders.html" : orderTarget;
            destination = "login.html?next=" + encodeURIComponent(next) + "&authRequired=1";
        } else if (user.role === "admin") {
            destination = orderTarget || "admin-orders.html";
        } else {
            destination = url.pathname === "/purchase-history.html" ? "orders.html" : orderTarget || "orders.html";
        }
        response.writeHead(302, {
            "Location": destination,
            "Cache-Control": "no-store",
            "Referrer-Policy": "same-origin"
        });
        response.end();
        return;
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
        json(response, 405, { error: "Method not allowed." });
        return;
    }

    let pathname;
    try {
        pathname = decodeURIComponent(url.pathname);
    } catch {
        json(response, 400, { error: "Invalid path." });
        return;
    }
    if (pathname === "/") pathname = "/index.html";
    const filePath = path.resolve(ROOT, "." + pathname);
    const relative = path.relative(ROOT, filePath);
    if (!relative || relative.startsWith("..") || path.isAbsolute(relative) ||
        relative.split(path.sep).some(part => part.startsWith(".")) ||
        path.basename(filePath).toLowerCase() === "server.js") {
        json(response, 404, { error: "Not found." });
        return;
    }
    fs.stat(filePath, (error, stats) => {
        if (error || !stats.isFile()) {
            json(response, 404, { error: "Not found." });
            return;
        }
        response.writeHead(200, {
            "Content-Type": MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
            "Content-Length": stats.size,
            "X-Content-Type-Options": "nosniff",
            "Referrer-Policy": "same-origin"
        });
        if (request.method === "HEAD") response.end();
        else fs.createReadStream(filePath).pipe(response);
    });
});

const port = Number(process.env.PORT || 8765);
const host = process.env.HOST || "127.0.0.1";
server.listen(port, host, () => {
    console.log("TechPartsVN server listening at http://" + host + ":" + server.address().port);
    console.log("Database path: " + DB_PATH);
});

function shutdown() {
    server.close(() => {
        db.close();
        process.exit(0);
    });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);


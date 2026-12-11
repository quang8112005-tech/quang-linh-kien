(function () {
    var STORAGE_KEY = "products";
    var LEGACY_KEY = "adminProducts";
    var SEEDED_KEY = "techpartsCatalogSeededV1";

    var originalProducts = [
        {
            sku: "CPU-I5-14400F",
            name: "Intel Core i5 14400F",
            category: "cpu",
            brand: "Intel",
            img: "assets/images/products/CPU-I5-14400F.webp",
            originalPrice: 16500000,
            salePrice: 4990000,
            stock: 18,
            desc: "Bộ xử lý Intel Core i5-14400F thế hệ 14 với 10 nhân (6 P-core + 4 E-core), 16 luồng, xung tối đa 4.7GHz. Phù hợp chơi game và làm việc đa nhiệm; cần card đồ họa rời."
        },
        {
            sku: "GPU-RTX4060-8G",
            name: "RTX 4060 8GB",
            category: "vga",
            brand: "Gigabyte",
            img: "assets/images/products/GPU-RTX4060-8G.jpg",
            originalPrice: 25900000,
            salePrice: 8990000,
            stock: 9,
            desc: "Card đồ họa GeForce RTX 4060 8GB GDDR6, hỗ trợ Ray Tracing và DLSS 3. Phù hợp chơi game Full HD, dựng hình và tăng tốc ứng dụng sáng tạo."
        },
        {
            sku: "RAM-KINGSTON-DDR5-16",
            name: "RAM DDR5 16GB",
            category: "ram",
            brand: "Kingston",
            img: "assets/images/products/RAM-KINGSTON-DDR5-16.jpg",
            originalPrice: 3180000,
            salePrice: 1590000,
            stock: 32,
            desc: "Một thanh RAM Kingston DDR5 dung lượng 16GB, tốc độ 5600MT/s. Thiết kế tản nhiệt thấp, phù hợp nâng cấp máy tính hỗ trợ DDR5."
        },
        {
            sku: "SSD-SAMSUNG-NVME-1T",
            name: "SSD NVMe 1TB",
            category: "ssd",
            brand: "Samsung",
            img: "assets/images/products/SSD-SAMSUNG-NVME-1T.jpg",
            originalPrice: 4725000,
            salePrice: 1890000,
            stock: 21,
            desc: "Ổ cứng SSD NVMe M.2 PCIe dung lượng 1TB, khởi động hệ điều hành và tải ứng dụng nhanh. Tương thích mainboard có khe M.2 phù hợp."
        },
        {
            sku: "MOUSE-LOGI-G502H",
            name: "Chuột Gaming Logitech G502 Hero",
            category: "mouse",
            brand: "Logitech",
            img: "assets/images/products/MOUSE-LOGI-G502H.jpg",
            originalPrice: 1490000,
            salePrice: 990000,
            stock: 15,
            desc: "Chuột chơi game Logitech G502 HERO có cảm biến quang học độ phân giải cao, nút lập trình và trọng lượng tùy chỉnh."
        },
        {
            sku: "KB-ASUS-ROG-SCOPE",
            name: "Bàn Phím Cơ ASUS ROG Strix Scope",
            category: "keyboard",
            brand: "ASUS",
            img: "assets/images/products/KB-ASUS-ROG-SCOPE.jpg",
            originalPrice: 2990000,
            salePrice: 2190000,
            stock: 11,
            desc: "Bàn phím cơ ASUS ROG Strix Scope với bố cục gaming, phím Ctrl rộng và đèn nền RGB. Kết nối USB có dây."
        },
        {
            sku: "HEADSET-HYPERX-CLOUD2",
            name: "Tai Nghe HyperX Cloud II Pro",
            category: "headset",
            brand: "HyperX",
            img: "assets/images/products/HEADSET-HYPERX-CLOUD2.jpg",
            originalPrice: 1990000,
            salePrice: 1490000,
            stock: 8,
            desc: "Tai nghe gaming chụp tai có micro tháo rời, đệm tai êm và âm thanh vòm ảo. Phù hợp chơi game, họp trực tuyến và giải trí."
        },
        {
            sku: "COOLER-CORSAIR-H100I",
            name: "Tản Nhiệt Nước Corsair H100i RGB",
            category: "cooler",
            brand: "Corsair",
            img: "assets/images/products/COOLER-CORSAIR-H100I.jpg",
            originalPrice: 3290000,
            salePrice: 2490000,
            stock: 6,
            desc: "Bộ tản nhiệt nước AIO radiator 240mm, hai quạt làm mát và đèn RGB. Kiểm tra khả năng tương thích socket CPU và không gian case trước khi lắp."
        }
    ];

    var newProducts = [
        {
            sku: "CPU-AMD-R5-7600",
            name: "AMD Ryzen 5 7600",
            category: "cpu",
            brand: "AMD",
            img: "assets/images/products/CPU-AMD-R5-7600.jpg",
            originalPrice: 4990000,
            salePrice: 4390000,
            stock: 14,
            desc: "CPU AMD Ryzen 5 7600 kiến trúc Zen 4, 6 nhân 12 luồng, xung tối đa 5.1GHz và socket AM5. Có đồ họa tích hợp cơ bản; phù hợp cấu hình gaming và làm việc."
        },
        {
            sku: "CPU-INTEL-I7-14700KF",
            name: "Intel Core i7 14700KF",
            category: "cpu",
            brand: "Intel",
            img: "assets/images/products/CPU-INTEL-I7-14700KF.jpg",
            originalPrice: 10990000,
            salePrice: 10290000,
            stock: 7,
            desc: "CPU Intel Core i7-14700KF thế hệ 14 gồm 20 nhân, 28 luồng và xung tối đa 5.6GHz. Phiên bản KF không có đồ họa tích hợp, cần GPU rời và tản nhiệt phù hợp."
        },
        {
            sku: "GPU-RTX4070S-12G",
            name: "Gigabyte GeForce RTX 4070 SUPER 12GB",
            category: "vga",
            brand: "Gigabyte",
            img: "assets/images/products/GPU-RTX4070S-12G.jpg",
            originalPrice: 18990000,
            salePrice: 17990000,
            stock: 5,
            desc: "Card đồ họa GeForce RTX 4070 SUPER 12GB GDDR6X, hỗ trợ Ray Tracing và DLSS 3. Lựa chọn cho chơi game độ phân giải cao và xử lý đồ họa."
        },
        {
            sku: "GPU-SAPPHIRE-RX7800XT-16G",
            name: "Sapphire Radeon RX 7800 XT 16GB",
            category: "vga",
            brand: "Sapphire",
            img: "assets/images/products/GPU-SAPPHIRE-RX7800XT-16G.jpg",
            originalPrice: 15990000,
            salePrice: 14990000,
            stock: 4,
            desc: "Card đồ họa AMD Radeon RX 7800 XT với 16GB GDDR6, phù hợp chơi game 1440p và xử lý nội dung. Cần kiểm tra công suất nguồn và kích thước card."
        },
        {
            sku: "GPU-ASUS-RTX4060TI-8G",
            name: "ASUS Dual GeForce RTX 4060 Ti 8GB",
            category: "vga",
            brand: "ASUS",
            img: "assets/images/products/GPU-ASUS-RTX4060TI-8G.jpg",
            originalPrice: 13990000,
            salePrice: 12990000,
            stock: 6,
            desc: "Card ASUS Dual GeForce RTX 4060 Ti 8GB GDDR6 với thiết kế hai quạt, hỗ trợ Ray Tracing và DLSS. Phù hợp máy chơi game nhỏ gọn."
        },
        {
            sku: "RAM-KINGSTON-FURY-DDR5-32",
            name: "Kingston Fury Beast DDR5 32GB 6000",
            category: "ram",
            brand: "Kingston",
            img: "assets/images/products/RAM-KINGSTON-FURY-DDR5-32.jpg",
            originalPrice: 3290000,
            salePrice: 2990000,
            stock: 12,
            desc: "Bộ nhớ Kingston Fury Beast DDR5 tổng dung lượng 32GB (2x16GB), tốc độ 6000MT/s. Kiểm tra hỗ trợ XMP/EXPO và khe RAM của mainboard."
        },
        {
            sku: "RAM-CORSAIR-VENGEANCE-DDR5-32",
            name: "Corsair Vengeance DDR5 32GB 6000",
            category: "ram",
            brand: "Corsair",
            img: "assets/images/products/RAM-CORSAIR-VENGEANCE-DDR5-32.jpg",
            originalPrice: 3490000,
            salePrice: 3190000,
            stock: 10,
            desc: "Kit Corsair Vengeance DDR5 32GB gồm hai thanh 16GB, tốc độ 6000MT/s, tản nhiệt nhôm. Dùng cho nền tảng tương thích bộ nhớ DDR5."
        },
        {
            sku: "SSD-SAMSUNG-990EVO-1T",
            name: "Samsung 990 EVO Plus 1TB",
            category: "ssd",
            brand: "Samsung",
            img: "assets/images/products/SSD-SAMSUNG-990EVO-1T.jpg",
            originalPrice: 2790000,
            salePrice: 2490000,
            stock: 13,
            desc: "SSD Samsung 990 EVO Plus M.2 dung lượng 1TB, giao tiếp NVMe, phù hợp nâng cấp hệ điều hành, ứng dụng và thư viện game."
        },
        {
            sku: "SSD-WD-BLACK-SN850X-2T",
            name: "WD Black SN850X NVMe 2TB",
            category: "ssd",
            brand: "Western Digital",
            img: "assets/images/products/SSD-WD-BLACK-SN850X-2T.jpg",
            originalPrice: 4990000,
            salePrice: 4590000,
            stock: 7,
            desc: "SSD hiệu năng cao WD Black SN850X dung lượng 2TB, chuẩn M.2 NVMe PCIe 4.0, dành cho game và khối lượng công việc cần tốc độ truy xuất cao."
        },
        {
            sku: "MB-ASUS-TUF-B650-PLUS-WIFI",
            name: "ASUS TUF Gaming B650-PLUS WIFI",
            category: "mainboard",
            brand: "ASUS",
            img: "assets/images/products/MB-ASUS-TUF-B650-PLUS-WIFI.jpg",
            originalPrice: 5990000,
            salePrice: 5590000,
            stock: 5,
            desc: "Mainboard ATX chipset B650, socket AM5, hỗ trợ CPU Ryzen 7000/8000/9000 tương thích, RAM DDR5, Wi-Fi và nhiều khe M.2."
        },
        {
            sku: "MB-MSI-PRO-B760M-A-WIFI",
            name: "MSI PRO B760M-A WIFI DDR5",
            category: "mainboard",
            brand: "MSI",
            img: "assets/images/products/MB-MSI-PRO-B760M-A-WIFI.jpg",
            originalPrice: 4290000,
            salePrice: 3890000,
            stock: 8,
            desc: "Mainboard micro-ATX chipset B760, socket LGA1700 và bộ nhớ DDR5. Tích hợp Wi-Fi, nhiều cổng kết nối; xác nhận CPU hỗ trợ trước khi lắp."
        },
        {
            sku: "PSU-CORSAIR-RM750E-750W",
            name: "Corsair RM750e 750W 80 Plus Gold",
            category: "psu",
            brand: "Corsair",
            img: "assets/images/products/PSU-CORSAIR-RM750E-750W.jpg",
            originalPrice: 2990000,
            salePrice: 2690000,
            stock: 9,
            desc: "Bộ nguồn Corsair RM750e công suất 750W, chứng nhận 80 Plus Gold và thiết kế modular. Chọn nguồn theo tổng công suất và đầu cấp điện của linh kiện."
        },
        {
            sku: "COOLER-DEEPCOOL-AK620",
            name: "DeepCool AK620",
            category: "cooler",
            brand: "DeepCool",
            img: "assets/images/products/COOLER-DEEPCOOL-AK620.jpg",
            originalPrice: 1890000,
            salePrice: 1690000,
            stock: 12,
            desc: "Tản nhiệt khí hai tháp DeepCool AK620 với hai quạt 120mm. Kiểm tra socket CPU và chiều cao tản nhiệt tối đa mà vỏ case hỗ trợ."
        },
        {
            sku: "CASE-NZXT-H5-FLOW",
            name: "NZXT H5 Flow",
            category: "case",
            brand: "NZXT",
            img: "assets/images/products/CASE-NZXT-H5-FLOW.jpg",
            originalPrice: 2490000,
            salePrice: 2290000,
            stock: 6,
            desc: "Vỏ case NZXT H5 Flow tối ưu luồng khí, hỗ trợ mainboard ATX, micro-ATX và mini-ITX. Kiểm tra chiều dài GPU và radiator trước khi chọn linh kiện."
        },
        {
            sku: "CASE-LIANLI-LANCOOL-216",
            name: "Lian Li LANCOOL 216",
            category: "case",
            brand: "Lian Li",
            img: "assets/images/products/CASE-LIANLI-LANCOOL-216.jpg",
            originalPrice: 2890000,
            salePrice: 2690000,
            stock: 4,
            desc: "Vỏ case mid-tower Lian Li LANCOOL 216 có mặt lưới thông thoáng, quạt lớn lắp sẵn và không gian cho cấu hình hiệu năng cao."
        }
    ];

    var seededProducts = originalProducts.concat(newProducts);
    var legacySeedImages = new Set([
        "https://images.unsplash.com/photo-1591799265444-d66432b91588?q=80&w=800",
        "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=800",
        "https://images.unsplash.com/photo-1562976540-1502c2145186?q=80&w=800",
        "https://images.unsplash.com/photo-1591488320449-011701bb6704?q=80&w=800",
        "https://images.unsplash.com/photo-1615663245857-ac93bb7c39e7?q=80&w=800",
        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?q=80&w=800",
        "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=800",
        "https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?q=80&w=800",
        "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?q=80&w=800"
    ]);
    var seedBySku = new Map();
    var featuredSkus = new Set([
        "CPU-AMD-R5-7600",
        "GPU-ASUS-RTX4060TI-8G",
        "RAM-KINGSTON-FURY-DDR5-32",
        "SSD-SAMSUNG-990EVO-1T",
        "MB-ASUS-TUF-B650-PLUS-WIFI",
        "CASE-NZXT-H5-FLOW"
    ]);
    var newProductSkus = new Set(newProducts.map(function (product) { return product.sku; }));
    seededProducts.forEach(function (product, index) {
        if (!product.img) product.img = "assets/images/products/" + product.sku + ".svg";
        product.featured = featuredSkus.has(product.sku);
        product.isNew = newProductSkus.has(product.sku);
        product.displayOrder = (index + 1) * 10;
        if (window.TechPartsProductContent) {
            product.productDetails = window.TechPartsProductContent.create(product);
        }
        seedBySku.set(product.sku.toUpperCase(), product);
    });

    function escapeXml(value) {
        return String(value || "").replace(/[&<>"']/g, function (character) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&apos;" }[character];
        });
    }

    function categoryLabel(category) {
        return ({
            cpu: "CPU", vga: "GPU", ram: "RAM", ssd: "SSD", mainboard: "MAINBOARD",
            psu: "NGUỒN", cooler: "TẢN NHIỆT", case: "VỎ CASE", mouse: "CHUỘT",
            keyboard: "BÀN PHÍM", headset: "TAI NGHE", monitor: "MÀN HÌNH"
        })[category] || "LINH KIỆN";
    }

    function createPlaceholder(product) {
        var sku = String(product.sku || product.code || "PRODUCT").trim();
        var name = String(product.name || "Sản phẩm");
        var category = categoryLabel(String(product.category || product.cat || "other").toLowerCase());
        var color = ["#f27a1a", "#2563eb", "#0f9f78", "#8b5cf6", "#d44936"][
            Array.from(sku).reduce(function (total, character) { return total + character.charCodeAt(0); }, 0) % 5
        ];
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480">' +
            '<rect width="720" height="480" rx="28" fill="#f2f5f9"/><rect x="22" y="22" width="676" height="436" rx="24" fill="#fff" stroke="#e0e6ef" stroke-width="3"/>' +
            '<rect x="48" y="44" width="8" height="24" rx="4" fill="' + color + '"/>' +
            '<text x="70" y="62" fill="#35445d" font-family="Arial,sans-serif" font-size="17" font-weight="800">TECHPARTSVN · ' + escapeXml(category) + '</text>' +
            '<rect x="260" y="112" width="200" height="142" rx="22" fill="#263247" stroke="' + color + '" stroke-width="9"/>' +
            '<path d="M296 150h128M296 180h128M296 210h84" stroke="#d7dee8" stroke-width="10" stroke-linecap="round"/>' +
            '<text x="360" y="302" text-anchor="middle" fill="' + color + '" font-family="Arial,sans-serif" font-size="14" font-weight="800">' + escapeXml(sku) + '</text>' +
            '<text x="360" y="352" text-anchor="middle" fill="#253149" font-family="Arial,sans-serif" font-size="20" font-weight="750">' + escapeXml(name.slice(0, 52)) + '</text>' +
            '<text x="360" y="414" text-anchor="middle" fill="#8a94a5" font-family="Arial,sans-serif" font-size="12" font-weight="700">HÌNH MINH HỌA THEO DANH MỤC</text></svg>';
        return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
    }

    function normalizeName(value) {
        return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
    }

    function productKey(product) {
        return String(product.sku || product.code || "").trim().toUpperCase() || normalizeName(product.name);
    }

    function normalizeProduct(product) {
        var salePrice = Number(product.salePrice || product.price || 0);
        var originalPrice = Number(product.originalPrice || product.price || salePrice);
        var stock = Number.isFinite(Number(product.stock)) ? Math.max(0, Number(product.stock)) : 0;
        var sku = String(product.sku || product.code || product.id || "").trim();
        if (!sku) sku = "LEGACY-" + normalizeName(product.name).slice(0, 32).toUpperCase();
        var category = String(product.category || product.cat || "other").toLowerCase();
        return Object.assign({}, product, {
            id: sku || productKey(product),
            sku: sku,
            name: String(product.name || "").trim(),
            category: category,
            img: String(product.img || createPlaceholder({ sku: sku, name: product.name, category: category })),
            price: salePrice,
            salePrice: salePrice,
            originalPrice: originalPrice,
            stock: stock,
            status: stock > 0 ? "in_stock" : "out_of_stock",
            rating: Number(product.rating) || 0,
            reviewCount: Number(product.reviewCount || product.reviewsCount) || 0,
            soldCount: Number(product.soldCount || product.purchaseCount || product.purchases) || 0,
            featured: product.featured === true,
            isNew: product.isNew === true,
            displayOrder: Number.isFinite(Number(product.displayOrder)) ? Number(product.displayOrder) : 0,
            desc: String(product.desc || product.description || "")
        });
    }

    function migrateMerchandising(products) {
        if (localStorage.getItem("techpartsMerchandisingV1") === "true") {
            return products.map(normalizeProduct);
        }
        var migrated = products.map(function (source, index) {
            var product = Object.assign({}, source);
            var seed = seedBySku.get(String(product.sku || product.code || "").toUpperCase());
            if (typeof product.featured !== "boolean") product.featured = Boolean(seed && seed.featured);
            if (typeof product.isNew !== "boolean") product.isNew = Boolean(seed && seed.isNew);
            if (!Number.isFinite(Number(product.displayOrder))) {
                product.displayOrder = seed ? seed.displayOrder : (seededProducts.length + index + 1) * 10;
            }
            return normalizeProduct(product);
        });
        localStorage.setItem("techpartsMerchandisingV1", "true");
        return migrated;
    }

    function mergeExisting() {
        var current = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
        var legacy = JSON.parse(localStorage.getItem(LEGACY_KEY) || "null");
        var merged = [];
        [Array.isArray(current) ? current : [], Array.isArray(legacy) ? legacy : []].forEach(function (source) {
            source.forEach(function (product) {
                if (!product || !product.name) return;
                var key = productKey(product);
                var normalizedName = normalizeName(product.name);
                var existing = merged.find(function (item) {
                    return productKey(item) === key || normalizeName(item.name) === normalizedName;
                });
                if (existing) {
                    Object.keys(product).forEach(function (field) {
                        if (product[field] !== undefined && product[field] !== null && product[field] !== "") existing[field] = product[field];
                    });
                } else {
                    merged.push(Object.assign({}, product));
                }
            });
        });
        return merged;
    }

    function initialize() {
        var existing = mergeExisting();
        var catalog = seededProducts;
        var merged = catalog.map(function (seed) {
            var old = existing.find(function (product) {
                return productKey(product) === seed.sku || normalizeName(product.name) === normalizeName(seed.name);
            });
            if (old) existing.splice(existing.indexOf(old), 1);
            return normalizeProduct(Object.assign({}, seed, old || {}));
        });
        existing.forEach(function (product) {
            var oldSku = product.sku || product.code;
            if (!oldSku) {
                var matchingSeed = catalog.find(function (seed) {
                    return normalizeName(seed.name) === normalizeName(product.name);
                });
                if (matchingSeed) product.sku = matchingSeed.sku;
            }
            merged.push(normalizeProduct(product));
        });
        merged = migrateMerchandising(migrateImages(merged));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        localStorage.setItem(SEEDED_KEY, "true");
        localStorage.setItem("techpartsProductImagesMigratedV1", "true");
        return merged;
    }

    function migrateImages(products) {
        var seenImages = new Set();
        return products.map(function (source) {
            var product = normalizeProduct(source);
            var seed = seedBySku.get(product.sku.toUpperCase());
            var image = String(source.img || source.image || "");
            if (!image || (seed && legacySeedImages.has(image))) image = seed ? seed.img : product.img;
            var imageKey;
            try {
                imageKey = new URL(image, window.location && window.location.href ? window.location.href : "http://localhost/").href;
            } catch (error) {
                image = createPlaceholder(product);
                imageKey = image;
            }
            if (seenImages.has(imageKey)) {
                image = seed ? seed.img : createPlaceholder(product);
                imageKey = image;
                while (seenImages.has(imageKey)) {
                    image = createPlaceholder(Object.assign({}, product, { sku: product.sku + "-" + seenImages.size }));
                    imageKey = image;
                }
            }
            seenImages.add(imageKey);
            product.img = image;
            return product;
        });
    }

    function read() {
        var current = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
        if (localStorage.getItem(SEEDED_KEY) !== "true" || !Array.isArray(current)) return initialize();
        if (localStorage.getItem("techpartsProductImagesMigratedV1") !== "true") {
            current = migrateImages(current);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
            localStorage.setItem("techpartsProductImagesMigratedV1", "true");
        }
        if (localStorage.getItem("techpartsMerchandisingV1") !== "true") {
            current = migrateMerchandising(current);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
        }
        return current.map(normalizeProduct);
    }

    function cacheServerProducts(products) {
        var normalized = migrateMerchandising(migrateImages(products.map(normalizeProduct)));
        localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
        localStorage.setItem("techpartsProductImagesMigratedV1", "true");
        localStorage.setItem("techpartsMerchandisingV1", "true");
        window.dispatchEvent(new CustomEvent("techparts:products-updated", { detail: normalized }));
        return normalized;
    }

    function save(products) {
        if (!Array.isArray(products)) throw new TypeError("Danh sách sản phẩm không hợp lệ.");
        var normalized = products.map(normalizeProduct);
        var skus = new Set();
        var images = new Set();
        var featuredCount = 0;
        normalized.forEach(function (product) {
            var sku = product.sku.toUpperCase();
            if (!sku || skus.has(sku)) throw new Error("Mỗi sản phẩm phải có mã sản phẩm duy nhất.");
            skus.add(sku);
            if (product.featured && product.active !== false) featuredCount += 1;
            var image;
            try {
                image = new URL(product.img, window.location && window.location.href ? window.location.href : "http://localhost/").href;
            } catch (error) {
                throw new Error("Đường dẫn hình ảnh không hợp lệ cho " + product.sku + ".");
            }
            if (images.has(image)) throw new Error("Mỗi sản phẩm cần một hình ảnh riêng. Hình ảnh đang bị trùng.");
            images.add(image);
        });
        if (featuredCount > 6) throw new Error("Chỉ được chọn tối đa 6 sản phẩm nổi bật.");
        if (!window.TechPartsAPI) throw new Error("Không kết nối được máy chủ sản phẩm. Hãy chạy npm start.");
        return window.TechPartsAPI.request("/api/admin/products", {
            method: "PUT",
            body: { products: normalized }
        }).then(function (payload) {
            return cacheServerProducts(payload.products);
        });
    }

    function getBySku(sku) {
        var value = String(sku || "").trim().toUpperCase();
        return read().find(function (product) {
            return String(product.sku || "").toUpperCase() === value;
        }) || null;
    }

    function categories() {
        return [
            { id: "cpu", label: "CPU" },
            { id: "vga", label: "GPU" },
            { id: "ram", label: "RAM" },
            { id: "ssd", label: "SSD" },
            { id: "mainboard", label: "Mainboard" },
            { id: "psu", label: "Nguồn" },
            { id: "cooler", label: "Tản nhiệt" },
            { id: "case", label: "Vỏ case" },
            { id: "mouse", label: "Chuột" },
            { id: "keyboard", label: "Bàn phím" },
            { id: "headset", label: "Tai nghe" },
            { id: "monitor", label: "Màn hình" },
            { id: "other", label: "Khác" }
        ];
    }

    window.ProductStore = {
        storageKey: STORAGE_KEY,
        read: read,
        save: save,
        replaceFromServer: cacheServerProducts,
        getBySku: getBySku,
        categories: categories,
        placeholderFor: function (product) { return createPlaceholder(normalizeProduct(product)); }
    };

    var initialProducts = read();
    var legacySnapshot = JSON.parse(JSON.stringify(initialProducts));
    var refreshPromise = null;
    function refresh() {
        if (!window.TechPartsAPI) return Promise.resolve(read());
        if (refreshPromise) return refreshPromise;
        refreshPromise = window.TechPartsAPI.request("/api/products").then(function (payload) {
            return cacheServerProducts(payload.products);
        }).finally(function () {
            refreshPromise = null;
        });
        return refreshPromise;
    }

    var ready = refresh().catch(function (error) {
            console.error("Could not synchronize the product catalog:", error);
            return initialProducts;
        });
    window.ProductStore.ready = ready;
    window.ProductStore.refresh = refresh;
    window.ProductStore.legacySnapshot = function () {
        return JSON.parse(JSON.stringify(legacySnapshot));
    };
    if (window.TechPartsAPI && typeof window.setInterval === "function") {
        window.setInterval(function () {
            if (document.visibilityState === "hidden") return;
            refresh().catch(function (error) {
                console.error("Could not refresh the product catalog:", error);
            });
        }, 30000);
        window.addEventListener("focus", function () {
            refresh().catch(function (error) {
                console.error("Could not refresh the product catalog:", error);
            });
        });
    }
})();

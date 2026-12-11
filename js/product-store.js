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
            desc: "Bá»™ xá»­ lĂ½ Intel Core i5-14400F tháº¿ há»‡ 14 vá»›i 10 nhĂ¢n (6 P-core + 4 E-core), 16 luá»“ng, xung tá»‘i Ä‘a 4.7GHz. PhĂ¹ há»£p chÆ¡i game vĂ  lĂ m viá»‡c Ä‘a nhiá»‡m; cáº§n card Ä‘á»“ há»a rá»i."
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
            desc: "Card Ä‘á»“ há»a GeForce RTX 4060 8GB GDDR6, há»— trá»£ Ray Tracing vĂ  DLSS 3. PhĂ¹ há»£p chÆ¡i game Full HD, dá»±ng hĂ¬nh vĂ  tÄƒng tá»‘c á»©ng dá»¥ng sĂ¡ng táº¡o."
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
            desc: "Má»™t thanh RAM Kingston DDR5 dung lÆ°á»£ng 16GB, tá»‘c Ä‘á»™ 5600MT/s. Thiáº¿t káº¿ táº£n nhiá»‡t tháº¥p, phĂ¹ há»£p nĂ¢ng cáº¥p mĂ¡y tĂ­nh há»— trá»£ DDR5."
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
            desc: "á»” cá»©ng SSD NVMe M.2 PCIe dung lÆ°á»£ng 1TB, khá»Ÿi Ä‘á»™ng há»‡ Ä‘iá»u hĂ nh vĂ  táº£i á»©ng dá»¥ng nhanh. TÆ°Æ¡ng thĂ­ch mainboard cĂ³ khe M.2 phĂ¹ há»£p."
        },
        {
            sku: "MOUSE-LOGI-G502H",
            name: "Chuá»™t Gaming Logitech G502 Hero",
            category: "mouse",
            brand: "Logitech",
            img: "assets/images/products/MOUSE-LOGI-G502H.jpg",
            originalPrice: 1490000,
            salePrice: 990000,
            stock: 15,
            desc: "Chuá»™t chÆ¡i game Logitech G502 HERO cĂ³ cáº£m biáº¿n quang há»c Ä‘á»™ phĂ¢n giáº£i cao, nĂºt láº­p trĂ¬nh vĂ  trá»ng lÆ°á»£ng tĂ¹y chá»‰nh."
        },
        {
            sku: "KB-ASUS-ROG-SCOPE",
            name: "BĂ n PhĂ­m CÆ¡ ASUS ROG Strix Scope",
            category: "keyboard",
            brand: "ASUS",
            img: "assets/images/products/KB-ASUS-ROG-SCOPE.jpg",
            originalPrice: 2990000,
            salePrice: 2190000,
            stock: 11,
            desc: "BĂ n phĂ­m cÆ¡ ASUS ROG Strix Scope vá»›i bá»‘ cá»¥c gaming, phĂ­m Ctrl rá»™ng vĂ  Ä‘Ă¨n ná»n RGB. Káº¿t ná»‘i USB cĂ³ dĂ¢y."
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
            desc: "Tai nghe gaming chá»¥p tai cĂ³ micro thĂ¡o rá»i, Ä‘á»‡m tai Ăªm vĂ  Ă¢m thanh vĂ²m áº£o. PhĂ¹ há»£p chÆ¡i game, há»p trá»±c tuyáº¿n vĂ  giáº£i trĂ­."
        },
        {
            sku: "COOLER-CORSAIR-H100I",
            name: "Táº£n Nhiá»‡t NÆ°á»›c Corsair H100i RGB",
            category: "cooler",
            brand: "Corsair",
            img: "assets/images/products/COOLER-CORSAIR-H100I.jpg",
            originalPrice: 3290000,
            salePrice: 2490000,
            stock: 6,
            desc: "Bá»™ táº£n nhiá»‡t nÆ°á»›c AIO radiator 240mm, hai quáº¡t lĂ m mĂ¡t vĂ  Ä‘Ă¨n RGB. Kiá»ƒm tra kháº£ nÄƒng tÆ°Æ¡ng thĂ­ch socket CPU vĂ  khĂ´ng gian case trÆ°á»›c khi láº¯p."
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
            desc: "CPU AMD Ryzen 5 7600 kiáº¿n trĂºc Zen 4, 6 nhĂ¢n 12 luá»“ng, xung tá»‘i Ä‘a 5.1GHz vĂ  socket AM5. CĂ³ Ä‘á»“ há»a tĂ­ch há»£p cÆ¡ báº£n; phĂ¹ há»£p cáº¥u hĂ¬nh gaming vĂ  lĂ m viá»‡c."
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
            desc: "CPU Intel Core i7-14700KF tháº¿ há»‡ 14 gá»“m 20 nhĂ¢n, 28 luá»“ng vĂ  xung tá»‘i Ä‘a 5.6GHz. PhiĂªn báº£n KF khĂ´ng cĂ³ Ä‘á»“ há»a tĂ­ch há»£p, cáº§n GPU rá»i vĂ  táº£n nhiá»‡t phĂ¹ há»£p."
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
            desc: "Card Ä‘á»“ há»a GeForce RTX 4070 SUPER 12GB GDDR6X, há»— trá»£ Ray Tracing vĂ  DLSS 3. Lá»±a chá»n cho chÆ¡i game Ä‘á»™ phĂ¢n giáº£i cao vĂ  xá»­ lĂ½ Ä‘á»“ há»a."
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
            desc: "Card Ä‘á»“ há»a AMD Radeon RX 7800 XT vá»›i 16GB GDDR6, phĂ¹ há»£p chÆ¡i game 1440p vĂ  xá»­ lĂ½ ná»™i dung. Cáº§n kiá»ƒm tra cĂ´ng suáº¥t nguá»“n vĂ  kĂ­ch thÆ°á»›c card."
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
            desc: "Card ASUS Dual GeForce RTX 4060 Ti 8GB GDDR6 vá»›i thiáº¿t káº¿ hai quáº¡t, há»— trá»£ Ray Tracing vĂ  DLSS. PhĂ¹ há»£p mĂ¡y chÆ¡i game nhá» gá»n."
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
            desc: "Bá»™ nhá»› Kingston Fury Beast DDR5 tá»•ng dung lÆ°á»£ng 32GB (2x16GB), tá»‘c Ä‘á»™ 6000MT/s. Kiá»ƒm tra há»— trá»£ XMP/EXPO vĂ  khe RAM cá»§a mainboard."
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
            desc: "Kit Corsair Vengeance DDR5 32GB gá»“m hai thanh 16GB, tá»‘c Ä‘á»™ 6000MT/s, táº£n nhiá»‡t nhĂ´m. DĂ¹ng cho ná»n táº£ng tÆ°Æ¡ng thĂ­ch bá»™ nhá»› DDR5."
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
            desc: "SSD Samsung 990 EVO Plus M.2 dung lÆ°á»£ng 1TB, giao tiáº¿p NVMe, phĂ¹ há»£p nĂ¢ng cáº¥p há»‡ Ä‘iá»u hĂ nh, á»©ng dá»¥ng vĂ  thÆ° viá»‡n game."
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
            desc: "SSD hiá»‡u nÄƒng cao WD Black SN850X dung lÆ°á»£ng 2TB, chuáº©n M.2 NVMe PCIe 4.0, dĂ nh cho game vĂ  khá»‘i lÆ°á»£ng cĂ´ng viá»‡c cáº§n tá»‘c Ä‘á»™ truy xuáº¥t cao."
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
            desc: "Mainboard ATX chipset B650, socket AM5, há»— trá»£ CPU Ryzen 7000/8000/9000 tÆ°Æ¡ng thĂ­ch, RAM DDR5, Wi-Fi vĂ  nhiá»u khe M.2."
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
            desc: "Mainboard micro-ATX chipset B760, socket LGA1700 vĂ  bá»™ nhá»› DDR5. TĂ­ch há»£p Wi-Fi, nhiá»u cá»•ng káº¿t ná»‘i; xĂ¡c nháº­n CPU há»— trá»£ trÆ°á»›c khi láº¯p."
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
            desc: "Bá»™ nguá»“n Corsair RM750e cĂ´ng suáº¥t 750W, chá»©ng nháº­n 80 Plus Gold vĂ  thiáº¿t káº¿ modular. Chá»n nguá»“n theo tá»•ng cĂ´ng suáº¥t vĂ  Ä‘áº§u cáº¥p Ä‘iá»‡n cá»§a linh kiá»‡n."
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
            desc: "Táº£n nhiá»‡t khĂ­ hai thĂ¡p DeepCool AK620 vá»›i hai quáº¡t 120mm. Kiá»ƒm tra socket CPU vĂ  chiá»u cao táº£n nhiá»‡t tá»‘i Ä‘a mĂ  vá» case há»— trá»£."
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
            desc: "Vá» case NZXT H5 Flow tá»‘i Æ°u luá»“ng khĂ­, há»— trá»£ mainboard ATX, micro-ATX vĂ  mini-ITX. Kiá»ƒm tra chiá»u dĂ i GPU vĂ  radiator trÆ°á»›c khi chá»n linh kiá»‡n."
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
            desc: "Vá» case mid-tower Lian Li LANCOOL 216 cĂ³ máº·t lÆ°á»›i thĂ´ng thoĂ¡ng, quáº¡t lá»›n láº¯p sáºµn vĂ  khĂ´ng gian cho cáº¥u hĂ¬nh hiá»‡u nÄƒng cao."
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
        if (!product.img) product.img = "assets/images/products/" + product.sku + ".jpg";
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
            psu: "NGUá»’N", cooler: "Táº¢N NHIá»†T", case: "Vá» CASE", mouse: "CHUá»˜T",
            keyboard: "BĂ€N PHĂM", headset: "TAI NGHE", monitor: "MĂ€N HĂŒNH"
        })[category] || "LINH KIá»†N";
    }

    function createPlaceholder(product) {
        var sku = String(product.sku || product.code || "PRODUCT").trim();
        var name = String(product.name || "Sáº£n pháº©m");
        var category = categoryLabel(String(product.category || product.cat || "other").toLowerCase());
        var color = ["#f27a1a", "#2563eb", "#0f9f78", "#8b5cf6", "#d44936"][
            Array.from(sku).reduce(function (total, character) { return total + character.charCodeAt(0); }, 0) % 5
        ];
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480">' +
            '<rect width="720" height="480" rx="28" fill="#f2f5f9"/><rect x="22" y="22" width="676" height="436" rx="24" fill="#fff" stroke="#e0e6ef" stroke-width="3"/>' +
            '<rect x="48" y="44" width="8" height="24" rx="4" fill="' + color + '"/>' +
            '<text x="70" y="62" fill="#35445d" font-family="Arial,sans-serif" font-size="17" font-weight="800">TECHPARTSVN Â· ' + escapeXml(category) + '</text>' +
            '<rect x="260" y="112" width="200" height="142" rx="22" fill="#263247" stroke="' + color + '" stroke-width="9"/>' +
            '<path d="M296 150h128M296 180h128M296 210h84" stroke="#d7dee8" stroke-width="10" stroke-linecap="round"/>' +
            '<text x="360" y="302" text-anchor="middle" fill="' + color + '" font-family="Arial,sans-serif" font-size="14" font-weight="800">' + escapeXml(sku) + '</text>' +
            '<text x="360" y="352" text-anchor="middle" fill="#253149" font-family="Arial,sans-serif" font-size="20" font-weight="750">' + escapeXml(name.slice(0, 52)) + '</text>' +
            '<text x="360" y="414" text-anchor="middle" fill="#8a94a5" font-family="Arial,sans-serif" font-size="12" font-weight="700">HĂŒNH MINH Há»ŒA THEO DANH Má»¤C</text></svg>';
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
        if (!Array.isArray(products)) throw new TypeError("Danh sĂ¡ch sáº£n pháº©m khĂ´ng há»£p lá»‡.");
        var normalized = products.map(normalizeProduct);
        var skus = new Set();
        var images = new Set();
        var featuredCount = 0;
        normalized.forEach(function (product) {
            var sku = product.sku.toUpperCase();
            if (!sku || skus.has(sku)) throw new Error("Má»—i sáº£n pháº©m pháº£i cĂ³ mĂ£ sáº£n pháº©m duy nháº¥t.");
            skus.add(sku);
            if (product.featured && product.active !== false) featuredCount += 1;
            var image;
            try {
                image = new URL(product.img, window.location && window.location.href ? window.location.href : "http://localhost/").href;
            } catch (error) {
                throw new Error("ÄÆ°á»ng dáº«n hĂ¬nh áº£nh khĂ´ng há»£p lá»‡ cho " + product.sku + ".");
            }
            if (images.has(image)) throw new Error("Má»—i sáº£n pháº©m cáº§n má»™t hĂ¬nh áº£nh riĂªng. HĂ¬nh áº£nh Ä‘ang bá»‹ trĂ¹ng.");
            images.add(image);
        });
        if (featuredCount > 6) throw new Error("Chá»‰ Ä‘Æ°á»£c chá»n tá»‘i Ä‘a 6 sáº£n pháº©m ná»•i báº­t.");
        if (!window.TechPartsAPI) throw new Error("KhĂ´ng káº¿t ná»‘i Ä‘Æ°á»£c mĂ¡y chá»§ sáº£n pháº©m. HĂ£y cháº¡y npm start.");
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
            { id: "psu", label: "Nguá»“n" },
            { id: "cooler", label: "Táº£n nhiá»‡t" },
            { id: "case", label: "Vá» case" },
            { id: "mouse", label: "Chuá»™t" },
            { id: "keyboard", label: "BĂ n phĂ­m" },
            { id: "headset", label: "Tai nghe" },
            { id: "monitor", label: "MĂ n hĂ¬nh" },
            { id: "other", label: "KhĂ¡c" }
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


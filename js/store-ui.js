(function () {
    function normalize(value) {
        return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
    }

    function categoryFor(product) {
        var category = String(product.category || product.cat || "").toLowerCase();
        if (category === "cooling") return "cooler";
        if (category) return category;
        var name = String(product.name || "").toLowerCase();
        if (name.includes("ram")) return "ram";
        if (name.includes("ssd")) return "ssd";
        if (name.includes("rtx") || name.includes("vga")) return "vga";
        if (name.includes("keyboard") || name.includes("bàn phím")) return "keyboard";
        if (name.includes("mouse") || name.includes("chuột")) return "mouse";
        if (name.includes("headset") || name.includes("tai nghe")) return "headset";
        if (name.includes("monitor") || name.includes("màn hình")) return "monitor";
        return "cpu";
    }

    function orderProducts(products) {
        return products.slice().sort(function (a, b) {
            return Number(a.displayOrder || 0) - Number(b.displayOrder || 0) ||
                String(a.sku).localeCompare(String(b.sku));
        });
    }

    function addProductCard(grid, product, badgeLabel, soldQuantity) {
        var price = Number(product.salePrice || product.price || 0);
        var originalPrice = Number(product.originalPrice || product.price || price);
        var isCatalog = grid.id === "productGrid";
        var item = document.createElement("div");
        item.className = isCatalog ? "col-6 col-md-4 col-xl-3 item-box" : "col-6 col-md-4 col-xl-2 product-item";
        item.dataset.cat = categoryFor(product);
        item.dataset.brand = product.brand || "Khác";
        item.dataset.sku = product.sku || "";

        var card = document.createElement("article");
        card.className = "product-card p-3";
        var badgeText = badgeLabel || (product.featured ? "Nổi bật" : product.isNew ? "Mới" : "");
        if (badgeText) {
            var badge = document.createElement("span");
            badge.className = "home-product-badge";
            badge.textContent = badgeText;
            card.appendChild(badge);
        }

        var image = document.createElement("img");
        image.className = "product-img mb-2 rounded";
        image.src = product.img || window.ProductStore.placeholderFor(product);
        image.alt = product.name || "";
        image.loading = "lazy";
        image.onerror = function () {
            this.onerror = null;
            this.src = window.ProductStore.placeholderFor(product);
        };

        var name = document.createElement("h3");
        name.className = "h6 fw-bold m-0 product-card-name";
        name.textContent = product.name;
        var prices = document.createElement("div");
        prices.className = "mt-2";
        if (originalPrice > price) {
            var oldPrice = document.createElement("span");
            oldPrice.className = "old-price d-block";
            oldPrice.textContent = originalPrice.toLocaleString("vi-VN") + "đ";
            prices.appendChild(oldPrice);
        }
        var salePrice = document.createElement("span");
        salePrice.className = "new-price d-block";
        salePrice.textContent = price.toLocaleString("vi-VN") + "đ";
        prices.appendChild(salePrice);

        var rating = document.createElement("div");
        rating.className = "small text-secondary mt-2";
        rating.textContent = Number(product.rating) > 0
            ? "★ " + Number(product.rating).toFixed(1) + " · " + Number(product.reviewCount || 0) + " đánh giá"
            : "Chưa có đánh giá";

        var sold = Number(soldQuantity === undefined ? product.soldCount : soldQuantity);
        if (sold > 0) {
            var soldDetails = document.createElement("div");
            soldDetails.className = "small text-secondary mt-1";
            soldDetails.textContent = sold.toLocaleString("vi-VN") + " lượt mua";
            card.appendChild(soldDetails);
        }

        var stock = document.createElement("span");
        stock.className = "badge mt-2 " + (Number(product.stock) > 0 ? "text-bg-success" : "text-bg-secondary");
        stock.textContent = Number(product.stock) > 0 ? "Còn hàng · " + Number(product.stock) : "Hết hàng";
        var searchMeta = document.createElement("span");
        searchMeta.className = "visually-hidden";
        searchMeta.textContent = [product.sku, product.brand, product.category, product.desc].join(" ");
        var link = document.createElement("a");
        link.className = "btn btn-sm btn-outline-primary w-100 mt-3 fw-bold";
        link.href = "product-detail.html?sku=" + encodeURIComponent(product.sku || "");
        link.textContent = "Xem chi tiết";

        card.append(image, name, prices, rating, stock, searchMeta, link);
        item.appendChild(card);
        grid.appendChild(item);
    }

    function renderSection(id, products, emptyMessage, badgeLabel, soldCounts) {
        var target = document.getElementById(id);
        if (!target) return;
        target.replaceChildren();
        if (!products.length) {
            var emptyState = document.createElement("p");
            emptyState.className = "col-12 text-secondary mb-0";
            emptyState.textContent = emptyMessage;
            target.appendChild(emptyState);
            return;
        }
        products.forEach(function (product) {
            var quantity = soldCounts && soldCounts.get("sku:" + String(product.sku).toUpperCase());
            addProductCard(target, product, badgeLabel, quantity);
        });
    }

    function deliveredSales() {
        return new Map();
    }

    function salesFor(product, soldCounts) {
        var key = "sku:" + String(product.sku || "").toUpperCase();
        var fallbackKey = "name:" + normalize(product.name);
        return Math.max(Number(product.soldCount || 0), soldCounts.get(key) || soldCounts.get(fallbackKey) || 0);
    }

    function renderHomeSections(products) {
        var featured = orderProducts(products.filter(function (product) { return product.featured; })).slice(0, 6);
        var used = new Set(featured.map(function (product) { return product.sku; }));
        var soldCounts = deliveredSales();
        var bestSellers = products.map(function (product) {
            return { product: product, quantity: salesFor(product, soldCounts) };
        }).filter(function (entry) {
            return entry.quantity > 0 && !used.has(entry.product.sku);
        }).sort(function (a, b) {
            return b.quantity - a.quantity ||
                Number(b.product.rating || 0) - Number(a.product.rating || 0) ||
                Number(a.product.displayOrder || 0) - Number(b.product.displayOrder || 0);
        }).slice(0, 6);
        bestSellers.forEach(function (entry) { used.add(entry.product.sku); });

        var newProducts = orderProducts(products.filter(function (product) {
            return product.isNew && !used.has(product.sku);
        })).slice(0, 6);
        newProducts.forEach(function (product) { used.add(product.sku); });

        var promotions = products.filter(function (product) {
            return !used.has(product.sku) && Number(product.originalPrice) > Number(product.salePrice || product.price);
        }).sort(function (a, b) {
            var discountA = (Number(a.originalPrice) - Number(a.salePrice || a.price)) / Number(a.originalPrice);
            var discountB = (Number(b.originalPrice) - Number(b.salePrice || b.price)) / Number(b.originalPrice);
            return discountB - discountA || Number(a.displayOrder || 0) - Number(b.displayOrder || 0);
        }).slice(0, 6);

        renderSection("featuredProductsGrid", featured, "Admin chưa chọn sản phẩm nổi bật.", "Nổi bật");
        renderSection("bestSellerRow", bestSellers.map(function (entry) { return entry.product; }),
            "Chưa có đơn hàng đã giao để xác định sản phẩm bán chạy.", "Bán chạy", new Map(bestSellers.map(function (entry) {
                return ["sku:" + String(entry.product.sku).toUpperCase(), entry.quantity];
            })));
        renderSection("newProductsGrid", newProducts, "Chưa có sản phẩm được đánh dấu mới.", "Mới");
        renderSection("promotionProductsGrid", promotions, "Hiện chưa có sản phẩm khuyến mãi.", "Khuyến mãi");
    }

    function renderManagedProducts() {
        if (!window.ProductStore) return;
        var products = orderProducts(window.ProductStore.read().filter(function (product) {
            return product.active !== false;
        }));
        var catalogGrid = document.getElementById("productGrid");
        if (catalogGrid) {
            catalogGrid.replaceChildren();
            products.forEach(function (product) { addProductCard(catalogGrid, product); });
            if (typeof window.filterProducts === "function") window.filterProducts();
            window.dispatchEvent(new CustomEvent("techparts:catalog-rendered"));
        }
        renderHomeSections(products);
        updateDiscounts();
    }

    function priceValue(element) {
        return element ? Number(element.textContent.replace(/[^\d]/g, "")) : 0;
    }

    function updateDiscounts() {
        document.querySelectorAll(".product-card, .product-box").forEach(function (product) {
            var oldPrice = product.querySelector(".old-price");
            var currentPrice = product.querySelector(".new-price, .price-section h2");
            var oldValue = priceValue(oldPrice);
            var currentValue = priceValue(currentPrice);
            var badge = product.querySelector(".discount-badge");
            var percent = oldValue > 0 && currentValue >= 0 && currentValue < oldValue
                ? Math.round((oldValue - currentValue) / oldValue * 100)
                : 0;

            if (!percent) {
                if (oldPrice) oldPrice.hidden = true;
                if (badge) badge.remove();
                product.querySelectorAll(".sale, .price-section .badge").forEach(function (label) {
                    label.hidden = true;
                });
                return;
            }

            oldPrice.hidden = false;
            if (!badge) {
                badge = document.createElement("span");
                badge.className = "discount-badge";
                product.appendChild(badge);
            }
            badge.textContent = "-" + percent + "%";
        });
    }

    function initialize() {
        renderManagedProducts();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initialize);
    } else {
        initialize();
    }

    window.addEventListener("storage", function (event) {
        if (event.key !== "products" && event.key !== "orders") return;
        renderManagedProducts();
    });
    window.addEventListener("techparts:products-updated", renderManagedProducts);
})();

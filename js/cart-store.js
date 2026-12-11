(function () {
    var cartCache = [];
    var sessionUser = null;
    var sessionInitialized = false;
    var ready = loadCart();

    function loadCart() {
        return window.TechPartsAuth.getSession().then(function (user) {
            sessionUser = user;
            sessionInitialized = true;
            if (!user || user.role !== "user") {
                cartCache = [];
                return cartCache;
            }
            return window.TechPartsAPI.request("/api/cart").then(function (payload) {
                cartCache = Array.isArray(payload.items) ? payload.items : [];
                return cartCache;
            });
        });
    }

    function read() {
        return cartCache.map(function (item) { return Object.assign({}, item); });
    }

    function save(cart) {
        if (!sessionUser) return Promise.reject(new Error("Đăng nhập để cập nhật giỏ hàng."));
        var updated = cart.map(function (item) {
            return Object.assign({}, item, { updatedAt: new Date().toISOString() });
        });
        return window.TechPartsAPI.request("/api/cart", {
            method: "PUT",
            body: { items: updated }
        }).then(function (payload) {
            cartCache = payload.items;
            return read();
        });
    }

    function syncManagedProduct() {
        var productBox = document.querySelector(".product-box");
        if (!productBox) return null;
        var heading = productBox.querySelector("h1, h2");
        if (!heading) return null;

        var headingName = heading.textContent.trim().toLowerCase();
        if (!headingName && !productBox.dataset.sku) return null;
        var products = JSON.parse(localStorage.getItem("products") || "null");
        if (!Array.isArray(products) || !products.length) {
            products = JSON.parse(localStorage.getItem("adminProducts") || "[]");
        }
        if (!Array.isArray(products)) return null;
        var product = productBox.dataset.sku && products.find(function (item) {
            return String(item.sku || item.code || "").toUpperCase() === productBox.dataset.sku.toUpperCase();
        });
        if (!product) product = products.find(function (item) {
            var storedName = String(item.name || "").toLowerCase();
            return storedName && (headingName.includes(storedName) || storedName.includes(headingName));
        });
        if (!product) {
            if (productBox.dataset.sku) {
                productBox.hidden = true;
                var unavailableNotice = productBox.parentNode.querySelector(".product-unavailable");
                if (!unavailableNotice) {
                    unavailableNotice = document.createElement("p");
                    unavailableNotice.className = "alert alert-warning product-unavailable";
                    unavailableNotice.textContent = "Sản phẩm không còn được bán.";
                    productBox.parentNode.insertBefore(unavailableNotice, productBox);
                }
            }
            return null;
        }
        productBox.hidden = false;
        var oldNotice = productBox.parentNode.querySelector(".product-unavailable");
        if (oldNotice) oldNotice.remove();
        heading.textContent = product.name;
        var description = productBox.querySelector("h1 + p, h2 + p");
        if (description && product.desc) description.textContent = product.desc;

        productBox.querySelectorAll(".border p").forEach(function (line) {
            var label = line.querySelector("strong");
            if (!label) return;
            var labelText = label.textContent.trim().toLowerCase();
            var value = "";
            if (labelText.indexOf("mã sản phẩm") === 0) value = product.sku || "";
            else if (labelText.indexOf("thương hiệu") === 0) value = product.brand || "Chưa cập nhật";
            else if (labelText.indexOf("tình trạng") === 0) {
                value = product.active === false
                    ? "Ngừng kinh doanh"
                    : Number(product.stock) > 0
                    ? "Còn hàng · " + Number(product.stock) + " sản phẩm"
                    : "Tạm hết hàng";
            }
            if (!value) return;
            var valueElement = line.querySelector("span");
            if (valueElement) {
                valueElement.textContent = value;
            } else {
                line.textContent = "";
                line.appendChild(label);
                line.appendChild(document.createTextNode(" " + value));
            }
        });

        var salePrice = Number(product.salePrice || product.price || 0);
        var originalPrice = Number(product.originalPrice || product.price || salePrice);
        var currentPrice = productBox.querySelector(".new-price, .price-section h2");
        var oldPrice = productBox.querySelector(".old-price");
        if (currentPrice) currentPrice.textContent = salePrice.toLocaleString("vi-VN") + "đ";
        if (originalPrice > salePrice) {
            if (!oldPrice) {
                oldPrice = document.createElement("span");
                oldPrice.className = "old-price";
                if (currentPrice) currentPrice.parentNode.insertBefore(oldPrice, currentPrice);
            }
            oldPrice.textContent = originalPrice.toLocaleString("vi-VN") + "đ";
            oldPrice.hidden = false;
        } else if (oldPrice) {
            oldPrice.hidden = true;
        }
        var saleBadge = productBox.querySelector(".sale");
        if (saleBadge) {
            var discount = originalPrice > salePrice && originalPrice > 0
                ? Math.round((originalPrice - salePrice) / originalPrice * 100)
                : 0;
            saleBadge.textContent = discount ? "-" + discount + "%" : "";
            saleBadge.hidden = !discount;
        }

        var image = productBox.querySelector(".product-img");
        if (image && product.img && !product.img.includes("placeholder.com")) image.src = product.img;
        var stockStatus = productBox.querySelector("#productStock, .product-stock-status");
        if (!stockStatus) {
            stockStatus = document.createElement("p");
            stockStatus.className = "product-stock-status small text-secondary";
            if (currentPrice && currentPrice.parentNode) currentPrice.parentNode.appendChild(stockStatus);
            else productBox.appendChild(stockStatus);
        }
        stockStatus.textContent = product.active === false
            ? "Ngừng kinh doanh"
            : Number(product.stock) > 0
            ? "Còn hàng · " + Number(product.stock) + " sản phẩm"
            : "Tạm hết hàng";
        var unavailable = Number(product.stock) <= 0 || product.active === false;
        productBox.querySelectorAll("button").forEach(function (button) {
            if (/thêm|mua/i.test(button.textContent)) button.disabled = unavailable;
        });
        return product;
    }

    var managedProduct = syncManagedProduct();

    window.StoreCart = {
        ready: ready,
        key: function () { return sessionUser ? "server_cart" : "cart_guest"; },
        read: read,
        save: save,
        add: function (product) {
            return ready.then(function () {
                if (!sessionUser) {
                    var authError = new Error("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.");
                    authError.status = 401;
                    throw authError;
                }
                if (sessionUser.role !== "user") {
                    var roleError = new Error("Vui lòng đăng nhập bằng tài khoản khách hàng để sử dụng giỏ hàng.");
                    roleError.status = 403;
                    throw roleError;
                }
                var cart = read();
                var existing = cart.find(function (item) { return item.sku === product.sku; });
                if (existing) existing.quantity = Number(existing.quantity || 0) + 1;
                else cart.push(Object.assign({}, product, { quantity: 1 }));
                return save(cart);
            });
        }
    };

    window.addToCart = function (name, price, img) {
        var oldPriceElement = document.querySelector(".product-box .old-price");
        var managed = managedProduct;
        if (managed && (Number(managed.stock) <= 0 || managed.active === false)) {
            alert("Sản phẩm hiện đã hết hàng.");
            return;
        }
        var actualPrice = managed ? Number(managed.salePrice || managed.price || price) : Number(price);
        var originalPrice = managed
            ? Number(managed.originalPrice || managed.price || actualPrice)
            : oldPriceElement
            ? Number(oldPriceElement.textContent.replace(/[^\d]/g, ""))
            : Number(price);
        return window.StoreCart.add({
            name: managed ? managed.name : name,
            sku: managed ? managed.sku : "",
            category: managed ? managed.category : "other",
            price: actualPrice,
            originalPrice: originalPrice,
            img: managed && managed.img && !managed.img.includes("placeholder.com") ? managed.img : img
        }).then(function () {
            var productName = document.getElementById("modalProdName");
            if (productName) productName.textContent = managed ? managed.name : name;
            var modal = document.getElementById("cartModal");
            if (modal) modal.style.display = "flex";
            return true;
        }).catch(function (error) {
            if (error.status === 401) {
                var next = window.location.pathname.replace(/^\//, "") + window.location.search;
                window.location.replace("login.html?next=" + encodeURIComponent(next) + "&authRequired=1");
                return false;
            }
            console.error("Could not save product to cart:", error);
            window.alert(error.message || "Không thể cập nhật giỏ hàng.");
            return false;
        });
    };

    window.buyNow = function (name, price, img) {
        return window.addToCart(name, price, img).then(function (saved) {
            if (saved) window.location.href = "cart.html";
        });
    };

    window.addEventListener("techparts:clear-private-view", function () {
        sessionUser = null;
        cartCache = [];
    });
    window.addEventListener("techparts:auth-changed", function (event) {
        var nextUser = event.detail;
        if (!sessionInitialized || (sessionUser && nextUser && sessionUser.id === nextUser.id)) return;
        sessionUser = nextUser;
        cartCache = [];
        if (!nextUser || nextUser.role !== "user") return;
        window.TechPartsAPI.request("/api/cart").then(function (payload) {
            if (sessionUser && sessionUser.id === nextUser.id) cartCache = payload.items;
        }).catch(function (error) {
            console.error("Could not reload the account cart:", error);
        });
    });
    window.addEventListener("storage", function (event) {
        if (event.key === "products") managedProduct = syncManagedProduct();
    });
    window.addEventListener("techparts:products-updated", function () {
        managedProduct = syncManagedProduct();
    });

    read();
})();

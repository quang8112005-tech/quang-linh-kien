(function () {
    var path = window.location.pathname.toLowerCase();
    if (path.indexOf("admin") !== -1 || document.body.classList.contains("admin-page")) return;

    var header = document.querySelector(".store-site-header");
    var legacyHeader = document.querySelector(".navbar");
    if (!header && legacyHeader) {
        header = document.createElement("header");
        legacyHeader.replaceWith(header);
    } else if (!header) {
        header = document.createElement("header");
        document.body.insertBefore(header, document.body.firstChild);
    }

    header.className = "store-site-header";
    header.innerHTML = `
        <div class="store-header-main">
            <a class="store-logo" href="index.html" aria-label="TechPartsVN - Trang chủ">
                <span aria-hidden="true">TP</span><strong>TechPartsVN</strong>
            </a>
            <form class="store-search" id="storeSearchForm" role="search" autocomplete="off">
                <label class="visually-hidden" for="storeSearchInput">Tìm kiếm sản phẩm</label>
                <div class="store-search-field">
                    <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
                    <input id="storeSearchInput" name="q" type="search" placeholder="Tìm kiếm CPU, VGA, RAM, SSD..." aria-label="Tìm kiếm sản phẩm" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="storeSearchSuggestions">
                    <button class="store-search-clear" type="button" aria-label="Xóa nội dung tìm kiếm" hidden>×</button>
                </div>
                <button class="store-search-submit" type="submit" aria-label="Tìm kiếm">
                    <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
                    <span>Tìm kiếm</span>
                </button>
                <div class="store-search-suggestions" id="storeSearchSuggestions" role="listbox" aria-label="Gợi ý sản phẩm" hidden></div>
            </form>
            <div class="store-header-actions">
                <div id="authSection" class="store-account-actions" aria-label="Tài khoản"></div>
                <a class="store-header-link store-favorite" href="products-all.html?favorites=1" aria-label="Danh sách yêu thích">
                    <span aria-hidden="true">♡</span><span class="store-action-label">Yêu thích</span>
                </a>
                <a class="store-header-link store-cart" href="cart.html" hidden><span aria-hidden="true">🛒</span><span>Giỏ hàng</span></a>
                <a class="store-header-link store-orders" href="orders.html" hidden><span aria-hidden="true">▤</span><span class="store-action-label">Đơn hàng</span></a>
            </div>
        </div>
        <nav class="store-category-nav" aria-label="Điều hướng cửa hàng">
            <a href="index.html">Trang chủ</a>
            <a href="products-all.html">Danh mục sản phẩm</a>
            <a href="products-all.html?category=cpu">CPU</a>
            <a href="products-all.html?category=vga">Card đồ họa</a>
            <a href="products-all.html?category=ram">RAM</a>
            <a href="products-all.html?category=ssd">Ổ cứng</a>
            <a href="products-all.html?category=mainboard">Mainboard</a>
            <a href="products-all.html?category=accessories">Phụ kiện</a>
            <a href="index.html#promotions-section">Khuyến mãi</a>
        </nav>`;

    function loadApiClient() {
        if (window.TechPartsAPI && window.TechPartsAuth) return Promise.resolve();
        return new Promise(function (resolve, reject) {
            var script = document.createElement("script");
            script.src = "js/api-client.js";
            script.onload = resolve;
            script.onerror = function () { reject(new Error("Could not load the authentication client.")); };
            document.head.appendChild(script);
        });
    }

    var accountRenderVersion = 0;
    var cartLink = header.querySelector(".store-cart");
    var ordersLink = header.querySelector(".store-orders");

    function renderGuestActions() {
        var accountSlot = header.querySelector("#authSection");
        accountSlot.replaceChildren();
        cartLink.hidden = true;
        ordersLink.hidden = true;

        var loginLink = document.createElement("a");
        loginLink.className = "store-account-link";
        loginLink.href = "login.html";
        loginLink.textContent = "Đăng nhập";
        var registerLink = document.createElement("a");
        registerLink.className = "store-account-link store-register-link";
        registerLink.href = "register.html";
        registerLink.textContent = "Đăng ký";
        accountSlot.append(loginLink, registerLink);
    }

    function renderAccount() {
        var renderVersion = ++accountRenderVersion;
        var accountSlot = header.querySelector("#authSection");
        renderGuestActions();

        loadApiClient().then(function () {
            return window.TechPartsAuth.getSession();
        }).then(function (user) {
            if (renderVersion !== accountRenderVersion) return;
            accountSlot.replaceChildren();
            var accountLink = document.createElement("a");
            accountLink.className = "store-account-link";
            accountLink.href = user ? (user.role === "admin" ? "admin.html" : "profile.html") : "login.html";
            accountLink.textContent = user
                ? "👤 " + user.name
                : "Đăng nhập";
            accountSlot.appendChild(accountLink);
            if (!user) {
                var registerLink = document.createElement("a");
                registerLink.className = "store-account-link store-register-link";
                registerLink.href = "register.html";
                registerLink.textContent = "Đăng ký";
                accountSlot.appendChild(registerLink);
                return;
            }
            if (user.role === "user") {
                cartLink.hidden = false;
                ordersLink.hidden = false;
            }
            var logoutButton = document.createElement("button");
            logoutButton.type = "button";
            logoutButton.className = "store-logout-button";
            logoutButton.textContent = "Đăng xuất";
            logoutButton.addEventListener("click", async function () {
                try {
                    await window.TechPartsAuth.logout();
                    window.location.replace("index.html");
                } catch (error) {
                    console.error("Could not sign out:", error);
                    window.alert("Không thể kết thúc phiên. Vui lòng thử lại.");
                }
            });
            accountSlot.appendChild(logoutButton);
        }).catch(function (error) {
            if (renderVersion !== accountRenderVersion) return;
            console.error("Could not verify the account session:", error);
            renderGuestActions();
        });
    }

    function normalized(value) {
        return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
    }

    function categoryTerms(category) {
        return ({
            cpu: "CPU bộ xử lý processor",
            vga: "GPU VGA card đồ họa card màn hình",
            ram: "RAM bộ nhớ memory",
            ssd: "SSD ổ cứng storage",
            mainboard: "mainboard motherboard bo mạch chủ",
            psu: "PSU nguồn power supply",
            cooler: "cooler tản nhiệt",
            case: "case vỏ máy vỏ case",
            keyboard: "keyboard bàn phím phụ kiện",
            mouse: "mouse chuột phụ kiện",
            headset: "headset tai nghe phụ kiện",
            monitor: "monitor màn hình"
        })[String(category || "").toLowerCase()] || "";
    }

    function closeSuggestions(input, suggestions) {
        suggestions.hidden = true;
        input.setAttribute("aria-expanded", "false");
    }

    function initializeSearch() {
        var form = header.querySelector("#storeSearchForm");
        var input = header.querySelector("#storeSearchInput");
        var clearButton = header.querySelector(".store-search-clear");
        var suggestions = header.querySelector("#storeSearchSuggestions");
        var catalogUnavailable = false;
        var query = new URLSearchParams(window.location.search).get("q");
        if (query) input.value = query;

        function renderSuggestions() {
            var searchTerms = input.value.trim().split(/\s+/).map(normalized).filter(Boolean);
            var keyword = searchTerms.join("");
            clearButton.hidden = !input.value;
            suggestions.replaceChildren();
            if (!searchTerms.length) {
                closeSuggestions(input, suggestions);
                return;
            }

            var products = window.ProductStore ? window.ProductStore.read().filter(function (product) {
                return product.active !== false;
            }) : [];
            var matches = products.map(function (product) {
                var haystack = normalized([
                    product.name, product.brand, product.sku, categoryTerms(product.category), product.desc
                ].join(" "));
                var match = searchTerms.every(function (term) { return haystack.includes(term); });
                return { product: product, score: normalized(product.name).includes(keyword) ? 0 : 1, match: match };
            }).filter(function (entry) {
                return entry.match;
            }).sort(function (a, b) {
                return a.score - b.score || String(a.product.name).localeCompare(String(b.product.name));
            }).slice(0, 5);

            if (!matches.length) {
                var empty = document.createElement("p");
                empty.className = "store-search-empty";
                empty.textContent = catalogUnavailable ? "Không thể tải gợi ý sản phẩm." : "Không tìm thấy sản phẩm phù hợp.";
                suggestions.appendChild(empty);
            } else {
                matches.forEach(function (entry) {
                    var product = entry.product;
                    var result = document.createElement("a");
                    result.className = "store-search-result";
                    result.setAttribute("role", "option");
                    result.href = "product-detail.html?sku=" + encodeURIComponent(product.sku);

                    var image = document.createElement("img");
                    image.src = product.img || window.ProductStore.placeholderFor(product);
                    image.alt = "";
                    image.loading = "lazy";
                    image.onerror = function () {
                        this.onerror = null;
                        this.src = window.ProductStore.placeholderFor(product);
                    };
                    var details = document.createElement("span");
                    details.className = "store-search-result-details";
                    var name = document.createElement("strong");
                    name.textContent = product.name;
                    var price = document.createElement("span");
                    price.textContent = Number(product.salePrice || product.price || 0).toLocaleString("vi-VN") + "đ";
                    details.append(name, price);
                    result.append(image, details);
                    suggestions.appendChild(result);
                });
            }
            suggestions.hidden = false;
            input.setAttribute("aria-expanded", "true");
        }

        form.addEventListener("submit", function (event) {
            event.preventDefault();
            window.location.href = "products-all.html?q=" + encodeURIComponent(input.value.trim());
        });
        input.addEventListener("input", renderSuggestions);
        input.addEventListener("focus", renderSuggestions);
        input.addEventListener("keydown", function (event) {
            if (event.key === "Escape") closeSuggestions(input, suggestions);
        });
        clearButton.addEventListener("click", function () {
            input.value = "";
            renderSuggestions();
            input.focus();
        });
        document.addEventListener("click", function (event) {
            if (!form.contains(event.target)) closeSuggestions(input, suggestions);
        });
        window.addEventListener("storage", function (event) {
            if (event.key === "products") renderSuggestions();
        });
        window.addEventListener("techparts:products-updated", renderSuggestions);
    }

    function loadSearchCatalog() {
        if (window.ProductStore) {
            initializeSearch();
            return;
        }
        var script = document.createElement("script");
        script.src = "js/product-store.js";
        script.onload = initializeSearch;
        script.onerror = function () {
            var input = header.querySelector("#storeSearchInput");
            var suggestions = header.querySelector("#storeSearchSuggestions");
            input.addEventListener("input", function () {
                if (!input.value.trim()) return;
                suggestions.replaceChildren();
                var message = document.createElement("p");
                message.className = "store-search-empty";
                message.textContent = "Không thể tải gợi ý sản phẩm.";
                suggestions.appendChild(message);
                suggestions.hidden = false;
                input.setAttribute("aria-expanded", "true");
            });
        };
        document.body.appendChild(script);
    }

    renderAccount();
    window.addEventListener("techparts:auth-changed", renderAccount);
    loadSearchCatalog();

    if (!document.querySelector(".store-site-footer") && !document.querySelector("footer")) {
        var footer = document.createElement("footer");
        footer.className = "store-site-footer";
        footer.innerHTML = '<div class="container py-4"><div class="d-flex flex-wrap justify-content-between gap-3"><strong>TechPartsVN</strong><nav class="d-flex flex-wrap gap-3"><a href="support.html">Tư vấn</a><a href="track-order.html">Tra cứu đơn</a><a href="returns.html">Đổi trả</a><a href="policies.html">Chính sách</a><a href="products-all.html">Sản phẩm</a></nav></div><p class="small mt-3 mb-0">Giỏ hàng và đơn hàng được lưu theo tài khoản trên máy chủ. Chat hiện vẫn lưu cục bộ trên trình duyệt.</p></div>';
        document.body.appendChild(footer);
    }

    if (!document.getElementById("storeChatRoot")) {
        var chatRoot = document.createElement("div");
        chatRoot.id = "storeChatRoot";
        chatRoot.innerHTML = `
            <button type="button" class="store-chat-launcher" id="storeChatLauncher" aria-expanded="false" aria-controls="storeChatPanel">
                <span aria-hidden="true">✉</span> Chat với cửa hàng
            </button>
            <section class="store-chat-panel" id="storeChatPanel" aria-label="Chat với cửa hàng" hidden>
                <header class="store-chat-header">
                    <div><strong>TechPartsVN</strong><span class="store-chat-offline"><i></i> Cửa hàng hiện chưa trực tuyến</span></div>
                    <button type="button" id="storeChatClose" aria-label="Đóng khung chat">×</button>
                </header>
                <div class="store-chat-local-note">Tin nhắn chỉ lưu trong trình duyệt này, chưa được gửi đến nhân viên hoặc đồng bộ sang thiết bị khác.</div>
                <div class="store-chat-messages" id="storeChatMessages" role="log" aria-live="polite"></div>
                <div class="store-chat-prompts" aria-label="Câu hỏi thường gặp">
                    <button type="button" data-chat-kind="build" data-chat-prompt="Tôi muốn tư vấn cấu hình PC.">Tôi muốn tư vấn cấu hình PC.</button>
                    <button type="button" data-chat-kind="stock" data-chat-prompt="Sản phẩm này còn hàng không?">Sản phẩm này còn hàng không?</button>
                    <button type="button" data-chat-kind="warranty" data-chat-prompt="Chính sách bảo hành như thế nào?">Chính sách bảo hành như thế nào?</button>
                    <button type="button" data-chat-kind="delivery" data-chat-prompt="Thời gian giao hàng bao lâu?">Thời gian giao hàng bao lâu?</button>
                    <button type="button" data-chat-kind="returns" data-chat-prompt="Tôi muốn đổi trả sản phẩm.">Tôi muốn đổi trả sản phẩm.</button>
                    <button type="button" data-chat-kind="price" data-chat-prompt="Tôi muốn hỏi về giá sản phẩm.">Tôi muốn hỏi về giá sản phẩm.</button>
                </div>
                <form id="storeChatForm" class="store-chat-form">
                    <label for="storeChatSku">Mã sản phẩm (không bắt buộc)</label>
                    <input id="storeChatSku" maxlength="80" placeholder="Ví dụ: GPU-RTX4060-8G">
                    <div class="store-chat-compose">
                        <textarea id="storeChatText" rows="2" maxlength="2000" placeholder="Nhập tin nhắn..."></textarea>
                        <button type="submit" aria-label="Gửi tin nhắn">Gửi</button>
                    </div>
                </form>
            </section>`;
        document.body.appendChild(chatRoot);

        var chatStoreScript = document.createElement("script");
        chatStoreScript.src = "js/chat-store.js";
        chatStoreScript.onload = function () {
            var chatUiScript = document.createElement("script");
            chatUiScript.src = "js/store-chat.js";
            document.body.appendChild(chatUiScript);
        };
        document.body.appendChild(chatStoreScript);
    }
})();

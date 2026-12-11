(function () {
    var container = document.getElementById("checkoutContent");
    var selectedItems = [];
    var cartItems = [];
    var currentUser = null;
    var promoCode = "";
    var promoDiscount = 0;
    var shippingFees = { standard: 30000, express: 50000, pickup: 0 };
    var confirmingOrder = false;

    function showNotice(title, message, icon) {
        if (window.Swal) return window.Swal.fire(title, message, icon || "info");
        window.alert(message);
        return Promise.resolve();
    }

    function normalizeSelection(requested) {
        if (!Array.isArray(requested)) return cartItems.slice();
        if (!requested.length) return [];
        var selected = [];
        var seen = new Set();
        for (var entry of requested) {
            var stored = entry && cartItems.find(function (item) { return item.sku === entry.sku; });
            var quantity = Number(entry && entry.quantity);
            if (!stored || !Number.isSafeInteger(quantity) || quantity < 1 ||
                quantity > Number(stored.quantity) || seen.has(stored.sku)) return null;
            seen.add(stored.sku);
            selected.push(Object.assign({}, stored, { quantity: quantity }));
        }
        return selected;
    }

    function createRequestKey() {
        var bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        bytes[6] = (bytes[6] & 15) | 64;
        bytes[8] = (bytes[8] & 63) | 128;
        var hex = Array.prototype.map.call(bytes, function (byte) {
            return byte.toString(16).padStart(2, "0");
        }).join("");
        return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) +
            "-" + hex.slice(16, 20) + "-" + hex.slice(20);
    }

    function renderSummary() {
        var target = document.getElementById("orderSummary");
        target.replaceChildren();
        var subtotal = 0;
        var originalTotal = 0;
        var unavailableItems = [];
        selectedItems.forEach(function (item) {
            var lineTotal = Number(item.price) * item.quantity;
            subtotal += lineTotal;
            originalTotal += Math.max(Number(item.price), Number(item.originalPrice) || Number(item.price)) * item.quantity;
            var row = document.createElement("div");
            row.className = "checkout-product-row d-flex align-items-center gap-3 border rounded-3 p-2 mb-2";
            var image = document.createElement("img");
            image.className = "checkout-product-image";
            image.alt = item.name || "Sản phẩm";
            var imageSource = item.img || item.image || "";
            if (imageSource) image.src = imageSource;
            else image.hidden = true;
            image.addEventListener("error", function () { image.hidden = true; });
            var details = document.createElement("div");
            details.className = "checkout-product-details flex-grow-1";
            var name = document.createElement("div");
            name.className = "fw-semibold";
            name.textContent = item.name || item.sku;
            var quantity = document.createElement("div");
            quantity.className = "small text-secondary";
            quantity.textContent = "Số lượng: " + item.quantity;
            var unitPrice = document.createElement("div");
            unitPrice.className = "small text-secondary";
            unitPrice.textContent = "Đơn giá: " + Number(item.price).toLocaleString("vi-VN") + "đ";
            details.append(name, quantity, unitPrice);
            var amount = document.createElement("strong");
            amount.className = "text-nowrap";
            amount.textContent = lineTotal.toLocaleString("vi-VN") + "đ";
            row.append(image, details, amount);
            target.appendChild(row);
            if (!Number.isSafeInteger(Number(item.stock)) || Number(item.stock) < item.quantity) {
                unavailableItems.push(item.name || item.sku);
            }
        });
        if (!selectedItems.length) {
            target.textContent = "Không có sản phẩm đã chọn. Hãy quay lại giỏ hàng.";
        }
        var inventoryNotice = document.getElementById("checkoutInventoryNotice");
        inventoryNotice.textContent = unavailableItems.length
            ? "Không đủ tồn kho cho: " + unavailableItems.join(", ") + ". Hãy quay lại giỏ hàng để điều chỉnh số lượng."
            : "";
        inventoryNotice.hidden = unavailableItems.length === 0;

        var shipping = selectedItems.length ? shippingFees[document.getElementById("shippingMethod").value] : 0;
        var discount = Math.round(subtotal * promoDiscount / 100);
        var total = Math.max(0, subtotal + shipping - discount);
        var savings = Math.max(0, originalTotal - subtotal) + discount;
        document.getElementById("subTotalShow").textContent = subtotal.toLocaleString("vi-VN") + "đ";
        document.getElementById("shippingFeeShow").textContent = shipping.toLocaleString("vi-VN") + "đ";
        document.getElementById("finalTotal").textContent = total.toLocaleString("vi-VN") + "đ";
        document.getElementById("promoSummary").hidden = !discount;
        document.getElementById("promoAmount").textContent = "-" + discount.toLocaleString("vi-VN") + "đ";
        document.getElementById("promoLabel").textContent = "Mã giảm giá " + promoCode + ":";
        document.getElementById("savingsSummary").hidden = !savings;
        document.getElementById("checkoutSavings").textContent = savings.toLocaleString("vi-VN") + "đ";
        document.getElementById("confirmOrderButton").disabled = !selectedItems.length || unavailableItems.length > 0;
    }

    async function renderAddresses() {
        var payload = await window.TechPartsAPI.request("/api/addresses");
        var select = document.getElementById("savedAddressSelect");
        select.replaceChildren();
        var placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Chọn địa chỉ đã lưu";
        select.appendChild(placeholder);
        payload.addresses.forEach(function (address) {
            var option = document.createElement("option");
            option.value = address.id;
            option.textContent = address.value;
            select.appendChild(option);
        });
        select.hidden = payload.addresses.length === 0;
        select.onchange = function () {
            var address = payload.addresses.find(function (entry) { return entry.id === select.value; });
            if (address) document.getElementById("shipAddress").value = address.value;
        };
    }

    async function saveAddress() {
        var address = document.getElementById("shipAddress").value.trim();
        try {
            await window.TechPartsAPI.request("/api/addresses", { method: "POST", body: { address: address } });
            await renderAddresses();
            await showNotice("Đã lưu", "Địa chỉ đã được lưu vào tài khoản.", "success");
        } catch (error) {
            await showNotice("Không thể lưu địa chỉ", error.message, "error");
        }
    }

    async function initialize() {
        try {
            currentUser = await window.TechPartsAuth.getSession(true);
            if (!currentUser || currentUser.role !== "user") {
                window.location.replace("login.html?next=checkout.html&checkoutRequired=1");
                return;
            }
            await window.StoreCart.ready;
            cartItems = window.StoreCart.read();
            var requested = JSON.parse(sessionStorage.getItem("toCheckout") || "null");
            selectedItems = normalizeSelection(requested);
            if (selectedItems === null) {
                await showNotice("Giỏ hàng đã thay đổi", "Một hoặc nhiều sản phẩm đã thay đổi hoặc không còn trong giỏ hàng. Vui lòng kiểm tra lại.", "warning");
                window.location.replace("cart.html");
                return;
            }
            if (!selectedItems.length) {
                await showNotice("Chưa chọn sản phẩm", "Hãy chọn sản phẩm trong giỏ hàng trước khi thanh toán.", "warning");
                window.location.replace("cart.html");
                return;
            }
            if (!sessionStorage.getItem("pendingOrderIdempotencyKey")) {
                sessionStorage.setItem("pendingOrderIdempotencyKey", createRequestKey());
            }
            promoCode = sessionStorage.getItem("checkoutPromoCode") || "";
            promoDiscount = promoCode === "GIAM10" && sessionStorage.getItem("checkoutPromoDiscount") === "10" ? 10 : 0;
            document.getElementById("shipName").value = currentUser.name || "";
            document.getElementById("shipPhone").value = currentUser.phone || "";
            document.getElementById("shippingMethod").addEventListener("change", renderSummary);
            var oldSaveButton = document.getElementById("saveAddressButton");
            var saveButton = oldSaveButton.cloneNode(true);
            oldSaveButton.replaceWith(saveButton);
            saveButton.addEventListener("click", saveAddress);
            document.getElementById("backToCartButton").addEventListener("click", function () {
                sessionStorage.removeItem("pendingOrderIdempotencyKey");
            });
            await renderAddresses();
            renderSummary();
            container.hidden = false;
        } catch (error) {
            console.error("Could not initialize checkout:", error);
            await showNotice("Không thể tải thanh toán", error.message || "Vui lòng thử lại.", "error");
            window.location.replace("cart.html");
        }
    }

    window.confirmOrder = async function () {
        if (confirmingOrder) return;
        if (!currentUser || currentUser.role !== "user") {
            window.location.replace("login.html?next=checkout.html&checkoutRequired=1");
            return;
        }
        var recipientName = document.getElementById("shipName").value.trim();
        var phone = document.getElementById("shipPhone").value.replace(/\s/g, "");
        var address = document.getElementById("shipAddress").value.trim();
        if (recipientName.length < 2 || !/^0\d{9}$/.test(phone) || address.length < 5 || !selectedItems.length) {
            await showNotice("Thông tin chưa hợp lệ", "Nhập tên người nhận, số điện thoại 10 số, địa chỉ và chọn sản phẩm.", "warning");
            return;
        }
        if (selectedItems.some(function (item) {
            return !Number.isSafeInteger(Number(item.stock)) || Number(item.stock) < item.quantity;
        })) {
            await showNotice("Tồn kho thay đổi", "Không đủ tồn kho cho số lượng đã chọn. Hãy quay lại giỏ hàng để kiểm tra.", "warning");
            return;
        }
        confirmingOrder = true;
        var button = document.getElementById("confirmOrderButton");
        var paymentMethod = document.getElementById("paymentMethod").value;
        var confirmationText = "Bạn có chắc chắn muốn đặt hàng và thanh toán đơn hàng này không?";
        confirmationText += paymentMethod === "COD"
            ? " Với COD, bạn thanh toán khi nhận hàng; đơn hàng chưa được ghi nhận là đã thanh toán."
            : " Chuyển khoản chỉ được ghi nhận sau khi cửa hàng đối soát.";
        if (!window.Swal) {
            confirmingOrder = false;
            await showNotice("Không thể xác nhận đơn hàng", "Hộp thoại xác nhận chưa tải được. Vui lòng tải lại trang.", "error");
            return;
        }
        var confirmation = await window.Swal.fire({
            title: "Xác nhận đơn hàng",
            text: confirmationText,
            icon: "question",
            showCancelButton: true,
            cancelButtonText: "Quay lại kiểm tra",
            confirmButtonText: paymentMethod === "COD" ? "Xác nhận đặt hàng" : "Xác nhận thanh toán",
            confirmButtonColor: "#ff6b00",
            cancelButtonColor: "#1e293b",
            reverseButtons: true
        });
        if (!confirmation.isConfirmed) {
            confirmingOrder = false;
            return;
        }
        button.disabled = true;
        try {
            var idempotencyKey = sessionStorage.getItem("pendingOrderIdempotencyKey");
            if (!idempotencyKey) {
                idempotencyKey = createRequestKey();
                sessionStorage.setItem("pendingOrderIdempotencyKey", idempotencyKey);
            }
            var result = await window.TechPartsAPI.request("/api/orders", {
                method: "POST",
                body: {
                    idempotencyKey: idempotencyKey,
                    items: selectedItems.map(function (item) { return { sku: item.sku, quantity: item.quantity }; }),
                    recipientName: recipientName,
                    phone: phone,
                    address: address,
                    shippingMethod: document.getElementById("shippingMethod").value,
                    paymentMethod: document.getElementById("paymentMethod").value,
                    promoCode: promoCode,
                    promoDiscount: promoDiscount
                }
            });
            sessionStorage.removeItem("toCheckout");
            sessionStorage.removeItem("checkoutPromoDiscount");
            sessionStorage.removeItem("checkoutPromoCode");
            sessionStorage.removeItem("pendingOrderIdempotencyKey");
            await showNotice(
                "Đặt hàng thành công",
                "Mã đơn hàng: " + result.order.id + ". " +
                    (result.order.paymentMethod === "Banking"
                        ? "Vui lòng chuyển khoản; thanh toán sẽ được ghi nhận sau khi cửa hàng đối soát."
                        : "Cửa hàng sẽ xác nhận đơn hàng. Bạn thanh toán khi nhận hàng."),
                "success"
            );
            window.location.replace("order-confirmation.html?orderId=" + encodeURIComponent(result.order.id));
        } catch (error) {
            button.disabled = false;
            confirmingOrder = false;
            console.error("Could not create order:", error);
            await showNotice("Không thể đặt hàng", error.message || "Vui lòng thử lại.", "error");
        }
    };

    window.addEventListener("techparts:clear-private-view", function () {
        container.hidden = true;
        selectedItems = [];
        cartItems = [];
        document.getElementById("orderSummary").replaceChildren();
        document.getElementById("shipAddress").value = "";
        window.location.replace("login.html?next=checkout.html&checkoutRequired=1");
    });

    initialize();
})();

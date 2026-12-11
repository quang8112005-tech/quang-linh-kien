(function () {
    var panel = document.getElementById("orderPanel");
    var notFound = document.getElementById("orderNotFound");
    var id = new URLSearchParams(window.location.search).get("orderId");
    var order = null;
    var paymentState = "";

    function showNotFound() {
        panel.hidden = true;
        notFound.hidden = false;
    }

    function showPaymentHistory(orderData) {
        var history = orderData.paymentHistory || [];
        document.getElementById("paymentRequestHistory").textContent = history.length
            ? "Lịch sử thanh toán: " + history.map(function (entry) {
                return entry.status + " · " + entry.date;
            }).join(" → ")
            : "Lịch sử thanh toán: " + paymentState;
    }

    function renderOrder(orderData) {
        order = orderData;
        paymentState = order.paymentStatus === "Chờ cửa hàng xác nhận chuyển khoản"
            ? "Chờ thanh toán"
            : (order.paymentStatus || "Chờ xác nhận");
        panel.hidden = false;
        document.getElementById("orderCode").textContent = order.id;
        document.getElementById("orderStatus").textContent = order.status || "Chờ xác nhận";
        document.getElementById("buyerName").textContent = order.buyerName || order.customerName || "—";
        document.getElementById("recipientName").textContent = order.customerName || order.buyerName || "—";
        document.getElementById("buyerPhone").textContent = order.phone || "—";
        document.getElementById("deliveryAddress").textContent = order.address || "—";
        document.getElementById("shippingMethod").textContent = order.shippingMethod || "Giao hàng tiêu chuẩn";
        document.getElementById("paymentStatus").textContent = paymentState;
        document.getElementById("orderTotal").textContent = Number(order.totalAmount || 0).toLocaleString("vi-VN") + "đ";
        var itemTarget = document.getElementById("orderItems");
        itemTarget.replaceChildren();
        (order.products || []).forEach(function (product) {
            var row = document.createElement("tr");
            [product.name || "Sản phẩm", String(Number(product.quantity) || 1),
                (Number(product.price) * (Number(product.quantity) || 1)).toLocaleString("vi-VN") + "đ"]
                .forEach(function (value, index) {
                    var cell = document.createElement(index === 0 ? "th" : "td");
                    cell.textContent = value;
                    if (index === 2) cell.className = "text-end";
                    row.appendChild(cell);
                });
            itemTarget.appendChild(row);
        });
        showPaymentHistory(order);
        renderPayment();
    }

    function renderPayment() {
        var alert = document.getElementById("orderAlert");
        alert.hidden = true;
        if (order.paymentMethod === "Banking") {
            var settings = JSON.parse(localStorage.getItem("storePaymentSettings") || "{}");
            var bankDetails = {
                bankName: settings.bankName || "MB Bank",
                bankBin: settings.bankBin || "970422",
                accountName: "TRẦN VĂN QUANG",
                accountNumber: "5507772005"
            };
            document.getElementById("bankTransferPanel").hidden = false;
            document.getElementById("codPanel").hidden = true;
            document.getElementById("bankName").textContent = bankDetails.bankName;
            document.getElementById("accountName").textContent = bankDetails.accountName;
            document.getElementById("accountNumber").textContent = bankDetails.accountNumber;
            document.getElementById("transferAmount").textContent = Number(order.totalAmount || 0).toLocaleString("vi-VN") + "đ";
            document.getElementById("transferContent").textContent = "PCSTORE " + order.id;
            document.getElementById("paidButton").hidden = paymentState !== "Chờ thanh toán" || order.status === "Đã hủy";
            if (bankDetails.bankName !== "Chưa cấu hình ngân hàng" && bankDetails.bankBin && typeof window.QRCode === "function") {
                try {
                    var payload = window.VietQR.buildPayload(bankDetails, Number(order.totalAmount), "PCSTORE " + order.id);
                    new window.QRCode(document.getElementById("qrcode"), {
                        text: payload,
                        width: 220,
                        height: 220,
                        correctLevel: window.QRCode.CorrectLevel.M
                    });
                    document.getElementById("qrNotice").textContent = "QR VietQR được tạo trong trình duyệt với số tiền và nội dung của đơn này.";
                } catch (error) {
                    document.getElementById("qrNotice").textContent = "Không tạo được QR: " + error.message;
                }
            } else {
                document.getElementById("qrNotice").textContent = "QR chưa sẵn sàng. Admin cần cấu hình tên ngân hàng và BIN 6 chữ số trong Cài đặt; bạn vẫn có thể chuyển thủ công theo thông tin phía trên.";
            }
        } else {
            document.getElementById("bankTransferPanel").hidden = true;
            document.getElementById("codPanel").hidden = false;
        }

        if (paymentState === "Đã thanh toán") {
            alert.className = "alert alert-success mt-3";
            alert.textContent = "Admin đã xác nhận khoản thanh toán này.";
            alert.hidden = false;
        } else if (paymentState === "Chờ xác nhận") {
            alert.className = "alert alert-warning mt-3";
            alert.textContent = "Đang chờ Admin đối soát. Chưa ghi nhận doanh thu.";
            alert.hidden = false;
        } else if (paymentState === "Đã hủy" || order.status === "Đã hủy") {
            alert.className = "alert alert-danger mt-3";
            alert.textContent = "Đơn hàng đã bị hủy.";
            alert.hidden = false;
        }
    }

    document.getElementById("paidButton").addEventListener("click", async function () {
        if (!order) return;
        this.disabled = true;
        try {
            var result = await window.TechPartsAPI.request(
                "/api/orders/" + encodeURIComponent(order.id) + "/payment-notice",
                { method: "POST", body: {} }
            );
            renderOrder(result.order);
        } catch (error) {
            this.disabled = false;
            window.alert(error.message || "Không thể gửi thông báo thanh toán.");
        }
    });

    document.getElementById("copyAccount").addEventListener("click", async function () {
        var accountNumber = document.getElementById("accountNumber").textContent;
        try {
            await navigator.clipboard.writeText(accountNumber);
            window.alert("Đã sao chép số tài khoản.");
        } catch (error) {
            console.error("Could not copy the bank account number:", error);
            window.alert("Không thể truy cập clipboard. Vui lòng sao chép thủ công: " + accountNumber);
        }
    });

    document.getElementById("downloadQr").addEventListener("click", function () {
        var canvas = document.querySelector("#qrcode canvas");
        var image = document.querySelector("#qrcode img");
        var dataUrl = canvas ? canvas.toDataURL("image/png") : image ? image.src : "";
        if (!dataUrl) {
            window.alert("Mã QR chưa sẵn sàng để tải.");
            return;
        }
        var link = document.createElement("a");
        link.href = dataUrl;
        link.download = "PCSTORE-" + (order ? order.id : "order") + "-VietQR.png";
        link.click();
    });

    async function initialize() {
        if (!id) {
            showNotFound();
            return;
        }
        try {
            var user = await window.TechPartsAuth.getSession(true);
            if (!user) {
                window.location.replace("login.html?next=" + encodeURIComponent("order-confirmation.html?orderId=" + id) + "&authRequired=1");
                return;
            }
            var result = await window.TechPartsAPI.request("/api/orders/" + encodeURIComponent(id));
            renderOrder(result.order);
        } catch (error) {
            if (error.status === 404) showNotFound();
            else {
                console.error("Could not load order details:", error);
                showNotFound();
                window.location.replace("login.html?next=orders.html&authRequired=1");
            }
        }
    }

    window.addEventListener("techparts:clear-private-view", function () {
        showNotFound();
        window.location.replace("login.html?next=orders.html&authRequired=1");
    });

    initialize();
})();

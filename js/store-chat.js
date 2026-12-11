(function () {
    var launcher = document.getElementById("storeChatLauncher");
    var panel = document.getElementById("storeChatPanel");
    var closeButton = document.getElementById("storeChatClose");
    var messagesElement = document.getElementById("storeChatMessages");
    var form = document.getElementById("storeChatForm");
    var textInput = document.getElementById("storeChatText");
    var skuInput = document.getElementById("storeChatSku");
    if (!launcher || !panel || !window.TechPartsChat) return;

    var stateElement = document.createElement("div");
    stateElement.className = "store-chat-state";
    stateElement.id = "storeChatState";
    stateElement.hidden = true;

    var productBox = document.querySelector(".product-box[data-sku]");
    var requestedSku = new URLSearchParams(window.location.search).get("sku") ||
        (productBox && productBox.dataset.sku) || "";
    if (requestedSku) skuInput.value = requestedSku;

    function formatTime(value) {
        var date = new Date(value);
        return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("vi-VN", {
            day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
        });
    }

    function showMessage(message) {
        var bubble = document.createElement("article");
        bubble.className = "store-chat-message " + message.sender;
        var body = document.createElement("p");
        body.textContent = message.text || "";
        bubble.appendChild(body);
        if (message.productSku) {
            var sku = document.createElement("p");
            sku.className = "mt-1 small";
            sku.textContent = "Mã sản phẩm: " + message.productSku;
            bubble.appendChild(sku);
        }
        var meta = document.createElement("small");
        var status = message.sender === "customer"
            ? (message.status === "read" ? "Đã xem · lưu cục bộ" : "Đã lưu trên thiết bị này")
            : message.sender === "system"
            ? "Thông tin tự động · không phải phản hồi của nhân viên"
            : "Nhân viên cửa hàng · lưu cục bộ";
        meta.textContent = formatTime(message.createdAt) + " · " + status;
        bubble.appendChild(meta);
        messagesElement.appendChild(bubble);
    }

    function render() {
        var conversation = window.TechPartsChat.getForCurrentCustomer();
        messagesElement.replaceChildren();
        var greeting = document.createElement("div");
        greeting.className = "store-chat-welcome";
        greeting.textContent = "Xin chào! Chào mừng bạn đến với TechPartsVN.\nCảm ơn bạn đã quan tâm đến sản phẩm của cửa hàng.\nBạn hãy để lại câu hỏi, nhân viên tư vấn sẽ hỗ trợ bạn trong thời gian sớm nhất nhé!";
        messagesElement.appendChild(greeting);
        messagesElement.appendChild(stateElement);
        if (conversation) {
            if (!conversation.closed) {
                conversation = window.TechPartsChat.markRead(conversation.id, "customer") || conversation;
            }
            conversation.messages.forEach(function (message) {
                showMessage(message);
            });
        }
        var lastCustomerMessage = -1;
        var lastStaffReply = -1;
        (conversation ? conversation.messages : []).forEach(function (message, index) {
            if (message.sender === "customer") lastCustomerMessage = index;
            if (message.sender === "admin") lastStaffReply = index;
        });
        stateElement.hidden = lastStaffReply > lastCustomerMessage;
        stateElement.textContent = "Đang chờ cửa hàng phản hồi...";
        messagesElement.scrollTop = messagesElement.scrollHeight;
    }

    function currentSku() {
        return skuInput.value.trim() || requestedSku || "";
    }

    function automaticAnswer(kind, sku) {
        var product = sku && window.ProductStore ? window.ProductStore.getBySku(sku) : null;
        if (kind === "stock") {
            if (!sku) return "Để tra tồn kho theo danh mục hiện lưu, hãy nhập mã sản phẩm (SKU). Nếu chưa biết mã, mở trang sản phẩm cần hỏi.";
            if (!product) return "Không tìm thấy mã " + sku + " trong danh mục lưu trên trình duyệt. Cửa hàng hiện chưa trực tuyến nên câu hỏi chưa thể được chuyển đến nhân viên.";
            return "Danh mục lưu trên trình duyệt ghi nhận " + product.name + ": " +
                (Number(product.stock) > 0 ? "còn " + Number(product.stock) + " sản phẩm." : "tạm hết hàng.") +
                " Đây không phải dữ liệu tồn kho thời gian thực.";
        }
        if (kind === "price") {
            if (!sku) return "Để tra giá theo danh mục hiện lưu, hãy nhập mã sản phẩm (SKU) hoặc mở trang sản phẩm cần hỏi.";
            if (!product) return "Không tìm thấy mã " + sku + " trong danh mục lưu trên trình duyệt. Cửa hàng hiện chưa trực tuyến nên câu hỏi chưa thể được chuyển đến nhân viên.";
            var price = Number(product.salePrice || product.price || 0);
            var originalPrice = Number(product.originalPrice || price);
            return "Giá lưu trong danh mục trên trình duyệt của " + product.name + " là " +
                price.toLocaleString("vi-VN") + "đ" +
                (originalPrice > price ? " (giá gốc " + originalPrice.toLocaleString("vi-VN") + "đ)." : ".") +
                " Giá này chưa được xác nhận theo thời gian thực.";
        }
        if (kind === "warranty") {
            return "Thời hạn bảo hành tùy theo sản phẩm và chính sách hãng. Hãy giữ hóa đơn/đơn hàng và xác nhận điều kiện cụ thể trước khi gửi bảo hành.";
        }
        if (kind === "returns") {
            return "Bạn có thể gửi yêu cầu đổi trả kèm mô tả tình trạng sản phẩm. Yêu cầu cần được quản trị viên xem xét; gửi yêu cầu không đồng nghĩa đã được duyệt hoặc hoàn tiền.";
        }
        if (kind === "build") {
            return "Để chọn cấu hình phù hợp, hãy cân nhắc ngân sách, mục đích sử dụng, độ phân giải và khả năng tương thích CPU/mainboard, RAM, nguồn, tản nhiệt. Có thể xem hướng dẫn tại trang Tư vấn.";
        }
        if (kind === "delivery") {
            return "Website chưa có dữ liệu thời gian giao hàng đã xác nhận và chưa kết nối API hãng vận chuyển. Cửa hàng hiện chưa trực tuyến nên câu hỏi chưa thể được chuyển đến nhân viên.";
        }
        return "Chưa có thông tin đã xác nhận cho câu hỏi này. Cửa hàng hiện chưa trực tuyến và website chưa có máy chủ chat, nên nội dung chưa được gửi đến nhân viên; tin nhắn chỉ lưu trên trình duyệt này.";
    }

    function sendPrompt(prompt, kind) {
        try {
            var conversation = window.TechPartsChat.ensureConversation();
            var sku = currentSku();
            window.TechPartsChat.send(conversation.id, "customer", prompt, sku);
            window.TechPartsChat.send(conversation.id, "system", automaticAnswer(kind, sku), "");
            render();
        } catch (error) {
            alert(error.message || "Không thể lưu câu hỏi trên thiết bị này.");
        }
    }

    function setOpen(open) {
        panel.hidden = !open;
        launcher.setAttribute("aria-expanded", String(open));
        if (open) {
            window.TechPartsChat.ensureConversation();
            render();
            textInput.focus();
        }
    }

    launcher.addEventListener("click", function () {
        setOpen(panel.hidden);
    });
    closeButton.addEventListener("click", function () { setOpen(false); });
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !panel.hidden) setOpen(false);
    });

    document.querySelectorAll("[data-chat-prompt]").forEach(function (button) {
        button.addEventListener("click", function () {
            sendPrompt(button.dataset.chatPrompt || "", button.dataset.chatKind || "");
        });
    });

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        var text = textInput.value.trim();
        var sku = skuInput.value.trim();
        if (!text && !sku) return;
        try {
            var conversation = window.TechPartsChat.ensureConversation();
            window.TechPartsChat.send(conversation.id, "customer", text, sku);
            textInput.value = "";
            skuInput.value = "";
            render();
        } catch (error) {
            alert(error.message || "Không thể lưu tin nhắn trên thiết bị này.");
        }
    });

    window.addEventListener("storage", function (event) {
        if (event.key === window.TechPartsChat.storageKey || event.key === "currentUser") render();
    });
    window.addEventListener("techparts:chat-updated", render);
})();

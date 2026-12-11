(function () {
    var container = document.getElementById("ordersContent");
    var list = document.getElementById("orderList");

    function appendText(parent, tag, className, value) {
        var element = document.createElement(tag);
        if (className) element.className = className;
        element.textContent = value || "";
        parent.appendChild(element);
        return element;
    }

    function render(orders) {
        list.replaceChildren();
        if (!orders.length) {
            appendText(list, "div", "p-5 text-center text-muted", "Bạn chưa có đơn hàng nào.");
            return;
        }
        orders.forEach(function (order) {
            var card = document.createElement("article");
            card.className = "card p-4 mb-3 card-order";
            appendText(card, "h2", "h6 fw-bold mb-1", "Đơn " + order.id + " · " + order.date);
            appendText(card, "p", "mb-2", "Sản phẩm: " + (order.products || []).map(function (product) {
                return product.name + " × " + product.quantity;
            }).join(", "));
            appendText(card, "p", "mb-2", "Người nhận: " + (order.customerName || order.buyerName || "") + " · " + (order.phone || ""));
            appendText(card, "p", "mb-2", "Địa chỉ: " + (order.address || ""));
            appendText(card, "p", "mb-2", "Thanh toán: " + (order.paymentMethod || "") + " · Giao hàng: " + (order.shippingMethod || ""));
            appendText(card, "p", "mb-2", "Trạng thái: " + order.status + " · Thanh toán: " + order.paymentStatus);
            appendText(card, "p", "mb-2", "Tổng tiền: " + order.total);

            var actions = document.createElement("div");
            actions.className = "d-flex flex-wrap gap-2";
            var details = document.createElement("a");
            details.className = "btn btn-outline-primary btn-sm";
            details.href = "order-confirmation.html?orderId=" + encodeURIComponent(order.id);
            details.textContent = "Chi tiết / thanh toán";
            actions.appendChild(details);

            if (["Chờ xác nhận", "Đang xử lý"].includes(order.status) && order.paymentStatus !== "Đã thanh toán") {
                var cancel = document.createElement("button");
                cancel.type = "button";
                cancel.className = "btn btn-outline-danger btn-sm";
                cancel.textContent = "Hủy đơn";
                cancel.addEventListener("click", async function () {
                    if (!window.Swal) {
                        window.alert("Không thể mở hộp thoại xác nhận. Vui lòng tải lại trang.");
                        return;
                    }
                    var confirmation = await window.Swal.fire({
                        title: "Xác nhận hủy đơn",
                        text: "Bạn có chắc chắn muốn hủy đơn hàng này không?",
                        input: "textarea",
                        inputLabel: "Lý do hủy đơn",
                        inputPlaceholder: "Nhập lý do hủy...",
                        inputValidator: function (value) {
                            return value && value.trim() ? undefined : "Vui lòng nhập lý do hủy đơn.";
                        },
                        showCancelButton: true,
                        cancelButtonText: "Hủy",
                        confirmButtonText: "Xác nhận hủy",
                        confirmButtonColor: "#ff6b00",
                        cancelButtonColor: "#1e293b",
                        reverseButtons: true
                    });
                    var reason = String(confirmation.value || "").trim();
                    if (!confirmation.isConfirmed || !reason) return;
                    try {
                        await window.TechPartsAPI.request("/api/orders/" + encodeURIComponent(order.id) + "/cancel", {
                            method: "POST",
                            body: { reason: reason.trim() }
                        });
                        await loadOrders();
                    } catch (error) {
                        if (window.Swal) {
                            await window.Swal.fire({
                                title: "Không thể hủy đơn",
                                text: error.message || "Vui lòng thử lại.",
                                icon: "error",
                                confirmButtonColor: "#ff6b00"
                            });
                        } else {
                            window.alert(error.message || "Không thể hủy đơn hàng.");
                        }
                    }
                });
                actions.appendChild(cancel);
            }
            card.appendChild(actions);

            var history = document.createElement("details");
            history.className = "mt-3";
            appendText(history, "summary", "small fw-semibold", "Lịch sử cập nhật");
            var timeline = document.createElement("ol");
            timeline.className = "small text-secondary mt-2 mb-0";
            (order.statusHistory || []).forEach(function (event) {
                appendText(timeline, "li", "", event.status + " · " + event.date + (event.note ? " · " + event.note : ""));
            });
            history.appendChild(timeline);
            card.appendChild(history);
            list.appendChild(card);
        });
    }

    async function loadOrders() {
        var result = await window.TechPartsAPI.request("/api/orders");
        render(result.orders);
    }

    async function initialize() {
        try {
            var user = await window.TechPartsAuth.getSession(true);
            if (!user || user.role !== "user") {
                window.location.replace(user ? "admin-orders.html" : "login.html?next=orders.html&authRequired=1");
                return;
            }
            await loadOrders();
            container.hidden = false;
        } catch (error) {
            console.error("Could not load the account order history:", error);
            container.hidden = true;
            list.replaceChildren();
            window.location.replace("login.html?next=orders.html&authRequired=1");
        }
    }

    window.addEventListener("techparts:clear-private-view", function () {
        container.hidden = true;
        list.replaceChildren();
        window.location.replace("login.html?next=orders.html&authRequired=1");
    });

    initialize();
})();

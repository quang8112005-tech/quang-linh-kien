(function () {
    var tbody = document.getElementById("orderTableBody");
    var errorBox = document.getElementById("orderLoadError");
    var statuses = ["Chờ xác nhận", "Đã xác nhận", "Đang chuẩn bị hàng", "Đang giao", "Đã giao", "Đã hủy", "Đang xử lý"];
    var orders = [];

    function element(tag, text, className) {
        var node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (className) node.className = className;
        return node;
    }

    function normalizedPaymentStatus(order) {
        var status = order.paymentStatus === "Chờ cửa hàng xác nhận chuyển khoản"
            ? "Chờ thanh toán"
            : (order.paymentStatus || "Chờ xác nhận");
        return order.status === "Đã hủy" && status !== "Đã thanh toán" ? "Đã hủy" : status;
    }

    function paymentControls(order, index) {
        var wrapper = document.createElement("div");
        var status = normalizedPaymentStatus(order);
        var event = (order.paymentHistory || []).slice(-1)[0];
        if (status === "Đã thanh toán") {
            wrapper.appendChild(element("span", "Đã xác nhận", "badge text-bg-success"));
        } else if (status === "Đã hủy" || order.status === "Đã hủy") {
            wrapper.appendChild(element("span", "Đã hủy", "badge text-bg-danger"));
        } else if (order.paymentMethod === "Banking" && status === "Chờ thanh toán") {
            wrapper.appendChild(element("span", "Chờ khách báo đã chuyển khoản", "text-secondary small"));
            var reject = element("button", "Từ chối / hủy", "btn btn-outline-danger btn-sm mt-1");
            reject.type = "button";
            reject.addEventListener("click", function () { updatePayment(index, "reject-payment"); });
            wrapper.appendChild(reject);
        } else {
            var confirm = element("button", "Xác nhận đã nhận tiền", "btn btn-success btn-sm me-1");
            confirm.type = "button";
            confirm.addEventListener("click", function () { updatePayment(index, "confirm-payment"); });
            var reject = element("button", "Từ chối / hủy", "btn btn-outline-danger btn-sm");
            reject.type = "button";
            reject.addEventListener("click", function () { updatePayment(index, "reject-payment"); });
            wrapper.append(confirm, reject);
        }
        if (event) wrapper.appendChild(element("small", event.date + " · " + (event.note || ""), "d-block text-secondary mt-1"));
        return wrapper;
    }

    function render() {
        tbody.replaceChildren();
        orders.forEach(function (order, index) {
            var row = document.createElement("tr");
            var customer = document.createElement("td");
            customer.appendChild(element("strong", order.customerName || "Khách hàng"));
            customer.appendChild(document.createElement("br"));
            customer.appendChild(element("small", (order.products || []).map(function (product) {
                return product.name + " × " + (Number(product.quantity) || 1);
            }).join(" · ")));

            var shipping = document.createElement("td");
            shipping.appendChild(element("span", order.address || "—"));
            shipping.appendChild(document.createElement("br"));
            shipping.appendChild(element("small", (order.phone || "—") + " · " + (order.shippingMethod || "Tiêu chuẩn")));

            var payment = document.createElement("td");
            payment.appendChild(element("div", order.paymentMethod || "—"));
            payment.appendChild(element("span", normalizedPaymentStatus(order), "badge " +
                (normalizedPaymentStatus(order) === "Đã thanh toán" ? "text-bg-success" :
                    normalizedPaymentStatus(order) === "Đã hủy" ? "text-bg-danger" : "text-bg-warning")));

            var statusCell = document.createElement("td");
            var select = document.createElement("select");
            select.className = "form-select form-select-sm";
            select.setAttribute("aria-label", "Trạng thái đơn hàng");
            statuses.forEach(function (status) {
                var option = document.createElement("option");
                option.value = status;
                option.textContent = status;
                option.selected = status === order.status;
                select.appendChild(option);
            });
            select.addEventListener("change", function () { updateStatus(index, select.value); });
            statusCell.appendChild(select);

            var actionCell = document.createElement("td");
            actionCell.appendChild(paymentControls(order, index));
            var deleteCell = document.createElement("td");
            var remove = element("button", "Xóa", "btn btn-sm btn-danger");
            remove.type = "button";
            remove.disabled = order.paymentStatus === "Đã thanh toán";
            remove.title = remove.disabled ? "Không thể xóa đơn đã ghi nhận doanh thu" : "Xóa đơn";
            remove.addEventListener("click", function () { deleteOrder(index); });
            deleteCell.appendChild(remove);
            row.append(customer, shipping, payment, element("td", order.total || "0đ"), statusCell, actionCell, deleteCell);
            tbody.appendChild(row);
        });
    }

    async function loadOrders() {
        errorBox.hidden = true;
        try {
            var payload = await window.TechPartsAPI.request("/api/admin/orders");
            orders = payload.orders;
            render();
        } catch (error) {
            console.error("Could not load administrator orders:", error);
            errorBox.textContent = error.message || "Không thể tải đơn hàng.";
            errorBox.hidden = false;
        }
    }

    async function updateOrder(id, action, status) {
        try {
            await window.TechPartsAPI.request("/api/admin/orders/" + encodeURIComponent(id), {
                method: "PATCH",
                body: { action: action, status: status }
            });
            await loadOrders();
        } catch (error) {
            if (window.Swal) {
                await window.Swal.fire({
                    title: "Không thể cập nhật đơn",
                    text: error.message || "Vui lòng thử lại.",
                    icon: "error",
                    confirmButtonColor: "#ff6b00"
                });
            } else {
                window.alert(error.message || "Không thể cập nhật đơn hàng.");
            }
            await loadOrders();
        }
    }

    async function updatePayment(index, action) {
        var order = orders[index];
        if (!order) return;
        var confirming = action === "confirm-payment";
        var message = confirming
            ? "Chỉ xác nhận sau khi đã đối soát giao dịch thực nhận. Đã nhận đủ " + order.total + "?"
            : "Từ chối xác nhận và hủy đơn hàng này?";
        if (!window.Swal) {
            window.alert("Không thể mở hộp thoại xác nhận. Vui lòng tải lại trang.");
            return;
        }
        var result = await window.Swal.fire({
            title: confirming ? "Xác nhận đã nhận tiền?" : "Từ chối thanh toán?",
            text: message,
            icon: "warning",
            showCancelButton: true,
            cancelButtonText: "Hủy",
            confirmButtonText: confirming ? "Xác nhận" : "Từ chối và hủy đơn",
            confirmButtonColor: confirming ? "#ff6b00" : "#dc3545",
            cancelButtonColor: "#1e293b",
            reverseButtons: true
        });
        if (result.isConfirmed) await updateOrder(order.id, action);
    }

    function updateStatus(index, status) {
        var order = orders[index];
        if (order) updateOrder(order.id, "set-status", status);
    }

    async function deleteOrder(index) {
        var order = orders[index];
        if (!order || order.paymentStatus === "Đã thanh toán") return;
        if (!window.Swal) {
            window.alert("Không thể mở hộp thoại xác nhận. Vui lòng tải lại trang.");
            return;
        }
        var result = await window.Swal.fire({
            title: "Xóa đơn hàng?",
            text: "Bạn có chắc chắn muốn xóa đơn hàng này không?",
            icon: "warning",
            showCancelButton: true,
            cancelButtonText: "Hủy",
            confirmButtonText: "Xác nhận xóa",
            confirmButtonColor: "#ff6b00",
            cancelButtonColor: "#1e293b",
            reverseButtons: true
        });
        if (!result.isConfirmed) return;
        try {
            await window.TechPartsAPI.request("/api/admin/orders/" + encodeURIComponent(order.id), { method: "DELETE" });
            await loadOrders();
        } catch (error) {
            if (window.Swal) {
                await window.Swal.fire({
                    title: "Không thể xóa đơn",
                    text: error.message || "Vui lòng thử lại.",
                    icon: "error",
                    confirmButtonColor: "#ff6b00"
                });
            } else {
                window.alert(error.message || "Không thể xóa đơn hàng.");
            }
            await loadOrders();
        }
    }

    window.addEventListener("techparts:admin-authenticated", loadOrders);
    loadOrders();
})();

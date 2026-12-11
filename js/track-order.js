(function () {
    var form = document.getElementById("trackForm");
    var target = document.getElementById("trackingResult");
    var sessionUser = null;

    function renderOrder(order) {
        target.replaceChildren();
        var title = document.createElement("h2");
        title.className = "h5 fw-bold";
        title.textContent = "Đơn " + order.id + " · " + order.status;
        var details = document.createElement("p");
        details.textContent = "Người nhận: " + order.customerName + " · Tổng tiền: " + order.total;
        var note = document.createElement("p");
        note.className = "small text-muted";
        note.textContent = "Phương thức giao: " + (order.shippingMethod || "Giao hàng tiêu chuẩn") +
            ". Trạng thái do cửa hàng cập nhật, chưa kết nối hãng vận chuyển.";
        var timeline = document.createElement("ol");
        timeline.className = "list-group list-group-numbered";
        (order.statusHistory || []).forEach(function (event) {
            var item = document.createElement("li");
            item.className = "list-group-item";
            var status = document.createElement("strong");
            status.textContent = event.status;
            var historyNote = document.createElement("div");
            historyNote.className = "small text-secondary";
            historyNote.textContent = event.date + (event.note ? " · " + event.note : "");
            item.append(status, historyNote);
            timeline.appendChild(item);
        });
        target.append(title, details, note, timeline);
    }

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!sessionUser) {
            window.location.replace("login.html?next=track-order.html&authRequired=1");
            return;
        }
        var id = document.getElementById("orderId").value.trim();
        var phone = document.getElementById("phone").value.trim();
        target.textContent = "Đang tra cứu...";
        try {
            var result = await window.TechPartsAPI.request("/api/orders/" + encodeURIComponent(id));
            if (String(result.order.phone) !== phone) {
                var error = new Error("Không tìm thấy đơn hàng với mã và số điện thoại này.");
                error.status = 404;
                throw error;
            }
            renderOrder(result.order);
        } catch (error) {
            target.replaceChildren();
            var alert = document.createElement("div");
            alert.className = "alert alert-warning";
            alert.textContent = error.status === 404
                ? "Không tìm thấy đơn hàng thuộc tài khoản của bạn với mã và số điện thoại này."
                : error.message || "Không thể tra cứu đơn hàng.";
            target.appendChild(alert);
        }
    });

    window.addEventListener("techparts:clear-private-view", function () {
        sessionUser = null;
        target.replaceChildren();
        window.location.replace("login.html?next=track-order.html&authRequired=1");
    });

    window.TechPartsAuth.getSession(true).then(function (user) {
        if (!user || user.role !== "user") {
            window.location.replace("login.html?next=track-order.html");
            return;
        }
        sessionUser = user;
    }).catch(function (error) {
        console.error("Could not verify access to order tracking:", error);
        target.replaceChildren();
        window.location.replace("login.html?next=track-order.html&authRequired=1");
    });
})();

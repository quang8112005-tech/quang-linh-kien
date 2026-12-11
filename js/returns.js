(function () {
    var form = document.getElementById("returnForm");
    var orderSelect = document.getElementById("returnOrder");
    var loginNotice = document.getElementById("loginNotice");
    var history = document.getElementById("returnHistory");
    var user = null;
    var eligibleOrders = [];
    var storageKey = "";

    function safe(value) {
        return String(value || "").replace(/[&<>"']/g, function (char) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
        });
    }

    function render() {
        orderSelect.innerHTML = eligibleOrders.length
            ? eligibleOrders.map(function (order) {
                return '<option value="' + safe(order.id) + '">' + safe(order.id) + " — " +
                    safe((order.products || []).map(function (product) { return product.name; }).join(", ")) + "</option>";
            }).join("")
            : '<option value="">Chưa có đơn hàng đã giao đủ điều kiện</option>';
        form.querySelector("button[type=submit]").disabled = !eligibleOrders.length;

        var requests = JSON.parse(localStorage.getItem(storageKey) || "[]").filter(function (request) {
            return request.userId === user.id;
        });
        history.innerHTML = requests.length ? requests.map(function (request) {
            var events = request.history || [];
            return '<article class="border rounded-3 p-3 mb-3"><div class="d-flex justify-content-between gap-2"><strong>' +
                safe(request.orderId) + " · " + safe(request.reason) +
                '</strong><span class="badge text-bg-secondary">' + safe(request.status) +
                '</span></div><p class="my-2">' + safe(request.condition) +
                '</p><small class="text-muted">' + events.map(function (event) {
                    return safe(event.status) + " (" + safe(event.date) + ")";
                }).join(" → ") + "</small></article>";
        }).join("") : "Chưa có yêu cầu đổi trả.";
    }

    async function initialize() {
        try {
            user = await window.TechPartsAuth.getSession(true);
            if (!user || user.role !== "user") {
                loginNotice.hidden = false;
                form.hidden = true;
                history.textContent = "Đăng nhập để xem lịch sử yêu cầu.";
                if (!user) window.location.replace("login.html?next=returns.html");
                return;
            }
            storageKey = "returnRequests";
            var result = await window.TechPartsAPI.request("/api/orders");
            eligibleOrders = result.orders.filter(function (order) { return order.status === "Đã giao"; });
            render();
        } catch (error) {
            console.error("Could not load eligible orders for returns:", error);
            form.hidden = true;
            history.textContent = "Không thể tải lịch sử đơn hàng. Vui lòng thử lại.";
        }
    }

    form.addEventListener("submit", function (event) {
        event.preventDefault();
        var order = eligibleOrders.find(function (item) { return item.id === orderSelect.value; });
        if (!user || !order) {
            window.alert("Chỉ có thể gửi yêu cầu cho đơn đã giao thuộc tài khoản của bạn.");
            return;
        }
        var requests = JSON.parse(localStorage.getItem(storageKey) || "[]");
        var date = new Date().toLocaleString("vi-VN");
        requests.push({
            id: "DT" + Date.now(),
            orderId: order.id,
            userId: user.id,
            customerName: user.name,
            reason: document.getElementById("returnReason").value,
            condition: document.getElementById("returnCondition").value.trim(),
            status: "Chờ tiếp nhận",
            history: [{ status: "Chờ tiếp nhận", date: date, note: "Khách hàng đã gửi yêu cầu" }]
        });
        localStorage.setItem(storageKey, JSON.stringify(requests));
        form.reset();
        render();
        window.alert("Yêu cầu đã được lưu trên thiết bị này và đang chờ quản trị viên tiếp nhận.");
    });

    initialize();
})();

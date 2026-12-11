(function () {
    var users = [];
    var body = document.getElementById("userTableBody");
    var statusBox = document.getElementById("usersStatus");
    var search = document.getElementById("userSearch");
    var detailModal = new bootstrap.Modal(document.getElementById("customerDetailModal"));

    function node(tag, className, text) {
        var element = document.createElement(tag);
        if (className) element.className = className;
        if (text !== undefined) element.textContent = text;
        return element;
    }

    function showStatus(message, type) {
        statusBox.className = "alert alert-" + type;
        statusBox.textContent = message;
        statusBox.classList.remove("d-none");
    }

    function formatDate(value) {
        var date = new Date(Number(value) || value);
        return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("vi-VN");
    }

    function formatMoney(value) {
        return Number(value || 0).toLocaleString("vi-VN") + "đ";
    }

    function render() {
        body.replaceChildren();
        if (!users.length) {
            var empty = node("td", "text-center text-secondary py-4", "Không tìm thấy khách hàng.");
            empty.colSpan = 8;
            var emptyRow = node("tr");
            emptyRow.appendChild(empty);
            body.appendChild(emptyRow);
            return;
        }
        users.forEach(function (user) {
            var row = node("tr");
            var name = node("td");
            name.append(node("strong", "", user.name || "Khách hàng"));
            name.appendChild(node("div", "small text-secondary", "ID: " + user.id));
            var contact = node("td");
            contact.append(node("div", "", user.email));
            contact.appendChild(node("div", "small text-secondary", user.phone || "Chưa có số điện thoại"));
            row.append(
                name,
                contact,
                node("td", "", formatDate(user.createdAt)),
                node("td", "", String(user.orderCount || 0)),
                node("td", "", formatMoney(user.totalSpent)),
                node("td", "", String(user.reviewCount || 0))
            );
            var state = node("td");
            state.appendChild(node("span", "badge " + (user.status === "locked" ? "text-bg-danger" : "text-bg-success"),
                user.status === "locked" ? "Đã khóa" : "Đang hoạt động"));
            row.appendChild(state);
            var actions = node("td", "text-nowrap");
            var viewButton = node("button", "btn btn-sm btn-outline-primary me-1", "Chi tiết");
            viewButton.type = "button";
            viewButton.dataset.action = "view";
            viewButton.dataset.id = user.id;
            var lockButton = node("button", "btn btn-sm " + (user.status === "locked" ? "btn-success" : "btn-outline-danger"),
                user.status === "locked" ? "Mở khóa" : "Khóa");
            lockButton.type = "button";
            lockButton.dataset.action = user.status === "locked" ? "unlock" : "lock";
            lockButton.dataset.id = user.id;
            actions.append(viewButton, lockButton);
            row.appendChild(actions);
            body.appendChild(row);
        });
    }

    async function loadUsers() {
        body.replaceChildren();
        var loading = node("td", "text-center text-secondary py-4", "Đang tải...");
        loading.colSpan = 8;
        var row = node("tr");
        row.appendChild(loading);
        body.appendChild(row);
        try {
            var query = search.value.trim();
            var result = await window.TechPartsAPI.request("/api/admin/users?q=" + encodeURIComponent(query));
            users = result.users;
            render();
        } catch (error) {
            showStatus(error.message || "Không thể tải danh sách khách hàng.", "danger");
            body.replaceChildren();
        }
    }

    function appendOrderHistory(target, orders) {
        target.appendChild(node("h3", "h6 fw-bold mt-4", "Lịch sử đơn hàng"));
        if (!orders.length) {
            target.appendChild(node("p", "text-secondary", "Khách hàng chưa có đơn hàng."));
            return;
        }
        var table = node("div", "table-responsive");
        var grid = node("table", "table table-sm table-bordered align-middle");
        var head = node("thead", "table-light");
        var header = node("tr");
        ["Mã đơn", "Ngày đặt", "Sản phẩm", "Trạng thái", "Tổng tiền"].forEach(function (label) {
            header.appendChild(node("th", "", label));
        });
        head.appendChild(header);
        var rows = node("tbody");
        orders.forEach(function (order) {
            var tr = node("tr");
            tr.append(
                node("td", "", order.id),
                node("td", "", order.date || "—"),
                node("td", "", (order.products || []).map(function (item) {
                    return (item.name || item.sku) + " × " + item.quantity;
                }).join(", ")),
                node("td", "", order.status || "—"),
                node("td", "", formatMoney(order.totalAmount))
            );
            rows.appendChild(tr);
        });
        grid.append(head, rows);
        table.appendChild(grid);
        target.appendChild(table);
    }

    function appendReviewHistory(target, reviews) {
        target.appendChild(node("h3", "h6 fw-bold mt-4", "Đánh giá của khách hàng"));
        if (!reviews.length) {
            target.appendChild(node("p", "text-secondary", "Khách hàng chưa có đánh giá."));
            return;
        }
        reviews.forEach(function (review) {
            var card = node("article", "border rounded p-3 mb-2");
            var title = node("div", "d-flex flex-wrap justify-content-between gap-2");
            title.append(
                node("strong", "", review.productName + " · " + review.productSku),
                node("span", "text-warning", "★".repeat(Number(review.rating) || 0))
            );
            card.append(
                title,
                node("div", "small text-secondary", "Đơn " + review.orderId + " · " + formatDate(review.createdAt) +
                    " · " + (review.status === "visible" ? "Đang hiển thị" : "Đã ẩn")),
                node("p", "mb-0 mt-2", review.comment)
            );
            target.appendChild(card);
        });
    }

    async function showCustomer(id) {
        var target = document.getElementById("customerDetailBody");
        target.replaceChildren(node("p", "text-secondary", "Đang tải thông tin..."));
        detailModal.show();
        try {
            var result = await window.TechPartsAPI.request("/api/admin/users/" + encodeURIComponent(id));
            var user = result.user;
            document.getElementById("customerDetailTitle").textContent = user.name + " · " + user.email;
            target.replaceChildren();
            var summary = node("div", "row g-2");
            [
                ["Email", user.email],
                ["Điện thoại", user.phone || "Chưa có"],
                ["Ngày đăng ký", formatDate(user.createdAt)],
                ["Trạng thái", user.status === "locked" ? "Đã khóa" : "Đang hoạt động"],
                ["Tổng đơn", String(user.orderCount)],
                ["Đã thanh toán / giao", formatMoney(user.totalSpent)],
                ["Số đánh giá", String(user.reviewCount)]
            ].forEach(function (entry) {
                var cell = node("div", "col-12 col-md-6");
                cell.appendChild(node("div", "border rounded p-2 h-100"));
                var box = cell.firstChild;
                box.append(node("small", "text-secondary d-block", entry[0]), node("strong", "", entry[1]));
                summary.appendChild(cell);
            });
            target.appendChild(summary);
            appendOrderHistory(target, result.orders);
            appendReviewHistory(target, result.reviews);
        } catch (error) {
            target.replaceChildren(node("p", "text-danger", error.message || "Không thể tải thông tin khách hàng."));
        }
    }

    body.addEventListener("click", async function (event) {
        var button = event.target.closest("button[data-action]");
        if (!button) return;
        if (button.dataset.action === "view") {
            await showCustomer(button.dataset.id);
            return;
        }
        var locking = button.dataset.action === "lock";
        if (!window.confirm(locking
            ? "Khóa tài khoản này? Các phiên đăng nhập hiện tại sẽ bị thu hồi."
            : "Mở khóa tài khoản này?")) return;
        button.disabled = true;
        try {
            await window.TechPartsAPI.request("/api/admin/users/" + encodeURIComponent(button.dataset.id), {
                method: "PATCH",
                body: { status: locking ? "locked" : "active" }
            });
            showStatus(locking ? "Đã khóa tài khoản khách hàng." : "Đã mở khóa tài khoản khách hàng.", "success");
            await loadUsers();
        } catch (error) {
            button.disabled = false;
            showStatus(error.message || "Không thể cập nhật tài khoản.", "danger");
        }
    });

    var searchTimer;
    search.addEventListener("input", function () {
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(loadUsers, 250);
    });
    loadUsers();
})();

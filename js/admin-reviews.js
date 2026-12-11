(function () {
    var reviews = [];
    var tableBody = document.getElementById("reviewTableBody");
    var statusBox = document.getElementById("reviewAdminStatus");
    var search = document.getElementById("reviewSearch");
    var productFilter = document.getElementById("reviewProductFilter");
    var ratingFilter = document.getElementById("reviewRatingFilter");
    var dateFilter = document.getElementById("reviewDateFilter");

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

    function dateKey(value) {
        var date = new Date(Number(value) || value);
        if (Number.isNaN(date.getTime())) return "";
        return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" +
            String(date.getDate()).padStart(2, "0");
    }

    function dateLabel(value) {
        var date = new Date(Number(value) || value);
        return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("vi-VN");
    }

    function filteredReviews() {
        var term = search.value.trim().toLowerCase();
        return reviews.filter(function (review) {
            var matchesText = !term || [
                review.customerName, review.email, review.phone, review.productName,
                review.productSku, review.comment, review.orderId
            ].some(function (value) { return String(value || "").toLowerCase().includes(term); });
            return matchesText &&
                (!productFilter.value || review.productSku === productFilter.value) &&
                (!ratingFilter.value || Number(review.rating) === Number(ratingFilter.value)) &&
                (!dateFilter.value || dateKey(review.createdAt) === dateFilter.value);
        });
    }

    function render() {
        tableBody.replaceChildren();
        var visible = filteredReviews();
        if (!visible.length) {
            var empty = node("td", "text-center text-secondary py-4", "Không có đánh giá phù hợp.");
            empty.colSpan = 8;
            var emptyRow = node("tr");
            emptyRow.appendChild(empty);
            tableBody.appendChild(emptyRow);
            return;
        }
        visible.forEach(function (review) {
            var row = node("tr");
            var customer = node("td");
            customer.append(
                node("strong", "", review.customerName),
                node("div", "small text-secondary", review.email),
                node("div", "small text-secondary", review.phone || "Chưa có số điện thoại")
            );
            var product = node("td");
            product.append(
                node("strong", "", review.productName),
                node("div", "small text-secondary", review.productSku)
            );
            var rating = node("td", "text-warning text-nowrap", "★".repeat(Number(review.rating) || 0));
            var comment = node("td", "", review.comment);
            if (review.adminReply) {
                comment.appendChild(node("div", "small text-primary mt-2", "Phản hồi: " + review.adminReply));
            }
            row.append(
                customer,
                product,
                rating,
                comment,
                node("td", "", review.orderId),
                node("td", "text-nowrap", dateLabel(review.createdAt))
            );
            var state = node("td");
            state.appendChild(node("span", "badge " + (review.status === "visible" ? "text-bg-success" : "text-bg-secondary"),
                review.status === "visible" ? "Đang hiển thị" : "Đã ẩn"));
            row.appendChild(state);
            var actions = node("td", "text-nowrap");
            var visibility = node("button", "btn btn-sm " + (review.status === "visible" ? "btn-outline-warning" : "btn-outline-success"),
                review.status === "visible" ? "Ẩn" : "Khôi phục");
            visibility.type = "button";
            visibility.dataset.action = review.status === "visible" ? "hide" : "restore";
            visibility.dataset.id = review.id;
            var reply = node("button", "btn btn-sm btn-outline-primary ms-1", "Phản hồi");
            reply.type = "button";
            reply.dataset.action = "reply";
            reply.dataset.id = review.id;
            var remove = node("button", "btn btn-sm btn-outline-danger ms-1", "Xóa");
            remove.type = "button";
            remove.dataset.action = "delete";
            remove.dataset.id = review.id;
            actions.append(visibility, reply, remove);
            row.appendChild(actions);
            tableBody.appendChild(row);
        });
    }

    async function loadReviews() {
        try {
            var results = await Promise.all([
                window.TechPartsAPI.request("/api/admin/reviews"),
                window.TechPartsAPI.request("/api/products")
            ]);
            reviews = results[0].reviews;
            var selected = productFilter.value;
            productFilter.replaceChildren(node("option", "", "Tất cả sản phẩm"));
            productFilter.firstChild.value = "";
            results[1].products.forEach(function (product) {
                var option = node("option", "", product.name + " · " + product.sku);
                option.value = product.sku;
                productFilter.appendChild(option);
            });
            productFilter.value = selected;
            render();
        } catch (error) {
            showStatus(error.message || "Không thể tải đánh giá.", "danger");
            tableBody.replaceChildren();
        }
    }

    tableBody.addEventListener("click", async function (event) {
        var button = event.target.closest("button[data-action]");
        if (!button) return;
        var action = button.dataset.action;
        var id = button.dataset.id;
        try {
            if (action === "delete") {
                if (!window.confirm("Xóa vĩnh viễn đánh giá này?")) return;
                await window.TechPartsAPI.request("/api/admin/reviews/" + encodeURIComponent(id), { method: "DELETE" });
                showStatus("Đã xóa đánh giá.", "success");
            } else if (action === "reply") {
                var review = reviews.find(function (item) { return item.id === id; });
                var reply = window.prompt("Phản hồi cho " + (review ? review.customerName : "khách hàng") + ":",
                    review ? review.adminReply : "");
                if (!reply || !reply.trim()) return;
                await window.TechPartsAPI.request("/api/admin/reviews/" + encodeURIComponent(id), {
                    method: "PATCH",
                    body: { action: "reply", reply: reply.trim() }
                });
                showStatus("Đã lưu phản hồi.", "success");
            } else {
                await window.TechPartsAPI.request("/api/admin/reviews/" + encodeURIComponent(id), {
                    method: "PATCH",
                    body: { action: action }
                });
                showStatus(action === "hide" ? "Đã ẩn đánh giá." : "Đã khôi phục đánh giá.", "success");
            }
            await loadReviews();
        } catch (error) {
            showStatus(error.message || "Không thể cập nhật đánh giá.", "danger");
        }
    });

    [search, productFilter, ratingFilter, dateFilter].forEach(function (control) {
        control.addEventListener(control === search ? "input" : "change", render);
    });
    loadReviews();
})();

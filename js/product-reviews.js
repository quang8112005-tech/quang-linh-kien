(function () {
    var sku = String(new URLSearchParams(window.location.search).get("sku") || "").trim();
    var summary = document.getElementById("reviewSummary");
    var notice = document.getElementById("reviewEligibility");
    var writeButton = document.getElementById("writeReviewButton");
    var form = document.getElementById("reviewForm");
    var orderSelect = document.getElementById("reviewOrderSelect");
    var starGroup = document.getElementById("starRating");
    var commentInput = document.getElementById("reviewText");
    var list = document.getElementById("reviewDisplayArea");
    var submitButton = document.getElementById("submitReviewButton");
    var currentRating = 0;
    var eligibleOrders = [];

    function setNotice(message, type) {
        notice.className = "alert alert-" + (type || "info") + " py-2";
        notice.textContent = message;
        notice.hidden = false;
    }

    function dateLabel(value) {
        var date = new Date(Number(value) || value);
        return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("vi-VN");
    }

    function setRating(rating) {
        currentRating = Math.max(0, Math.min(5, Number(rating) || 0));
        Array.from(starGroup.children).forEach(function (star, index) {
            var selected = index < currentRating;
            star.classList.toggle("text-warning", selected);
            star.classList.toggle("text-secondary", !selected);
            star.setAttribute("aria-pressed", String(selected));
        });
    }

    function initializeStars() {
        starGroup.replaceChildren();
        for (var rating = 1; rating <= 5; rating += 1) {
            var star = document.createElement("button");
            star.type = "button";
            star.className = "btn btn-link fs-3 p-0 text-secondary";
            star.textContent = "★";
            star.setAttribute("aria-label", rating + " sao");
            star.setAttribute("aria-pressed", "false");
            star.addEventListener("click", function () {
                setRating(Number(this.getAttribute("aria-label").split(" ")[0]));
            });
            starGroup.appendChild(star);
        }
    }

    function renderReviews(data) {
        summary.textContent = data.reviewCount
            ? "Điểm trung bình: " + Number(data.averageRating).toFixed(1) + " / 5 · " + data.reviewCount + " đánh giá"
            : "Chưa có đánh giá nào.";
        list.replaceChildren();
        data.reviews.forEach(function (review) {
            var column = document.createElement("article");
            column.className = "col-12";
            var card = document.createElement("div");
            card.className = "border-bottom py-3";
            var heading = document.createElement("div");
            heading.className = "d-flex flex-wrap align-items-center gap-2";
            var author = document.createElement("strong");
            author.textContent = review.reviewerName || "Khách hàng";
            var rating = document.createElement("span");
            rating.className = "text-warning";
            rating.textContent = "★".repeat(Number(review.rating) || 0) + "☆".repeat(5 - (Number(review.rating) || 0));
            var verified = document.createElement("span");
            verified.className = "badge text-bg-success";
            verified.textContent = "Đã mua hàng";
            var date = document.createElement("small");
            date.className = "text-secondary";
            date.textContent = dateLabel(review.createdAt);
            heading.append(author, rating, verified, date);
            var comment = document.createElement("p");
            comment.className = "mb-1 mt-2";
            comment.textContent = review.comment;
            card.append(heading, comment);
            if (review.adminReply) {
                var reply = document.createElement("p");
                reply.className = "alert alert-light border mt-2 mb-0 py-2";
                reply.textContent = "Phản hồi cửa hàng: " + review.adminReply;
                card.appendChild(reply);
            }
            column.appendChild(card);
            list.appendChild(column);
        });
    }

    async function loadReviews() {
        var data = await window.TechPartsAPI.request("/api/reviews?sku=" + encodeURIComponent(sku));
        renderReviews(data);
    }

    function showEligibilityMessage(message, type, showLoginLink) {
        notice.replaceChildren();
        notice.appendChild(document.createTextNode(message + " "));
        if (showLoginLink) {
            var link = document.createElement("a");
            link.href = "login.html?next=" + encodeURIComponent("product-detail.html?sku=" + sku) + "&authRequired=1";
            link.textContent = "Đăng nhập";
            notice.appendChild(link);
        }
        notice.className = "alert alert-" + (type || "info") + " py-2";
        notice.hidden = false;
    }

    async function loadEligibility() {
        writeButton.hidden = true;
        form.hidden = true;
        eligibleOrders = [];
        try {
            var result = await window.TechPartsAPI.request("/api/reviews/eligibility?sku=" + encodeURIComponent(sku));
            if (result.eligible) {
                eligibleOrders = result.orders;
                orderSelect.replaceChildren();
                eligibleOrders.forEach(function (order) {
                    var option = document.createElement("option");
                    option.value = order.id;
                    option.textContent = "Đơn " + order.id + (order.date ? " · " + order.date : "");
                    orderSelect.appendChild(option);
                });
                notice.hidden = true;
                writeButton.hidden = false;
            } else if (result.reason === "already_reviewed") {
                showEligibilityMessage("Bạn đã gửi đánh giá cho các đơn hàng đã giao của sản phẩm này.", "secondary", false);
            } else {
                showEligibilityMessage(
                    "Bạn cần mua và nhận được sản phẩm này trước khi có thể đánh giá.",
                    "info",
                    result.reason === "login_required"
                );
            }
        } catch (error) {
            showEligibilityMessage(error.message || "Không thể kiểm tra điều kiện đánh giá.", "danger", false);
        }
    }

    writeButton.addEventListener("click", function () {
        form.hidden = false;
        commentInput.focus();
    });

    form.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!eligibleOrders.length || !currentRating || !commentInput.value.trim()) {
            showEligibilityMessage("Chọn số sao và nhập nhận xét trước khi gửi.", "warning", false);
            return;
        }
        submitButton.disabled = true;
        try {
            await window.TechPartsAPI.request("/api/reviews", {
                method: "POST",
                body: {
                    productSku: sku,
                    orderId: orderSelect.value,
                    rating: currentRating,
                    comment: commentInput.value.trim()
                }
            });
            form.reset();
            setRating(0);
            await Promise.all([loadReviews(), loadEligibility(), window.ProductStore.refresh()]);
            setNotice("Cảm ơn bạn đã chia sẻ đánh giá đã xác minh.", "success");
        } catch (error) {
            showEligibilityMessage(error.message || "Không thể gửi đánh giá.", "danger", error.status === 401);
        } finally {
            submitButton.disabled = false;
        }
    });

    initializeStars();
    if (!sku) {
        showEligibilityMessage("Không xác định được mã sản phẩm.", "danger", false);
        return;
    }
    window.ProductStore.ready.then(function () {
        if (!window.ProductStore.getBySku(sku)) throw new Error("Không tìm thấy sản phẩm.");
        return Promise.all([loadReviews(), loadEligibility()]);
    }).catch(function (error) {
        console.error("Could not initialize product reviews:", error);
        showEligibilityMessage(error.message || "Không thể tải đánh giá.", "danger", false);
    });
})();

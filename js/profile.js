(function () {
    var addresses = [];
    var user = null;
    var addressForm = document.getElementById("addressForm");
    var modalCallback = null;

    function showError(message) {
        if (typeof window.showModal === "function") {
            window.showModal("error", "Không thể thực hiện", message);
        } else {
            window.alert(message);
        }
    }

    window.showModal = function (type, title, message, callback) {
        document.getElementById("modalIcon").textContent = type === "success" ? "✅" : "❌";
        document.getElementById("modalTitle").textContent = title;
        document.getElementById("modalMessage").textContent = message;
        document.getElementById("modalBtn").className = type === "success"
            ? "btn btn-success w-100 fw-bold py-2"
            : "btn btn-danger w-100 fw-bold py-2";
        document.getElementById("alertModal").style.display = "flex";
        modalCallback = callback || null;
    };

    window.closeModal = function () {
        document.getElementById("alertModal").style.display = "none";
        if (modalCallback) {
            var callback = modalCallback;
            modalCallback = null;
            callback();
        }
    };

    function renderAddresses() {
        var target = document.getElementById("addressList");
        target.replaceChildren();
        if (!addresses.length) {
            target.textContent = "Chưa lưu địa chỉ nào.";
            return;
        }
        addresses.forEach(function (address) {
            var row = document.createElement("div");
            row.className = "d-flex justify-content-between align-items-center gap-2 border rounded p-2 mb-2";
            var label = document.createElement("span");
            label.textContent = address.value;
            var remove = document.createElement("button");
            remove.type = "button";
            remove.className = "btn btn-outline-danger btn-sm";
            remove.textContent = "Xóa";
            remove.addEventListener("click", function () { window.removeAddress(address.id); });
            row.append(label, remove);
            target.appendChild(row);
        });
    }

    async function loadAddresses() {
        var result = await window.TechPartsAPI.request("/api/addresses");
        addresses = result.addresses;
        renderAddresses();
    }

    async function renderAccountActivity() {
        var reviewTarget = document.getElementById("myReviews");
        reviewTarget.replaceChildren();
        var reviews = [];
        try {
            reviews = (await window.TechPartsAPI.request("/api/reviews/mine")).reviews;
        } catch (error) {
            reviewTarget.textContent = error.message || "Không thể tải đánh giá của bạn.";
        }
        if (!reviews.length) {
            if (!reviewTarget.textContent) reviewTarget.textContent = "Bạn chưa có đánh giá nào.";
        } else {
            reviews.forEach(function (review) {
                var row = document.createElement("div");
                row.className = "border-bottom py-2";
                var title = document.createElement("strong");
                title.textContent = review.productName || "";
                var stars = document.createElement("span");
                stars.className = "text-warning ms-2";
                stars.textContent = "★".repeat(Math.max(0, Math.min(5, Number(review.rating) || 0)));
                var meta = document.createElement("small");
                meta.className = "d-block text-secondary";
                meta.textContent = new Date(Number(review.createdAt)).toLocaleDateString("vi-VN") +
                    " · " + (review.status === "visible" ? "Đang hiển thị" : "Đã ẩn");
                var comment = document.createElement("p");
                comment.className = "mb-1";
                comment.textContent = review.comment || "";
                row.append(title, stars, meta, comment);
                if (review.adminReply) {
                    var reply = document.createElement("p");
                    reply.className = "small text-primary mb-1";
                    reply.textContent = "Phản hồi cửa hàng: " + review.adminReply;
                    row.appendChild(reply);
                }
                reviewTarget.appendChild(row);
            });
        }

        var favorites = window.StoreFavorites.read();
        var favoriteTarget = document.getElementById("favoriteList");
        favoriteTarget.replaceChildren();
        if (!favorites.length) {
            favoriteTarget.textContent = "Chưa có sản phẩm yêu thích.";
            return;
        }
        favorites.forEach(function (name) {
            var item = document.createElement("div");
            item.className = "d-flex justify-content-between align-items-center gap-2 border-bottom py-2";
            var label = document.createElement("span");
            label.textContent = name;
            var remove = document.createElement("button");
            remove.type = "button";
            remove.className = "btn btn-outline-danger btn-sm";
            remove.textContent = "Bỏ yêu thích";
            remove.addEventListener("click", async function () {
                window.StoreFavorites.toggle(name);
                await renderAccountActivity();
            });
            item.append(label, remove);
            favoriteTarget.appendChild(item);
        });
    }

    window.removeAddress = async function (id) {
        try {
            await window.TechPartsAPI.request("/api/addresses/" + encodeURIComponent(id), { method: "DELETE" });
            addresses = addresses.filter(function (address) { return address.id !== id; });
            renderAddresses();
        } catch (error) {
            showError(error.message || "Không thể xóa địa chỉ.");
        }
    };

    window.updateProfile = async function () {
        var details = {
            name: document.getElementById("profName").value.trim(),
            email: document.getElementById("profEmail").value.trim(),
            phone: document.getElementById("profPhone").value.trim()
        };
        try {
            var result = await window.TechPartsAPI.request("/api/profile", { method: "PATCH", body: details });
            user = result.user;
            window.TechPartsAuth.setSessionUser(user);
            document.getElementById("welcomeName").textContent = "Chào, " + user.name + "!";
            window.showModal("success", "Thành công", "Thông tin tài khoản đã được cập nhật.");
        } catch (error) {
            showError(error.message || "Không thể cập nhật thông tin tài khoản.");
        }
    };

    window.changePassword = async function () {
        var currentPassword = document.getElementById("oldPass").value;
        var newPassword = document.getElementById("newPass").value;
        var confirmation = document.getElementById("confirmNewPass").value;
        if (!currentPassword || !newPassword || !confirmation) {
            showError("Vui lòng điền đầy đủ các ô mật khẩu.");
            return;
        }
        if (newPassword.length < 8) {
            showError("Mật khẩu mới phải có ít nhất 8 ký tự.");
            return;
        }
        if (newPassword !== confirmation) {
            showError("Mật khẩu xác nhận không khớp.");
            return;
        }
        try {
            var result = await window.TechPartsAPI.request("/api/password", {
                method: "POST",
                body: { currentPassword: currentPassword, newPassword: newPassword }
            });
            window.TechPartsAuth.setSessionUser(result.user);
            window.showModal("success", "Thành công", "Mật khẩu đã được cập nhật.", function () {
                document.getElementById("oldPass").value = "";
                document.getElementById("newPass").value = "";
                document.getElementById("confirmNewPass").value = "";
            });
        } catch (error) {
            showError(error.message || "Không thể cập nhật mật khẩu.");
        }
    };

    async function initialize() {
        document.getElementById("favoriteList").textContent = "Chưa có sản phẩm yêu thích.";
        document.getElementById("myReviews").textContent = "Bạn chưa có đánh giá nào.";
        try {
            user = await window.TechPartsAuth.getSession(true);
            if (!user || user.role !== "user") {
                window.location.replace(user ? "admin.html" : "login.html?next=profile.html&authRequired=1");
                return;
            }
            document.getElementById("welcomeName").textContent = "Chào, " + user.name + "!";
            document.getElementById("profName").value = user.name || "";
            document.getElementById("profEmail").value = user.email || "";
            document.getElementById("profPhone").value = user.phone || "";
            await renderAccountActivity();

            var replacementForm = addressForm.cloneNode(true);
            addressForm.replaceWith(replacementForm);
            addressForm = replacementForm;
            addressForm.addEventListener("submit", async function (event) {
                event.preventDefault();
                var input = document.getElementById("newAddress");
                try {
                    await window.TechPartsAPI.request("/api/addresses", {
                        method: "POST",
                        body: { address: input.value.trim() }
                    });
                    addressForm.reset();
                    await loadAddresses();
                } catch (error) {
                    showError(error.message || "Không thể lưu địa chỉ.");
                }
            });
            try {
                await loadAddresses();
            } catch (error) {
                console.error("Could not load account addresses:", error);
                document.getElementById("addressList").textContent = "Không thể tải địa chỉ. Vui lòng thử lại.";
            }
            document.body.hidden = false;
        } catch (error) {
            console.error("Could not verify the account session:", error);
            document.body.hidden = true;
            window.location.replace("login.html?next=profile.html&authRequired=1");
        }
    }

    window.addEventListener("techparts:clear-private-view", function () {
        document.body.hidden = true;
        document.getElementById("addressList").replaceChildren();
        document.getElementById("favoriteList").replaceChildren();
        document.getElementById("myReviews").replaceChildren();
        window.location.replace("login.html?next=profile.html");
    });

    initialize();
})();

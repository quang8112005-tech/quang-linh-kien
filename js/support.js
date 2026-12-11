(function () {
    function currentUser() {
        return JSON.parse(localStorage.getItem("currentUser") || "null");
    }

    function identity(user) {
        return user && (user.username || user.name || user.email || user.fullName);
    }

    function escapeHTML(value) {
        return String(value || "").replace(/[&<>"']/g, function (char) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
        });
    }

    window.suggestBuild = function () {
        var budget = Number(document.getElementById("budget").value);
        var target = document.getElementById("buildSuggestion");
        if (!Number.isFinite(budget) || budget < 5000000) {
            target.textContent = "Vui lòng nhập ngân sách từ 5.000.000đ.";
            return;
        }
        var useCase = budget < 12000000
            ? "Văn phòng/học tập: dành khoảng 35% cho CPU + mainboard, 15% RAM, 15% SSD, phần còn lại cho nguồn, vỏ và màn hình."
            : budget < 25000000
            ? "Gaming phổ thông: ưu tiên khoảng 30% VGA, 25% CPU + mainboard, 10% RAM, 8% SSD; dành ngân sách cho nguồn và màn hình."
            : "Gaming/đồ họa: cân đối 35% VGA, 25% CPU + mainboard, 10% RAM, 8% SSD; kiểm tra tản nhiệt và nguồn phù hợp.";
        target.textContent = "Gợi ý tham khảo cho " + budget.toLocaleString("vi-VN") + "đ — " + useCase + " Hãy gửi câu hỏi để được kiểm tra tính tương thích.";
    };

    function renderQuestions() {
        var user = currentUser();
        var target = document.getElementById("myQuestions");
        if (!user || !identity(user)) return;
        var requests = JSON.parse(localStorage.getItem("consultations") || "[]");
        var mine = requests.filter(function (request) { return request.userKey === identity(user); });
        target.innerHTML = mine.length ? mine.map(function (request) {
            return '<article class="border-bottom py-3"><strong>' + escapeHTML(request.topic) + '</strong> <span class="badge text-bg-secondary">' + escapeHTML(request.status || "Chờ phản hồi") + '</span><p class="mb-1">' + escapeHTML(request.question) + '</p><small class="text-muted">Phản hồi: ' + escapeHTML(request.reply || "Chưa có phản hồi") + '</small></article>';
        }).join("") : "Bạn chưa gửi câu hỏi nào.";
    }

    var user = currentUser();
    if (user) {
        document.getElementById("questionName").value = user.name || user.fullName || "";
        document.getElementById("questionContact").value = user.email || user.phone || "";
    }

    document.getElementById("questionForm").addEventListener("submit", function (event) {
        event.preventDefault();
        var name = document.getElementById("questionName").value.trim();
        var contact = document.getElementById("questionContact").value.trim();
        var question = document.getElementById("questionText").value.trim();
        if (!name || !contact || !question) return;
        var requests = JSON.parse(localStorage.getItem("consultations") || "[]");
        requests.push({
            id: "TV" + Date.now(),
            userKey: identity(user) || contact,
            name: name,
            contact: contact,
            topic: document.getElementById("questionTopic").value,
            question: question,
            status: "Chờ phản hồi",
            reply: "",
            date: new Date().toISOString()
        });
        localStorage.setItem("consultations", JSON.stringify(requests));
        this.reset();
        alert("Đã lưu câu hỏi. Cửa hàng sẽ phản hồi sau khi tiếp nhận; không có nhân viên trực tuyến.");
        renderQuestions();
    });

    window.addEventListener("storage", renderQuestions);
    window.suggestBuild();
    renderQuestions();
})();

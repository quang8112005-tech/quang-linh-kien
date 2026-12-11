(function () {
    document.body.hidden = true;

    function loadApiClient() {
        if (window.TechPartsAPI && window.TechPartsAuth) return Promise.resolve();
        return new Promise(function (resolve, reject) {
            var script = document.createElement("script");
            script.src = "js/api-client.js";
            script.onload = resolve;
            script.onerror = function () { reject(new Error("Could not load the authentication client.")); };
            document.head.appendChild(script);
        });
    }

    loadApiClient().then(function () {
        return window.TechPartsAuth.getSession();
    }).then(function (user) {
        if (!user || user.role !== "admin") {
            window.location.replace("admin-login.html");
            return;
        }
        document.body.hidden = false;
        window.dispatchEvent(new CustomEvent("techparts:admin-authenticated", { detail: user }));
    }).catch(function (error) {
        console.error("Could not verify the administrator session:", error);
        var guard = document.getElementById("adminGuard");
        if (guard) {
            guard.hidden = false;
            guard.textContent = "Không thể xác minh phiên quản trị. Hãy tải lại trang hoặc đăng nhập lại.";
        } else {
            window.location.replace("admin-login.html");
        }
    });

    window.addEventListener("techparts:clear-private-view", function () {
        document.body.hidden = true;
        window.location.replace("admin-login.html");
    });
})();

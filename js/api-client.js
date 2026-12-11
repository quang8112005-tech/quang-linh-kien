(function () {
    var sessionUser = null;
    var sessionPromise = null;
    var localHosts = ["127.0.0.1", "localhost"];
    var pageHost = window.location.hostname.toLowerCase();
    var apiBaseUrl = window.TECHPARTS_API_BASE_URL || (
        window.location.protocol === "http:" &&
        localHosts.indexOf(pageHost) !== -1 &&
        window.location.port !== "8765"
            ? window.location.protocol + "//" + window.location.hostname + ":8765"
            : ""
    );
    var apiOrigin = apiBaseUrl ? new URL(apiBaseUrl, window.location.href).origin : window.location.origin;
    var crossOriginApi = apiOrigin !== window.location.origin;

    function apiUrl(path) {
        if (!apiBaseUrl) return path;
        return apiBaseUrl.replace(/\/+$/, "") + (path.charAt(0) === "/" ? path : "/" + path);
    }

    function apiError(message, status) {
        var error = new Error(message);
        error.status = status;
        return error;
    }

    async function request(path, options) {
        var config = options || {};
        var headers = new Headers(config.headers || {});
        var hasBody = config.body !== undefined;
        if (hasBody && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
        headers.set("Accept", "application/json");
        var response;
        try {
            response = await fetch(apiUrl(path), {
                method: config.method || (hasBody ? "POST" : "GET"),
                credentials: crossOriginApi ? "include" : "same-origin",
                cache: "no-store",
                headers: headers,
                body: hasBody ? (typeof config.body === "string" ? config.body : JSON.stringify(config.body)) : undefined
            });
        } catch (cause) {
            var unavailable = apiError(
                "Không kết nối được máy chủ TechPartsVN. Hãy chạy `npm start` trong thư mục dự án rồi mở http://127.0.0.1:8765.",
                0
            );
            unavailable.cause = cause;
            throw unavailable;
        }
        if (!(response.headers.get("Content-Type") || "").toLowerCase().includes("application/json")) {
            throw apiError(
                "Máy chủ API chưa chạy hoặc website đang được mở từ một máy chủ tĩnh. Hãy chạy `npm start` và mở http://127.0.0.1:8765.",
                response.status
            );
        }
        var payload;
        try {
            payload = await response.json();
        } catch (cause) {
            var invalidResponse = apiError("Máy chủ trả về dữ liệu không hợp lệ. Vui lòng khởi động lại backend.", response.status);
            invalidResponse.cause = cause;
            throw invalidResponse;
        }
        if (!response.ok) throw apiError(payload.error || "Request failed.", response.status);
        return payload;
    }

    function notifySessionUser(user) {
        sessionUser = user || null;
        var stored = localStorage.getItem("currentUser");
        if (sessionUser) {
            var serialized = JSON.stringify(sessionUser);
            if (stored !== serialized) localStorage.setItem("currentUser", serialized);
        } else if (stored !== null) {
            localStorage.removeItem("currentUser");
        }
        window.dispatchEvent(new CustomEvent("techparts:auth-changed", { detail: sessionUser }));
    }

    function setSessionUser(user) {
        sessionPromise = null;
        notifySessionUser(user);
    }

    async function login(identifier, password) {
        var payload = await request("/api/login", {
            method: "POST",
            body: { identifier: identifier, password: password }
        });
        setSessionUser(payload.user);
        return payload.user;
    }

    async function register(details) {
        var payload = await request("/api/register", { method: "POST", body: details });
        setSessionUser(payload.user);
        return payload.user;
    }

    async function getSession(forceRefresh) {
        if (forceRefresh) sessionPromise = null;
        if (sessionPromise) return sessionPromise;
        sessionPromise = request("/api/me").then(function (payload) {
            notifySessionUser(payload.user);
            return payload.user;
        }).catch(function (error) {
            if (error.status === 401) {
                notifySessionUser(null);
                return null;
            }
            sessionPromise = null;
            throw error;
        });
        return sessionPromise;
    }

    async function logout() {
        try {
            await request("/api/logout", { method: "POST", body: {} });
        } finally {
            setSessionUser(null);
            sessionStorage.removeItem("toCheckout");
            sessionStorage.removeItem("checkoutPromoDiscount");
            sessionStorage.removeItem("checkoutPromoCode");
            sessionStorage.removeItem("pendingOrderIdempotencyKey");
            window.dispatchEvent(new Event("techparts:clear-private-view"));
        }
    }

    window.TechPartsAPI = { request: request, baseUrl: apiBaseUrl || window.location.origin };
    window.TechPartsAuth = {
        getSession: getSession,
        login: login,
        register: register,
        logout: logout,
        setSessionUser: setSessionUser,
        currentUser: function () { return sessionUser; }
    };

    window.addEventListener("storage", function (event) {
        if (event.key !== "currentUser") return;
        sessionUser = null;
        sessionPromise = null;
        window.dispatchEvent(new Event("techparts:clear-private-view"));
        getSession(true).catch(function (error) {
            console.error("Could not refresh the account session:", error);
        });
    });
})();

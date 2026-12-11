(function () {
    var STORAGE_KEY = "techpartsChatConversationsV1";
    var GUEST_ID_KEY = "techpartsChatGuestId";

    function parseConversations() {
        var stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        return stored && typeof stored === "object" && !Array.isArray(stored) ? stored : {};
    }

    function createId(prefix) {
        var id = window.crypto && typeof window.crypto.randomUUID === "function"
            ? window.crypto.randomUUID()
            : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
        return prefix + "-" + id;
    }

    function customerIdentity() {
        var user = JSON.parse(localStorage.getItem("currentUser") || "null");
        if (user && user.id) {
            return { id: "account-" + String(user.id), name: user.name || user.fullName || user.email || "Khách hàng" };
        }
        if (user && (user.email || user.phone)) {
            return { id: "contact-" + String(user.email || user.phone).trim().toLowerCase(), name: user.name || user.fullName || "Khách hàng" };
        }
        var guestId = localStorage.getItem(GUEST_ID_KEY);
        if (!guestId) {
            guestId = createId("guest");
            localStorage.setItem(GUEST_ID_KEY, guestId);
        }
        return { id: guestId, name: "Khách vãng lai" };
    }

    function saveConversations(conversations, changedConversation) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
        window.dispatchEvent(new CustomEvent("techparts:chat-updated", { detail: changedConversation || null }));
    }

    function ensureConversation(conversationId) {
        var identity = customerIdentity();
        var id = conversationId || identity.id;
        var conversations = parseConversations();
        var conversation = conversations[id];
        if (!conversation) {
            var now = new Date().toISOString();
            conversation = {
                id: id,
                customerId: identity.id,
                customerName: identity.name,
                createdAt: now,
                updatedAt: now,
                closed: false,
                messages: []
            };
            conversations[id] = conversation;
            saveConversations(conversations, conversation);
        } else if (conversation.customerId !== identity.id) {
            throw new Error("Không thể truy cập cuộc trò chuyện của khách hàng khác.");
        }
        return conversation;
    }

    function getForCurrentCustomer() {
        var identity = customerIdentity();
        return parseConversations()[identity.id] || null;
    }

    function listForAdmin() {
        var conversations = parseConversations();
        return Object.keys(conversations).map(function (id) {
            return conversations[id];
        }).sort(function (a, b) {
            return String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""));
        });
    }

    function send(conversationId, sender, content, productSku) {
        if (sender !== "customer" && sender !== "admin" && sender !== "system") throw new TypeError("Vai trò người gửi không hợp lệ.");
        var text = String(content || "").trim();
        var sku = String(productSku || "").trim();
        if (!text && !sku) throw new Error("Vui lòng nhập tin nhắn hoặc mã sản phẩm.");
        if (text.length > 2000 || sku.length > 80) throw new Error("Tin nhắn hoặc mã sản phẩm vượt quá giới hạn.");

        var conversations = parseConversations();
        var conversation = conversations[conversationId];
        if (!conversation) throw new Error("Không tìm thấy cuộc trò chuyện.");
        if (sender === "customer" && conversation.customerId !== customerIdentity().id) {
            throw new Error("Không thể gửi tin nhắn vào cuộc trò chuyện của khách hàng khác.");
        }
        if (conversation.closed && sender === "admin") throw new Error("Cuộc trò chuyện đã đóng.");
        if (conversation.closed && sender === "customer") conversation.closed = false;

        var message = {
            id: createId("message"),
            sender: sender,
            text: text,
            productSku: sku,
            createdAt: new Date().toISOString(),
            status: "saved_local"
        };
        conversation.messages.push(message);
        conversation.updatedAt = message.createdAt;
        if (sender === "customer") conversation.unreadCount = Number(conversation.unreadCount || 0) + 1;
        conversations[conversationId] = conversation;
        saveConversations(conversations, conversation);
        return message;
    }

    function markRead(conversationId, reader) {
        if (reader !== "customer" && reader !== "admin") throw new TypeError("Vai trò người đọc không hợp lệ.");
        var conversations = parseConversations();
        var conversation = conversations[conversationId];
        if (!conversation) return null;
        if (reader === "customer" && conversation.customerId !== customerIdentity().id) {
            throw new Error("Không thể truy cập cuộc trò chuyện của khách hàng khác.");
        }
        var changed = false;
        var now = new Date().toISOString();
        conversation.messages.forEach(function (message) {
            if (message.sender !== reader && message.status !== "read") {
                message.status = "read";
                message.readAt = now;
                changed = true;
            }
        });
        if (reader === "admin" && Number(conversation.unreadCount || 0) !== 0) {
            conversation.unreadCount = 0;
            changed = true;
        }
        if (changed) {
            saveConversations(conversations, conversation);
        }
        return conversation;
    }

    function close(conversationId, shouldClose) {
        var conversations = parseConversations();
        var conversation = conversations[conversationId];
        if (!conversation) throw new Error("Không tìm thấy cuộc trò chuyện.");
        conversation.closed = Boolean(shouldClose);
        conversation.updatedAt = new Date().toISOString();
        conversations[conversationId] = conversation;
        saveConversations(conversations, conversation);
        return conversation;
    }

    window.TechPartsChat = {
        storageKey: STORAGE_KEY,
        customerIdentity: customerIdentity,
        ensureConversation: ensureConversation,
        getForCurrentCustomer: getForCurrentCustomer,
        listForAdmin: listForAdmin,
        send: send,
        markRead: markRead,
        close: close
    };
})();

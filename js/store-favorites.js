(function () {
    function identity() {
        var user = JSON.parse(localStorage.getItem("currentUser") || "null");
        return user && user.id || "guest";
    }

    function key() {
        return "favoriteProducts_" + identity();
    }

    function read() {
        var stored = JSON.parse(localStorage.getItem(key()) || "null");
        return Array.isArray(stored) ? stored : [];
    }

    function save(list) {
        localStorage.setItem(key(), JSON.stringify(list));
        return list;
    }

    window.StoreFavorites = {
        read: read,
        save: save,
        toggle: function (name) {
            var list = read();
            var index = list.indexOf(name);
            if (index === -1) list.push(name);
            else list.splice(index, 1);
            return save(list);
        }
    };
})();

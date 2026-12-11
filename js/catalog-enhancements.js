(function () {
    function favorites() {
        return window.StoreFavorites.read();
    }

    function brandFor(item) {
        if (item.dataset.brand) return item.dataset.brand;
        var heading = item.querySelector("h3, h5, h6");
        var name = heading ? heading.textContent : "";
        var brands = ["Intel", "Gigabyte", "Kingston", "Samsung", "Logitech", "ASUS", "HyperX", "Corsair"];
        return brands.find(function (brand) {
            return name.toLocaleLowerCase("vi").includes(brand.toLocaleLowerCase("vi"));
        }) || "Khác";
    }

    function refresh() {
        var items = Array.from(document.querySelectorAll(".item-box"));
        var current = document.getElementById("filterBrand").value;
        var brandSelect = document.getElementById("filterBrand");
        var brandNames = new Set(items.map(function (item) {
            item.dataset.brand = brandFor(item);
            return item.dataset.brand;
        }));
        brandSelect.innerHTML = '<option value="all">Tất cả thương hiệu</option>';
        Array.from(brandNames).sort().forEach(function (brand) {
            var option = document.createElement("option");
            option.value = brand;
            option.textContent = brand;
            brandSelect.appendChild(option);
        });
        if (Array.from(brandNames).indexOf(current) !== -1) brandSelect.value = current;

        var saved = favorites();
        items.forEach(function (item) {
            var name = (item.querySelector("h3, h5, h6") || {}).textContent || "";
            var card = item.querySelector(".product-card");
            if (!card || card.querySelector(".favorite-toggle")) return;
            var button = document.createElement("button");
            button.type = "button";
            button.className = "favorite-toggle btn btn-sm btn-light";
            button.textContent = saved.indexOf(name) !== -1 ? "♥ Đã lưu" : "♡ Yêu thích";
            button.setAttribute("aria-pressed", String(saved.indexOf(name) !== -1));
            button.addEventListener("click", function () {
                window.StoreFavorites.toggle(name);
                refresh();
                if (typeof window.filterProducts === "function") window.filterProducts();
            });
            card.insertBefore(button, card.firstChild);
        });
    }

    refresh();
    if (typeof window.filterProducts === "function") window.filterProducts();
    window.addEventListener("techparts:catalog-rendered", refresh);
    window.addEventListener("storage", refresh);
})();

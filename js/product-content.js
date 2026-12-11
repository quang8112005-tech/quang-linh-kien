(function (root, factory) {
    var content = factory();
    if (typeof module === "object" && module.exports) module.exports = content;
    if (root) root.TechPartsProductContent = content;
}(typeof globalThis !== "undefined" ? globalThis : this, function () {
    var updating = "Đang cập nhật";
    var fields = {
        cpu: ["Hãng sản xuất", "Model", "Dòng chip", "Số nhân", "Số luồng", "Xung nhịp", "Bộ nhớ đệm", "Socket", "Công suất tiêu thụ"],
        vga: ["Hãng sản xuất", "Model", "Model GPU", "Dung lượng VRAM", "Loại bộ nhớ", "Giao tiếp", "Cổng kết nối", "Tính năng đồ họa"],
        ram: ["Hãng sản xuất", "Model", "Dung lượng", "Loại RAM", "Bus", "Độ trễ", "Điện áp", "Tương thích"],
        ssd: ["Hãng sản xuất", "Model", "Dung lượng", "Chuẩn giao tiếp", "Tốc độ đọc", "Tốc độ ghi", "Kích thước", "Công nghệ lưu trữ"],
        mainboard: ["Hãng sản xuất", "Model", "Socket CPU", "Chipset", "Chuẩn RAM", "Khe cắm mở rộng", "Kết nối lưu trữ", "Cổng kết nối"],
        psu: ["Hãng sản xuất", "Model", "Công suất", "Chuẩn hiệu suất", "Chuẩn kích thước", "Đầu cấp nguồn", "Công nghệ bảo vệ"],
        cooler: ["Hãng sản xuất", "Model", "Loại tản nhiệt", "Kích thước", "Khả năng tương thích", "Quạt/Radiator"],
        case: ["Hãng sản xuất", "Model", "Kích thước", "Chất liệu", "Chuẩn mainboard", "Khả năng lắp quạt", "Khả năng lắp tản nhiệt", "Không gian linh kiện"],
        mouse: ["Hãng sản xuất", "Model", "Cảm biến", "Nút bấm", "Kết nối", "Trọng lượng"],
        keyboard: ["Hãng sản xuất", "Model", "Loại switch", "Bố cục", "Kết nối", "Đèn nền"],
        headset: ["Hãng sản xuất", "Model", "Kiểu tai nghe", "Micro", "Âm thanh", "Kết nối"]
    };

    var records = {
        "CPU-I5-14400F": {
            model: "Intel Core i5-14400F",
            overview: "CPU desktop thế hệ 14 với thiết kế 6 P-core và 4 E-core. Mẫu này có 10 nhân, 16 luồng và xung tối đa 4.7GHz theo thông tin sản phẩm hiện có; hậu tố F yêu cầu card đồ họa rời.",
            highlights: ["10 nhân gồm 6 P-core và 4 E-core, 16 luồng.", "Xung tối đa 4.7GHz.", "Cần card đồ họa rời để xuất hình."],
            technology: ["Thiết kế kết hợp P-core và E-core."],
            advantages: ["Thông tin 10 nhân/16 luồng và xung tối đa được ghi nhận cho đúng model.", "Phù hợp cấu hình desktop có GPU rời."],
            suitableFor: "Chơi game và xử lý đa nhiệm trên cấu hình có card đồ họa rời.",
            targetCustomers: "Người xây dựng PC Intel thế hệ 14 và đã có kế hoạch dùng GPU rời.",
            specs: { "Hãng sản xuất": "Intel", "Dòng chip": "Intel Core i5 thế hệ 14", "Số nhân": "10 (6 P-core + 4 E-core)", "Số luồng": "16", "Xung nhịp": "Tối đa 4.7GHz" }
        },
        "CPU-AMD-R5-7600": {
            model: "AMD Ryzen 5 7600",
            overview: "Bộ xử lý desktop AMD kiến trúc Zen 4, socket AM5, có 6 nhân/12 luồng và xung tối đa 5.1GHz theo dữ liệu sản phẩm. Mô tả hiện có ghi nhận đồ họa tích hợp cơ bản.",
            highlights: ["Kiến trúc Zen 4, 6 nhân và 12 luồng.", "Xung tối đa 5.1GHz.", "Socket AM5; có đồ họa tích hợp cơ bản theo mô tả sản phẩm."],
            technology: ["Kiến trúc Zen 4."],
            advantages: ["Thông số nhân, luồng, xung tối đa và socket đã được ghi nhận cho model.", "Có đồ họa tích hợp cơ bản theo dữ liệu hiện có."],
            suitableFor: "Cấu hình chơi game và làm việc; có thể dùng đồ họa tích hợp cơ bản hoặc kết hợp card rời.",
            targetCustomers: "Người lắp PC nền tảng AM5 muốn dùng CPU Ryzen 5.",
            specs: { "Hãng sản xuất": "AMD", "Dòng chip": "Ryzen 7000, kiến trúc Zen 4", "Số nhân": "6", "Số luồng": "12", "Xung nhịp": "Tối đa 5.1GHz", "Socket": "AM5" }
        },
        "CPU-INTEL-I7-14700KF": {
            model: "Intel Core i7-14700KF",
            overview: "CPU Intel Core i7 thế hệ 14 với 20 nhân, 28 luồng và xung tối đa 5.6GHz theo thông tin sản phẩm. Phiên bản KF không có đồ họa tích hợp và cần card đồ họa rời.",
            highlights: ["20 nhân, 28 luồng.", "Xung tối đa 5.6GHz.", "Phiên bản KF cần GPU rời."],
            technology: ["Thiết kế nhân hiệu năng và nhân tiết kiệm điện; chi tiết phân bổ nhân đang cập nhật."],
            advantages: ["Số nhân, luồng và xung tối đa được ghi nhận theo model.", "Thích hợp hệ thống có card đồ họa rời."],
            suitableFor: "Cấu hình desktop hiệu năng cao cho chơi game và tác vụ đa luồng, cần GPU rời.",
            targetCustomers: "Người dùng nền tảng Intel Core thế hệ 14 có nhu cầu CPU Core i7.",
            specs: { "Hãng sản xuất": "Intel", "Dòng chip": "Intel Core i7 thế hệ 14", "Số nhân": "20", "Số luồng": "28", "Xung nhịp": "Tối đa 5.6GHz" }
        },
        "GPU-ASUS-RTX4060TI-8G": {
            model: "ASUS Dual GeForce RTX 4060 Ti 8GB",
            overview: "Card ASUS Dual sử dụng GPU GeForce RTX 4060 Ti với 8GB GDDR6 và thiết kế hai quạt theo thông tin hiện có. Mô tả sản phẩm nêu hỗ trợ Ray Tracing và DLSS.",
            highlights: ["GPU GeForce RTX 4060 Ti, VRAM 8GB GDDR6.", "Thiết kế tản nhiệt hai quạt.", "Hỗ trợ Ray Tracing và DLSS theo mô tả sản phẩm."],
            technology: ["Ray Tracing.", "DLSS; phiên bản cụ thể đang cập nhật."],
            advantages: ["Dung lượng VRAM và loại bộ nhớ được ghi nhận theo tên sản phẩm.", "Thiết kế ASUS Dual hai quạt."],
            suitableFor: "Chơi game và xử lý đồ họa trên máy tính để bàn; cần kiểm tra kích thước card và nguồn trước khi lắp.",
            targetCustomers: "Người cần GPU GeForce RTX 4060 Ti bản ASUS Dual.",
            specs: { "Hãng sản xuất": "ASUS", "Model GPU": "GeForce RTX 4060 Ti", "Dung lượng VRAM": "8GB", "Loại bộ nhớ": "GDDR6", "Tính năng đồ họa": "Ray Tracing, DLSS" }
        },
        "GPU-RTX4060-8G": {
            model: "Gigabyte GeForce RTX 4060 8GB",
            overview: "Card đồ họa Gigabyte dùng GPU GeForce RTX 4060, bộ nhớ 8GB GDDR6. Thông tin mô tả hiện có nêu Ray Tracing, DLSS 3 và các nhu cầu chơi game Full HD, dựng hình.",
            highlights: ["GeForce RTX 4060 với 8GB GDDR6.", "Hỗ trợ Ray Tracing và DLSS 3 theo mô tả sản phẩm.", "Được giới thiệu cho chơi game Full HD và ứng dụng sáng tạo."],
            technology: ["Ray Tracing.", "DLSS 3."],
            advantages: ["Thông tin VRAM và công nghệ được lấy từ mô tả hiện có.", "Phù hợp các cấu hình hướng đến chơi game Full HD."],
            suitableFor: "Chơi game Full HD, dựng hình và tăng tốc ứng dụng sáng tạo theo mô tả sản phẩm.",
            targetCustomers: "Người cần card Gigabyte GeForce RTX 4060 8GB.",
            specs: { "Hãng sản xuất": "Gigabyte", "Model GPU": "GeForce RTX 4060", "Dung lượng VRAM": "8GB", "Loại bộ nhớ": "GDDR6", "Tính năng đồ họa": "Ray Tracing, DLSS 3" }
        },
        "GPU-RTX4070S-12G": {
            model: "Gigabyte GeForce RTX 4070 SUPER 12GB",
            overview: "Card Gigabyte sử dụng GPU GeForce RTX 4070 SUPER, dung lượng VRAM 12GB GDDR6X. Sản phẩm được giới thiệu cho chơi game độ phân giải cao và xử lý đồ họa.",
            highlights: ["GPU GeForce RTX 4070 SUPER.", "VRAM 12GB GDDR6X.", "Hỗ trợ Ray Tracing và DLSS 3 theo mô tả hiện có."],
            technology: ["Ray Tracing.", "DLSS 3."],
            advantages: ["Bộ nhớ 12GB GDDR6X được ghi nhận theo thông tin sản phẩm.", "Dòng RTX SUPER có hỗ trợ các công nghệ đồ họa được nêu trong mô tả."],
            suitableFor: "Chơi game độ phân giải cao và xử lý nội dung đồ họa.",
            targetCustomers: "Người dùng cần card Gigabyte GeForce RTX 4070 SUPER.",
            specs: { "Hãng sản xuất": "Gigabyte", "Model GPU": "GeForce RTX 4070 SUPER", "Dung lượng VRAM": "12GB", "Loại bộ nhớ": "GDDR6X", "Tính năng đồ họa": "Ray Tracing, DLSS 3" }
        },
        "GPU-SAPPHIRE-RX7800XT-16G": {
            model: "Sapphire Radeon RX 7800 XT 16GB",
            overview: "Card Sapphire dùng GPU AMD Radeon RX 7800 XT với 16GB GDDR6. Mô tả hiện có hướng sản phẩm tới chơi game 1440p và xử lý nội dung.",
            highlights: ["GPU AMD Radeon RX 7800 XT.", "VRAM 16GB GDDR6.", "Được giới thiệu cho chơi game 1440p và xử lý nội dung."],
            technology: ["Đang cập nhật."],
            advantages: ["Dung lượng bộ nhớ 16GB được ghi nhận theo tên và mô tả sản phẩm.", "Cần kiểm tra công suất nguồn và kích thước card trước khi lắp."],
            suitableFor: "Chơi game 1440p và xử lý nội dung theo thông tin sản phẩm.",
            targetCustomers: "Người dùng cần card Sapphire Radeon RX 7800 XT.",
            specs: { "Hãng sản xuất": "Sapphire", "Model GPU": "AMD Radeon RX 7800 XT", "Dung lượng VRAM": "16GB", "Loại bộ nhớ": "GDDR6" }
        },
        "RAM-CORSAIR-VENGEANCE-DDR5-32": {
            model: "Corsair Vengeance DDR5 32GB 6000",
            overview: "Kit Corsair Vengeance DDR5 gồm hai thanh 16GB, tổng dung lượng 32GB và tốc độ 6000MT/s theo dữ liệu sản phẩm. Mô tả ghi nhận tản nhiệt nhôm.",
            highlights: ["Tổng dung lượng 32GB, cấu hình 2 × 16GB.", "DDR5, tốc độ 6000MT/s.", "Tản nhiệt nhôm theo mô tả sản phẩm."],
            technology: ["Bộ nhớ DDR5."],
            advantages: ["Bộ kit hai thanh 16GB.", "Thông số dung lượng và tốc độ được ghi nhận theo mô tả hiện có."],
            suitableFor: "Máy tính hỗ trợ DDR5 cần bộ nhớ tổng dung lượng 32GB.",
            targetCustomers: "Người lắp mới hoặc nâng cấp PC có mainboard tương thích DDR5.",
            specs: { "Hãng sản xuất": "Corsair", "Dung lượng": "32GB (2 × 16GB)", "Loại RAM": "DDR5", "Bus": "6000MT/s", "Tương thích": "Nền tảng hỗ trợ DDR5; cấu hình XMP/EXPO cụ thể đang cập nhật." }
        },
        "RAM-KINGSTON-DDR5-16": {
            model: "Kingston DDR5 16GB; mã model cụ thể đang cập nhật",
            overview: "Một thanh RAM Kingston DDR5 dung lượng 16GB, tốc độ 5600MT/s. Mô tả hiện có ghi nhận thiết kế tản nhiệt thấp, phù hợp máy tính hỗ trợ DDR5.",
            highlights: ["Dung lượng 16GB trên một thanh.", "DDR5, tốc độ 5600MT/s.", "Thiết kế tản nhiệt thấp theo mô tả sản phẩm."],
            technology: ["Bộ nhớ DDR5."],
            advantages: ["Một thanh 16GB thuận tiện bổ sung bộ nhớ khi hệ thống còn khe tương thích.", "Cần đối chiếu mainboard và CPU trước khi nâng cấp."],
            suitableFor: "Nâng cấp PC hỗ trợ DDR5, có khe RAM tương thích.",
            targetCustomers: "Người cần bổ sung một thanh RAM Kingston 16GB DDR5.",
            specs: { "Hãng sản xuất": "Kingston", "Dung lượng": "16GB (1 thanh)", "Loại RAM": "DDR5", "Bus": "5600MT/s", "Tương thích": "Máy tính hỗ trợ DDR5; mã kit/part number đang cập nhật." }
        },
        "RAM-KINGSTON-FURY-DDR5-32": {
            model: "Kingston FURY Beast DDR5 32GB 6000",
            overview: "Kit Kingston FURY Beast DDR5 có tổng dung lượng 32GB theo cấu hình 2 × 16GB và tốc độ 6000MT/s. Cần xác nhận hỗ trợ XMP/EXPO của đúng mã kit và mainboard.",
            highlights: ["32GB (2 × 16GB).", "DDR5, tốc độ 6000MT/s.", "Cần kiểm tra hồ sơ XMP/EXPO và danh sách tương thích của mainboard."],
            technology: ["Bộ nhớ DDR5; khả năng bật XMP/EXPO phụ thuộc đúng mã kit và nền tảng."],
            advantages: ["Kit hai thanh cho tổng dung lượng 32GB.", "Tốc độ 6000MT/s được ghi nhận theo tên sản phẩm."],
            suitableFor: "Cấu hình PC DDR5 có mainboard hỗ trợ dung lượng và tốc độ tương ứng.",
            targetCustomers: "Người muốn lắp bộ kit Kingston FURY Beast DDR5 32GB.",
            specs: { "Hãng sản xuất": "Kingston", "Dung lượng": "32GB (2 × 16GB)", "Loại RAM": "DDR5", "Bus": "6000MT/s", "Tương thích": "Kiểm tra XMP/EXPO và danh sách hỗ trợ của mainboard." }
        },
        "SSD-SAMSUNG-990EVO-1T": {
            model: "Samsung 990 EVO Plus 1TB",
            overview: "SSD Samsung 990 EVO Plus định dạng M.2, dung lượng 1TB và giao tiếp NVMe theo thông tin hiện có. Phù hợp làm ổ hệ điều hành, ứng dụng hoặc thư viện game khi máy có khe tương thích.",
            highlights: ["Dung lượng 1TB.", "M.2 NVMe theo mô tả sản phẩm.", "Tốc độ đọc/ghi cụ thể đang cập nhật."],
            technology: ["NVMe; thế hệ PCIe và loại NAND cụ thể đang cập nhật."],
            advantages: ["Dung lượng 1TB phù hợp cài hệ điều hành và lưu ứng dụng.", "Cần xác nhận chuẩn khe M.2 trên thiết bị."],
            suitableFor: "Nâng cấp máy tính có khe M.2 tương thích để cài hệ điều hành, ứng dụng và game.",
            targetCustomers: "Người cần SSD Samsung dung lượng 1TB.",
            specs: { "Hãng sản xuất": "Samsung", "Dung lượng": "1TB", "Chuẩn giao tiếp": "M.2 NVMe" }
        },
        "SSD-SAMSUNG-NVME-1T": {
            model: "Đang cập nhật",
            overview: "Ổ SSD Samsung dung lượng 1TB, giao tiếp NVMe dạng M.2 theo mô tả trong danh mục. Tên model thương mại và tốc độ tuần tự chưa được ghi nhận nên được để trạng thái cập nhật.",
            highlights: ["Dung lượng 1TB.", "Chuẩn NVMe M.2 theo dữ liệu hiện có.", "Model cụ thể và tốc độ đọc/ghi đang cập nhật."],
            technology: ["NVMe; phiên bản PCIe và công nghệ NAND đang cập nhật."],
            advantages: ["Dung lượng 1TB cho hệ điều hành và dữ liệu.", "Cần đối chiếu khe M.2 hỗ trợ NVMe trên mainboard."],
            suitableFor: "Nâng cấp máy tính có khe M.2 NVMe tương thích.",
            targetCustomers: "Người cần SSD Samsung NVMe 1TB; nên xác nhận mã sản phẩm trước khi đặt.",
            specs: { "Hãng sản xuất": "Samsung", "Dung lượng": "1TB", "Chuẩn giao tiếp": "M.2 NVMe" }
        },
        "SSD-WD-BLACK-SN850X-2T": {
            model: "WD_BLACK SN850X NVMe 2TB",
            overview: "SSD WD_BLACK SN850X dung lượng 2TB, định dạng M.2 NVMe PCIe 4.0 theo mô tả hiện có. Tốc độ đọc/ghi cụ thể chưa có trong dữ liệu cửa hàng.",
            highlights: ["Dung lượng 2TB.", "M.2 NVMe PCIe 4.0.", "Tốc độ đọc/ghi và kích thước chính xác đang cập nhật."],
            technology: ["Giao tiếp NVMe PCIe 4.0."],
            advantages: ["Dung lượng 2TB dành cho thư viện game và dữ liệu lớn.", "Cần kiểm tra khe PCIe M.2 và khả năng tản nhiệt của hệ thống."],
            suitableFor: "Máy tính có khe M.2 NVMe PCIe 4.0; dùng cho game và dữ liệu cần truy xuất nhanh.",
            targetCustomers: "Người cần ổ lưu trữ WD_BLACK dung lượng 2TB.",
            specs: { "Hãng sản xuất": "Western Digital", "Dung lượng": "2TB", "Chuẩn giao tiếp": "M.2 NVMe PCIe 4.0" }
        },
        "MB-ASUS-TUF-B650-PLUS-WIFI": {
            model: "ASUS TUF Gaming B650-PLUS WIFI",
            overview: "Mainboard ASUS chuẩn ATX dùng chipset B650 và socket AM5, hỗ trợ RAM DDR5 cùng các CPU Ryzen tương thích theo mô tả sản phẩm. Danh mục cũng ghi nhận Wi-Fi và nhiều khe M.2.",
            highlights: ["Chipset B650, socket AM5.", "Chuẩn ATX và RAM DDR5.", "Có Wi-Fi và nhiều khe M.2 theo mô tả hiện có."],
            technology: ["Kết nối Wi-Fi; phiên bản và cấu hình cụ thể đang cập nhật."],
            advantages: ["Nền tảng AM5/DDR5 theo thông tin sản phẩm.", "Kích thước ATX cần case hỗ trợ chuẩn tương ứng."],
            suitableFor: "Lắp PC dùng CPU Ryzen tương thích socket AM5 và bộ nhớ DDR5.",
            targetCustomers: "Người xây dựng cấu hình AMD trên mainboard ATX ASUS TUF Gaming.",
            specs: { "Hãng sản xuất": "ASUS", "Socket CPU": "AM5", "Chipset": "AMD B650", "Chuẩn RAM": "DDR5", "Kết nối lưu trữ": "Nhiều khe M.2; số lượng cụ thể đang cập nhật", "Cổng kết nối": "Wi-Fi; danh sách cổng I/O đang cập nhật" }
        },
        "MB-MSI-PRO-B760M-A-WIFI": {
            model: "MSI PRO B760M-A WIFI DDR5",
            overview: "Mainboard MSI chuẩn micro-ATX với chipset B760, socket LGA1700 và bộ nhớ DDR5 theo tên/mô tả sản phẩm. Wi-Fi được ghi nhận; chi tiết khe cắm và cổng chưa có trong dữ liệu hiện tại.",
            highlights: ["Chipset B760 và socket LGA1700.", "Chuẩn micro-ATX, bộ nhớ DDR5.", "Tích hợp Wi-Fi theo mô tả sản phẩm."],
            technology: ["Kết nối Wi-Fi; phiên bản đang cập nhật."],
            advantages: ["Kích thước micro-ATX phù hợp case hỗ trợ chuẩn này.", "Nền tảng LGA1700/DDR5 theo dữ liệu sản phẩm."],
            suitableFor: "Cấu hình Intel LGA1700 dùng RAM DDR5 và case hỗ trợ micro-ATX.",
            targetCustomers: "Người lắp PC Intel với mainboard MSI PRO có Wi-Fi.",
            specs: { "Hãng sản xuất": "MSI", "Socket CPU": "LGA1700", "Chipset": "Intel B760", "Chuẩn RAM": "DDR5", "Cổng kết nối": "Wi-Fi; danh sách cổng I/O đang cập nhật" }
        },
        "PSU-CORSAIR-RM750E-750W": {
            model: "Corsair RM750e 750W",
            overview: "Bộ nguồn Corsair RM750e công suất 750W, chứng nhận 80 Plus Gold và thiết kế modular theo thông tin sản phẩm. Cần đối chiếu đầu nguồn cần thiết và tổng công suất cấu hình trước khi chọn.",
            highlights: ["Công suất danh định 750W.", "Chứng nhận 80 Plus Gold.", "Thiết kế modular theo mô tả hiện có."],
            technology: ["Thiết kế cáp modular."],
            advantages: ["Thông tin công suất và chứng nhận hiệu suất có trong tên sản phẩm.", "Cấu hình modular giúp lựa chọn dây theo nhu cầu lắp đặt."],
            suitableFor: "Máy tính để bàn có tổng công suất và đầu cấp nguồn phù hợp với bộ nguồn 750W.",
            targetCustomers: "Người lắp hoặc nâng cấp PC cần bộ nguồn Corsair RM750e.",
            specs: { "Hãng sản xuất": "Corsair", "Công suất": "750W", "Chuẩn hiệu suất": "80 Plus Gold", "Đầu cấp nguồn": "Đang cập nhật; kiểm tra theo bộ nguồn thực tế", "Công nghệ bảo vệ": "Đang cập nhật" }
        },
        "COOLER-CORSAIR-H100I": {
            model: "Corsair H100i RGB; phiên bản cụ thể đang cập nhật",
            overview: "Bộ tản nhiệt nước AIO Corsair H100i RGB với radiator 240mm, hai quạt và đèn RGB theo mô tả hiện có. Cần kiểm tra socket, vị trí lắp radiator và khoảng hở trong case.",
            highlights: ["Tản nhiệt nước AIO.", "Radiator 240mm và hai quạt theo mô tả sản phẩm.", "Có đèn RGB; phiên bản chính xác đang cập nhật."],
            technology: ["Tản nhiệt chất lỏng AIO.", "Đèn RGB."],
            advantages: ["Cấu hình radiator 240mm được ghi nhận theo dữ liệu sản phẩm.", "Cần xác nhận khả năng tương thích trước khi lắp."],
            suitableFor: "Hệ thống có vị trí lắp radiator 240mm và socket CPU được nhà sản xuất hỗ trợ.",
            targetCustomers: "Người dùng muốn lắp tản nhiệt nước AIO Corsair trong case tương thích.",
            specs: { "Hãng sản xuất": "Corsair", "Loại tản nhiệt": "AIO tản nhiệt nước", "Kích thước": "Radiator 240mm", "Quạt/Radiator": "Hai quạt; có RGB theo mô tả" }
        },
        "COOLER-DEEPCOOL-AK620": {
            model: "DeepCool AK620",
            overview: "Tản nhiệt khí DeepCool AK620 dạng hai tháp, sử dụng hai quạt 120mm theo dữ liệu sản phẩm. Cần kiểm tra socket CPU và chiều cao tản nhiệt được case hỗ trợ.",
            highlights: ["Tản nhiệt khí hai tháp.", "Hai quạt 120mm.", "Socket hỗ trợ và chiều cao cụ thể đang cập nhật."],
            technology: ["Tản nhiệt khí với hai tháp tản."],
            advantages: ["Cấu hình hai tháp và hai quạt được ghi nhận theo mô tả.", "Không cần radiator; vẫn cần kiểm tra khoảng hở và RAM."],
            suitableFor: "PC có không gian tản nhiệt khí phù hợp và socket CPU nằm trong danh sách hỗ trợ.",
            targetCustomers: "Người dùng cần tản nhiệt khí DeepCool AK620 cho cấu hình desktop.",
            specs: { "Hãng sản xuất": "DeepCool", "Loại tản nhiệt": "Tản nhiệt khí hai tháp", "Quạt/Radiator": "Hai quạt 120mm" }
        },
        "CASE-NZXT-H5-FLOW": {
            model: "NZXT H5 Flow",
            overview: "Vỏ case NZXT H5 Flow được mô tả tối ưu luồng khí và hỗ trợ mainboard ATX, micro-ATX, mini-ITX. Cần kiểm tra chiều dài GPU và không gian radiator theo cấu hình cụ thể.",
            highlights: ["Hỗ trợ ATX, micro-ATX và mini-ITX theo mô tả hiện có.", "Thiết kế hướng luồng khí.", "Giới hạn kích thước GPU, quạt và radiator đang cập nhật."],
            technology: ["Thiết kế luồng khí Flow."],
            advantages: ["Hỗ trợ nhiều chuẩn mainboard theo dữ liệu sản phẩm.", "Nên đo kích thước linh kiện trước khi lắp."],
            suitableFor: "Dựng PC với mainboard ATX, micro-ATX hoặc mini-ITX khi kích thước linh kiện phù hợp.",
            targetCustomers: "Người lắp PC cần case NZXT H5 Flow.",
            specs: { "Hãng sản xuất": "NZXT", "Chuẩn mainboard": "ATX, micro-ATX, mini-ITX", "Không gian linh kiện": "Kiểm tra giới hạn GPU/radiator theo cấu hình; số đo cụ thể đang cập nhật" }
        },
        "CASE-LIANLI-LANCOOL-216": {
            model: "Lian Li LANCOOL 216",
            overview: "Vỏ case mid-tower Lian Li LANCOOL 216 có mặt lưới thông thoáng và quạt kích thước lớn lắp sẵn theo mô tả hiện có. Kích thước hỗ trợ mainboard và giới hạn linh kiện cần được xác nhận.",
            highlights: ["Kiểu dáng mid-tower.", "Mặt lưới thông thoáng.", "Có quạt lớn lắp sẵn theo mô tả sản phẩm."],
            technology: ["Mặt lưới hỗ trợ luồng khí; số liệu hiệu năng làm mát đang cập nhật."],
            advantages: ["Quạt lắp sẵn giúp có cấu hình làm mát ban đầu.", "Cần kiểm tra chuẩn mainboard, GPU và radiator trước khi mua."],
            suitableFor: "Cấu hình desktop cần case mid-tower; hãy đối chiếu kích thước từng linh kiện.",
            targetCustomers: "Người xây dựng PC trong case Lian Li LANCOOL 216.",
            specs: { "Hãng sản xuất": "Lian Li", "Kích thước": "Mid-tower", "Khả năng lắp quạt": "Có quạt lớn lắp sẵn; số lượng/kích thước đang cập nhật" }
        },
        "MOUSE-LOGI-G502H": {
            model: "Logitech G502 HERO",
            overview: "Chuột chơi game Logitech G502 HERO có cảm biến quang học, nút lập trình và trọng lượng tùy chỉnh theo mô tả sản phẩm. Độ phân giải cảm biến, số nút và trọng lượng chi tiết chưa có trong dữ liệu cửa hàng.",
            highlights: ["Cảm biến quang học.", "Nút lập trình.", "Có thể tùy chỉnh trọng lượng theo mô tả hiện có."],
            technology: ["Cảm biến quang học; thông số model cụ thể đang cập nhật."],
            advantages: ["Có các nút lập trình theo thông tin sản phẩm.", "Có khả năng tùy chỉnh trọng lượng theo mô tả."],
            suitableFor: "Sử dụng chơi game và thao tác máy tính; kết nối và tương thích chi tiết đang cập nhật.",
            targetCustomers: "Người tìm chuột Logitech G502 HERO có nút lập trình.",
            specs: { "Hãng sản xuất": "Logitech", "Cảm biến": "Quang học; độ phân giải đang cập nhật", "Nút bấm": "Có nút lập trình; số lượng đang cập nhật", "Trọng lượng": "Có thể tùy chỉnh; số liệu đang cập nhật" }
        },
        "KB-ASUS-ROG-SCOPE": {
            model: "ASUS ROG Strix Scope",
            overview: "Bàn phím cơ ASUS ROG Strix Scope có bố cục hướng gaming, phím Ctrl rộng, đèn RGB và kết nối USB có dây theo mô tả. Loại switch và bố cục cụ thể đang cập nhật.",
            highlights: ["Bàn phím cơ.", "Phím Ctrl rộng theo mô tả sản phẩm.", "Đèn RGB và kết nối USB có dây."],
            technology: ["Đèn nền RGB."],
            advantages: ["Kết nối USB có dây được ghi nhận trong dữ liệu.", "Bố cục có phím Ctrl rộng theo mô tả."],
            suitableFor: "Chơi game và nhập liệu trên máy tính có cổng USB phù hợp.",
            targetCustomers: "Người dùng cần bàn phím cơ ASUS ROG Strix Scope.",
            specs: { "Hãng sản xuất": "ASUS", "Loại switch": "Đang cập nhật", "Bố cục": "Gaming; kích thước/layout cụ thể đang cập nhật", "Kết nối": "USB có dây", "Đèn nền": "RGB" }
        },
        "HEADSET-HYPERX-CLOUD2": {
            model: "HyperX Cloud II Pro",
            overview: "Tai nghe gaming chụp tai HyperX Cloud II Pro có micro tháo rời, đệm tai và âm thanh vòm ảo theo mô tả sản phẩm. Chuẩn kết nối và thông số driver chưa được ghi nhận.",
            highlights: ["Thiết kế chụp tai.", "Micro tháo rời.", "Đệm tai và âm thanh vòm ảo theo mô tả hiện có."],
            technology: ["Âm thanh vòm ảo; chuẩn và chế độ hỗ trợ cụ thể đang cập nhật."],
            advantages: ["Micro tháo rời theo mô tả sản phẩm.", "Có thể dùng cho chơi game, họp trực tuyến và giải trí."],
            suitableFor: "Chơi game, họp trực tuyến và giải trí trên thiết bị có kết nối tương thích.",
            targetCustomers: "Người dùng cần tai nghe HyperX Cloud II Pro có micro tháo rời.",
            specs: { "Hãng sản xuất": "HyperX", "Kiểu tai nghe": "Chụp tai", "Micro": "Tháo rời", "Âm thanh": "Âm thanh vòm ảo; chi tiết đang cập nhật" }
        }
    };

    function create(product) {
        product = product || {};
        var sku = String(product.sku || product.id || "").toUpperCase();
        var record = records[sku] || {};
        var model = record.model || updating;
        var values = Object.assign({}, record.specs || {}, {
            "Hãng sản xuất": record.specs && record.specs["Hãng sản xuất"] || product.brand || updating,
            "Model": model
        });
        return {
            model: model,
            overview: record.overview || String(product.desc || "").trim() ||
                ("Thông tin chi tiết của " + (product.name || "sản phẩm") + " đang cập nhật."),
            highlights: record.highlights || [String(product.desc || "").trim() || updating],
            specifications: (fields[String(product.category || "").toLowerCase()] ||
                ["Hãng sản xuất", "Model", "Thông số sản phẩm"]).map(function (label) {
                return { label: label, value: String(values[label] || updating) };
            }),
            technology: record.technology || [updating],
            advantages: record.advantages || [updating],
            suitableFor: record.suitableFor || updating,
            targetCustomers: record.targetCustomers || updating,
            warranty: updating
        };
    }

    return { create: create };
}));

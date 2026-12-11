(function () {
    function tlv(tag, value) {
        var text = String(value);
        if (text.length > 99) throw new Error("Trường dữ liệu QR vượt quá giới hạn.");
        return tag + String(text.length).padStart(2, "0") + text;
    }

    function crc16(payload) {
        var crc = 0xFFFF;
        for (var index = 0; index < payload.length; index += 1) {
            crc ^= payload.charCodeAt(index) << 8;
            for (var bit = 0; bit < 8; bit += 1) {
                crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
                crc &= 0xFFFF;
            }
        }
        return crc.toString(16).toUpperCase().padStart(4, "0");
    }

    function buildPayload(settings, amount, transferText) {
        var bin = String(settings.bankBin || "").trim();
        var account = String(settings.accountNumber || "").trim();
        var value = Math.round(Number(amount));
        if (!/^\d{6}$/.test(bin)) throw new Error("Admin cần cấu hình mã BIN ngân hàng gồm 6 chữ số.");
        if (!/^\d{6,20}$/.test(account)) throw new Error("Số tài khoản không hợp lệ.");
        if (!Number.isSafeInteger(value) || value <= 0) throw new Error("Số tiền thanh toán không hợp lệ.");
        var bankAccount = tlv("00", bin) + tlv("01", account);
        var merchantAccount = tlv("00", "A000000727") + tlv("01", bankAccount) + tlv("02", "QRIBFTTA");
        var accountName = String(settings.accountName || "")
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .toUpperCase().replace(/[^A-Z0-9 ]/g, "").trim();
        var additionalData = tlv("08", transferText);
        var payload = tlv("00", "01") + tlv("01", "12") + tlv("38", merchantAccount) +
            tlv("52", "0000") + tlv("53", "704") + tlv("54", String(value)) +
            tlv("58", "VN") + tlv("59", accountName) + tlv("60", "HANOI") +
            tlv("62", additionalData) + "6304";
        return payload + crc16(payload);
    }

    window.VietQR = { buildPayload: buildPayload, crc16: crc16 };
})();

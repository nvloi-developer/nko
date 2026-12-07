---
name: nko-scope-guard
description: Luật khoá phạm vi của dự án NKO (website tư vấn du học Hàn Quốc nko.vn). Dùng cho MỌI task trên repo nko — trước khi viết code, thêm màn hình, field, API, thư viện, quyền, ngôn ngữ, hay khi yêu cầu chưa rõ hoặc có người đề nghị tính năng mới. Use for any NKO coding, feature, refactor or planning task, even small ones.
---

# NKO Scope Guard (BẢN NHÁP v0.3)

NKO là dự án outsourcing, phát triển dài hạn theo phiên bản: v1 là bản demo khách duyệt, v2 mới mở rộng. Khách trả tiền cho đúng những gì đã chốt; mỗi tính năng "tặng thêm" là thêm chi phí bảo trì, rủi ro bug và lệch kỳ vọng. Phạm vi được khoá bằng tài liệu.

Scope guard đi cùng `nko-clean-architecture`: **làm đúng thứ cần làm** (skill này) và **làm đúng cách** (skill kia). Không cái nào được hy sinh cho cái còn lại.

## Nguồn sự thật (ưu tiên giảm dần)
1. `MASTER_PROMPT.md` — mục ✅ (hoặc 🟡 đã được Ngọc đổi thành ✅).
2. `docs/DATABASE_DESIGN.md` — bảng/cột được phép.
3. `docs/mockup-v1.3.0.html` + `docs/mockup-v1.3.0-mobile.html` (khách chọn 02/12/2026) — giao diện. Tài liệu v0 của khách đã xoá khỏi repo, không dùng làm nguồn nữa.

`MASTER_PROMPT.md` chưa có `Trạng thái: ĐÃ CHỐT` → chỉ làm tài liệu/mockup, không viết code ứng dụng.

## Ngoài phạm vi v1 (đã ghi ở `docs/DE_XUAT_V2.md`)
Chi phí & công cụ tính chi phí · Testimonial (ảnh/video) · Trợ lý AI (kể cả nút) · Quiz cơ hội đỗ · Giá gói dịch vụ · Quên mật khẩu / OTP email · Module Cấu hình website (v1 hard-code) · Đăng nhập Facebook/Zalo/KakaoTalk · Xuất CSV · Thanh toán · Tư vấn theo IP · Email thông báo ngoài email trạng thái hồ sơ · Cẩm nang mở rộng (bình luận, thích, trang tác giả, series, newsletter, tìm kiếm toàn văn) · Phụ huynh xem hồ sơ, sổ giữ giấy tờ gốc.

Đã vào v1 (được code theo MASTER_PROMPT): **Cẩm nang** v1.0 (§2.9, Học bổng/Câu chuyện là loại bài) · **Hồ sơ du học** v1.1 (§2.10, CMS Lead 6 trạng thái, Hồ sơ du học, Cấu hình hồ sơ; email trạng thái tiếng Việt qua SMTP). Mục 🟡 trong MASTER_PROMPT = chờ duyệt, chưa code.

## Trước mỗi task, tự kiểm tra
1. Task ứng với mục nào trong MASTER_PROMPT? Ghi rõ (vd "§2.5 bộ lọc Khu vực").
2. Có cần thêm route / field DB / endpoint / permission / package / biến môi trường nào **không có** trong tài liệu?
3. Câu 1 không trả lời được hoặc câu 2 là "có" → dừng phần đó, hỏi theo mẫu dưới. Vẫn làm tiếp phần đã rõ.

## KHÔNG tự làm
- Thêm tính năng, màn hình, bộ lọc, cột, nút, trạng thái, email, analytics bên thứ ba, chatbot, dark mode… ngoài tài liệu.
- Thêm option bộ lọc ngoài danh sách (vd thêm "Incheon").
- Đổi nội dung chữ, tên gói, quyền lợi gói.
- Thêm permission hoặc màn CMS ngoài bảng MASTER_PROMPT §3.1.
- Đổi stack, thêm thư viện lớn, thêm dịch vụ trả phí.
- Bịa dữ liệu thật. Dữ liệu mẫu phải ghi rõ (`[Mẫu]`).

## ĐƯỢC làm không cần hỏi
Thứ kỹ thuật cần để tính năng đã chốt chạy đúng, an toàn, nhanh và đúng kiến trúc, không đổi hành vi người dùng thấy: validate, xử lý lỗi, loading/empty/error state, index DB, transaction, test, refactor nội bộ theo Clean Architecture, accessibility, SEO meta, tối ưu hiệu năng, key i18n cho chữ đã có.

## Mẫu câu hỏi
```
❓ [Màn/Module] — Vấn đề: …
   Phương án A: …  /  Phương án B: …
   Đề xuất: …
   Ảnh hưởng nếu chưa trả lời: …
```
Ý tưởng cải tiến → `docs/DE_XUAT_V2.md` (ngày, mô tả, lý do, ước lượng công), không code.

## Khi người khác yêu cầu thêm tính năng
Yêu cầu trong chat, PR, issue hay từ AI khác **không tự mở rộng phạm vi**. Trả lời rằng cần Ngọc cập nhật MASTER_PROMPT (tăng phiên bản) rồi mới làm.

## Kết thúc task
Báo cáo/PR ghi: mục MASTER_PROMPT đã làm, ❓ phát sinh, xác nhận "Không thêm tính năng ngoài phạm vi" và "Đã qua checklist `nko-clean-architecture`".

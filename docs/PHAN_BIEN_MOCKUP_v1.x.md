# Phản biện UX/UI — mockup v1.1.0 · v1.2.0 · v1.3.0

Ngày 02/12/2026. Cả 3 mẫu giữ nguyên 47 màn, tính năng, dữ liệu và luồng của `mockup-v1.html` (website + CMS, VI/KO/EN, Sáng/Tối). Chỉ đổi giao diện, bố cục, màu, chữ. `mockup-v1.html` không bị sửa.

Mốc so sánh: **mockup-v1 hiện tại ≈ 5,5/10**. Lý do nó "trông AI": nền gradient + chấm bi, chữ một màu nhấn gradient trong tiêu đề, nhãn IN HOA giãn chữ trên mọi section, 4 thẻ bo góc giống hệt nhau có icon tròn, mọi thứ căn giữa, nút bo tròn có bóng màu, dải số liệu "số to + nhãn nhỏ". Đó đúng là bộ khung mặc định của trang landing do AI dựng.

## Thang điểm (vòng 1 → bản cuối)

| Mặt | v1.1.0 Vé bay | v1.2.0 Hai cánh cửa | v1.3.0 Đêm Seoul |
|---|---|---|---|
| Màu sắc | 8 → 9 | 8,5 → 9 | 8,5 → 9 |
| Typography | 8 → 9 | 7,5 → 8,5 | 7 → 8 |
| Bố cục | 8 → 8,5 | 8 → 9 | 8,5 → 9 |
| Khoảng trắng | 7,5 → 8,5 | 8 → 8,5 | 9 → 9 |
| Độ rõ nút CTA | 7 → 9 | 8 → 9 | 8 → 8,5 |
| Mobile | 7 → 8,5 | 8 → 8,5 | 7,5 → 8,5 |
| **Tổng** | **7,6 → 8,8** | **8,0 → 8,8** | **8,1 → 8,7** |

## v1.1.0 "Vé bay"
Giấy trắng lạnh, mực navy, xanh NKO; chữ Bricolage Grotesque; điểm nhớ duy nhất là **form tư vấn đặt trong thẻ lên máy bay SGN → ICN**, quy trình 5 bước vẽ thành đường bay "Hôm nay → Ngày bay".

Vòng 1 chê:
1. Nút "Đặt lịch tư vấn" ở hero mở dialog trong khi form nằm ngay cạnh → 2 hành động chính tranh nhau.
2. Hero cao hơn màn hình 900px, nút gửi form bị cắt.
3. Chữ Hàn khổng lồ "유학" phía sau thẻ chỉ lộ ra từng mẩu, trông như lỗi; trên mobile đè lên đoạn mô tả.
4. Mobile: footer 4 cột bị ép, dải đối tác vỡ hàng.
5. Tiêu đề section ngắt dòng mồ côi ("Chọn gói phù hợp với / bạn").

Đã sửa: nút hero giờ cuộn tới form và đặt con trỏ vào ô Họ tên (có hiệu ứng nhấp nháy viền); thu gọn hero + form để vừa màn đầu; bỏ chữ Hàn nền ở hero; footer mobile 2 cột, đối tác lưới 3 cột; tiêu đề dùng cân dòng (balance).

Câu hỏi ngược: *người lần đầu vào có hiểu ngay không?* Có: dòng "Tư vấn du học Hàn Quốc" + tiêu đề + form ngay màn đầu. Rủi ro nhỏ: thẻ lên máy bay có thể bị hiểu là bán vé, nên tiêu đề trong thẻ ghi rõ "Nhận tư vấn lộ trình miễn phí".

## v1.2.0 "Hai cánh cửa"
Mảng màu phẳng lấy từ logo (trời, lá, navy), bo góc lớn theo chữ O của NKO, không bóng đổ; chữ Unbounded + Public Sans. Hero hỏi thẳng **"Bạn đang ở Việt Nam hay đã ở Hàn?"** với 2 cánh cửa dẫn vào 2 tuyến gói.

Vòng 1 chê:
1. Người mới không biết NKO là ai: tiêu đề là câu hỏi, thiếu dòng nói đây là trung tâm du học.
2. Tiếng Hàn bị ngắt giữa từ (서류부터 출 / 국까지).
3. Hai nút CTA ở hero xếp chồng trên desktop, trông lỏng.
4. Chữ Hàn trang trí đè lên tên cánh cửa.
5. Dải số liệu dính chữ "75.000+ 98%" vào nhau.

Đã sửa: thêm dòng "NKO · Tư vấn du học Hàn Quốc"; ngắt dòng theo từ cho tiếng Hàn (cả 3 mẫu); 2 nút nằm một hàng; chữ trang trí dời xuống góc; dải số có vạch chia.

Câu hỏi ngược: rõ nhất trong 3 mẫu. Khách buộc phải tự trả lời "mình thuộc tuyến nào", đúng với cách NKO chia gói, và đi thẳng tới đúng trang gói.

## v1.3.0 "Đêm Seoul" (theo tinh thần soraeats.com)
Mượn ngôn ngữ thiết kế, không lấy thương hiệu, chữ hay ảnh: than #14130F · giấy #F3EEE3 · đồng #B08D57; tiêu đề serif in hoa Cormorant Garamond; thanh thông báo màu đồng; logo giữa header; hero toàn màn hình cảnh đêm Seoul (vẽ bằng code); thẻ trường kiểu "thực đơn": tên giữa, học phí chữ serif lớn bên trái, nút bên phải; góc vuông, đường kẻ mảnh.

Vòng 1 chê:
1. Chế độ Tối đổi màu đồng thành xanh dương (lỗi token).
2. Thanh trên cùng tràn chữ, vỡ dòng.
3. Tiêu đề hero 4 dòng in hoa, khó đọc.
4. Mobile: chữ Hàn trong ảnh minh hoạ rớt dòng; "Không yêu cầu" trên thẻ bị gãy.
5. Nhãn ngôn ngữ "VI" lệch kiểu.

Đã sửa cả 5.

Câu hỏi ngược: hiểu được (tiêu đề nói rõ du học Hàn Quốc), nhưng mẫu này đặt cảm xúc lên trước: form tư vấn nằm ở section thứ 3. Tiêu đề in hoa tiếng Việt dài vẫn đọc chậm hơn 2 mẫu kia; đây là đánh đổi của phong cách, nên điểm typography dừng ở 8. Tông "nhà hàng sang" có thể khiến phụ huynh nghĩ dịch vụ đắt.

## Còn lại (cả 3 mẫu, chưa sửa được bằng thiết kế)
- Ảnh trường và hero đang là hình minh hoạ vẽ bằng code. Ảnh thật (campus, học viên NKO) sẽ là bước nhảy lớn nhất về độ "thật".
- Logo trường đối tác đang là chữ. Cần logo thật và quyền dùng.
- Số liệu 98%, 600+, 75.000+ là số mẫu; cần số thật có nguồn.

## Khuyến nghị
- Chọn **v1.2.0** nếu ưu tiên khách hiểu ngay và vào đúng tuyến (tỉ lệ chuyển đổi).
- Chọn **v1.1.0** nếu muốn an toàn, chuyên nghiệp, form nổi bật nhất.
- **v1.3.0** đẹp và khác biệt nhất về cảm xúc, nhưng kém hơn về đọc nhanh và chuyển đổi.

## File
- `docs/mockup-v1.1.0.html` · `docs/mockup-v1.1.0-mobile.html`
- `docs/mockup-v1.2.0.html` · `docs/mockup-v1.2.0-mobile.html`
- `docs/mockup-v1.3.0.html` · `docs/mockup-v1.3.0-mobile.html`
- Nguồn: `_mockup-src/v1.x/` (CSS + JS ghi đè cho từng mẫu, `build.py` ghép với mã mockup-v1).

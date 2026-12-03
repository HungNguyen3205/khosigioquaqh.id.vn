# Kho Sỉ Giỏ Quà Đà Nẵng

Web đặt giỏ quà Tết & bánh kẹo (Next.js + Tailwind), gồm 2 phần:

| Trang | Ai dùng | Làm gì |
|---|---|---|
| `/` | Khách | Xem sản phẩm, chọn màu, lấy lẻ/nguyên thùng (tự áp giá sỉ), thêm vào giỏ, gửi đơn |
| `/tai-khoan` | Khách | Đăng nhập bằng SĐT đã đặt hàng (mật khẩu mặc định `123456`, đổi được) để xem hành trình mọi đơn |
| `/tra-cuu` | Khách | Tra cứu nhanh 1 đơn bằng mã đơn + số điện thoại |
| `/admin` | Chủ shop (cần mật khẩu) | Sản phẩm, nhận đơn web, tạo đơn, lời/lỗ, khách hàng, cài đặt |

## Chạy
```bash
npm install      # lần đầu
npm run dev      # http://localhost:3000  (admin: http://localhost:3000/admin)
```
Bản chạy thật: `npm run build` rồi `npm start`.

Mật khẩu admin nằm trong `.env.local` (`ADMIN_PASSWORD`). Mẫu cấu hình: `.env.example`.
Thông tin liên hệ hiện trên trang khách (SĐT, Zalo, email, giờ mở cửa…) sửa trong `src/lib/shop.ts`.

## Dữ liệu lưu ở đâu
- **MySQL** (VD hosting cPanel): đặt `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` trong `.env`; bảng `kgq_*` tự tạo. Ảnh tải lên vẫn ở `data/uploads`. Deploy: xem `DEPLOY.md`.
- Mặc định: thư mục `data/` trên máy chủ (`db.json` + ảnh tải lên trong `data/uploads`). Hãy sao lưu thư mục này.
- Nối Google Sheet (Admin → Cài đặt): dữ liệu lưu vào Sheet, ảnh vào Google Drive. Mã bí mật chỉ nằm trên máy chủ.
- Chạy trên Vercel (không có ổ đĩa lâu dài): **bắt buộc** dùng Google Sheet qua biến môi trường `APPS_SCRIPT_URL`, `APPS_SCRIPT_SECRET`.
- Khách chỉ thấy giá bán; giá vốn, ship, tồn kho, ghi chú nội bộ không bao giờ gửi ra trang khách. Giá trong đơn web luôn được máy chủ tính lại.
- Món chưa có giá bán hoặc bị tắt "Hiện trên trang khách" sẽ không hiện cho khách.

## Chức năng
- **Sản phẩm**: thêm / sửa / xoá, ảnh sản phẩm (chọn file, kéo thả, Ctrl+V, dán link), giá vốn = giá nhập + ship phân bổ (có máy tính ship theo lô), giá sỉ/lẻ, lãi từng món, tồn kho, tình trạng nhập.
- **Tạo đơn**: chọn nhiều món (theo hộp hoặc theo thùng), giá sỉ/lẻ, **cộng thêm +500đ / +1k / +2k… cho từng món hoặc cả đơn**, ship, giảm giá, chi phí phát sinh, cọc %. Thấy ngay **lời / lỗ** và biên lãi. Copy báo giá gửi Zalo.
- **Đơn hàng**: đơn khách đặt trên web hiện nhãn 🌐 Web + nút Xác nhận (admin tự nhận đơn mới mỗi 30 giây, có thông báo), lọc theo trạng thái, đổi trạng thái nhanh, xem chi tiết lãi từng món, sửa, nhân bản, xoá.
- **Tổng quan**: doanh thu, lợi nhuận, còn phải thu, giá trị tồn kho, món lãi nhiều nhất, cảnh báo giá bán thấp hơn vốn.
- **Khách hàng**: gộp theo số điện thoại — số đơn, tổng mua, lãi, còn nợ, gọi/Zalo nhanh, xuất CSV.
- **Cài đặt**: sao lưu / khôi phục JSON, xuất CSV, nạp lại dữ liệu mẫu.

## Ảnh sản phẩm
- 50 ảnh trong Google Sheet đã được đưa vào `public/products/` (thu nhỏ, ảnh nhiều màu được cắt thành mỗi màu 1 ảnh).
- Mỗi sản phẩm có **ảnh đại diện** + **ảnh theo màu** (Đỏ, Vàng, Xanh…). Rê chuột lên chấm màu để xem ảnh màu đó; khi tạo đơn bấm ảnh màu để ghi màu vào đơn.
- Thêm/đổi/xoá ảnh: tải file, kéo thả, Ctrl+V, dán link, hoặc chọn từ **Thư viện** (ảnh lấy từ Sheet).

## Đồng bộ Google Sheet + ảnh Google Drive
Vào **Cài đặt → Đồng bộ Google Sheet** và làm theo 5 bước (dán mã Apps Script vào Sheet, cấp quyền, triển khai Ứng dụng web, dán URL + mã bí mật).
Mã Apps Script nằm trong `src/lib/appsScript.ts` (có nút Copy / Tải Code.gs trong app).

- Dữ liệu ghi vào 2 tab mới **APP_SanPham** và **APP_DonHang**; các tab gốc không bị đụng tới.
- Trang admin tự đồng bộ khi thêm/sửa/xoá, mỗi 30 giây, và khi quay lại tab. Gộp theo cột "Cập nhật" (bản mới hơn thắng).
- Sửa trực tiếp trên Sheet hoặc thêm dòng mới (để trống ID) đều được app nhận về.
- Ảnh sản phẩm lưu trong thư mục Drive "Kho Gio Qua - Anh san pham"; đổi/xoá ảnh sẽ chuyển file cũ vào thùng rác Drive. Cột "Xem ảnh" hiện ảnh ngay trong Sheet.
- Đã từng triển khai mã Apps Script bản cũ: dán mã mới và **Quản lý triển khai → Phiên bản mới**.

Gõ tiền nhanh: `15k` = 15.000, `1tr2` = 1.200.000.

## Logo
Đặt logo gốc (PNG nền trong suốt) tại `public/logo.png` — web tự dùng. Chưa có file thì dùng bản vẽ lại trong `src/components/Logo.tsx`.

## Trang trí Tết
Phúc – Lộc – Thọ (bấm để nhận lời chúc) trong `src/components/shop/PhucLocTho.tsx`. Vẽ bằng SVG trong `src/components/shop/TetDecor.tsx`: cá chép cưỡi mây bơi lượn ở đầu trang, dây lồng đèn & pháo đung đưa, hoa mai/đào rơi, túi Phúc. Máy bật "giảm chuyển động" sẽ tự tắt hiệu ứng.

## Chatbot Thần Tài

Nút Thần Tài ở góc phải trang khách mở khung chat tư vấn: tìm quà theo ngân sách ("giỏ quà dưới 300k"), mã sản phẩm, giá sỉ, phí ship, cách đặt, theo dõi đơn, liên hệ. Thẻ sản phẩm trong chat bấm vào là mở chi tiết.

- Mặc định bot trả lời theo quy tắc (`src/lib/server/chatbot.ts`), không tốn phí.
- Đặt `ANTHROPIC_API_KEY` trong `.env.local` để bot trả lời bằng Claude (dựa trên danh mục và thông tin shop, không lộ giá vốn/tồn kho). Lỗi AI thì tự quay về trả lời theo quy tắc.
- Giới hạn 30 câu / 10 phút / IP (`/api/chat`).

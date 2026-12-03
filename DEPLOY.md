# Deploy

## 🌐 Hosting cPanel AZDIGI (khosigioquaqh.id.vn) — dùng MySQL của hosting

**Cách hoạt động:** đẩy code lên nhánh `main` trên GitHub → GitHub Actions tự build và ghi bản chạy vào nhánh `release` (xem tab **Actions**, khoảng 3 phút) → hosting chỉ kéo nhánh `release` về, không phải build.

Mở **cPanel → Terminal**, dán:
```bash
bash <(curl -fsSL https://raw.githubusercontent.com/HungNguyen3205/khosigioquaqh.id.vn/main/deploy-cpanel.sh)
```
Lần đầu chạy, script hỏi mật khẩu admin rồi tự làm hết:
- Tải code về `~/khosigioquaqh`.
- Tạo database và user MySQL (`<user cPanel>_kho`), ghi thông tin vào `~/khosigioquaqh/.env`. Các bảng `kgq_*` tự tạo khi web chạy lần đầu.
- Tạo **Node.js App** (Setup Node.js App) cho tên miền, file khởi động `app.js`.
- Khởi động web và kiểm tra web đã phản hồi.

Những lần sau: chạy lại đúng lệnh trên để cập nhật. `.env`, `data/` (ảnh tải lên) và database được giữ nguyên.

- **HTTPS:** cPanel → SSL/TLS Status → Run AutoSSL (bắt buộc để đăng nhập admin).
- **Chuyển dữ liệu cũ:** máy cũ vào Admin → Cài đặt → Sao lưu JSON, rồi trên web mới vào Admin → Cài đặt → Khôi phục. Hoặc trước lần chạy đầu, chép `db.json` cũ vào `~/khosigioquaqh/data/db.json`: web sẽ tự nạp file này vào MySQL.
- **Xem lỗi:** `tail -50 ~/khosigioquaqh/stderr.log`
- **Sao lưu:** cPanel → Backup (database `..._kho`) và thư mục `~/khosigioquaqh/data`.

---

# Deploy lên VPS Linux

Gói này là **mã nguồn**; server sẽ tự build để ra bản chạy đúng cho Linux.
Dữ liệu (sản phẩm, đơn hàng, tài khoản khách, ảnh tải lên) nằm trong thư mục `data/` — **hãy sao lưu thư mục này định kỳ**.

## ⚡ Cách nhanh: 1 lệnh (Ubuntu/Debian)

Giải nén gói vào server, vào thư mục dự án rồi chạy:
```bash
bash deploy.sh
```
Script sẽ hỏi mật khẩu admin, tên miền (có thể bỏ trống) rồi tự làm hết: tạo `.env`, cài Docker (hoặc Node + PM2), build, chạy, tự khởi động lại khi server reboot. Nếu bạn nhập tên miền, script còn cài Nginx và HTTPS.
- Cập nhật bản mới: chép đè mã nguồn (giữ `data/` và `.env`), rồi chạy lại `bash deploy.sh`.
- Ép cách chạy: `bash deploy.sh docker` hoặc `bash deploy.sh pm2`.

Muốn tự làm từng bước thì xem bên dưới.

## 0. Chuẩn bị (làm 1 lần)

1. Giải nén gói vào server, ví dụ `/opt/kho-si-gio-qua`:
   ```bash
   sudo mkdir -p /opt/kho-si-gio-qua && cd /opt/kho-si-gio-qua
   unzip ~/kho-si-gio-qua.zip
   ```
2. Tạo file cấu hình bí mật từ mẫu rồi sửa:
   ```bash
   cp .env.example .env
   nano .env
   ```
   - `ADMIN_PASSWORD`: mật khẩu vào `/admin` (≥ 6 ký tự).
   - `SESSION_SECRET`: chuỗi ngẫu nhiên dài — tạo bằng `openssl rand -hex 32`.
   - `ANTHROPIC_API_KEY`: không bắt buộc (chatbot Thần Tài thông minh hơn).
   - **Chưa có HTTPS** (truy cập bằng `http://IP:3000`)? Thêm dòng `INSECURE_COOKIE=1`, nếu không sẽ **không đăng nhập được** admin. Có HTTPS rồi thì xoá dòng này.

Chọn **một** trong hai cách dưới.

## Cách A — Docker (khuyên dùng)

Cần Docker + Docker Compose (`curl -fsSL https://get.docker.com | sh`).

```bash
docker compose up -d --build        # build & chạy, tự khởi động lại khi server reboot
docker compose logs -f              # xem log
```
Web chạy ở cổng `3000`. Dữ liệu lưu ở `./data` trên máy chủ.

Cập nhật bản mới: chép đè mã nguồn (giữ nguyên `data/` và `.env`) rồi `docker compose up -d --build`.

## Cách B — Node.js + PM2

Cần Node.js **24** trở lên.

```bash
npm ci
npm run build
sudo npm i -g pm2
pm2 start ecosystem.config.cjs
pm2 save && pm2 startup             # tự chạy lại khi server reboot (làm theo lệnh nó in ra)
```
Mặc định PM2 chỉ mở `127.0.0.1:3000` để Nginx đứng trước. Muốn vào thẳng `http://IP:3000` thì sửa `HOSTNAME` trong `ecosystem.config.cjs` thành `0.0.0.0`.

Cập nhật bản mới: chép đè mã nguồn (giữ `data/`, `.env`), rồi `npm ci && npm run build && pm2 restart kho-si-gio-qua`.

> Chạy thủ công không cần PM2: `npm start` (tự đọc `.env`, cổng đổi bằng biến `PORT`).

## Gắn tên miền + HTTPS (Nginx)

```nginx
# /etc/nginx/sites-available/kho-si-gio-qua
server {
    server_name tenmien.vn www.tenmien.vn;
    client_max_body_size 10m;            # cho phép tải ảnh sản phẩm

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/kho-si-gio-qua /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt install certbot python3-certbot-nginx && sudo certbot --nginx -d tenmien.vn -d www.tenmien.vn
```
Có HTTPS rồi thì xoá `INSECURE_COOKIE=1` trong `.env` và khởi động lại app.

## Sao lưu

```bash
tar czf backup-$(date +%F).tar.gz data/
```
Hoặc dùng **Admin → Cài đặt → Sao lưu JSON**.

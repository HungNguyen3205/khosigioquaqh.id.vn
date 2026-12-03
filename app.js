// Tệp khởi động web (cPanel "Setup Node.js App" → Application startup file: app.js; PM2; npm start).
// Nạp .env, giữ dữ liệu ở <thư mục này>/data, rồi chạy máy chủ Next.js bản standalone.
const fs = require("fs");
const path = require("path");

const root = __dirname;
const envFile = path.join(root, ".env");
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

// server.js tự chuyển thư mục làm việc, nên chỉ rõ chỗ lưu dữ liệu
process.env.DATA_DIR ||= path.join(root, "data");
process.env.NODE_ENV ||= "production";

// Bản release (nhánh "release" trên GitHub): ./server/server.js — bản build tại chỗ: ./.next/standalone/server.js
const server = [path.join(root, "server/server.js"), path.join(root, ".next/standalone/server.js")].find((f) => fs.existsSync(f));
if (!server) {
  console.error("Chưa build. Chạy: npm run build");
  process.exit(1);
}
require(server);

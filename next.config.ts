import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Gói gọn để deploy lên VPS: .next/standalone chạy bằng `node server.js`, không cần npm install
  output: "standalone",
  // mysql2 dùng require động (bảng mã ký tự) — để Node tự nạp, không gộp vào bundle
  serverExternalPackages: ["mysql2"],
  // Dữ liệu thật (db.json, ảnh tải lên) nằm ở server, không đóng gói vào code
  outputFileTracingExcludes: {
    "/*": ["./data/**/*", "./.env*"],
    "next-server": ["./data/**/*", "./.env*"],
  },
};

export default nextConfig;

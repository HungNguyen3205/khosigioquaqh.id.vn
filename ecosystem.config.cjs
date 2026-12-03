// Chạy bằng PM2 (không dùng Docker): npm ci && npm run build && pm2 start ecosystem.config.cjs
// app.js tự nạp .env và lưu dữ liệu vào ./data
const fs = require("fs");
const path = require("path");
const { parseEnv } = require("util");

const envPath = path.join(__dirname, ".env");
const fileEnv = fs.existsSync(envPath) ? parseEnv(fs.readFileSync(envPath, "utf8")) : {};

module.exports = {
  apps: [
    {
      name: "kho-si-gio-qua",
      cwd: __dirname,
      script: "app.js",
      env: {
        NODE_ENV: "production",
        PORT: fileEnv.PORT || 3000,
        // 127.0.0.1 khi có Nginx đứng trước; 0.0.0.0 để vào thẳng http://IP:3000
        HOSTNAME: fileEnv.HOSTNAME || "0.0.0.0",
      },
      max_memory_restart: "512M",
    },
  ],
};

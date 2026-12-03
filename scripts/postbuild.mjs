// Chép public/ và .next/static/ vào .next/standalone để server.js tự phục vụ ảnh, CSS, JS
import fs from "node:fs";

const out = ".next/standalone";
if (fs.existsSync(out)) {
  fs.cpSync("public", `${out}/public`, { recursive: true });
  fs.cpSync(".next/static", `${out}/.next/static`, { recursive: true });
  console.log("✓ Đã chép public/ và .next/static/ vào", out);
}

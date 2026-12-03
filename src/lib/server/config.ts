import { promises as fs } from "fs";
import path from "path";

export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
const CONFIG_FILE = path.join(DATA_DIR, "config.json");

export interface ServerConfig {
  sheetUrl: string;
  sheetSecret: string;
  fromEnv: boolean;
}

/** Cấu hình Google Sheet: biến môi trường (ưu tiên) hoặc data/config.json (lưu từ trang Cài đặt admin) */
export async function getConfig(): Promise<ServerConfig> {
  if (process.env.APPS_SCRIPT_URL && process.env.APPS_SCRIPT_SECRET) {
    return { sheetUrl: process.env.APPS_SCRIPT_URL, sheetSecret: process.env.APPS_SCRIPT_SECRET, fromEnv: true };
  }
  try {
    const c = JSON.parse(await fs.readFile(CONFIG_FILE, "utf8"));
    return { sheetUrl: c.sheetUrl ?? "", sheetSecret: c.sheetSecret ?? "", fromEnv: false };
  } catch {
    return { sheetUrl: "", sheetSecret: "", fromEnv: false };
  }
}

export async function saveConfig(c: { sheetUrl: string; sheetSecret: string }) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(CONFIG_FILE, JSON.stringify(c, null, 2), "utf8");
}

export const isSheetUrl = (u: string) => /^https:\/\/script\.google(usercontent)?\.com\//.test(u.trim());

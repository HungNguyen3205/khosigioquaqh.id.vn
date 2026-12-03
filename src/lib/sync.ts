"use client";
// Đồng bộ dữ liệu admin (lưu tạm trong trình duyệt) <-> máy chủ (/api/admin/sync).
// Máy chủ lưu vào tệp hoặc Google Sheet tuỳ cấu hình.
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useStore } from "./store";
import type { Order, Product } from "./types";
import { SEED_TS } from "./seed";
import { toast } from "@/components/ui";

type Status = "idle" | "syncing" | "ok" | "error";

interface SyncState {
  auto: boolean;
  lastSyncAt: number; // mốc thời gian (máy này) của lần đồng bộ thành công gần nhất
  status: Status;
  error: string;
  driver?: "file" | "sheet";
  set: (p: Partial<Omit<SyncState, "set">>) => void;
}

export const useSync = create<SyncState>()(
  persist(
    (set) => ({
      auto: true,
      lastSyncAt: 0,
      status: "idle",
      error: "",
      set: (p) => set(p),
    }),
    { name: "kho-si-gio-qua-sync-v2", partialize: (s) => ({ auto: s.auto, lastSyncAt: s.lastSyncAt, driver: s.driver }) }
  )
);

/* ---------------- API ---------------- */
async function api<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (res.status === 401) {
    window.location.href = "/admin/login";
    throw new Error("Phiên đăng nhập đã hết hạn");
  }
  const data = await res.json().catch(() => ({ ok: false, error: `Lỗi máy chủ (${res.status})` }));
  if (!data.ok) throw new Error(data.error || "Lỗi không rõ");
  return data as T;
}

export const uploadImage = (dataUrl: string, name: string) => api<{ id: string; url: string }>("/api/admin/upload", { dataUrl, name });

export async function deleteDriveFile(id?: string) {
  if (!id) return;
  await api("/api/admin/delete-file", { id }).catch(() => {});
}

/** Ảnh luôn được tải lên máy chủ (tệp hoặc Google Drive) */
export const isConfigured = () => true;

/* ---------------- Đồng bộ ---------------- */
let running: Promise<void> | null = null;
let again = false;
let fullOnce = false;

/** Lần đồng bộ tới gửi cả dữ liệu mẫu chưa sửa (dùng khi đổi nơi lưu trữ) */
export function markFullResync() {
  fullOnce = true;
  useSync.getState().set({ lastSyncAt: 0 });
}

export function hasLocalChanges() {
  const s = useStore.getState();
  const { lastSyncAt } = useSync.getState();
  return (
    s.replaceNext ||
    s.tombstones.length > 0 ||
    s.products.some((p) => p.updatedAt > lastSyncAt) ||
    s.orders.some((o) => o.updatedAt > lastSyncAt)
  );
}

/** mode: "merge" (mặc định), "push" = ghi đè máy chủ bằng dữ liệu máy này, "pull" = lấy dữ liệu máy chủ đè lên máy này */
export function syncNow(mode: "merge" | "push" | "pull" = "merge"): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = doSync(mode).finally(() => {
    running = null;
    if (again) {
      again = false;
      if (hasLocalChanges()) void syncNow();
    }
  });
  return running;
}

async function doSync(mode: "merge" | "push" | "pull") {
  useSync.getState().set({ status: "syncing", error: "" });
  try {
    // 1. Ảnh đang lưu tạm trên máy -> tải lên máy chủ (ảnh lỗi thì bỏ qua, không chặn việc nhận đơn)
    const upload = async (data: string, name: string) => {
      try {
        return await uploadImage(data, name);
      } catch (e) {
        console.warn("Không tải được ảnh", name, e);
        return null;
      }
    };
    for (const p of useStore.getState().products) {
      if (p.image?.startsWith("data:")) {
        const up = await upload(p.image, p.name);
        const cur = useStore.getState().products.find((x) => x.id === p.id);
        if (up && cur) useStore.getState().saveProduct({ ...cur, image: up.url, imageId: up.id });
      }
      for (const c of p.colorImages ?? []) {
        if (!c.image.startsWith("data:")) continue;
        const up = await upload(c.image, `${p.name} ${c.color}`);
        const cur = useStore.getState().products.find((x) => x.id === p.id);
        if (up && cur)
          useStore.getState().saveProduct({
            ...cur,
            colorImages: (cur.colorImages ?? []).map((x) => (x.color === c.color && x.image === c.image ? { ...x, image: up.url, imageId: up.id } : x)),
          });
      }
    }

    const startedAt = Date.now();
    const st = useStore.getState();
    const since = useSync.getState().lastSyncAt;
    const replace = mode === "push" || (mode === "merge" && st.replaceNext);
    const all = replace || since === 0;
    const full = fullOnce;
    fullOnce = false;
    // Bản mẫu chưa từng sửa (updatedAt = SEED_TS) không gửi lên, tránh làm sống lại món đã xoá ở máy khác
    const pick = <T extends { updatedAt: number }>(list: T[]) =>
      mode === "pull" ? [] : list.filter((x) => replace || full || (x.updatedAt > SEED_TS && (all || x.updatedAt > since)));
    const dels = (t: "products" | "orders") => (mode === "pull" || replace ? [] : st.tombstones.filter((x) => x.t === t).map(({ id, at }) => ({ id, at })));

    const res = await api<{ driver: "file" | "sheet"; products: Product[]; orders: Order[] }>("/api/admin/sync", {
      replace,
      products: { upserts: pick(st.products), deletes: dels("products") },
      orders: { upserts: pick(st.orders), deletes: dels("orders") },
    });

    const known = new Set(useStore.getState().orders.map((o) => o.id));
    useStore.getState().applySync(res.products, res.orders, mode === "pull" ? Date.now() : startedAt);
    useSync.getState().set({ status: "ok", lastSyncAt: startedAt, error: "", driver: res.driver });

    const fresh = res.orders.filter((o) => o.source === "web" && o.status === "moi" && !known.has(o.id));
    if (fresh.length && since > 0) toast(`🔔 Có ${fresh.length} đơn mới từ web!`);
  } catch (e) {
    useSync.getState().set({ status: "error", error: e instanceof Error ? e.message : String(e) });
    throw e;
  }
}

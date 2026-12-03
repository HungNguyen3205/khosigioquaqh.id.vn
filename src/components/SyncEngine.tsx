"use client";
import { useEffect, useState } from "react";
import { Cloud, RefreshCw, CloudAlert, CloudCheck } from "lucide-react";
import { useStore } from "@/lib/store";
import { hasLocalChanges, syncNow, useSync } from "@/lib/sync";

/** Chạy ngầm ở trang admin: đồng bộ khi mở, khi có thay đổi, mỗi 30 giây (để nhận đơn web) và khi quay lại tab */
export function SyncEngine() {
  useEffect(() => {
    const run = () => {
      if (useSync.getState().auto) syncNow().catch(() => {});
    };
    run();

    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = useStore.subscribe((s, prev) => {
      if (s.products === prev.products && s.orders === prev.orders && s.tombstones === prev.tombstones) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (hasLocalChanges()) run();
      }, 1500);
    });
    const iv = setInterval(run, 30_000);
    const onVis = () => document.visibilityState === "visible" && run();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      unsub();
      clearTimeout(timer);
      clearInterval(iv);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);
  return null;
}

const ago = (t: number) => {
  if (!t) return "";
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return "vừa xong";
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  return new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
};

export function SyncBadge({ compact }: { compact?: boolean }) {
  const { status, lastSyncAt, error, driver } = useSync();
  const [, tick] = useState(0);
  useEffect(() => {
    const i = setInterval(() => tick((x) => x + 1), 30_000);
    return () => clearInterval(i);
  }, []);

  const where = driver === "sheet" ? "Google Sheet" : "Máy chủ";
  const map = {
    idle: { icon: <Cloud size={17} />, text: where },
    syncing: { icon: <RefreshCw size={17} className="animate-spin" />, text: "Đang đồng bộ…" },
    ok: { icon: <CloudCheck size={17} />, text: `${where} · ${ago(lastSyncAt)}` },
    error: { icon: <CloudAlert size={17} className="text-gold-300" />, text: "Lỗi đồng bộ — bấm thử lại" },
  } as const;
  const m = map[status] ?? map.idle;
  return (
    <button
      title={status === "error" ? error : "Bấm để đồng bộ ngay"}
      onClick={() => syncNow().catch(() => {})}
      className={`flex items-center gap-2 rounded-xl text-left text-sm ${compact ? "shrink-0 p-2 text-gold-200 hover:bg-black/15" : "w-full bg-black/15 px-3 py-2.5 text-white/85 hover:bg-black/25"}`}
    >
      <span className="text-gold-200">{m.icon}</span>
      {!compact && <span className="truncate">{m.text}</span>}
    </button>
  );
}

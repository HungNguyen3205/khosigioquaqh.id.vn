"use client";
import { useEffect, useState } from "react";
import { Check, Copy, Download, ExternalLink, LoaderCircle, RefreshCw, Sheet, Unplug, ArrowUpFromLine, ArrowDownToLine, HardDrive } from "lucide-react";
import { APPS_SCRIPT_CODE } from "@/lib/appsScript";
import { markFullResync, syncNow, useSync } from "@/lib/sync";
import { Button, Confirm, Field, toast } from "./ui";

export const SHEET_URL = "https://docs.google.com/spreadsheets/d/1-qwGKO7wwUaHwKSZWmc_mhKjqVg5c2x8xtPRi7DAj9I/edit";

type Cfg = { driver: "file" | "sheet" | "mysql"; sheetUrl: string; hasSecret: boolean; fromEnv: boolean };

async function post(body: unknown) {
  const res = await fetch("/api/admin/config", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (res.status === 401) {
    window.location.href = "/admin/login";
    throw new Error("Phiên đăng nhập đã hết hạn");
  }
  const data = await res.json().catch(() => ({ ok: false, error: "Lỗi máy chủ" }));
  if (!data.ok) throw new Error(data.error);
  return data as { ok: true; sheet?: string };
}

export function SheetConnect() {
  const sync = useSync();
  const [cfg, setCfg] = useState<Cfg | null>(null);
  const [url, setUrl] = useState("");
  const [secret, setSecret] = useState("");
  const [testing, setTesting] = useState(false);
  const [testMsg, setTestMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState<"push" | "pull" | "disconnect" | null>(null);

  const load = async () => {
    const r = await fetch("/api/admin/config")
      .then((x) => x.json())
      .catch(() => null);
    if (r?.ok) {
      setCfg(r);
      setUrl((u) => u || r.sheetUrl);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  const connected = cfg?.driver === "sheet";
  const isMysql = cfg?.driver === "mysql";
  const canSubmit = !!url.trim() && (!!secret.trim() || !!cfg?.hasSecret) && !testing;

  /** Đổi nơi lưu: gửi TOÀN BỘ dữ liệu trên máy này sang nơi mới (gộp, không xoá) */
  const resyncAll = async () => {
    markFullResync();
    await syncNow();
  };

  const test = async () => {
    setTesting(true);
    setTestMsg(null);
    try {
      const r = await post({ sheetUrl: url, sheetSecret: secret, test: true });
      setTestMsg({ ok: true, text: `Kết nối thành công tới “${r.sheet}”` });
    } catch (e) {
      setTestMsg({ ok: false, text: e instanceof Error ? e.message : "Không kết nối được" });
    } finally {
      setTesting(false);
    }
  };

  const connect = async () => {
    setTesting(true);
    setTestMsg(null);
    try {
      const r = await post({ sheetUrl: url, sheetSecret: secret });
      setTestMsg({ ok: true, text: `Đã lưu kết nối tới “${r.sheet}”` });
      setSecret("");
      await load();
      await resyncAll();
      toast("Đã nối Google Sheet và đồng bộ xong 🎉");
    } catch (e) {
      setTestMsg({ ok: false, text: e instanceof Error ? e.message : "Không kết nối được" });
    } finally {
      setTesting(false);
    }
  };

  const copyCode = async () => {
    await navigator.clipboard.writeText(APPS_SCRIPT_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadCode = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([APPS_SCRIPT_CODE], { type: "text/plain" }));
    a.download = "Code.gs";
    a.click();
  };

  const run = async (mode: "merge" | "push" | "pull") => {
    try {
      await syncNow(mode);
      toast(mode === "push" ? "Đã ghi đè dữ liệu máy chủ bằng dữ liệu máy này" : mode === "pull" ? "Đã tải dữ liệu từ máy chủ về" : "Đồng bộ xong");
    } catch {
      toast("Đồng bộ lỗi");
    }
  };

  return (
    <div className="card mb-6 overflow-hidden">
      <div className="flex flex-wrap items-center gap-4 bg-gradient-to-r from-emerald-700 to-emerald-600 px-6 py-5 text-white">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15">{connected ? <Sheet size={24} /> : <HardDrive size={24} />}</div>
        <div className="flex-1">
          <div className="text-lg font-bold">Nơi lưu dữ liệu: {cfg ? (isMysql ? "Cơ sở dữ liệu MySQL" : connected ? "Google Sheet + ảnh Google Drive" : "Tệp trên máy chủ") : "…"}</div>
          <div className="text-sm text-white/80">
            {sync.status === "syncing"
              ? "Đang đồng bộ…"
              : sync.status === "error"
                ? "Lỗi: " + sync.error
                : sync.lastSyncAt
                  ? "Đồng bộ lần cuối " + new Date(sync.lastSyncAt).toLocaleString("vi-VN")
                  : "Chưa đồng bộ"}
            {cfg?.fromEnv && " · cấu hình bằng biến môi trường"}
          </div>
        </div>
        <a href={SHEET_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-sm font-semibold hover:bg-white/25">
          Mở Sheet <ExternalLink size={15} />
        </a>
      </div>

      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
          <Button onClick={() => run("merge")} disabled={sync.status === "syncing"}>
            <RefreshCw size={16} className={sync.status === "syncing" ? "animate-spin" : ""} /> Đồng bộ ngay
          </Button>
          <label className="ml-1 flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="accent-lucky-600" checked={sync.auto} onChange={(e) => sync.set({ auto: e.target.checked })} />
            Tự động đồng bộ
          </label>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setConfirm("pull")}>
              <ArrowDownToLine size={15} /> Lấy từ máy chủ
            </Button>
            <Button variant="outline" size="sm" onClick={() => setConfirm("push")}>
              <ArrowUpFromLine size={15} /> Ghi đè máy chủ
            </Button>
            {connected && !cfg?.fromEnv && (
              <Button variant="danger" size="sm" onClick={() => setConfirm("disconnect")}>
                <Unplug size={15} /> Ngắt Sheet
              </Button>
            )}
          </div>
        </div>

        {isMysql && (
          <p className="text-sm text-ink/70">
            Sản phẩm, đơn hàng và tài khoản khách đang lưu trong cơ sở dữ liệu MySQL của hosting (cấu hình trong tệp <code className="rounded bg-cream px-1.5">.env</code> trên máy chủ). Ảnh tải lên lưu trong thư mục{" "}
            <code className="rounded bg-cream px-1.5">data/uploads</code>. Khi đang dùng MySQL thì không nối Google Sheet được.
          </p>
        )}

        {cfg && !connected && !isMysql && (
          <p className="text-sm text-ink/70">
            Dữ liệu (sản phẩm, đơn khách đặt, ảnh) đang lưu trong thư mục <code className="rounded bg-cream px-1.5">data/</code> của máy chủ. Muốn lưu vào Google Sheet để xem/sửa trên
            Sheet, làm theo 5 bước dưới:
          </p>
        )}

        {!isMysql && (
        <details open={!connected} className="group">
          <summary className="cursor-pointer text-sm font-bold text-ink">{connected ? "Hướng dẫn & đổi kết nối Google Sheet" : "Nối Google Sheet"}</summary>
          <ol className="mt-4 space-y-4">
            <Step n={1} title="Mở Apps Script trong Sheet">
              Mở{" "}
              <a href={SHEET_URL} target="_blank" rel="noreferrer" className="font-semibold text-lucky-700 underline">
                Google Sheet
              </a>{" "}
              → menu <b>Tiện ích mở rộng</b> → <b>Apps Script</b>.
            </Step>
            <Step n={2} title="Dán mã và đặt mã bí mật">
              Xoá hết mã có sẵn, dán mã bên dưới vào. Sửa dòng <code className="rounded bg-cream px-1.5 py-0.5 text-lucky-700">SECRET = &apos;doi-ma-bi-mat-nay&apos;</code> thành mật khẩu
              riêng của bạn, rồi bấm 💾 Lưu.
              <div className="mt-2 flex gap-2">
                <Button size="sm" variant="soft" onClick={copyCode}>
                  {copied ? <Check size={15} /> : <Copy size={15} />} {copied ? "Đã copy" : "Copy mã"}
                </Button>
                <Button size="sm" variant="outline" onClick={downloadCode}>
                  <Download size={15} /> Tải Code.gs
                </Button>
              </div>
              <details className="mt-2">
                <summary className="cursor-pointer text-xs text-muted">Xem mã</summary>
                <pre className="scroll-thin mt-2 max-h-64 overflow-auto rounded-xl bg-ink p-4 text-[11px] leading-relaxed text-gold-100">{APPS_SCRIPT_CODE}</pre>
              </details>
            </Step>
            <Step n={3} title="Cấp quyền">
              Chọn hàm <b>setup</b> ở thanh trên → bấm <b>▶ Chạy</b> → <b>Xem xét quyền</b> → chọn tài khoản → <b>Nâng cao</b> → <b>Đi tới… (không an toàn)</b> → <b>Cho phép</b>. (Script cần
              quyền sửa Sheet và lưu ảnh vào Drive của bạn.)
            </Step>
            <Step n={4} title="Triển khai thành Ứng dụng web">
              Bấm <b>Triển khai</b> → <b>Tùy chọn triển khai mới</b> → biểu tượng ⚙ chọn <b>Ứng dụng web</b>. Thực thi với: <b>Tôi</b> · Người có quyền truy cập: <b>Bất kỳ ai</b> →{" "}
              <b>Triển khai</b> → copy <b>URL ứng dụng web</b>. (Nếu đã triển khai bản cũ: <b>Quản lý triển khai</b> → ✏ → Phiên bản <b>Mới</b> → Triển khai.)
            </Step>
            <Step n={5} title="Dán vào đây và kết nối">
              <div className="mt-1 grid gap-3 sm:grid-cols-[1fr_220px]">
                <Field label="URL ứng dụng web">
                  <input className="input" disabled={cfg?.fromEnv} placeholder="https://script.google.com/macros/s/…/exec" value={url} onChange={(e) => setUrl(e.target.value)} />
                </Field>
                <Field label="Mã bí mật (SECRET)">
                  <input
                    className="input"
                    type="password"
                    disabled={cfg?.fromEnv}
                    placeholder={cfg?.hasSecret ? "(đã lưu — bỏ trống nếu giữ nguyên)" : ""}
                    value={secret}
                    onChange={(e) => setSecret(e.target.value)}
                  />
                </Field>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button onClick={connect} disabled={!canSubmit || cfg?.fromEnv}>
                  {testing ? <LoaderCircle size={16} className="animate-spin" /> : <Sheet size={16} />} {connected ? "Lưu & đồng bộ lại" : "Kết nối & đồng bộ"}
                </Button>
                <Button variant="outline" onClick={test} disabled={!canSubmit}>
                  Kiểm tra kết nối
                </Button>
                {testMsg && <span className={`text-sm font-semibold ${testMsg.ok ? "text-emerald-700" : "text-lucky-600"}`}>{testMsg.ok ? "✓" : "⚠"} {testMsg.text}</span>}
              </div>
            </Step>
          </ol>
        </details>
        )}

        <div className="rounded-xl bg-gold-100/60 p-4 text-sm text-ink/80">
          <b>Cách hoạt động:</b> trang admin tự đồng bộ khi bạn thêm/sửa/xoá, mỗi 30 giây (để nhận đơn khách đặt trên web) và khi mở lại tab. Mã bí mật chỉ lưu trên máy chủ — khách
          không thấy. Khi nối Sheet, có thể sửa trực tiếp tab <b>APP_SanPham</b> (giá, tồn kho, tên, cột <b>Ẩn trên web</b>…) — web tự cập nhật. Các tab gốc của bạn (NHẬP BÁNH, KHÁCH
          HÀNG…) <b>không bị đụng tới</b>. Món trong đơn hàng nên sửa trong trang admin (cột JSON không sửa tay).
        </div>
      </div>

      <Confirm
        open={!!confirm}
        title={confirm === "push" ? "Ghi đè dữ liệu máy chủ?" : confirm === "pull" ? "Lấy dữ liệu từ máy chủ?" : "Ngắt Google Sheet?"}
        message={
          confirm === "push"
            ? "Toàn bộ sản phẩm & đơn hàng trên máy chủ sẽ bị thay bằng dữ liệu đang có trên máy này (đơn khách vừa đặt mà máy này chưa nhận sẽ mất)."
            : confirm === "pull"
              ? "Dữ liệu trên máy này sẽ bị thay bằng dữ liệu trên máy chủ (các thay đổi chưa đồng bộ sẽ mất)."
              : "Máy chủ sẽ quay về lưu bằng tệp. Dữ liệu trên máy này được gửi sang tệp; dữ liệu trong Sheet vẫn giữ nguyên."
        }
        confirmText={confirm === "push" ? "Ghi đè" : confirm === "pull" ? "Lấy về" : "Ngắt"}
        onCancel={() => setConfirm(null)}
        onConfirm={async () => {
          const m = confirm!;
          setConfirm(null);
          if (m === "disconnect") {
            try {
              await post({ disconnect: true });
              await load();
              await resyncAll();
              toast("Đã chuyển về lưu bằng tệp trên máy chủ");
            } catch (e) {
              toast(e instanceof Error ? e.message : "Lỗi");
            }
          } else void run(m);
        }}
      />
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-4">
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-lucky-600 text-sm font-bold text-white">{n}</div>
      <div className="flex-1 pt-1 text-sm text-ink/80">
        <div className="mb-1 font-bold text-ink">{title}</div>
        {children}
      </div>
    </li>
  );
}

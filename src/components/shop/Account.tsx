"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { KeyRound, LoaderCircle, LogOut, Phone, RefreshCw, UserRound } from "lucide-react";
import { useCart } from "@/lib/cart";
import { OrderCard, type Tracked } from "./TrackOrder";

type Me = { phone: string; orders: Tracked[]; customPassword: boolean };

async function call<T>(url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, body === undefined ? undefined : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({ ok: false, error: "Lỗi máy chủ" }));
  if (!data.ok) throw Object.assign(new Error(data.error || "Lỗi"), { status: res.status });
  return data as T;
}

export function Account({ initialPhone }: { initialPhone: string }) {
  const savedPhone = useCart((s) => s.customer.phone);
  const [me, setMe] = useState<Me | null>(null);
  const [checking, setChecking] = useState(true);
  const [phone, setPhone] = useState(initialPhone);
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [showPw, setShowPw] = useState(false);

  const load = async () => {
    try {
      setMe(await call<Me>("/api/account"));
    } catch {
      setMe(null);
    } finally {
      setChecking(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);
  useEffect(() => {
    if (!phone && savedPhone) setPhone(savedPhone);
  }, [savedPhone, phone]);
  // Tự cập nhật trạng thái đơn mỗi 30 giây khi đang xem
  useEffect(() => {
    if (!me) return;
    const t = setInterval(load, 30_000);
    return () => clearInterval(t);
  }, [me]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await call("/api/account/login", { phone, password: pw });
      setPw("");
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không đăng nhập được");
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await call("/api/account/logout", {}).catch(() => {});
    setMe(null);
  };

  if (checking) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <LoaderCircle className="animate-spin text-lucky-600" />
      </div>
    );
  }

  if (!me) {
    return (
      <div className="mx-auto max-w-md px-4 py-12">
        <form onSubmit={login} className="card pop-in overflow-hidden">
          <div className="cloud-pattern px-7 pt-8 pb-7 text-center text-white">
            <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-white/15">
              <UserRound size={28} className="text-gold-200" />
            </div>
            <div className="font-display text-2xl font-extrabold gold-text">Theo dõi đơn hàng</div>
            <p className="mt-1 text-sm text-white/80">Đăng nhập bằng số điện thoại bạn đã dùng khi đặt hàng</p>
          </div>
          <div className="space-y-4 p-7">
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">Số điện thoại</span>
              <div className="relative">
                <Phone size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
                <input className="input pl-9" type="tel" inputMode="tel" autoComplete="tel" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0905 123 456" />
              </div>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">Mật khẩu</span>
              <div className="relative">
                <KeyRound size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
                <input className="input pl-9" type="password" autoComplete="current-password" required value={pw} onChange={(e) => setPw(e.target.value)} />
              </div>
              <span className="mt-1.5 block text-xs text-muted">
                Mật khẩu mặc định: <b className="text-lucky-700">123456</b> (nếu bạn chưa đổi)
              </span>
            </label>
            {err && <p className="text-sm font-semibold text-lucky-600">⚠ {err}</p>}
            <button
              disabled={busy}
              className="tap flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-lucky-500 to-lucky-600 font-semibold text-white shadow-md disabled:opacity-50"
            >
              {busy && <LoaderCircle size={17} className="animate-spin" />} Đăng nhập
            </button>
            <p className="text-center text-xs text-muted">
              Không cần đăng ký — tài khoản tự tạo khi bạn đặt đơn đầu tiên.{" "}
              <Link href="/tra-cuu" className="font-semibold text-lucky-700 hover:underline">
                Tra cứu bằng mã đơn
              </Link>
            </p>
          </div>
        </form>
      </div>
    );
  }

  const pending = me.orders.filter((o) => o.status === "moi").length;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 lg:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-lucky-50 text-lucky-600">
          <UserRound size={24} />
        </div>
        <div className="flex-1">
          <h1 className="font-display text-2xl font-extrabold text-lucky-800">Đơn hàng của tôi</h1>
          <p className="text-sm text-muted">
            {me.phone} · {me.orders.length} đơn{pending > 0 && ` · ${pending} đơn đang chờ xác nhận`}
          </p>
        </div>
        <button onClick={() => void load()} className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-semibold ring-1 ring-line hover:ring-lucky-200">
          <RefreshCw size={15} /> Làm mới
        </button>
        <button onClick={() => setShowPw((x) => !x)} className="flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-semibold ring-1 ring-line hover:ring-lucky-200">
          <KeyRound size={15} /> Đổi mật khẩu
        </button>
        <button onClick={logout} className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-muted hover:bg-lucky-50 hover:text-lucky-700">
          <LogOut size={15} /> Đăng xuất
        </button>
      </div>

      {!me.customPassword && !showPw && (
        <div className="mt-4 rounded-2xl bg-gold-100/70 px-4 py-3 text-sm text-ink/80 ring-1 ring-gold-200">
          🔐 Bạn đang dùng mật khẩu mặc định <b>123456</b>.{" "}
          <button onClick={() => setShowPw(true)} className="font-bold text-lucky-700 underline">
            Đổi mật khẩu
          </button>{" "}
          để người khác không xem được đơn của bạn.
        </div>
      )}
      {showPw && <ChangePassword onDone={() => { setShowPw(false); void load(); }} />}

      <div className="mt-6 space-y-5">
        {me.orders.map((o) => (
          <OrderCard key={o.code} order={o} />
        ))}
      </div>
    </div>
  );
}

function ChangePassword({ onDone }: { onDone: () => void }) {
  const [oldPw, setOld] = useState("");
  const [newPw, setNew] = useState("");
  const [again, setAgain] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw !== again) return setMsg({ ok: false, t: "Hai mật khẩu mới chưa khớp" });
    setBusy(true);
    try {
      await call("/api/account/password", { oldPassword: oldPw, newPassword: newPw });
      setMsg({ ok: true, t: "Đã đổi mật khẩu" });
      setTimeout(onDone, 900);
    } catch (e) {
      setMsg({ ok: false, t: e instanceof Error ? e.message : "Lỗi" });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="card pop-in mt-4 grid gap-3 p-5 sm:grid-cols-3">
      <input className="input" type="password" placeholder="Mật khẩu hiện tại" autoComplete="current-password" value={oldPw} onChange={(e) => setOld(e.target.value)} required />
      <input className="input" type="password" placeholder="Mật khẩu mới (≥ 6 ký tự)" autoComplete="new-password" value={newPw} onChange={(e) => setNew(e.target.value)} required />
      <input className="input" type="password" placeholder="Nhập lại mật khẩu mới" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required />
      <div className="flex items-center gap-3 sm:col-span-3">
        <button disabled={busy} className="rounded-xl bg-lucky-600 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
          Lưu mật khẩu
        </button>
        {msg && <span className={`text-sm font-semibold ${msg.ok ? "text-emerald-700" : "text-lucky-600"}`}>{msg.t}</span>}
      </div>
    </form>
  );
}

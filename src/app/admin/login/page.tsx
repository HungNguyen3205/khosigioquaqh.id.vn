"use client";
import { Logo } from "@/components/Logo";
import { useState } from "react";
import Link from "next/link";
import { Lock, LoaderCircle, ArrowLeft } from "lucide-react";

export default function AdminLogin() {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/admin/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: pw }) });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      window.location.href = "/admin";
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không đăng nhập được");
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="card pop-in w-full max-w-sm overflow-hidden">
        <div className="cloud-pattern px-7 pt-8 pb-7 text-center text-white">
          <Logo className="mx-auto mb-2 h-28 w-28 drop-shadow-lg" />
          <div className="font-display text-2xl font-extrabold gold-text">Quản trị cửa hàng</div>
          <div className="mt-1 text-sm text-white/75">Kho Sỉ Giỏ Quà QH</div>
        </div>
        <div className="space-y-4 p-7">
          <label className="block">
            <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">Mật khẩu admin</span>
            <div className="relative">
              <Lock size={16} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input className="input pl-9" type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} />
            </div>
          </label>
          {err && <p className="text-sm font-semibold text-lucky-600">⚠ {err}</p>}
          <button
            disabled={!pw || busy}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-lucky-500 to-lucky-600 font-semibold text-white shadow-md disabled:opacity-50"
          >
            {busy && <LoaderCircle size={17} className="animate-spin" />} Đăng nhập
          </button>
          <Link href="/" className="flex items-center justify-center gap-1 text-sm text-muted hover:text-lucky-700">
            <ArrowLeft size={14} /> Về trang cửa hàng
          </Link>
        </div>
      </form>
    </div>
  );
}

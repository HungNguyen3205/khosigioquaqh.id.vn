"use client";
import { useEffect, useState } from "react";
import { create } from "zustand";
import { X, CheckCircle2, AlertTriangle } from "lucide-react";

/* ---------- Button ---------- */
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "gold" | "ghost" | "outline" | "danger" | "soft";
  size?: "sm" | "md" | "lg";
};
export function Button({ variant = "primary", size = "md", className = "", ...rest }: BtnProps) {
  const v = {
    primary: "bg-gradient-to-b from-lucky-500 to-lucky-600 text-white shadow-md shadow-lucky-600/25 hover:from-lucky-600 hover:to-lucky-700",
    gold: "bg-gradient-to-b from-gold-200 to-gold-400 text-lucky-900 shadow-md shadow-gold-500/25 hover:to-gold-500",
    ghost: "text-ink hover:bg-lucky-50",
    outline: "border border-line bg-white text-ink hover:border-lucky-200 hover:bg-lucky-50",
    danger: "bg-white border border-lucky-200 text-lucky-700 hover:bg-lucky-600 hover:text-white",
    soft: "bg-lucky-50 text-lucky-700 hover:bg-lucky-100",
  }[variant];
  const s = { sm: "h-8 px-3 text-[13px] rounded-lg gap-1.5", md: "h-10 px-4 text-sm rounded-xl gap-2", lg: "h-12 px-6 text-base rounded-xl gap-2" }[size];
  return (
    <button
      className={`tap inline-flex items-center justify-center font-semibold whitespace-nowrap transition disabled:cursor-not-allowed disabled:opacity-50 ${v} ${s} ${className}`}
      {...rest}
    />
  );
}

/* ---------- Badge ---------- */
export function Badge({ tone, children, dot }: { tone: string; children: React.ReactNode; dot?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tone}`}>
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
      {children}
    </span>
  );
}

/* ---------- Money input: gõ "15k", "1tr2", "15000" đều được ---------- */
export function parseMoney(raw: string): number {
  const s = raw.trim().toLowerCase().replace(/\s/g, "");
  if (!s) return 0;
  const neg = s.startsWith("-");
  const t = s.replace(/^-/, "");
  let m = t.match(/^(\d+)(?:tr|m)(\d*)$/);
  if (m) {
    const rest = m[2] ? parseInt(m[2].padEnd(3, "0").slice(0, 3)) * 1000 : 0;
    return (neg ? -1 : 1) * (parseInt(m[1]) * 1_000_000 + rest);
  }
  m = t.match(/^(\d+(?:[.,]\d+)?)k(\d*)$/);
  if (m) {
    const base = parseFloat(m[1].replace(",", ".")) * 1000;
    const tail = m[2] ? parseInt(m[2].padEnd(3, "0").slice(0, 3)) : 0;
    return (neg ? -1 : 1) * Math.round(base + tail);
  }
  const digits = t.replace(/[^\d]/g, "");
  return (neg ? -1 : 1) * (parseInt(digits) || 0);
}

export function MoneyInput({
  value,
  onChange,
  className = "",
  placeholder,
  suffix = "đ",
  autoFocus,
}: {
  value: number;
  onChange: (n: number) => void;
  className?: string;
  placeholder?: string;
  suffix?: string;
  autoFocus?: boolean;
}) {
  const fmt = (n: number) => (n ? n.toLocaleString("vi-VN") : "");
  const [text, setText] = useState(fmt(value));
  const [focus, setFocus] = useState(false);
  useEffect(() => {
    if (!focus) setText(fmt(value));
  }, [value, focus]);
  return (
    <div className={`relative ${className}`}>
      <input
        inputMode="decimal"
        autoFocus={autoFocus}
        className="input num pr-7 text-right"
        value={text}
        placeholder={placeholder ?? "0"}
        onFocus={(e) => {
          setFocus(true);
          e.target.select();
        }}
        onChange={(e) => {
          setText(e.target.value);
          onChange(parseMoney(e.target.value));
        }}
        onBlur={() => {
          setFocus(false);
          setText(fmt(parseMoney(text)));
        }}
      />
      <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted">{suffix}</span>
    </div>
  );
}

/* ---------- Field ---------- */
export function Field({ label, hint, children, className = "" }: { label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

/* ---------- Modal ---------- */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", h);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-lucky-900/40 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        className={`pop-in flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-paper shadow-lift sm:rounded-3xl ${wide ? "sm:max-w-3xl" : "sm:max-w-xl"}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h3 className="font-display text-xl font-bold text-lucky-800">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-lucky-50 hover:text-lucky-700" aria-label="Đóng">
            <X size={20} />
          </button>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line bg-cream/60 px-6 py-3.5">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- Confirm ---------- */
export function Confirm({
  open,
  title,
  message,
  onCancel,
  onConfirm,
  confirmText = "Xoá",
}: {
  open: boolean;
  title: string;
  message: React.ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
  confirmText?: string;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <Button variant="outline" onClick={onCancel}>
            Huỷ
          </Button>
          <Button onClick={onConfirm}>{confirmText}</Button>
        </>
      }
    >
      <div className="flex gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lucky-50 text-lucky-600">
          <AlertTriangle size={20} />
        </div>
        <div className="pt-2 text-[15px] text-ink/80">{message}</div>
      </div>
    </Modal>
  );
}

/* ---------- Toast ---------- */
const useToast = create<{ msg: string | null; key: number; show: (m: string) => void }>((set) => ({
  msg: null,
  key: 0,
  show: (msg) => set((s) => ({ msg, key: s.key + 1 })),
}));
export const toast = (m: string) => useToast.getState().show(m);
export function ToastHost() {
  const { msg, key } = useToast();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!msg) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 2200);
    return () => clearTimeout(t);
  }, [key, msg]);
  if (!visible || !msg) return null;
  return (
    <div key={key} className="no-print pop-in fixed bottom-24 left-1/2 z-[60] -translate-x-1/2 lg:bottom-8">
      <div className="flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-medium text-white shadow-lift">
        <CheckCircle2 size={18} className="text-gold-300" />
        {msg}
      </div>
    </div>
  );
}

/* ---------- Page header ---------- */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="no-print mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-lucky-800 sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ---------- Profit pill ---------- */
export function ProfitText({ value, className = "" }: { value: number; className?: string }) {
  const pos = value >= 0;
  return (
    <span className={`num font-bold ${pos ? "text-emerald-700" : "text-lucky-600"} ${className}`}>
      {pos ? "+" : "−"}
      {Math.abs(Math.round(value)).toLocaleString("vi-VN")}đ
    </span>
  );
}

"use client";
// Bộ ba Phúc – Lộc – Thọ đứng trên nền kem (dễ nhìn), nhún nhảy; bấm vào để nhận lời chúc.
import { useState } from "react";
import { ThanTaiSvg } from "./ThanTai";
import { Blossom, Sparkle } from "./TetDecor";

const SKIN = "#ffe3c8";
const SKIN_LINE = "#e8b48f";

function Face({ laugh = false, white = false }: { laugh?: boolean; white?: boolean }) {
  const hair = white ? "#ffffff" : "#2b1a14";
  return (
    <>
      <path d="M74 112 q10 -11 20 0" stroke="#2b1a14" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M106 112 q10 -11 20 0" stroke="#2b1a14" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M68 100 q13 -9 26 -2 M106 98 q13 -7 26 2" stroke={hair} strokeWidth={white ? 7 : 5} fill="none" strokeLinecap="round" />
      <ellipse cx="70" cy="128" rx="10" ry="6" fill="#ff9a8a" opacity=".6" />
      <ellipse cx="130" cy="128" rx="10" ry="6" fill="#ff9a8a" opacity=".6" />
      <ellipse cx="100" cy="122" rx="6" ry="5" fill="#ffc9a3" />
      {laugh ? (
        <>
          <path d="M100 130 C90 126 78 128 72 138 C80 134 92 136 100 134 C108 136 120 134 128 138 C122 128 110 126 100 130 Z" fill={hair} />
          <path d="M86 140 Q100 162 114 140 Z" fill="#c8281a" />
          <path d="M92 150 Q100 156 108 150 Q100 146 92 150 Z" fill="#ff8a80" />
        </>
      ) : (
        <path d="M90 140 q10 8 20 0" stroke="#a51d14" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
    </>
  );
}

/* ---------------- Ông Phúc ---------------- */
export function PhucSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 270" className={className} aria-hidden>
      <defs>
        <linearGradient id="phRobe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#25b3a0" />
          <stop offset="1" stopColor="#127567" />
        </linearGradient>
        <linearGradient id="phGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0a8" />
          <stop offset="1" stopColor="#f2b636" />
        </linearGradient>
      </defs>
      <ellipse cx="76" cy="258" rx="22" ry="9" fill="url(#phGold)" stroke="#d99a16" strokeWidth="1.5" />
      <ellipse cx="124" cy="258" rx="22" ry="9" fill="url(#phGold)" stroke="#d99a16" strokeWidth="1.5" />
      <path d="M54 150 C38 180 30 220 34 252 L166 252 C170 220 162 180 146 150 Z" fill="url(#phRobe)" stroke="#0d5a50" strokeWidth="2" />
      <g fill="none" stroke="#8ee3d4" strokeWidth="2.2" strokeLinecap="round" opacity=".9">
        <path d="M80 232 a8 8 0 1 1 10 -6 M104 236 a8 8 0 1 1 10 -6 M128 230 a8 8 0 1 1 10 -6 M92 212 a6 6 0 1 1 8 -4" />
      </g>
      <path d="M34 246 L166 246 L166 254 L34 254 Z" fill="url(#phGold)" />

      {/* tai + mặt */}
      <circle cx="52" cy="114" r="9" fill="#ffd9b8" stroke={SKIN_LINE} strokeWidth="1.5" />
      <circle cx="148" cy="114" r="9" fill="#ffd9b8" stroke={SKIN_LINE} strokeWidth="1.5" />
      <circle cx="100" cy="112" r="47" fill={SKIN} stroke={SKIN_LINE} strokeWidth="2" />
      {/* mũ xanh + vành vàng + ngọc đỏ */}
      <path d="M50 100 C48 58 72 40 100 40 C128 40 152 58 150 100 C130 88 70 88 50 100 Z" fill="#1f5f7a" stroke="#14425a" strokeWidth="2" />
      <path d="M52 98 L30 132 L58 116 Z M148 98 L170 132 L142 116 Z" fill="#1f5f7a" stroke="#14425a" strokeWidth="2" />
      <path d="M54 96 C72 84 128 84 146 96 L146 104 C128 92 72 92 54 104 Z" fill="url(#phGold)" stroke="#d99a16" strokeWidth="1.5" />
      <path d="M66 92 q6 -10 14 -4 M120 88 q8 -6 14 4" stroke="#d99a16" strokeWidth="2" fill="none" />
      <circle cx="100" cy="66" r="7" fill="#e2412b" stroke="url(#phGold)" strokeWidth="3" />
      <Face laugh />
      {/* râu dài */}
      <path d="M86 158 C86 180 94 196 100 206 C106 196 114 180 114 158 C108 162 92 162 86 158 Z" fill="#2b1a14" />

      {/* em bé áo xanh (trái) */}
      <g className="tt-scroll" style={{ transformOrigin: "60px 210px" }}>
        <ellipse cx="60" cy="214" rx="20" ry="17" fill="#2848a8" />
        <circle cx="60" cy="188" r="15" fill={SKIN} stroke={SKIN_LINE} strokeWidth="1.5" />
        <path d="M52 178 q8 -10 16 0" fill="#2b1a14" />
        <circle cx="47" cy="184" r="4" fill="#2b1a14" />
        <path d="M53 188 q3 -3 6 0 M62 188 q3 -3 6 0" stroke="#2b1a14" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M56 194 q4 4 8 0" stroke="#a51d14" strokeWidth="2" fill="none" strokeLinecap="round" />
        <ellipse cx="51" cy="193" rx="3.5" ry="2" fill="#ff9a8a" opacity=".7" />
        <circle cx="78" cy="206" r="8" fill="#ffd9b8" stroke={SKIN_LINE} strokeWidth="1.5" />
      </g>
      {/* em bé áo đỏ (phải) */}
      <g className="tt-ingot" style={{ transformOrigin: "142px 222px" }}>
        <ellipse cx="142" cy="224" rx="16" ry="16" fill="#e2412b" />
        <circle cx="142" cy="200" r="13" fill={SKIN} stroke={SKIN_LINE} strokeWidth="1.5" />
        <path d="M135 191 q7 -9 14 0" fill="#2b1a14" />
        <path d="M136 200 q3 -3 6 0 M143 200 q3 -3 6 0" stroke="#2b1a14" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M139 205 q3 3 6 0" stroke="#a51d14" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="126" cy="218" r="7" fill="#ffd9b8" stroke={SKIN_LINE} strokeWidth="1.5" />
      </g>
    </svg>
  );
}

/* ---------------- Ông Thọ ---------------- */
export function ThoSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 270" className={className} aria-hidden>
      <defs>
        <linearGradient id="thRobe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc53d" />
          <stop offset="1" stopColor="#f08a1c" />
        </linearGradient>
        <radialGradient id="thPeach" cx=".35" cy=".35" r=".8">
          <stop offset="0" stopColor="#fff1f1" />
          <stop offset=".6" stopColor="#ff9fb2" />
          <stop offset="1" stopColor="#ef5a77" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="258" rx="58" ry="10" fill="#2f8f4e" />
      <path d="M54 156 C38 186 32 222 36 254 L164 254 C168 222 162 186 146 156 Z" fill="url(#thRobe)" stroke="#c86d0e" strokeWidth="2" />
      <path d="M78 156 L70 254 M122 156 L130 254" stroke="#1d9a8a" strokeWidth="9" />
      <path d="M44 232 q10 -10 20 0 q10 -10 20 0 M116 232 q10 -10 20 0 q10 -10 20 0" stroke="#fff0a8" strokeWidth="2.2" fill="none" strokeLinecap="round" />

      {/* gậy */}
      <path d="M48 262 L56 150" stroke="#7a4a22" strokeWidth="8" strokeLinecap="round" />
      <path d="M56 152 C44 146 40 128 52 120 C64 112 78 122 72 134 C68 142 58 140 58 132" stroke="#7a4a22" strokeWidth="8" fill="none" strokeLinecap="round" />

      {/* đầu hói to */}
      <circle cx="52" cy="128" r="0" />
      <ellipse cx="100" cy="98" rx="46" ry="60" fill={SKIN} stroke={SKIN_LINE} strokeWidth="2" />
      <ellipse cx="86" cy="58" rx="16" ry="10" fill="#fff" opacity=".6" />
      {/* tóc bạc hai bên */}
      <path d="M56 112 C44 104 46 126 56 130 M144 112 C156 104 154 126 144 130" stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round" />
      <g transform="translate(0 4)">
        <Face white />
      </g>
      {/* râu bạc dài */}
      <path d="M70 132 C68 170 84 206 100 232 C116 206 132 170 130 132 C118 146 82 146 70 132 Z" fill="#ffffff" stroke="#e5e0d8" strokeWidth="2" />
      <path d="M86 150 q6 30 14 62 M114 150 q-6 30 -14 62" stroke="#ece7df" strokeWidth="2" fill="none" />
      <path d="M90 146 q10 8 20 0" stroke="#a51d14" strokeWidth="3" fill="none" strokeLinecap="round" />

      {/* tay cầm gậy */}
      <circle cx="54" cy="176" r="10" fill="#ffd9b8" stroke={SKIN_LINE} strokeWidth="1.5" />
      {/* trái đào */}
      <g className="tt-ingot" style={{ transformOrigin: "150px 196px" }}>
        <path d="M150 158 C162 150 176 154 178 162 C168 166 158 164 150 158 Z" fill="#3fa34d" />
        <circle cx="152" cy="176" r="19" fill="url(#thPeach)" stroke="#ef5a77" strokeWidth="1.5" />
        <path d="M152 158 C146 168 146 184 152 194" stroke="#ef5a77" strokeWidth="1.5" fill="none" />
        <circle cx="150" cy="198" r="10" fill="#ffd9b8" stroke={SKIN_LINE} strokeWidth="1.5" />
      </g>
    </svg>
  );
}

const FIGURES = [
  { key: "phuc", name: "Phúc", wish: "Gia đình hạnh phúc, con cháu sum vầy! 👨‍👩‍👧", Svg: PhucSvg, delay: "0s" },
  { key: "loc", name: "Lộc", wish: "Phát tài phát lộc, mua may bán đắt! 💰", Svg: ThanTaiSvg, delay: "-0.9s" },
  { key: "tho", name: "Thọ", wish: "Sống lâu trăm tuổi, an khang thịnh vượng! 🍑", Svg: ThoSvg, delay: "-1.7s" },
];

function Figure({ f, n, onWish }: { f: (typeof FIGURES)[number]; n: number; onWish: () => void }) {
  const Svg = f.Svg;
  // Ưu tiên ảnh thật trong public/tet/{phuc|loc|tho}.png; chưa có ảnh thì dùng hình vẽ
  const [useImg, setUseImg] = useState(true);
  return (
    <button type="button" onClick={onWish} className="group relative flex flex-col items-center" aria-label={`Ông ${f.name} chúc Tết`}>
      <span className="absolute inset-x-2 top-8 bottom-10 rounded-full bg-gradient-to-b from-gold-200/80 to-gold-100/0 blur-xl" />
      <span className="thantai-bob relative block h-40 w-28 sm:h-56 sm:w-40" style={{ animationDelay: f.delay }}>
        {useImg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/tet/${f.key}.png`}
            alt={`Ông ${f.name}`}
            onError={() => setUseImg(false)}
            className="h-full w-full object-contain object-bottom drop-shadow-[0_12px_14px_rgba(92,16,12,0.25)] transition group-hover:scale-105"
          />
        ) : (
          <Svg className="h-full w-full drop-shadow-[0_12px_14px_rgba(92,16,12,0.25)] transition group-hover:scale-105" />
        )}
      </span>
      {n > 0 && (
        <span key={"c" + n} className="pointer-events-none absolute inset-x-0 top-6 h-40">
          {Array.from({ length: 7 }).map((_, i) => (
            <span
              key={i}
              className="coin-drop absolute top-0 grid h-5 w-5 place-items-center rounded-full border-2 border-gold-500 bg-gold-200 text-[8px] font-black text-lucky-700"
              style={{ left: `${10 + i * 12}%`, animationDelay: `${(i % 3) * 0.12}s` }}
            >
              ◆
            </span>
          ))}
        </span>
      )}
      <span className="relative -mt-1 rounded-full bg-gradient-to-b from-lucky-500 to-lucky-700 px-4 py-1 font-display text-lg font-extrabold text-gold-100 shadow-md">
        {f.name}
      </span>
    </button>
  );
}

/** Dải Phúc – Lộc – Thọ trên nền kem, đặt dưới phần đầu trang */
export function PhucLocTho() {
  const [wish, setWish] = useState<{ key: string; n: number } | null>(null);
  const current = FIGURES.find((f) => f.key === wish?.key);
  return (
    <section className="relative mx-auto mt-8 max-w-7xl px-4 lg:px-6">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-paper to-gold-100/60 px-4 pt-6 pb-6 ring-1 ring-gold-200 sm:px-10">
        <Blossom color="mai" className="spin-slow absolute top-4 left-4 h-10 w-10 opacity-90" />
        <Blossom color="dao" className="spin-slow absolute right-6 bottom-6 h-9 w-9 opacity-90" />
        <Sparkle className="absolute top-8 right-[22%] h-4 w-4 text-gold-400" />
        <Sparkle className="absolute bottom-10 left-[20%] h-3 w-3 text-lucky-200" style={{ animationDelay: "1s" }} />
        <div className="text-center">
          <h2 className="font-display text-2xl font-extrabold text-lucky-800 sm:text-3xl">Phúc – Lộc – Thọ chúc Tết</h2>
          <p className="mt-1 text-sm text-muted">Bấm vào từng ông để nhận lời chúc đầu xuân 🧧</p>
          <div className="mt-3 flex min-h-[44px] items-center justify-center" aria-live="polite">
            {current && (
              <span key={wish!.n} className="pop-in inline-block max-w-full rounded-full bg-white px-4 py-2 text-sm font-bold text-lucky-700 shadow-lg ring-1 ring-lucky-100 sm:text-base">
                Ông {current.name}: “{current.wish}”
              </span>
            )}
          </div>
        </div>
        <div className="mt-3 flex items-end justify-center gap-2 sm:gap-10">
          {FIGURES.map((f) => (
            <Figure key={f.key} f={f} n={wish?.key === f.key ? wish.n : 0} onWish={() => setWish((w) => ({ key: f.key, n: (w?.n ?? 0) + 1 }))} />
          ))}
        </div>
      </div>
    </section>
  );
}

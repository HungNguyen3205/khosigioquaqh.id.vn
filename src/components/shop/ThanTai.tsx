"use client";
// Ông Thần Tài dễ thương: nhún nhảy, đưa thỏi vàng; bấm vào thì mưa tiền vàng + lời chúc.
import { useState } from "react";

export function ThanTaiSvg({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 270" className={className} aria-hidden>
      <defs>
        <linearGradient id="ttGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0a8" />
          <stop offset="1" stopColor="#f2b636" />
        </linearGradient>
        <linearGradient id="ttRobe" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ef3b2a" />
          <stop offset="1" stopColor="#b81d12" />
        </linearGradient>
      </defs>

      {/* giày */}
      <ellipse cx="78" cy="258" rx="20" ry="9" fill="#2b1a14" />
      <ellipse cx="122" cy="258" rx="20" ry="9" fill="#2b1a14" />
      {/* áo */}
      <path d="M56 150 C40 180 30 220 34 252 L166 252 C170 220 160 180 144 150 Z" fill="url(#ttRobe)" stroke="#8a140c" strokeWidth="2" />
      <path d="M34 246 L166 246 L166 254 L34 254 Z" fill="url(#ttGold)" />
      <path d="M100 152 L100 246" stroke="#f2b636" strokeWidth="3" />
      <path d="M60 196 C80 204 120 204 140 196 L140 208 C120 216 80 216 60 208 Z" fill="url(#ttGold)" stroke="#d99a16" strokeWidth="1.5" />
      <circle cx="100" cy="206" r="7" fill="#c8281a" stroke="#ffd166" strokeWidth="2" />
      <path d="M58 230 q8 -10 16 0 q8 -10 16 0 M110 230 q8 -10 16 0 q8 -10 16 0" stroke="#ffd166" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* tai + mặt */}
      <circle cx="52" cy="114" r="9" fill="#ffd9b8" stroke="#e8b48f" strokeWidth="1.5" />
      <circle cx="148" cy="114" r="9" fill="#ffd9b8" stroke="#e8b48f" strokeWidth="1.5" />
      <circle cx="100" cy="112" r="47" fill="#ffe3c8" stroke="#e8b48f" strokeWidth="2" />

      {/* mũ */}
      <path d="M54 98 C56 62 76 48 100 48 C124 48 144 62 146 98 C130 88 70 88 54 98 Z" fill="url(#ttRobe)" stroke="#8a140c" strokeWidth="2" />
      <path d="M54 98 C70 88 130 88 146 98 L146 104 C130 94 70 94 54 104 Z" fill="url(#ttGold)" />
      <path d="M70 52 C76 30 92 22 100 34 C108 22 124 30 130 52 C118 46 82 46 70 52 Z" fill="url(#ttGold)" stroke="#d99a16" strokeWidth="2" />
      <path d="M80 44 q6 -8 12 0 M108 44 q6 -8 12 0" stroke="#d99a16" strokeWidth="1.8" fill="none" />
      <path d="M100 62 l9 9 l-9 9 l-9 -9 Z" fill="url(#ttGold)" stroke="#d99a16" strokeWidth="1.5" />
      <circle cx="100" cy="71" r="3" fill="#c8281a" />
      {/* cánh mũ + đồng xu hai bên */}
      <g className="tt-coins">
        <path d="M56 78 C46 72 36 74 30 80 M144 78 C154 72 164 74 170 80" stroke="#f2b636" strokeWidth="5" strokeLinecap="round" fill="none" />
        <circle cx="24" cy="82" r="16" fill="url(#ttGold)" stroke="#d99a16" strokeWidth="2" />
        <rect x="19" y="77" width="10" height="10" transform="rotate(45 24 82)" fill="#c8281a" />
        <circle cx="176" cy="82" r="16" fill="url(#ttGold)" stroke="#d99a16" strokeWidth="2" />
        <rect x="171" y="77" width="10" height="10" transform="rotate(45 176 82)" fill="#c8281a" />
      </g>

      {/* mắt cười, lông mày, má hồng, mũi */}
      <path d="M74 112 q10 -11 20 0" stroke="#2b1a14" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M106 112 q10 -11 20 0" stroke="#2b1a14" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M70 100 q12 -8 24 -2 M106 98 q12 -6 24 2" stroke="#2b1a14" strokeWidth="5" fill="none" strokeLinecap="round" />
      <ellipse cx="70" cy="128" rx="10" ry="6" fill="#ff9a8a" opacity=".6" />
      <ellipse cx="130" cy="128" rx="10" ry="6" fill="#ff9a8a" opacity=".6" />
      <ellipse cx="100" cy="122" rx="6" ry="5" fill="#ffc9a3" />
      {/* ria, miệng, râu cằm */}
      <path d="M100 132 C92 128 80 130 74 140 C82 136 92 138 100 136 C108 138 118 136 126 140 C120 130 108 128 100 132 Z" fill="#2b1a14" />
      <path d="M92 142 q8 7 16 0" stroke="#a51d14" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M92 148 C94 162 98 172 100 180 C102 172 106 162 108 148 C104 152 96 152 92 148 Z" fill="#2b1a14" />

      {/* cuộn thư "Phát Tài Phát Lộc" */}
      <g className="tt-scroll" style={{ transformOrigin: "64px 176px" }}>
        <rect x="18" y="160" width="46" height="84" rx="3" fill="#ffe27a" stroke="#d99a16" strokeWidth="2" />
        <rect x="14" y="154" width="54" height="9" rx="4.5" fill="#2848a8" />
        <rect x="14" y="241" width="54" height="9" rx="4.5" fill="#2848a8" />
        <g fill="#c8281a" fontSize="12" fontWeight="800" fontStyle="italic" textAnchor="middle" fontFamily="Georgia, serif">
          <text x="41" y="182">Phát</text>
          <text x="41" y="200">Tài</text>
          <text x="41" y="218">Phát</text>
          <text x="41" y="236">Lộc</text>
        </g>
        <circle cx="64" cy="176" r="10" fill="#ffd9b8" stroke="#e8b48f" strokeWidth="1.5" />
      </g>

      {/* thỏi vàng */}
      <g className="tt-ingot" style={{ transformOrigin: "150px 190px" }}>
        <path d="M128 168 C132 184 170 184 174 168 C168 176 134 176 128 168 Z" fill="url(#ttGold)" stroke="#d99a16" strokeWidth="2" />
        <ellipse cx="151" cy="166" rx="13" ry="8" fill="url(#ttGold)" stroke="#d99a16" strokeWidth="2" />
        <ellipse cx="146" cy="163" rx="4" ry="2.4" fill="#fff" opacity=".7" />
        <circle cx="150" cy="190" r="11" fill="#ffd9b8" stroke="#e8b48f" strokeWidth="1.5" />
      </g>
      <path
        className="twinkle"
        style={{ transformOrigin: "182px 150px" }}
        d="M182 140 C183 147 185 149 192 150 C185 151 183 153 182 160 C181 153 179 151 172 150 C179 149 181 147 182 140 Z"
        fill="#fff3cf"
      />
    </svg>
  );
}

const WISHES = ["Phát tài phát lộc! 🧧", "Mua may bán đắt! 💰", "An khang thịnh vượng! 🌸", "Vạn sự như ý! ✨"];

export function ThanTai({ className = "" }: { className?: string }) {
  const [rain, setRain] = useState(0);
  return (
    <button type="button" onClick={() => setRain((r) => r + 1)} className={`group absolute cursor-pointer ${className}`} aria-label="Thần Tài chúc Tết" title="Bấm để nhận lộc!">
      {rain > 0 && (
        <span key={"w" + rain} className="pop-in absolute -top-9 left-1/2 z-10 -translate-x-1/2 rounded-2xl bg-white px-3 py-1.5 text-xs font-bold whitespace-nowrap text-lucky-700 shadow-lg">
          {WISHES[(rain - 1) % WISHES.length]}
        </span>
      )}
      <span className="thantai-bob block h-full w-full">
        <ThanTaiSvg className="h-full w-full drop-shadow-[0_14px_20px_rgba(0,0,0,0.3)] transition group-hover:scale-105" />
      </span>
      {rain > 0 && (
        <span key={rain} className="pointer-events-none absolute inset-x-0 -top-6 h-full">
          {Array.from({ length: 9 }).map((_, i) => (
            <span
              key={i}
              className="coin-drop absolute top-0 grid h-5 w-5 place-items-center rounded-full border-2 border-gold-500 bg-gold-200 text-[8px] font-black text-lucky-700"
              style={{ left: `${8 + i * 10}%`, animationDelay: `${(i % 4) * 0.12}s` }}
            >
              ◆
            </span>
          ))}
        </span>
      )}
    </button>
  );
}

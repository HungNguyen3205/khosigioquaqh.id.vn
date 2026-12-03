"use client";
// Logo "Kho Sỉ Giỏ Quà QH".
// Nếu có file public/logo.png (logo gốc, nền trong suốt) thì dùng file đó; chưa có thì dùng bản vẽ lại bằng SVG.
import { useEffect, useState } from "react";

let pngOk: boolean | null = null;

export function Logo({ className = "", title = "Kho Sỉ Giỏ Quà QH" }: { className?: string; title?: string }) {
  const [usePng, setUsePng] = useState(pngOk === true);
  useEffect(() => {
    if (pngOk !== null) return setUsePng(pngOk);
    const img = new Image();
    img.onload = () => {
      pngOk = true;
      setUsePng(true);
    };
    img.onerror = () => {
      pngOk = false;
    };
    img.src = "/logo.png";
  }, []);

  if (usePng) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/logo.png" alt={title} className={`object-contain ${className}`} />;
  }
  return <LogoSvg className={className} title={title} />;
}

export function LogoSvg({ className = "", title }: { className?: string; title?: string }) {
  const font = { fontFamily: "var(--font-display-serif), Georgia, serif" } as const;
  return (
    <svg viewBox="0 0 300 300" className={className} role="img" aria-label={title}>
      <defs>
        <linearGradient id="logoCream" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6dc" />
          <stop offset="1" stopColor="#f1dcaa" />
        </linearGradient>
      </defs>
      <g fill="url(#logoCream)" stroke="#d8bd84" strokeWidth="1.4" paintOrder="stroke" style={font}>
        {/* Khung "Kho Sỉ" */}
        <rect x="14" y="26" width="66" height="104" rx="12" fill="none" stroke="url(#logoCream)" strokeWidth="4.5" />
        <text x="47" y="70" textAnchor="middle" fontSize="27" fontWeight="800">
          Kho
        </text>
        <text x="47" y="113" textAnchor="middle" fontSize="33" fontWeight="800">
          Sỉ
        </text>

        {/* Giỏ */}
        <text x="186" y="124" textAnchor="middle" fontSize="118" fontWeight="800" letterSpacing="-4">
          Giỏ
        </text>
        {/* Quà */}
        <text x="166" y="222" textAnchor="middle" fontSize="104" fontWeight="800" letterSpacing="-3">
          Quà
        </text>
        {/* QH */}
        <text x="178" y="286" textAnchor="middle" fontSize="64" fontWeight="800" letterSpacing="2">
          QH
        </text>
      </g>

      {/* nét uốn lượn */}
      <g fill="none" stroke="url(#logoCream)" strokeWidth="5" strokeLinecap="round">
        <path d="M118 132 C150 150 220 146 262 120 C280 108 290 118 280 128" />
        <path d="M40 236 C20 228 26 206 50 212 C90 222 120 236 170 232" />
        <path d="M222 232 C262 228 292 240 280 262 C268 286 220 296 170 292 C140 290 120 282 118 270" />
      </g>

      {/* ngôi sao */}
      <g fill="url(#logoCream)" stroke="#d8bd84" strokeWidth="1">
        <path d="M118 90 l3.5 7.5 8 .9 -6 5.4 1.8 7.9 -7.3 -4.2 -7.3 4.2 1.8 -7.9 -6 -5.4 8 -.9 Z" />
        <path d="M122 254 l3 6.4 6.9 .8 -5.1 4.7 1.5 6.8 -6.3 -3.6 -6.3 3.6 1.5 -6.8 -5.1 -4.7 6.9 -.8 Z" />
      </g>
    </svg>
  );
}

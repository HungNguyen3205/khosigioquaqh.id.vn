"use client";
// Đồ trang trí Tết vẽ bằng SVG (nhẹ, nét, không cần tải ảnh).
// Nhân vật chính chuyển động: chú cá chép cưỡi mây bơi lượn, vẫy đuôi, thả bong bóng.
import { useEffect, useState } from "react";

/* ---------------- Cá chép cưỡi mây (chuyển động chính) ---------------- */
export function Koi({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 150" className={className} aria-hidden>
      <defs>
        <linearGradient id="koiBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8a3d" />
          <stop offset="1" stopColor="#f0521f" />
        </linearGradient>
        <linearGradient id="koiFin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="1" stopColor="#ffe3a3" />
        </linearGradient>
      </defs>

      {/* đuôi — vẫy */}
      <g className="koi-tail" style={{ transformOrigin: "150px 62px" }}>
        <path d="M148 62 C170 40 190 22 212 14 C200 34 198 50 206 66 C196 74 186 86 182 104 C172 88 160 76 148 70 Z" fill="url(#koiFin)" stroke="#f2b636" strokeWidth="2" strokeLinejoin="round" />
        <path d="M156 62 C176 46 192 32 204 24 M158 66 C178 62 192 64 200 68 M156 70 C170 80 178 90 182 98" stroke="#f2b636" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>

      {/* thân */}
      <path d="M40 66 C40 36 78 22 112 30 C138 36 154 52 154 66 C154 84 132 98 104 100 C70 102 40 92 40 66 Z" fill="url(#koiBody)" stroke="#c8281a" strokeWidth="2" />
      {/* bụng trắng */}
      <path d="M44 74 C56 94 92 100 120 94 C104 104 64 104 48 90 Z" fill="#fff6e6" />
      {/* vảy */}
      <g fill="none" stroke="#ffd166" strokeWidth="1.8" strokeLinecap="round" opacity=".9">
        <path d="M92 44 q8 8 0 16 M106 40 q8 9 0 18 M120 44 q8 8 0 16 M134 50 q7 7 0 14" />
        <path d="M99 60 q8 8 0 16 M113 58 q8 9 0 18 M127 62 q7 7 0 14" />
        <path d="M106 76 q7 6 0 12 M120 76 q6 6 0 11" />
      </g>
      {/* vây lưng & vây ngực — phe phẩy */}
      <path d="M96 32 C104 14 124 12 136 20 C126 24 118 30 114 36 Z" fill="url(#koiFin)" stroke="#f2b636" strokeWidth="1.6" />
      <g className="koi-fin" style={{ transformOrigin: "92px 84px" }}>
        <path d="M92 84 C84 98 86 112 98 118 C100 106 104 96 108 90 Z" fill="url(#koiFin)" stroke="#f2b636" strokeWidth="1.6" />
      </g>
      {/* mặt */}
      <circle cx="64" cy="58" r="11" fill="#fff" stroke="#c8281a" strokeWidth="1.5" />
      <circle cx="62" cy="58" r="6.5" fill="#5c100c" />
      <circle cx="60" cy="55" r="2.4" fill="#fff" />
      <ellipse cx="72" cy="76" rx="7" ry="4" fill="#ffb3a7" opacity=".7" />
      {/* miệng tròn */}
      <ellipse cx="42" cy="68" rx="6" ry="7.5" fill="#a51d14" stroke="#f2b636" strokeWidth="2" />
      {/* râu */}
      <path d="M44 76 C38 86 30 88 24 86" stroke="#f2b636" strokeWidth="2" fill="none" strokeLinecap="round" />

      {/* mây */}
      <g fill="#fffaf0" stroke="#f2b636" strokeWidth="2">
        <path d="M30 120 C22 120 18 110 26 104 C26 94 40 90 48 96 C54 86 72 86 78 96 C86 90 100 94 100 104 C110 104 114 114 106 120 Z" />
        <path d="M100 124 C94 124 92 116 98 112 C100 104 112 104 116 110 C122 104 134 106 134 114 C142 114 144 122 138 126 Z" />
      </g>
      <g fill="none" stroke="#f2b636" strokeWidth="1.6" strokeLinecap="round">
        <path d="M50 110 a5 5 0 1 1 8 4 M74 108 a5 5 0 1 1 8 4 M112 118 a4 4 0 1 1 7 3" />
      </g>

      {/* bong bóng */}
      <circle className="koi-bubble b1" cx="30" cy="60" r="4" fill="#fff" fillOpacity=".55" stroke="#fff" strokeWidth="1" />
      <circle className="koi-bubble b2" cx="26" cy="64" r="2.6" fill="#fff" fillOpacity=".55" stroke="#fff" strokeWidth="1" />
      <circle className="koi-bubble b3" cx="32" cy="66" r="3.2" fill="#fff" fillOpacity=".55" stroke="#fff" strokeWidth="1" />
    </svg>
  );
}

/** Cá chép bơi qua lại trong khung cha (cha cần position: relative) */
export function SwimmingKoi({ className = "" }: { className?: string }) {
  return (
    <div className={`koi-swim pointer-events-none absolute ${className}`} aria-hidden>
      <div className="koi-bob">
        <Koi className="h-full w-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.25)]" />
      </div>
    </div>
  );
}

/* ---------------- Dây lồng đèn vàng (đung đưa) ---------------- */
export function LanternString({ className = "", count = 3, delay = 0 }: { className?: string; count?: number; delay?: number }) {
  const h = 40 + count * 56;
  return (
    <svg viewBox={`0 0 60 ${h}`} className={`sway ${className}`} style={{ animationDelay: `${delay}s` }} aria-hidden>
      <line x1="30" y1="0" x2="30" y2={h - 34} stroke="#ffd166" strokeWidth="2" />
      {Array.from({ length: count }).map((_, i) => {
        const y = 22 + i * 56;
        return (
          <g key={i}>
            <rect x="22" y={y - 4} width="16" height="6" rx="2" fill="#d99a16" />
            <ellipse cx="30" cy={y + 22} rx="22" ry="21" fill="#fbd166" stroke="#d99a16" strokeWidth="2" />
            <path d={`M30 ${y + 1} C18 ${y + 10} 18 ${y + 34} 30 ${y + 43} M30 ${y + 1} C42 ${y + 10} 42 ${y + 34} 30 ${y + 43}`} stroke="#c8281a" strokeWidth="1.6" fill="none" />
            <path d={`M30 ${y + 1} V${y + 43}`} stroke="#c8281a" strokeWidth="1.6" />
            <ellipse cx="22" cy={y + 14} rx="4" ry="7" fill="#fff" opacity=".45" />
            <rect x="22" y={y + 42} width="16" height="6" rx="2" fill="#d99a16" />
          </g>
        );
      })}
      <circle cx="30" cy={h - 30} r="3.5" fill="#22a06b" />
      <path d={`M24 ${h - 27} h12 l3 25 h-18 Z`} fill="#f2b636" />
      <path d={`M27 ${h - 24} v22 M30 ${h - 24} v22 M33 ${h - 24} v22`} stroke="#d99a16" strokeWidth="1" />
    </svg>
  );
}

/* ---------------- Dây pháo (lắc nhẹ) ---------------- */
export function Firecrackers({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 90 200" className={`sway-slow ${className}`} aria-hidden>
      <line x1="45" y1="0" x2="45" y2="36" stroke="#ffd166" strokeWidth="2" />
      <g transform="translate(45 30) rotate(45)">
        <rect x="-18" y="-18" width="36" height="36" rx="4" fill="#c8281a" stroke="#ffd166" strokeWidth="2.5" />
        <rect x="-12" y="-12" width="24" height="24" fill="none" stroke="#ffd166" strokeWidth="1.5" />
      </g>
      <text x="45" y="37" textAnchor="middle" fontSize="18" fontWeight="800" fill="#ffd166" fontFamily="serif">
        春
      </text>
      <line x1="45" y1="56" x2="45" y2="178" stroke="#a51d14" strokeWidth="3" />
      {Array.from({ length: 6 }).map((_, i) => {
        const y = 62 + i * 19;
        return (
          <g key={i}>
            <g transform={`translate(44 ${y}) rotate(-28)`}>
              <rect x="-34" y="-6" width="34" height="12" rx="5" fill="#e2412b" stroke="#a51d14" strokeWidth="1.2" />
              <rect x="-27" y="-6" width="3" height="12" fill="#ffd166" />
              <rect x="-9" y="-6" width="3" height="12" fill="#ffd166" />
            </g>
            <g transform={`translate(46 ${y}) rotate(28)`}>
              <rect x="0" y="-6" width="34" height="12" rx="5" fill="#e2412b" stroke="#a51d14" strokeWidth="1.2" />
              <rect x="6" y="-6" width="3" height="12" fill="#ffd166" />
              <rect x="24" y="-6" width="3" height="12" fill="#ffd166" />
            </g>
          </g>
        );
      })}
      <circle cx="45" cy="184" r="6" fill="#ffd166" />
      <path d="M45 184 l-8 12 M45 184 l8 12 M45 184 v14" stroke="#ffd166" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

/* ---------------- Hoa mai / hoa đào ---------------- */
export function Blossom({ color = "mai", className = "", style }: { color?: "mai" | "dao"; className?: string; style?: React.CSSProperties }) {
  const [petal, edge, heart] = color === "mai" ? ["#ffd23f", "#f2a516", "#e2412b"] : ["#ff9fb2", "#ef5a77", "#c8281a"];
  return (
    <svg viewBox="-50 -50 100 100" className={className} style={style} aria-hidden>
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} transform={`rotate(${a})`} d="M0 -6 C-20 -14 -22 -40 0 -44 C22 -40 20 -14 0 -6 Z" fill={petal} stroke={edge} strokeWidth="2.5" />
      ))}
      <circle r="11" fill={heart} />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <line y1="-4" y2="-17" stroke="#fff3cf" strokeWidth="2" />
          <circle cy="-18" r="2.6" fill="#fff3cf" />
        </g>
      ))}
    </svg>
  );
}

/* ---------------- Túi tiền chữ Phúc ---------------- */
export function LuckyBag({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={`wiggle ${className}`} aria-hidden>
      <path d="M30 40 C14 56 12 98 32 108 C48 116 74 116 90 108 C110 98 106 56 90 40 Z" fill="#fbd166" stroke="#d99a16" strokeWidth="3" />
      <path d="M36 40 C40 26 52 22 60 22 C70 22 82 26 86 40 Z" fill="#f2b636" stroke="#d99a16" strokeWidth="3" />
      <ellipse cx="50" cy="24" rx="10" ry="6" fill="#ffe49a" stroke="#d99a16" strokeWidth="2" />
      <ellipse cx="70" cy="22" rx="10" ry="6" fill="#ffe49a" stroke="#d99a16" strokeWidth="2" />
      <path d="M34 42 Q60 50 88 42" stroke="#c8281a" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="60" cy="78" r="20" fill="#c8281a" stroke="#ffd166" strokeWidth="2.5" />
      <text x="60" y="86" textAnchor="middle" fontSize="22" fontWeight="800" fill="#ffd166" fontFamily="serif">
        福
      </text>
      <ellipse cx="44" cy="62" rx="6" ry="10" fill="#fff" opacity=".35" />
    </svg>
  );
}

/* ---------------- Lấp lánh ---------------- */
export function Sparkle({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="-10 -10 20 20" className={`twinkle ${className}`} style={style} aria-hidden>
      <path d="M0 -10 C1 -3 3 -1 10 0 C3 1 1 3 0 10 C-1 3 -3 1 -10 0 C-3 -1 -1 -3 0 -10 Z" fill="currentColor" />
    </svg>
  );
}

/* ---------------- Cánh hoa rơi khắp trang ---------------- */
type Petal = { left: number; size: number; dur: number; delay: number; drift: number; kind: "mai" | "dao" };

export function FallingBlossoms({ count = 14 }: { count?: number }) {
  const [petals, setPetals] = useState<Petal[]>([]);
  useEffect(() => {
    // Tạo ngẫu nhiên phía trình duyệt để không lệch với HTML máy chủ
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const n = window.innerWidth < 640 ? Math.ceil(count / 2) : count;
    setPetals(
      Array.from({ length: n }, (_, i) => ({
        left: Math.random() * 100,
        size: 14 + Math.random() * 16,
        dur: 11 + Math.random() * 10,
        delay: -Math.random() * 20,
        drift: (Math.random() - 0.5) * 160,
        kind: i % 3 === 0 ? "dao" : "mai",
      }))
    );
  }, [count]);
  return (
    <div className="pointer-events-none fixed inset-0 z-[15] overflow-hidden" aria-hidden>
      {petals.map((p, i) => (
        <div
          key={i}
          className="petal-fall absolute -top-10"
          style={{ left: `${p.left}%`, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`, ["--drift" as string]: `${p.drift}px` }}
        >
          <Blossom color={p.kind} className="petal-spin opacity-80" style={{ width: p.size, height: p.size, animationDuration: `${p.dur / 3}s` }} />
        </div>
      ))}
    </div>
  );
}

/* ---------------- Túi tiền phun trào (màn hình đặt hàng xong) ---------------- */
type Burst = { kind: "coin" | "bill" | "spark"; dx: number; up: number; rot: number; dur: number; delay: number; size: number };
const BURST: Burst[] = [
  { kind: "coin", dx: -62, up: -118, rot: -260, dur: 1.9, delay: 0, size: 22 },
  { kind: "bill", dx: 54, up: -128, rot: 200, dur: 2.2, delay: 0.15, size: 30 },
  { kind: "coin", dx: 18, up: -150, rot: 300, dur: 2, delay: 0.35, size: 20 },
  { kind: "spark", dx: -30, up: -138, rot: 90, dur: 1.6, delay: 0.5, size: 14 },
  { kind: "coin", dx: 78, up: -96, rot: 240, dur: 1.8, delay: 0.7, size: 18 },
  { kind: "bill", dx: -84, up: -100, rot: -220, dur: 2.3, delay: 0.85, size: 28 },
  { kind: "coin", dx: -14, up: -160, rot: -300, dur: 2.1, delay: 1.05, size: 24 },
  { kind: "spark", dx: 40, up: -150, rot: -90, dur: 1.5, delay: 1.2, size: 12 },
  { kind: "coin", dx: 96, up: -130, rot: 280, dur: 2, delay: 1.4, size: 16 },
  { kind: "bill", dx: -40, up: -152, rot: 160, dur: 2.2, delay: 1.55, size: 26 },
  { kind: "coin", dx: -96, up: -136, rot: -240, dur: 1.9, delay: 1.75, size: 18 },
  { kind: "spark", dx: 8, up: -172, rot: 45, dur: 1.4, delay: 1.9, size: 16 },
];

function BurstItem({ b }: { b: Burst }) {
  const style = {
    "--dx": `${b.dx}px`,
    "--up": `${b.up}px`,
    "--rot": `${b.rot}deg`,
    animationDuration: `${b.dur}s`,
    animationDelay: `${b.delay}s`,
    width: b.size,
    height: b.kind === "bill" ? b.size * 0.55 : b.size,
  } as React.CSSProperties;
  return (
    <span className="money-erupt absolute top-[46%] left-1/2" style={style}>
      {b.kind === "coin" ? (
        <svg viewBox="0 0 20 20" className="h-full w-full drop-shadow">
          <circle cx="10" cy="10" r="9" fill="#ffd166" stroke="#d99a16" strokeWidth="1.6" />
          <rect x="7.6" y="7.6" width="4.8" height="4.8" fill="#d99a16" rx=".6" />
          <circle cx="7" cy="6.5" r="1.6" fill="#fff6d0" />
        </svg>
      ) : b.kind === "bill" ? (
        <svg viewBox="0 0 30 16" className="h-full w-full drop-shadow">
          <rect x="1" y="1" width="28" height="14" rx="2" fill="#f7a8b8" stroke="#c8486a" strokeWidth="1.2" />
          <circle cx="15" cy="8" r="4" fill="#fde2ea" stroke="#c8486a" strokeWidth="1" />
          <text x="15" y="10.4" textAnchor="middle" fontSize="6.5" fontWeight="800" fill="#c8486a">đ</text>
        </svg>
      ) : (
        <svg viewBox="-10 -10 20 20" className="h-full w-full">
          <path d="M0 -10 C1 -3 3 -1 10 0 C3 1 1 3 0 10 C-1 3 -3 1 -10 0 C-3 -1 -1 -3 0 -10 Z" fill="#ffd166" />
        </svg>
      )}
    </span>
  );
}

export function MoneyBurst({ className = "" }: { className?: string }) {
  return (
    <div className={`relative ${className}`} aria-hidden>
      {/* hào quang */}
      <div className="money-glow absolute top-[38%] left-1/2 h-36 w-36 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,#ffe49a_0%,#ffd16655_45%,transparent_70%)]" />
      <svg viewBox="-60 -60 120 120" className="money-rays absolute top-[38%] left-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 opacity-60">
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M-4 -24 L0 -58 L4 -24 Z" fill="#ffd166" transform={`rotate(${i * 30})`} />
        ))}
      </svg>
      {BURST.map((b, i) => (
        <BurstItem key={i} b={b} />
      ))}
      {/* túi tiền mở miệng */}
      <svg viewBox="0 0 120 120" className="bag-shake absolute bottom-0 left-1/2 h-28 w-28 -translate-x-1/2 drop-shadow-xl">
        <path d="M28 46 C10 62 10 100 30 110 C46 118 74 118 90 110 C110 100 110 62 92 46 Z" fill="#e8402c" stroke="#9e1d10" strokeWidth="3" />
        <path d="M30 46 C20 36 26 26 36 30 C42 22 52 26 60 24 C68 26 78 22 84 30 C94 26 100 36 90 46 Z" fill="#c8281a" stroke="#9e1d10" strokeWidth="3" />
        <ellipse cx="60" cy="34" rx="22" ry="7" fill="#5c0d07" />
        <ellipse cx="54" cy="31" rx="7" ry="4" fill="#ffd166" stroke="#d99a16" strokeWidth="1.5" />
        <ellipse cx="68" cy="32" rx="7" ry="4" fill="#ffe49a" stroke="#d99a16" strokeWidth="1.5" />
        <path d="M30 48 Q60 58 90 48" stroke="#ffd166" strokeWidth="5" fill="none" strokeLinecap="round" />
        <circle cx="60" cy="82" r="19" fill="#ffd166" stroke="#fff3c4" strokeWidth="2.5" />
        <text x="60" y="90" textAnchor="middle" fontSize="21" fontWeight="800" fill="#c8281a" fontFamily="serif">
          財
        </text>
        <ellipse cx="40" cy="70" rx="5" ry="11" fill="#fff" opacity=".3" />
      </svg>
    </div>
  );
}

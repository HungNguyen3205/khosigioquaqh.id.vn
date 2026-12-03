"use client";
// Bộ ba Phúc – Lộc – Thọ (ảnh trong public/tet/*.webp) nhún nhảy; bấm vào để nhận lời chúc.
import { useState } from "react";
import { Blossom, Sparkle } from "./TetDecor";

const FIGURES = [
  { key: "phuc", name: "Phúc", wish: "Gia đình hạnh phúc, con cháu sum vầy! 👨‍👩‍👧", w: 351, h: 530, delay: "0s" },
  { key: "loc", name: "Lộc", wish: "Phát tài phát lộc, mua may bán đắt! 💰", w: 457, h: 560, delay: "-0.9s" },
  { key: "tho", name: "Thọ", wish: "Sống lâu trăm tuổi, an khang thịnh vượng! 🍑", w: 356, h: 528, delay: "-1.7s" },
];

function Figure({ f, n, onWish }: { f: (typeof FIGURES)[number]; n: number; onWish: () => void }) {
  return (
    <button type="button" onClick={onWish} className="group relative flex min-w-0 flex-col items-center" aria-label={`Ông ${f.name} chúc Tết`}>
      <span className="absolute inset-x-1 top-6 bottom-8 rounded-full bg-gradient-to-b from-gold-200/80 to-gold-100/0 blur-xl" />
      <span className="thantai-bob relative block" style={{ animationDelay: f.delay }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/tet/${f.key}.webp`}
          alt={`Ông ${f.name}`}
          width={f.w}
          height={f.h}
          draggable={false}
          className="h-36 w-auto max-w-full object-contain drop-shadow-[0_10px_12px_rgba(92,16,12,0.22)] transition group-hover:scale-105 sm:h-56"
        />
      </span>
      {n > 0 && (
        <span key={"c" + n} className="pointer-events-none absolute inset-x-0 top-6 h-36">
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
      <span className="relative mt-1 rounded-full bg-gradient-to-b from-lucky-500 to-lucky-700 px-4 py-1 font-display text-base font-extrabold text-gold-100 shadow-md sm:text-lg">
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
    <section className="relative mx-auto mt-6 max-w-7xl px-4 sm:mt-8 lg:px-6">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-b from-paper to-gold-100/60 px-3 pt-5 pb-5 ring-1 ring-gold-200 sm:px-10 sm:pt-6 sm:pb-6">
        <Blossom color="mai" className="spin-slow absolute top-3 left-3 h-8 w-8 opacity-80 sm:top-4 sm:left-4 sm:h-10 sm:w-10" />
        <Blossom color="dao" className="spin-slow absolute right-4 bottom-4 h-8 w-8 opacity-80 sm:right-6 sm:bottom-6 sm:h-9 sm:w-9" />
        <Sparkle className="absolute top-8 right-[22%] h-4 w-4 text-gold-400" />
        <Sparkle className="absolute bottom-10 left-[20%] h-3 w-3 text-lucky-200" style={{ animationDelay: "1s" }} />
        <div className="relative text-center">
          <h2 className="px-7 font-display text-xl font-extrabold min-[400px]:text-2xl text-lucky-800 sm:text-3xl">Phúc – Lộc – Thọ chúc Tết</h2>
          <p className="mt-1 text-sm text-muted">Bấm vào từng ông để nhận lời chúc đầu xuân 🧧</p>
          <div className="mt-2 flex min-h-[40px] items-center justify-center" aria-live="polite">
            {current && (
              <span key={wish!.n} className="pop-in inline-block max-w-full rounded-full bg-white px-4 py-2 text-sm font-bold text-lucky-700 shadow-lg ring-1 ring-lucky-100 sm:text-base">
                Ông {current.name}: “{current.wish}”
              </span>
            )}
          </div>
        </div>
        <div className="mt-2 flex items-end justify-center gap-1 sm:gap-10">
          {FIGURES.map((f) => (
            <Figure key={f.key} f={f} n={wish?.key === f.key ? wish.n : 0} onWish={() => setWish((w) => ({ key: f.key, n: (w?.n ?? 0) + 1 }))} />
          ))}
        </div>
      </div>
    </section>
  );
}

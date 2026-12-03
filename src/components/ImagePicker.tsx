"use client";
import { useRef, useState } from "react";
import { ImagePlus, Link2, LoaderCircle, RefreshCw, Trash2, CloudUpload, Images } from "lucide-react";
import { compressImage, normalizeImageUrl } from "@/lib/image";
import { isConfigured, uploadImage, useSync } from "@/lib/sync";
import type { Category } from "@/lib/types";
import { ProductImage } from "./ProductImage";
import { GalleryPicker } from "./GalleryPicker";

/**
 * Chọn / đổi / xoá 1 ảnh. Dùng cho ảnh chính và ảnh từng màu.
 * - Đã nối Google Sheet: ảnh tải thẳng lên Google Drive.
 * - Chưa nối: ảnh nén nhỏ, lưu tạm trên máy, tự tải lên Drive khi đồng bộ.
 */
export function ImagePicker({
  image,
  name,
  category,
  onChange,
  onUploaded,
  compact,
}: {
  image?: string;
  name: string;
  category: Category;
  onChange: (image: string | undefined, imageId: string | undefined) => void;
  onUploaded?: (id: string) => void;
  compact?: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [drag, setDrag] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [lib, setLib] = useState(false);
  const [url, setUrl] = useState("");
  const online = isConfigured();
  const driver = useSync((s) => s.driver);

  const handleFile = async (file?: File | null) => {
    if (!file || !file.type.startsWith("image/")) return;
    setErr("");
    setBusy(true);
    try {
      const data = await compressImage(file, online ? 1000 : 600, online ? 0.85 : 0.75);
      if (online) {
        const up = await uploadImage(data, name || "san-pham");
        onUploaded?.(up.id);
        onChange(up.url, up.id);
      } else {
        onChange(data, undefined);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không tải được ảnh");
    } finally {
      setBusy(false);
    }
  };

  const pending = image?.startsWith("data:");
  const box = compact ? "h-16 w-16 rounded-xl" : "h-32 w-32 rounded-2xl";
  const btn = compact ? "px-2 py-1 text-xs" : "px-3 py-1.5";

  return (
    <div
      className={`flex ${compact ? "gap-3" : "gap-4"}`}
      onPaste={(e) => {
        const f = Array.from(e.clipboardData.files).find((x) => x.type.startsWith("image/"));
        if (f) {
          e.preventDefault();
          handleFile(f);
        }
      }}
    >
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          handleFile(e.dataTransfer.files[0]);
        }}
        className={`group relative shrink-0 overflow-hidden border-2 border-dashed transition ${box} ${drag ? "border-lucky-500 bg-lucky-50" : "border-line hover:border-lucky-200"}`}
      >
        {image ? (
          <ProductImage p={{ image, category, name }} className="h-full w-full" emojiClass="text-3xl" />
        ) : (
          <div className="grid h-full w-full place-items-center text-center text-xs text-muted">
            <div>
              <ImagePlus size={compact ? 20 : 28} className="mx-auto text-lucky-500" />
              {!compact && (
                <>
                  Bấm, kéo thả
                  <br />
                  hoặc Ctrl+V
                </>
              )}
            </div>
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-white/80">
            <LoaderCircle className="animate-spin text-lucky-600" />
          </div>
        )}
      </button>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => handleFile(e.target.files?.[0])} onClick={(e) => ((e.target as HTMLInputElement).value = "")} />

      <div className="flex min-w-0 flex-1 flex-col justify-center gap-2 text-sm">
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => fileRef.current?.click()} className={`inline-flex items-center gap-1.5 rounded-lg bg-lucky-50 font-semibold text-lucky-700 hover:bg-lucky-100 ${btn}`}>
            {image ? <RefreshCw size={14} /> : <ImagePlus size={14} />} {image ? "Đổi ảnh" : "Tải ảnh"}
          </button>
          <button type="button" onClick={() => setLib(true)} className={`inline-flex items-center gap-1.5 rounded-lg bg-gold-100 font-semibold text-gold-600 hover:bg-gold-200 ${btn}`}>
            <Images size={14} /> Thư viện
          </button>
          <button type="button" onClick={() => setShowUrl((x) => !x)} className={`inline-flex items-center gap-1.5 rounded-lg bg-cream font-semibold text-ink/80 ring-1 ring-line hover:ring-lucky-200 ${btn}`}>
            <Link2 size={14} /> Link
          </button>
          {image && (
            <button type="button" onClick={() => onChange(undefined, undefined)} className={`inline-flex items-center gap-1.5 rounded-lg font-semibold text-lucky-600 hover:bg-lucky-50 ${btn}`}>
              <Trash2 size={14} /> Xoá
            </button>
          )}
        </div>
        {showUrl && (
          <div className="flex gap-2">
            <input className="input" placeholder="https://… (link ảnh hoặc link chia sẻ Google Drive)" value={url} onChange={(e) => setUrl(e.target.value)} />
            <button
              type="button"
              disabled={!url.trim()}
              onClick={() => {
                onChange(normalizeImageUrl(url), undefined);
                setUrl("");
                setShowUrl(false);
              }}
              className="rounded-xl bg-lucky-600 px-3 font-semibold text-white disabled:opacity-40"
            >
              Dùng
            </button>
          </div>
        )}
        {!compact && (
          <p className="text-xs text-muted">
            {online ? (
              <span className="inline-flex items-center gap-1">
                <CloudUpload size={13} className="text-emerald-600" /> Ảnh tải lên được lưu {driver === "sheet" ? "vào Google Drive" : "trên máy chủ"}.
              </span>
            ) : pending ? (
              "Ảnh đang lưu tạm trên máy — sẽ tự tải lên Drive khi nối Google Sheet."
            ) : (
              "Chưa nối Google Sheet: ảnh tải lên được nén nhỏ và lưu tạm trên máy."
            )}
          </p>
        )}
        {err && <p className="text-xs font-semibold text-lucky-600">⚠ {err}</p>}
      </div>
      <GalleryPicker open={lib} onClose={() => setLib(false)} onPick={(src) => onChange(src, undefined)} />
    </div>
  );
}

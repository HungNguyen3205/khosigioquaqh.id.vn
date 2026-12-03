"use client";
import { useEffect, useRef, useState } from "react";
import { Calculator, Sparkles, Plus, X, Palette } from "lucide-react";
import type { Category, ColorImage, Product, StockStatus } from "@/lib/types";
import { CATEGORIES, STOCK_STATUS } from "@/lib/constants";
import { uid, unitCost, vnd } from "@/lib/calc";
import { Button, Field, Modal, MoneyInput } from "./ui";
import { ImagePicker } from "./ImagePicker";
import { deleteDriveFile } from "@/lib/sync";
import { allImageIds, splitColors, swatch } from "@/lib/colors";

export const blankProduct = (): Product => ({
  id: uid(),
  name: "",
  category: "banh-keo",
  supplier: "",
  unit: "hộp",
  unitsPerCarton: 1,
  costPrice: 0,
  shipPerUnit: 0,
  wholesalePrice: 0,
  retailPrice: 0,
  colors: "",
  stock: 0,
  status: "da-nhap",
  note: "",
  updatedAt: Date.now(),
});

export function ProductForm({
  open,
  initial,
  suppliers,
  onClose,
  onSave,
}: {
  open: boolean;
  initial: Product | null;
  suppliers: string[];
  onClose: () => void;
  onSave: (p: Product) => void;
}) {
  const [p, setP] = useState<Product>(initial ?? blankProduct());
  const [shipLot, setShipLot] = useState(0);
  const [lotUnits, setLotUnits] = useState(0);
  const uploaded = useRef<string[]>([]); // ảnh đã tải lên Drive trong lần mở form này
  useEffect(() => {
    if (open) {
      setP(initial ?? blankProduct());
      setShipLot(0);
      setLotUnits(0);
      uploaded.current = [];
    }
  }, [open, initial]);

  // Dọn ảnh thừa trên Drive: ảnh tải lên nhưng không dùng, và ảnh cũ đã bị thay/xoá
  const cleanup = (final: Product) => {
    const keep = new Set(allImageIds(final));
    const old = initial ? allImageIds(initial) : [];
    for (const id of [...uploaded.current, ...old]) if (!keep.has(id)) void deleteDriveFile(id);
    uploaded.current = [];
  };

  // ---- ảnh theo màu ----
  const ci = p.colorImages ?? [];
  const setCI = (list: ColorImage[]) =>
    setP((x) => {
      const colors = splitColors(x.colors);
      const missing = list.map((c) => c.color.trim()).filter((c) => c && !colors.some((k) => k.toLowerCase() === c.toLowerCase()));
      return { ...x, colorImages: list, colors: missing.length ? [...colors, ...missing].join(", ") : x.colors };
    });
  const colorsWithoutImage = splitColors(p.colors).filter((c) => !ci.some((x) => x.color.toLowerCase() === c.toLowerCase()));
  const cancel = () => {
    for (const id of uploaded.current) void deleteDriveFile(id);
    uploaded.current = [];
    onClose();
  };

  const up = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }));
  const cost = unitCost(p);
  const lãiSi = p.wholesalePrice - cost;
  const lãiLe = p.retailPrice - cost;
  const pct = (n: number, base: number) => (base > 0 ? ((n / base) * 100).toFixed(1) + "%" : "—");
  const canSave = p.name.trim().length > 0;

  const suggest = (rate: number, step: number) => Math.ceil((cost * (1 + rate)) / step) * step;

  return (
    <Modal
      open={open}
      onClose={cancel}
      wide
      title={initial ? "Sửa sản phẩm" : "Thêm sản phẩm mới"}
      footer={
        <>
          <Button variant="outline" onClick={cancel}>
            Huỷ
          </Button>
          <Button
            disabled={!canSave}
            onClick={() => {
              const final = { ...p, name: p.name.trim(), colorImages: ci.filter((c) => c.color.trim() && c.image) };
              cleanup(final);
              onSave(final);
            }}
          >
            {initial ? "Lưu thay đổi" : "Thêm sản phẩm"}
          </Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-6">
        <div className="sm:col-span-6">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">
            Ảnh đại diện <span className="font-normal text-muted">(để trống sẽ dùng ảnh màu đầu tiên)</span>
          </span>
          <ImagePicker
            image={p.image}
            name={p.name}
            category={p.category}
            onChange={(image, imageId) => setP((x) => ({ ...x, image, imageId }))}
            onUploaded={(id) => uploaded.current.push(id)}
          />
        </div>

        {/* Ảnh theo màu */}
        <div className="rounded-2xl border border-line bg-cream/50 p-4 sm:col-span-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Palette size={16} className="text-lucky-700" />
            <span className="text-sm font-bold text-lucky-800">Ảnh theo màu</span>
            <span className="text-xs text-muted">— mỗi màu 1 ảnh</span>
            <div className="ml-auto flex flex-wrap gap-1.5">
              {colorsWithoutImage.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCI([...ci, { color: c, image: "" }])}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-semibold ring-1 ring-line hover:ring-lucky-200"
                >
                  <span className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: swatch(c) }} />+ {c}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCI([...ci, { color: "", image: "" }])}
                className="inline-flex items-center gap-1 rounded-full bg-lucky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-lucky-700"
              >
                <Plus size={13} /> Thêm màu
              </button>
            </div>
          </div>
          {ci.length === 0 ? (
            <p className="text-sm text-muted">Chưa có ảnh màu nào. Bấm “Thêm màu” hoặc chọn nhanh màu ở trên.</p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {ci.map((c, i) => (
                <div key={i} className="rounded-xl bg-white p-3 ring-1 ring-line">
                  <div className="mb-2 flex items-center gap-2">
                    <span className="h-5 w-5 shrink-0 rounded-full ring-2 ring-black/10" style={{ background: swatch(c.color) }} />
                    <input
                      className="input py-1.5"
                      placeholder="Tên màu (VD: Đỏ)"
                      value={c.color}
                      onChange={(e) => setCI(ci.map((x, j) => (j === i ? { ...x, color: e.target.value } : x)))}
                    />
                    <button type="button" aria-label="Bỏ màu này" onClick={() => setCI(ci.filter((_, j) => j !== i))} className="rounded-lg p-1.5 text-muted hover:bg-lucky-50 hover:text-lucky-600">
                      <X size={16} />
                    </button>
                  </div>
                  <ImagePicker
                    compact
                    image={c.image || undefined}
                    name={`${p.name} ${c.color}`}
                    category={p.category}
                    onChange={(image, imageId) => setCI(ci.map((x, j) => (j === i ? { ...x, image: image ?? "", imageId } : x)))}
                    onUploaded={(id) => uploaded.current.push(id)}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        <Field label="Tên sản phẩm *" className="sm:col-span-4">
          <input className="input" autoFocus value={p.name} onChange={(e) => up("name", e.target.value)} placeholder="VD: Goody Jamy 120g" />
        </Field>
        <Field label="Mã (tuỳ chọn)" className="sm:col-span-2">
          <input className="input" value={p.code ?? ""} onChange={(e) => up("code", e.target.value)} placeholder="VD: M01" />
        </Field>

        <div className="sm:col-span-6">
          <span className="mb-1.5 block text-[13px] font-semibold text-ink/80">Danh mục</span>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(CATEGORIES) as Category[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => up("category", c)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition ${
                  p.category === c ? "bg-lucky-600 text-white ring-lucky-600" : "bg-white text-ink ring-line hover:ring-lucky-200"
                }`}
              >
                {CATEGORIES[c].emoji} {CATEGORIES[c].label}
              </button>
            ))}
          </div>
        </div>

        <Field label="Nguồn / Kho nhập" className="sm:col-span-3">
          <input className="input" list="suppliers" value={p.supplier} onChange={(e) => up("supplier", e.target.value)} placeholder="VD: Kho HCM, CAVA..." />
          <datalist id="suppliers">
            {suppliers.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <Field label="Đơn vị tính" className="sm:col-span-1">
          <input className="input" list="units" value={p.unit} onChange={(e) => up("unit", e.target.value)} />
          <datalist id="units">
            {["hộp", "hũ", "chai", "set", "xách", "cái", "lon", "túi", "kg"].map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        <Field label={`Số ${p.unit || "đơn vị"} / thùng`} className="sm:col-span-2">
          <input
            className="input num"
            type="number"
            min={1}
            value={p.unitsPerCarton}
            onChange={(e) => up("unitsPerCarton", Math.max(1, parseInt(e.target.value) || 1))}
          />
        </Field>

        {/* Giá vốn */}
        <div className="rounded-2xl border border-line bg-cream/70 p-4 sm:col-span-6">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-lucky-800">
            <Calculator size={16} /> Giá vốn = Giá nhập + Phí ship phân bổ
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label={`Giá nhập / ${p.unit}`}>
              <MoneyInput value={p.costPrice} onChange={(n) => up("costPrice", n)} />
            </Field>
            <Field label={`Ship / ${p.unit}`}>
              <MoneyInput value={p.shipPerUnit} onChange={(n) => up("shipPerUnit", n)} />
            </Field>
            <div className="flex flex-col justify-end">
              <div className="rounded-xl bg-white px-4 py-2 ring-1 ring-line">
                <div className="text-xs text-muted">Giá vốn / {p.unit}</div>
                <div className="num text-lg font-extrabold text-lucky-700">{vnd(cost)}</div>
              </div>
            </div>
          </div>
          <details className="mt-3 text-sm">
            <summary className="cursor-pointer font-medium text-lucky-700">Tính ship phân bổ từ cả lô hàng</summary>
            <div className="mt-2 grid items-end gap-3 sm:grid-cols-3">
              <Field label="Tổng phí ship lô">
                <MoneyInput value={shipLot} onChange={setShipLot} />
              </Field>
              <Field label="Tổng số hộp trong lô">
                <input className="input num" type="number" value={lotUnits || ""} onChange={(e) => setLotUnits(parseInt(e.target.value) || 0)} />
              </Field>
              <Button
                variant="soft"
                disabled={!shipLot || !lotUnits}
                onClick={() => up("shipPerUnit", Math.round(shipLot / lotUnits))}
              >
                Áp dụng {shipLot && lotUnits ? vnd(Math.round(shipLot / lotUnits)) : ""}
              </Button>
            </div>
          </details>
        </div>

        {/* Giá bán */}
        <div className="grid gap-3 sm:col-span-6 sm:grid-cols-2">
          <div className="rounded-2xl border border-line p-4">
            <Field
              label="Giá sỉ"
              hint={
                <span className="flex items-center justify-between">
                  <span>
                    Lãi: <b className={lãiSi >= 0 ? "text-emerald-700" : "text-lucky-600"}>{vnd(lãiSi)}</b> ({pct(lãiSi, p.wholesalePrice)})
                  </span>
                  {cost > 0 && (
                    <button type="button" className="inline-flex items-center gap-1 text-lucky-700 hover:underline" onClick={() => up("wholesalePrice", suggest(0.08, 500))}>
                      <Sparkles size={12} /> Gợi ý +8%
                    </button>
                  )}
                </span>
              }
            >
              <MoneyInput value={p.wholesalePrice} onChange={(n) => up("wholesalePrice", n)} />
            </Field>
          </div>
          <div className="rounded-2xl border border-line p-4">
            <Field
              label="Giá lẻ"
              hint={
                <span className="flex items-center justify-between">
                  <span>
                    Lãi: <b className={lãiLe >= 0 ? "text-emerald-700" : "text-lucky-600"}>{vnd(lãiLe)}</b> ({pct(lãiLe, p.retailPrice)})
                  </span>
                  {cost > 0 && (
                    <button type="button" className="inline-flex items-center gap-1 text-lucky-700 hover:underline" onClick={() => up("retailPrice", suggest(0.2, 1000))}>
                      <Sparkles size={12} /> Gợi ý +20%
                    </button>
                  )}
                </span>
              }
            >
              <MoneyInput value={p.retailPrice} onChange={(n) => up("retailPrice", n)} />
            </Field>
          </div>
        </div>

        <Field label="Màu có sẵn" className="sm:col-span-3">
          <input className="input" value={p.colors} onChange={(e) => up("colors", e.target.value)} placeholder="Đỏ, Vàng, Xanh" />
        </Field>
        <Field label={`Tồn kho (${p.unit})`} className="sm:col-span-1">
          <input className="input num" type="number" value={p.stock} onChange={(e) => up("stock", parseInt(e.target.value) || 0)} />
        </Field>
        <Field label="Tình trạng" className="sm:col-span-2">
          <select className="input" value={p.status} onChange={(e) => up("status", e.target.value as StockStatus)}>
            {(Object.keys(STOCK_STATUS) as StockStatus[]).map((s) => (
              <option key={s} value={s}>
                {STOCK_STATUS[s].label}
              </option>
            ))}
          </select>
        </Field>

        {p.category === "gio-qua" && (
          <>
            <Field label="Phân khúc" className="sm:col-span-3">
              <input className="input" value={p.segment ?? ""} onChange={(e) => up("segment", e.target.value)} placeholder="Set tiết kiệm / chỉn chu / cao cấp" />
            </Field>
            <Field label="SL tối thiểu lấy sỉ" className="sm:col-span-3">
              <input className="input num" type="number" value={p.minWholesale ?? ""} onChange={(e) => up("minWholesale", parseInt(e.target.value) || undefined)} />
            </Field>
          </>
        )}

        <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-cream px-4 py-3 ring-1 ring-line sm:col-span-6">
          <input type="checkbox" className="h-4 w-4 accent-lucky-600" checked={!p.hidden} onChange={(e) => up("hidden", !e.target.checked)} />
          <span className="text-sm">
            <b>Hiện trên trang khách</b>
            <span className="block text-xs text-muted">
              {p.retailPrice > 0 || p.wholesalePrice > 0 ? "Bỏ chọn để ẩn món này khỏi web bán hàng (vẫn dùng được khi tạo đơn)." : "Chưa có giá bán nên khách chưa thấy món này."}
            </span>
          </span>
        </label>

        <Field label="Ghi chú (nội bộ, khách không thấy)" className="sm:col-span-6">
          <textarea className="input min-h-[70px]" value={p.note ?? ""} onChange={(e) => up("note", e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}

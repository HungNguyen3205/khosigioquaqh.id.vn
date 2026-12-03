"use client";
import { useRef, useState } from "react";
import { Download, Upload, RotateCcw, Trash2, Database, FileSpreadsheet } from "lucide-react";
import { useStore } from "@/lib/store";
import { unitCost } from "@/lib/calc";
import { CATEGORIES, STOCK_STATUS } from "@/lib/constants";
import { Button, Confirm, PageHeader, toast } from "@/components/ui";
import { SheetConnect } from "@/components/SheetConnect";

const download = (name: string, content: string, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

export default function SettingsPage() {
  const { products, orders, importData, resetSample, clearAll } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirm, setConfirm] = useState<"reset" | "clear" | null>(null);
  const stamp = new Date().toISOString().slice(0, 10);

  const exportJson = () => {
    download(`kho-gio-qua-${stamp}.json`, JSON.stringify({ products, orders, exportedAt: Date.now() }, null, 2), "application/json");
    toast("Đã tải file sao lưu");
  };

  const exportCsv = () => {
    const head = ["Mã", "Tên", "Danh mục", "Nguồn", "Đơn vị", "SL/thùng", "Giá nhập", "Ship/đv", "Giá vốn", "Giá sỉ", "Giá lẻ", "Màu", "Tồn", "Tình trạng", "Ghi chú"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = products.map((p) =>
      [p.code, p.name, CATEGORIES[p.category].label, p.supplier, p.unit, p.unitsPerCarton, p.costPrice, p.shipPerUnit, unitCost(p), p.wholesalePrice, p.retailPrice, p.colors, p.stock, STOCK_STATUS[p.status].label, p.note]
        .map(esc)
        .join(",")
    );
    download(`san-pham-${stamp}.csv`, "﻿" + [head.map(esc).join(","), ...rows].join("\n"), "text/csv;charset=utf-8");
    toast("Đã xuất CSV — mở bằng Excel / Google Sheets");
  };

  const onImport = async (f: File) => {
    try {
      const data = JSON.parse(await f.text());
      if (!Array.isArray(data.products) || !Array.isArray(data.orders)) throw new Error();
      importData(data);
      toast(`Đã khôi phục ${data.products.length} sản phẩm, ${data.orders.length} đơn`);
    } catch {
      toast("File không hợp lệ");
    }
  };

  return (
    <div className="max-w-4xl">
      <PageHeader title="Cài đặt & Dữ liệu" subtitle="Nơi lưu dữ liệu, kết nối Google Sheet, sao lưu." />

      <SheetConnect />

      <div className="card mb-5 flex items-center gap-4 p-5">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-lucky-50 text-lucky-600">
          <Database size={22} />
        </div>
        <div className="text-sm">
          Đang lưu <b>{products.length}</b> sản phẩm và <b>{orders.length}</b> đơn hàng.
          <div className="text-muted">Dùng “Sao lưu” để chuyển dữ liệu sang máy/điện thoại khác.</div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card icon={<Download />} title="Sao lưu (JSON)" desc="Tải toàn bộ sản phẩm + đơn hàng về máy.">
          <Button onClick={exportJson}>Tải file sao lưu</Button>
        </Card>
        <Card icon={<Upload />} title="Khôi phục" desc="Nạp lại từ file sao lưu JSON (ghi đè dữ liệu hiện tại).">
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            Chọn file…
          </Button>
        </Card>
        <Card icon={<FileSpreadsheet />} title="Xuất bảng giá CSV" desc="Mở bằng Excel hoặc dán vào Google Sheets.">
          <Button variant="outline" onClick={exportCsv}>
            Xuất CSV
          </Button>
        </Card>
        <Card icon={<RotateCcw />} title="Nạp lại dữ liệu mẫu" desc="Dữ liệu lấy từ Google Sheet ban đầu.">
          <Button variant="outline" onClick={() => setConfirm("reset")}>
            Nạp lại
          </Button>
        </Card>
        <Card icon={<Trash2 />} title="Xoá sạch dữ liệu" desc="Bắt đầu từ đầu với kho trống (nếu đang đồng bộ, Sheet cũng bị xoá theo)." danger>
          <Button variant="danger" onClick={() => setConfirm("clear")}>
            Xoá tất cả
          </Button>
        </Card>
      </div>

      <Confirm
        open={!!confirm}
        title={confirm === "clear" ? "Xoá toàn bộ dữ liệu?" : "Nạp lại dữ liệu mẫu?"}
        message="Dữ liệu hiện tại sẽ bị thay thế. Hãy sao lưu trước nếu cần."
        confirmText={confirm === "clear" ? "Xoá tất cả" : "Nạp lại"}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm === "clear") clearAll();
          else resetSample();
          setConfirm(null);
          toast("Xong!");
        }}
      />
    </div>
  );
}

function Card({ icon, title, desc, children, danger }: { icon: React.ReactNode; title: string; desc: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <div className="card flex flex-col p-5">
      <div className={`mb-3 grid h-10 w-10 place-items-center rounded-xl [&>svg]:h-5 [&>svg]:w-5 ${danger ? "bg-lucky-50 text-lucky-600" : "bg-gold-100 text-gold-600"}`}>{icon}</div>
      <div className="font-bold">{title}</div>
      <p className="mt-1 mb-4 flex-1 text-sm text-muted">{desc}</p>
      <div>{children}</div>
    </div>
  );
}

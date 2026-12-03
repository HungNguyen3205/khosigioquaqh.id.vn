"use client";
import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { ProductForm } from "@/components/ProductForm";
import { toast } from "@/components/ui";

export default function NewProductPage() {
  const router = useRouter();
  const { products, saveProduct } = useStore();
  const suppliers = useMemo(() => Array.from(new Set(products.map((p) => p.supplier).filter(Boolean))).sort(), [products]);

  return (
    <ProductForm
      initial={null}
      suppliers={suppliers}
      onCancel={() => router.push("/admin/san-pham")}
      onSave={(p, again) => {
        saveProduct(p);
        toast(`Đã lưu “${p.name}”`);
        if (!again) router.push("/admin/san-pham");
      }}
    />
  );
}

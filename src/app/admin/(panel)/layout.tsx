import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/server/auth";
import { Shell } from "@/components/Shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAdmin())) redirect("/admin/login");
  return <Shell>{children}</Shell>;
}

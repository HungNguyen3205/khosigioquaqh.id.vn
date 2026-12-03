import { cookies } from "next/headers";
import { CUSTOMER_COOKIE } from "@/lib/server/customer";

export async function POST() {
  (await cookies()).delete(CUSTOMER_COOKIE);
  return Response.json({ ok: true });
}

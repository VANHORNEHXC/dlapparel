import { logout, sameOrigin } from "@/lib/admin-auth";
export async function POST(request: Request) {
  if (!(await sameOrigin(request))) return Response.json({ error: "Origen no permitido" }, { status: 403 });
  await logout();
  return Response.json({ ok: true });
}

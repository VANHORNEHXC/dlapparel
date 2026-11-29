import { configured, login, sameOrigin, validPassword } from "@/lib/admin-auth";

const attempts = new Map<string, { count: number; until: number }>();
export async function POST(request: Request) {
  if (!(await sameOrigin(request))) return Response.json({ error: "Origen no permitido" }, { status: 403 });
  if (!configured()) return Response.json({ error: "Configura ADMIN_PASSWORD y ADMIN_SESSION_SECRET en el servidor." }, { status: 503 });
  const key = request.headers.get("x-forwarded-for")?.split(",")[0] || "local";
  const state = attempts.get(key);
  if (state && state.until > Date.now() && state.count >= 5) return Response.json({ error: "Demasiados intentos. Espera 15 minutos." }, { status: 429 });
  const body = await request.json().catch(() => ({}));
  if (!validPassword(String(body.password || ""))) {
    attempts.set(key, { count: (state?.until && state.until > Date.now() ? state.count : 0) + 1, until: Date.now() + 15 * 60 * 1000 });
    return Response.json({ error: "Contraseña incorrecta" }, { status: 401 });
  }
  attempts.delete(key);
  await login();
  return Response.json({ ok: true });
}

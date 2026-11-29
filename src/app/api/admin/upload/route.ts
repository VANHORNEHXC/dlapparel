import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { isAdmin, sameOrigin } from "@/lib/admin-auth";
import { put } from "@vercel/blob";

const MAX_FILE_SIZE = 4_000_000;

export async function POST(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: "No autorizado" }, { status: 401 });
  if (!(await sameOrigin(request))) return Response.json({ error: "Origen no permitido" }, { status: 403 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || !["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > MAX_FILE_SIZE)
    return Response.json({ error: "Sube un JPG, PNG o WebP de hasta 4 MB." }, { status: 400 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const name = `${crypto.randomUUID()}.${ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    try {
      const blob = await put(`daiana-layos/products/${name}`, bytes, {
        access: "private",
        contentType: file.type,
      });
      return Response.json({ url: `/api/images?pathname=${encodeURIComponent(blob.pathname)}` });
    } catch { return Response.json({ error: "No se pudo subir a Vercel Blob." }, { status: 502 }); }
  }
  if (process.env.NODE_ENV === "production") return Response.json({ error: "Conecta Vercel Blob para subir imágenes." }, { status: 503 });
  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), bytes);
  return Response.json({ url: `/uploads/${name}` });
}

import { get } from "@vercel/blob";

export async function GET(request: Request) {
  const pathname = new URL(request.url).searchParams.get("pathname");
  if (!pathname || !/^daiana-layos\/(catalog|products)\/[a-z0-9-]+\.(jpg|png|webp)$/.test(pathname)) {
    return new Response("Imagen no encontrada", { status: 404 });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) return new Response("Almacén no configurado", { status: 503 });
  try {
    const result = await get(pathname, { access: "private" });
    if (result?.statusCode !== 200 || !result.stream || !result.blob.contentType.startsWith("image/")) {
      return new Response("Imagen no encontrada", { status: 404 });
    }
    return new Response(result.stream, {
      headers: {
        "Content-Type": result.blob.contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new Response("No se pudo cargar la imagen", { status: 502 });
  }
}

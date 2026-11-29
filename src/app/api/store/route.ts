import { getStore } from "@/lib/store";

export async function GET() {
  try {
    const { products, settings } = await getStore();
    return Response.json({ products: products.filter(p => p.active), settings });
  } catch {
    return Response.json({ error: "La tienda no está disponible en este momento." }, { status: 503 });
  }
}

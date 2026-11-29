import { z } from "zod";
import { getStore, updateStore, type Product } from "@/lib/store";
import { isAdmin, sameOrigin } from "@/lib/admin-auth";
import { contrastRatio } from "@/lib/theme";

const productSchema = z.object({
  id: z.string().trim().min(1).max(80), slug: z.string().trim().regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(100), category: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(2000), price: z.number().int().min(1),
  compareAtPrice: z.number().int().positive().optional(), image: z.string().trim().min(1).max(1000),
  images: z.array(z.string().trim().min(1).max(1000)).max(10), colors: z.array(z.string().trim().min(1).max(40)).min(1).max(30),
  sizes: z.array(z.string().trim().min(1).max(20)).min(1).max(20), stock: z.record(z.string(), z.number().int().min(0)),
  madeToOrder: z.boolean(), active: z.boolean(), featured: z.boolean(),
});
const settingsSchema = z.object({
  announcement: z.string().max(200), heroTitle: z.string().max(150), heroText: z.string().max(500),
  storyTitle: z.string().max(150), storyText: z.string().max(1000), storyImage: z.string().max(1000), sizeGuideText: z.string().max(500),
  whatsapp: z.string().regex(/^\+?[0-9 ]{7,20}$/), instagram: z.union([z.url().startsWith("https://"), z.literal("")]),
  shippingText: z.string().max(500), contactEmail: z.union([z.email(), z.literal("")]),
  theme: z.object({
    background: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    text: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    relief: z.number().int().min(0).max(100),
    shadowContrast: z.number().int().min(0).max(100),
  }).refine(theme => contrastRatio(theme.background, theme.text) >= 4.5, "El texto necesita un contraste mínimo de 4.5:1 frente al fondo."),
});
const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("product"), product: productSchema }),
  z.object({ type: z.literal("deleteProduct"), id: z.string() }),
  z.object({ type: z.literal("orderStatus"), id: z.string(), status: z.enum(["PENDING", "CONFIRMED", "IN_PRODUCTION", "SHIPPED", "CANCELLED"]) }),
  z.object({ type: z.literal("settings"), settings: settingsSchema }),
]);

export async function GET() {
  if (!(await isAdmin())) return Response.json({ error: "No autorizado" }, { status: 401 });
  try { return Response.json(await getStore()); }
  catch { return Response.json({ error: "No se pudo cargar el panel" }, { status: 503 }); }
}

export async function PATCH(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: "No autorizado" }, { status: 401 });
  if (!(await sameOrigin(request))) return Response.json({ error: "Origen no permitido" }, { status: 403 });
  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Los datos no son válidos", details: parsed.error.flatten() }, { status: 400 });
  try {
    const next = await updateStore(current => {
      const action = parsed.data;
      if (action.type === "product") {
        const p: Product = action.product;
        if (current.products.some(existing => existing.slug === p.slug && existing.id !== p.id)) throw new Error("Ya existe un producto con ese identificador.");
        const index = current.products.findIndex(existing => existing.id === p.id);
        if (index >= 0) current.products[index] = p;
        else current.products.push(p);
      } else if (action.type === "deleteProduct") {
        const p = current.products.find(item => item.id === action.id);
        if (!p) throw new Error("Producto no encontrado");
        p.active = false;
      } else if (action.type === "orderStatus") {
        const order = current.orders.find(item => item.id === action.id);
        if (!order) throw new Error("Pedido no encontrado");
        if (order.status !== "CANCELLED" && action.status === "CANCELLED") {
          for (const item of order.items) {
            const p = current.products.find(product => product.id === item.productId);
            if (p && item.stockReserved) p.stock[item.size] = (p.stock[item.size] || 0) + item.quantity;
          }
        }
        if (order.status === "CANCELLED" && action.status !== "CANCELLED") {
          for (const item of order.items) {
            const p = current.products.find(product => product.id === item.productId);
            if (p && item.stockReserved) {
              if ((p.stock[item.size] || 0) < item.quantity) throw new Error(`Stock insuficiente para ${p.name} ${item.size}`);
              p.stock[item.size] -= item.quantity;
            }
          }
        }
        order.status = action.status;
      } else current.settings = action.settings;
      return current;
    });
    return Response.json(next);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo guardar" }, { status: 400 });
  }
}

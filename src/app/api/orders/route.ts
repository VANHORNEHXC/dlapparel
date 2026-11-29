import { z } from "zod";
import { getStore, updateStore, type Order } from "@/lib/store";
import { sameOrigin } from "@/lib/admin-auth";

const schema = z.object({
  customerName: z.string().trim().min(2).max(100),
  customerPhone: z.string().trim().min(7).max(30),
  customerCity: z.string().trim().min(2).max(100),
  notes: z.string().trim().max(1000).default(""),
  items: z.array(z.object({ productId: z.string(), size: z.string(), color: z.string(), quantity: z.number().int().min(1).max(10) })).min(1).max(20),
});

export async function POST(request: Request) {
  if (!(await sameOrigin(request))) return Response.json({ error: "Origen no permitido" }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Revisa los datos del pedido." }, { status: 400 });
  try {
    const { products } = await getStore();
    const items = parsed.data.items.map(item => {
      const p = products.find(product => product.id === item.productId && product.active);
      if (!p || !p.sizes.includes(item.size) || !p.colors.includes(item.color)) throw new Error("Producto o variante no disponible");
      if (!p.madeToOrder && (p.stock[item.size] || 0) < item.quantity) throw new Error("Stock insuficiente");
      return { ...item, name: p.name, unitPrice: p.price, stockReserved: !p.madeToOrder };
    });
    const order: Order = {
      id: crypto.randomUUID().slice(0, 8).toUpperCase(), createdAt: new Date().toISOString(),
      customerName: parsed.data.customerName, customerPhone: parsed.data.customerPhone, customerCity: parsed.data.customerCity,
      notes: parsed.data.notes, items, total: items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0), status: "PENDING",
    };
    await updateStore(current => {
      for (const item of items) {
        const p = current.products.find(product => product.id === item.productId);
        if (!p || !p.active || !p.sizes.includes(item.size) || !p.colors.includes(item.color)) throw new Error("Producto no disponible");
        if (item.stockReserved) {
          if ((p.stock[item.size] || 0) < item.quantity) throw new Error("Stock insuficiente");
          p.stock[item.size] -= item.quantity;
        }
      }
      current.orders.unshift(order);
      return current;
    });
    return Response.json({ id: order.id, total: order.total });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "No se pudo registrar el pedido" }, { status: 400 });
  }
}

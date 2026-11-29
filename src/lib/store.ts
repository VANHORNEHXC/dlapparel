import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import { defaultSiteTheme, normalizeTheme, type SiteTheme } from "@/lib/theme";

export type Product = {
  id: string; slug: string; name: string; category: string; description: string;
  price: number; compareAtPrice?: number; image: string; images: string[];
  colors: string[]; sizes: string[]; stock: Record<string, number>;
  madeToOrder: boolean; active: boolean; featured: boolean;
};
export type OrderItem = { productId: string; name: string; size: string; color: string; quantity: number; unitPrice: number; stockReserved: boolean };
export type Order = { id: string; createdAt: string; customerName: string; customerPhone: string; customerCity: string; notes: string; items: OrderItem[]; total: number; status: "PENDING" | "CONFIRMED" | "IN_PRODUCTION" | "SHIPPED" | "CANCELLED" };
export type Settings = { announcement: string; heroTitle: string; heroText: string; storyTitle: string; storyText: string; storyImage: string; sizeGuideText: string; whatsapp: string; instagram: string; shippingText: string; contactEmail: string; theme: SiteTheme };
export type Store = { products: Product[]; orders: Order[]; settings: Settings };

const sizes = ["XS", "S", "M", "L", "XL"];
const product = (id: string, name: string, category: string, description: string, price: number, colors: string[], image: string, featured = false): Product => ({
  id, slug: id, name, category, description, price, image, images: [image], colors, sizes, stock: Object.fromEntries(sizes.map(s => [s, 0])), madeToOrder: true, active: true, featured,
});
export const initialStore: Store = {
  products: [
    product("afrodita", "Afrodita", "Corsés", "Corsé estructurado en tela rígida de sastrería con varillas plásticas, herrajes y piezas metálicas. Personalizable en marfil, rojo o negro.", 170000, ["Marfil", "Rojo", "Negro"], "/catalog/afrodita.jpg", true),
    product("venus", "Venus", "Underbust", "Underbust estructurado en tela rígida de sastrería con varillas plásticas, herrajes y piezas metálicas. Personalizable en marfil, rojo o negro.", 160000, ["Beige", "Negro", "Marfil", "Rojo"], "/catalog/venus.jpg", true),
    product("versalles", "Versalles", "Corsés", "Corsé estructurado en tela rígida de sastrería con varillas plásticas, herrajes y piezas metálicas. Disponible por encargo en marfil satinado y verde agua; consulta por otros tonos.", 170000, ["Marfil", "Verde agua"], "/catalog/versalles.jpg", true),
    product("rose", "Rose", "Corsés", "Corsé estructurado en tela rígida de sastrería con varillas plásticas, herrajes y piezas metálicas. Consulta por colores y estampados disponibles bajo pedido.", 145000, ["Verde agua", "Estampado"], "/catalog/rose.jpg"),
    product("tara", "Tara", "Corsés", "Corsé estructurado en tela rígida de sastrería con varillas plásticas. Disponible en un tono o doble faz. Mangas opcionales por $45.000 COP adicionales; solicita una cotización para personalizarlo.", 145000, ["Negro", "Marfil", "Vino", "Café", "Rojo", "Rosa", "Magenta"], "/catalog/tara.jpg"),
    product("morphos", "Morphos", "Tops", "Ribbon top en satén de novia color rojo cereza, ajustable mediante lazos de tela para adaptarse a tu cuerpo.", 145000, ["Cereza"], "/catalog/morphos.jpg", true),
  ],
  orders: [],
  settings: {
    announcement: "Piezas hechas para ti · Pedidos a toda Colombia",
    heroTitle: "Vestir el deseo de ser tú",
    heroText: "Corsetería y prendas de autor, hechas con intención para acompañar tu forma de expresarte.",
    storyTitle: "Una forma de habitarte",
    storyText: "Cada pieza nace de una mirada propia sobre la feminidad: libre, sensible y poderosa. Creada para acompañarte en los momentos en que eliges ser, simplemente, tú.",
    storyImage: "/catalog/morphos.jpg",
    theme: defaultSiteTheme,
    sizeGuideText: "Mide el contorno de tu busto en centímetros. Si estás entre dos tallas o quieres personalizar una pieza, escríbenos antes de pedir.",
    whatsapp: "573207713482", instagram: "", shippingText: "Envíos en Colombia. Los tiempos de confección y entrega se confirman al recibir tu solicitud.", contactEmail: "",
  },
};

const file = path.join(process.cwd(), "data", "store.json");
let sql: ReturnType<typeof postgres> | undefined;
let dbUnavailable = false;
let localQueue: Promise<unknown> = Promise.resolve();

function database() {
  if (!process.env.DATABASE_URL || dbUnavailable) return undefined;
  if (!sql) sql = postgres(process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL, { connect_timeout: 3, max: 3 });
  return sql;
}

async function prepareDb(db: ReturnType<typeof postgres>) {
  await db`CREATE TABLE IF NOT EXISTS "StoreState" (id integer PRIMARY KEY, data jsonb NOT NULL, "updatedAt" timestamptz NOT NULL DEFAULT now())`;
  await db`INSERT INTO "StoreState" (id, data) VALUES (1, ${db.json(initialStore)}) ON CONFLICT (id) DO NOTHING`;
}

function decodeStore(value: unknown): Store {
  let parsed = value;
  while (typeof parsed === "string") parsed = JSON.parse(parsed);
  if (!parsed || typeof parsed !== "object" || !Array.isArray((parsed as Store).products)) throw new Error("Invalid store data");
  const store = parsed as Store;
  return { ...store, settings: { ...initialStore.settings, ...store.settings, theme: normalizeTheme(store.settings?.theme) } };
}

async function localRead(): Promise<Store> {
  try { return decodeStore(JSON.parse(await readFile(file, "utf8"))); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return structuredClone(initialStore);
    throw error;
  }
}

export async function getStore(): Promise<Store> {
  const db = database();
  if (db) {
    try {
      await prepareDb(db);
      const rows = await db`SELECT data FROM "StoreState" WHERE id = 1`;
      return decodeStore(rows[0].data);
    } catch (error) {
      if (process.env.NODE_ENV === "production") throw error;
      dbUnavailable = true;
      console.warn("Database unavailable; using local store.");
    }
  }
  if (process.env.NODE_ENV === "production") throw new Error("DATABASE_URL is required in production");
  return localRead();
}

export async function updateStore(change: (current: Store) => Store): Promise<Store> {
  const db = database();
  if (db) {
    try {
      await prepareDb(db);
      return await db.begin(async tx => {
        const rows = await tx`SELECT data FROM "StoreState" WHERE id = 1 FOR UPDATE`;
        const next = change(decodeStore(rows[0].data));
        await tx`UPDATE "StoreState" SET data = ${tx.json(next)}, "updatedAt" = now() WHERE id = 1`;
        return next;
      });
    } catch (error) {
      if (process.env.NODE_ENV === "production") throw error;
      dbUnavailable = true;
      console.warn("Database unavailable; using local store.");
    }
  }
  if (process.env.NODE_ENV === "production") throw new Error("DATABASE_URL is required in production");
  const result = localQueue.then(async () => {
    const next = change(await localRead());
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file + ".tmp", JSON.stringify(next, null, 2));
    const { rename } = await import("node:fs/promises");
    await rename(file + ".tmp", file);
    return next;
  });
  localQueue = result.catch(() => undefined);
  return result;
}

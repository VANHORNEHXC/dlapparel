import { Suspense } from "react";
import Storefront, { type StorefrontView } from "@/components/storefront";
import { getStore } from "@/lib/store";

async function StoreContent({ view }: { view: StorefrontView }) {
  let store;
  try {
    store = await getStore();
  } catch (error) {
    console.error("Storefront load failed:", error);
    return <main className="unavailable"><h1>Daiana Layos Apparel</h1><p>La tienda está temporalmente fuera de servicio.</p></main>;
  }
  return <Storefront view={view} products={store.products.filter(product => product.active)} settings={store.settings} />;
}

export default function StorePage({ view }: { view: StorefrontView }) {
  return <Suspense fallback={<main className="unavailable">Cargando la tienda…</main>}><StoreContent view={view} /></Suspense>;
}

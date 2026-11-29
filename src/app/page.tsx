import { Suspense } from "react";
import { getStore } from "@/lib/store";
import Storefront from "@/components/storefront";

async function HomeContent() {
  let store;
  try {
    store = await getStore();
  } catch (error) {
    console.error("Storefront load failed:", error);
    return <main className="unavailable"><h1>Daiana Layos Apparel</h1><p>La tienda está temporalmente fuera de servicio.</p></main>;
  }
  return <Storefront products={store.products.filter(p => p.active)} settings={store.settings} />;
}
export default function Home() { return <Suspense fallback={<main className="unavailable">Cargando la tienda…</main>}><HomeContent /></Suspense>; }

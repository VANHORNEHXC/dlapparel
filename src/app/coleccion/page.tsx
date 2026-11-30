import type { Metadata } from "next";
import StorePage from "@/components/store-page";

export const metadata: Metadata = {
  title: "Colección | Daiana Layos Apparel",
  description: "Explora todas las piezas de corsetería y prendas de autor de Daiana Layos Apparel.",
};

export default function CollectionPage() {
  return <StorePage view="collection" />;
}

import type { Metadata } from "next";
import StorePage from "@/components/store-page";

export const metadata: Metadata = {
  title: "Nuestra esencia | Daiana Layos Apparel",
  description: "Conoce la mirada y el proceso detrás de cada pieza de Daiana Layos Apparel.",
};

export default function EssencePage() {
  return <StorePage view="essence" />;
}

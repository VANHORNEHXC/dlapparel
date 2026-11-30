import type { Metadata } from "next";
import StorePage from "@/components/store-page";

export const metadata: Metadata = {
  title: "Guía de tallas | Daiana Layos Apparel",
  description: "Aprende a tomar tus medidas y consulta las tallas de busto para elegir tu pieza.",
};

export default function SizeGuidePage() {
  return <StorePage view="size-guide" />;
}

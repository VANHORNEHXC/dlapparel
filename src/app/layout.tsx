import type { Metadata } from "next";
import "./globals.css";
import "./neumorphism.css";

export const metadata: Metadata = {
  title: "Daiana Layos Apparel | Corsetería de autor",
  description: "Corsetería y prendas de autor hechas para ti. Explora la colección Daiana Layos Apparel y solicita tu pieza personalizada.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}

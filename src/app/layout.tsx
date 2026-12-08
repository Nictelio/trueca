import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Cabecera } from "@/components/Cabecera";
import { Suspense } from "react";
import { Barra, BarraNavegacion } from "@/components/BarraNavegacion";
import { Pie } from "@/components/Pie";

export const metadata: Metadata = {
  title: {
    default: "Trueca · Intercambio de casas entre particulares",
    template: "%s · Trueca",
  },
  description:
    "Intercambia tu segunda residencia con otros propietarios verificados. Recíproco, con puntos o en cadena, sin pagar alquiler.",
  applicationName: "Trueca",
};

export const viewport: Viewport = {
  themeColor: "#2f6b4f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:p-3 focus:bg-white">
          Saltar al contenido
        </a>
        <Cabecera />
        <main id="contenido" className="flex-1 w-full pb-24 md:pb-0">
          {children}
        </main>
        <Pie />
        <Suspense fallback={<Barra />}>
          <BarraNavegacion />
        </Suspense>
      </body>
    </html>
  );
}

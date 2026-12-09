import { MarcoPagina } from "@/components/MarcoPagina";

/** Páginas con listados: más anchas en el ordenador. */
export default function LayoutAncho({ children }: LayoutProps<"/">) {
  return <MarcoPagina ancho="max-w-6xl">{children}</MarcoPagina>;
}

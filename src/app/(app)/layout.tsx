import { MarcoPagina } from "@/components/MarcoPagina";

/** Páginas de la aplicación: banda pastel arriba y columna cómoda, centrada en el ordenador. */
export default function LayoutApp({ children }: LayoutProps<"/">) {
  return <MarcoPagina>{children}</MarcoPagina>;
}

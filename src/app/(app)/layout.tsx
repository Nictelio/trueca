/** Páginas de la aplicación: columna estrecha, cómoda en el móvil y centrada en el ordenador. */
export default function LayoutApp({ children }: LayoutProps<"/">) {
  return <div className="w-full max-w-3xl mx-auto">{children}</div>;
}

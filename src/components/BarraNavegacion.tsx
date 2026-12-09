"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconoBuscar, IconoCasa, IconoMas, IconoMensaje, IconoPerfil } from "./Iconos";

const ENLACES = [
  { href: "/", texto: "Inicio", Icono: IconoCasa, activo: (p: string) => p === "/" },
  { href: "/buscar", texto: "Buscar", Icono: IconoBuscar, activo: (p: string) => p.startsWith("/buscar") || p.startsWith("/casa") },
  { href: "/publicar", texto: "Publicar", Icono: IconoMas, activo: (p: string) => p.startsWith("/publicar") },
  { href: "/mensajes", texto: "Mensajes", Icono: IconoMensaje, activo: (p: string) => p.startsWith("/mensajes") },
  { href: "/perfil", texto: "Perfil", Icono: IconoPerfil, activo: (p: string) => p.startsWith("/perfil") },
];

export function BarraNavegacion() {
  return <Barra ruta={usePathname()} />;
}

/** Sin marcar la sección activa: se usa mientras carga en rutas dinámicas. */
export function Barra({ ruta = "" }: { ruta?: string }) {
  return (
    <nav aria-label="Navegación principal" className="md:hidden fixed bottom-0 inset-x-0 z-10 bg-white border-t border-linea">
      <ul className="max-w-3xl mx-auto flex justify-around px-1 pt-1.5 pb-3">
        {ENLACES.map(({ href, texto, Icono, activo }) => {
          const on = activo(ruta);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex flex-col items-center gap-0.5 min-w-16 min-h-12 text-[11px] font-semibold ${on ? "text-pino" : "text-gris"}`}
              >
                <Icono className="size-[22px]" />
                {texto}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

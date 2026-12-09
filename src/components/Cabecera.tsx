import { Suspense } from "react";
import Link from "next/link";
import { IconoLogo } from "./Iconos";
import { usuarioActual } from "@/lib/supabase/server";

const estiloBoton =
  "text-pino-oscuro font-semibold text-sm rounded-full px-4 min-h-11 inline-flex items-center border border-pino/30 bg-white hover:bg-pino-claro";

const MENU = [
  { href: "/#como-funciona", texto: "Cómo funciona" },
  { href: "/buscar", texto: "Buscar casas" },
  { href: "/como-funcionan-los-puntos", texto: "Los puntos" },
  { href: "/#precio", texto: "Precio" },
];

async function BotonSesion() {
  const usuario = await usuarioActual();
  return (
    <Link href={usuario ? "/perfil" : "/entrar"} className={estiloBoton}>
      {usuario ? "Mi cuenta" : "Entrar"}
    </Link>
  );
}

export function Cabecera() {
  return (
    <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-linea">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 px-5 py-3">
        <Link href="/" className="flex items-center gap-2 text-tinta no-underline">
          <span className="text-pino"><IconoLogo /></span>
          <span className="font-display font-bold text-xl tracking-tight">Trueca</span>
          <span className="text-[11px] text-gris border border-linea rounded-full px-2 py-0.5">beta</span>
        </Link>
        <nav aria-label="Menú" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {MENU.map((m) => (
              <li key={m.href}>
                <Link href={m.href} className="px-3 min-h-11 inline-flex items-center text-[15px] font-medium text-suave hover:text-pino-oscuro">
                  {m.texto}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <Suspense fallback={<span className={estiloBoton} aria-hidden="true">Cuenta</span>}>
            <BotonSesion />
          </Suspense>
          <Link
            href="/publicar"
            className="hidden md:inline-flex bg-pino hover:bg-pino-oscuro text-white font-semibold text-sm rounded-full px-5 min-h-11 items-center"
          >
            Publica tu casa gratis
          </Link>
        </div>
      </div>
    </header>
  );
}

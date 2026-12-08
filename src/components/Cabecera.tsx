import { Suspense } from "react";
import Link from "next/link";
import { IconoLogo } from "./Iconos";
import { usuarioActual } from "@/lib/supabase/server";

const estiloBoton = "bg-pino-claro text-pino-oscuro font-semibold text-sm rounded-full px-3 py-2 min-h-11 inline-flex items-center";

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
    <header className="sticky top-0 z-10 bg-white border-b border-linea">
      <div className="max-w-3xl mx-auto flex items-center justify-between px-5 py-3">
        <Link href="/" className="flex items-center gap-2 text-tinta no-underline">
          <span className="text-pino"><IconoLogo /></span>
          <span className="font-display font-bold text-xl tracking-tight">Trueca</span>
          <span className="text-[11px] text-gris border border-linea rounded-full px-2 py-0.5">beta</span>
        </Link>
        <Suspense fallback={<span className={estiloBoton} aria-hidden="true">Cuenta</span>}>
          <BotonSesion />
        </Suspense>
      </div>
    </header>
  );
}

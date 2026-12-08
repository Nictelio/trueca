import Link from "next/link";
import { IconoLogo } from "./Iconos";

export function Pie() {
  return (
    <footer className="hidden md:block bg-pino-oscuro text-[#cfe0d6] mt-16">
      <div className="max-w-6xl mx-auto px-5 py-12 grid grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 flex flex-col gap-3 max-w-sm">
          <span className="flex items-center gap-2 text-white">
            <IconoLogo />
            <span className="font-display font-bold text-xl">Trueca</span>
          </span>
          <p>Intercambio de casas entre particulares verificados. Hecho en España para dar vida a las segundas residencias.</p>
        </div>
        <nav aria-label="Descubre" className="flex flex-col gap-2">
          <h2 className="text-white font-semibold mb-1">Descubre</h2>
          <Link href="/buscar" className="hover:text-white">Buscar casas</Link>
          <Link href="/#como-funciona" className="hover:text-white">Cómo funciona</Link>
          <Link href="/como-funcionan-los-puntos" className="hover:text-white">Cómo se calculan los puntos</Link>
        </nav>
        <nav aria-label="Propietarios" className="flex flex-col gap-2">
          <h2 className="text-white font-semibold mb-1">Propietarios</h2>
          <Link href="/publicar" className="hover:text-white">Publicar mi casa</Link>
          <Link href="/#precio" className="hover:text-white">Precio</Link>
          <Link href="/#preguntas" className="hover:text-white">Preguntas frecuentes</Link>
        </nav>
      </div>
      <p className="max-w-6xl mx-auto px-5 pb-8 text-xs text-[#9fbcab]">Versión beta. Las casas que ves de momento son ejemplos.</p>
    </footer>
  );
}

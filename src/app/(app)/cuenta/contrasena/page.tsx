import type { Metadata } from "next";
import { NuevaContrasena } from "./NuevaContrasena";

export const metadata: Metadata = { title: "Contraseña", robots: { index: false } };

export default function Contrasena() {
  return (
    <div className="px-5 pt-8 pb-8 flex flex-col gap-4">
      <header>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight mb-1.5">Pon tu contraseña</h1>
        <p className="text-sm leading-relaxed text-suave">La usarás a partir de ahora para entrar con tu correo.</p>
      </header>
      <NuevaContrasena />
    </div>
  );
}

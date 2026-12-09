import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { usuarioActual } from "@/lib/supabase/server";
import { misConversaciones } from "@/lib/data/repositorio";

export const metadata: Metadata = { title: "Mensajes" };

const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", timeZone: "Europe/Madrid" }).format(new Date(iso));

async function Lista() {
  if (!supabaseConfigurado) {
    return <p className="text-sm text-suave">Aún no hay base de datos. <Link href="/mensajes/ejemplo" className="text-pino font-semibold">Mira cómo funcionan los mensajes</Link>.</p>;
  }
  const usuario = await usuarioActual();
  if (!usuario) {
    return <p className="text-sm text-suave"><Link href="/entrar?siguiente=/mensajes" className="text-pino font-semibold">Entra</Link> para ver tus mensajes.</p>;
  }
  const conversaciones = await misConversaciones();
  if (!conversaciones.length) {
    return (
      <div className="bg-white border border-linea rounded-3xl shadow-sm p-5 flex flex-col gap-2">
        <p className="font-semibold">Todavía no tienes conversaciones</p>
        <p className="text-sm text-suave">Busca una casa que te guste y escribe a su anfitrión desde la ficha.</p>
        <Link href="/buscar" className="self-start bg-pino text-white font-semibold rounded-xl px-4 min-h-11 grid place-items-center text-sm">Buscar casas</Link>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-2.5">
      {conversaciones.map((c) => (
        <li key={c.id}>
          <Link href={`/mensajes/${c.id}`} className="flex gap-3 items-center bg-white border border-linea rounded-3xl shadow-sm p-3">
            <span className="size-11 shrink-0 rounded-full bg-[#d8e2ec] grid place-items-center font-bold text-[#2a3b4d]" aria-hidden="true">{c.otro_nombre.charAt(0)}</span>
            <span className="flex-1 min-w-0">
              <span className="flex justify-between gap-2">
                <span className="font-semibold text-sm">{c.otro_nombre}</span>
                <span className="text-[11px] text-gris">{c.confirmada ? "Confirmado" : fecha(c.ultimo_en)}</span>
              </span>
              {c.casa_titulo && <span className="block text-xs text-gris">{c.casa_titulo} · {c.casa_municipio}</span>}
              <span className="block text-[13px] text-[#33403a] truncate">{c.ultimo_texto ?? "Escribe el primer mensaje"}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default function PaginaMensajes() {
  return (
    <div className="px-5 pt-5 pb-8 flex flex-col gap-3">
      <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Mensajes</h1>
      <p className="text-sm text-suave -mt-1">
        Por tu seguridad, los teléfonos, correos y enlaces se ocultan hasta que el intercambio está confirmado.
      </p>
      <Suspense fallback={<p className="text-sm text-gris">Cargando mensajes…</p>}>
        <Lista />
      </Suspense>
    </div>
  );
}

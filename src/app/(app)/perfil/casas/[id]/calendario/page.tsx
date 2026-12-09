import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { supabaseServidor, usuarioActual } from "@/lib/supabase/server";
import { aIso, noches, type Periodo } from "@/lib/calendario";
import { Calendario } from "@/components/Calendario";
import { FormularioPeriodo } from "./FormularioPeriodo";
import { quitarPeriodo } from "./acciones";

export const metadata: Metadata = { title: "Calendario de mi casa", robots: { index: false } };

const fechaLarga = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

async function Contenido({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const usuario = await usuarioActual();
  const sb = await supabaseServidor();
  if (!usuario || !sb) {
    return <p className="text-sm text-suave"><Link href="/entrar?siguiente=/perfil" className="text-pino font-semibold">Entra</Link> para gestionar tu calendario.</p>;
  }
  const { data: casa } = await sb.from("casas").select("id,titulo,estado").eq("id", id).eq("propietario_id", usuario.id).maybeSingle();
  if (!casa) return <p className="text-sm text-suave">No encontramos esta casa entre las tuyas.</p>;
  const hoy = aIso(new Date());
  const { data } = await sb.from("disponibilidad").select("desde,hasta").eq("casa_id", id).gt("hasta", hoy).order("desde");
  const periodos = (data ?? []) as Periodo[];
  return (
    <>
      <header className="flex flex-col gap-1.5">
        <Link href="/perfil" className="text-sm text-pino font-semibold min-h-10 inline-flex items-center">← Mi perfil</Link>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Calendario</h1>
        <p className="text-[15px] text-suave">{casa.titulo}. Marca las fechas en las que tu casa está libre para intercambiar.</p>
      </header>
      <section className="bg-white border border-linea rounded-3xl shadow-sm p-5 flex flex-col gap-4">
        <h2 className="font-semibold text-lg">Añadir fechas libres</h2>
        <FormularioPeriodo casa={casa.id} hoy={hoy} />
      </section>
      <section className="bg-white border border-linea rounded-3xl shadow-sm p-5 flex flex-col gap-4">
        <h2 className="font-semibold text-lg">Tus próximos meses</h2>
        <Calendario periodos={periodos} hoy={hoy} meses={6} />
        {periodos.length > 0 && (
          <ul className="flex flex-col divide-y divide-linea">
            {periodos.map((p) => (
              <li key={p.desde} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                <span>
                  Del {fechaLarga(p.desde)} al {fechaLarga(p.hasta)}
                  <span className="text-gris"> · {noches(p)} noches</span>
                </span>
                <form action={quitarPeriodo}>
                  <input type="hidden" name="casa" value={casa.id} />
                  <input type="hidden" name="desde" value={p.desde} />
                  <button type="submit" className="text-[#a33] font-semibold min-h-10 px-2">Quitar</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function CalendarioCasa(props: PageProps<"/perfil/casas/[id]/calendario">) {
  return (
    <div className="px-5 pt-5 pb-8 flex flex-col gap-4">
      <Suspense fallback={<p className="text-sm text-gris">Cargando calendario…</p>}>
        <Contenido params={props.params} />
      </Suspense>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { supabaseServidor, usuarioActual } from "@/lib/supabase/server";
import { DecisionCasa, VerificarPorVideollamada } from "./Botones";

export const metadata: Metadata = { title: "Revisión de casas", robots: { index: false } };

type Pendiente = {
  id: string;
  titulo: string;
  descripcion: string;
  municipio: string;
  provincia: string;
  plazas: number;
  tipo: string;
  zona: string;
  extras: string[];
  creada_en: string;
  propietario: { id: string; nombre: string; identidad_estado: string } | null;
};

const IDENTIDAD: Record<string, string> = { pendiente: "Pendiente", verificada: "Verificada", rechazada: "Rechazada" };

async function Panel() {
  const usuario = await usuarioActual();
  const sb = await supabaseServidor();
  if (!usuario || !sb) {
    return (
      <p className="text-sm text-suave">
        <Link href="/entrar?siguiente=/revision" className="text-pino font-semibold">Entra</Link> con una cuenta del equipo para revisar casas.
      </p>
    );
  }
  const { data: revisor } = await sb.rpc("es_revisor");
  if (!revisor) return <p className="text-sm text-suave">Esta página es solo para el equipo de revisión.</p>;

  const { data } = await sb
    .from("casas")
    .select(
      "id,titulo,descripcion,municipio,provincia,plazas,tipo,zona,extras,creada_en," +
        "propietario:perfiles!casas_propietario_id_fkey(id,nombre,identidad_estado)",
    )
    .eq("estado", "en_revision")
    .order("creada_en", { ascending: true });
  const casas = (data ?? []) as unknown as Pendiente[];

  if (casas.length === 0) return <p className="text-sm text-suave">No hay casas pendientes de revisar.</p>;
  return (
    <ul className="flex flex-col gap-4">
      {casas.map((c) => {
        const verificada = c.propietario?.identidad_estado === "verificada";
        return (
          <li key={c.id} className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-3">
            <div>
              <h2 className="font-semibold">{c.titulo}</h2>
              <p className="text-xs text-gris">
                {c.municipio}, {c.provincia} · {c.plazas} plazas · {c.tipo} · zona {c.zona.replace("_", " ")}
                {c.extras.length > 0 && ` · ${c.extras.join(", ")}`}
              </p>
            </div>
            {c.descripcion && <p className="text-sm text-suave whitespace-pre-line">{c.descripcion}</p>}
            <div className="flex flex-col gap-1.5 text-sm">
              <p>
                Propietario: <strong>{c.propietario?.nombre ?? "—"}</strong> · Identidad:{" "}
                <span className={verificada ? "text-pino-oscuro font-semibold" : "text-ocre font-semibold"}>
                  {IDENTIDAD[c.propietario?.identidad_estado ?? "pendiente"]}
                </span>
              </p>
              {!verificada && c.propietario && <VerificarPorVideollamada perfil={c.propietario.id} />}
            </div>
            <DecisionCasa casa={c.id} identidadVerificada={verificada} />
          </li>
        );
      })}
    </ul>
  );
}

export default function Revision() {
  return (
    <div className="px-5 pt-5 pb-8 flex flex-col gap-4">
      <header>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Revisión de casas</h1>
        <p className="text-[13px] text-suave">
          Comprueba que la identidad está verificada y que la vivienda es del socio (nota simple o recibo del IBI) antes de publicar.
        </p>
      </header>
      <Suspense fallback={<p className="text-sm text-gris">Cargando…</p>}>
        <Panel />
      </Suspense>
    </div>
  );
}

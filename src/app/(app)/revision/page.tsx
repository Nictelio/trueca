import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { supabaseServidor, usuarioActual } from "@/lib/supabase/server";
import {
  DecisionCasa,
  ModerarResena,
  ResolverFuerzaMayor,
  VerificarPorVideollamada,
} from "./Botones";

export const metadata: Metadata = {
  title: "Revisión de casas",
  robots: { index: false },
};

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

const IDENTIDAD: Record<string, string> = {
  pendiente: "Pendiente",
  verificada: "Verificada",
  rechazada: "Rechazada",
};

async function Panel() {
  const usuario = await usuarioActual();
  const sb = await supabaseServidor();
  if (!usuario || !sb) {
    return (
      <p className="text-sm text-suave">
        <Link
          href="/entrar?siguiente=/revision"
          className="text-pino font-semibold"
        >
          Entra
        </Link>{" "}
        con una cuenta del equipo para revisar casas.
      </p>
    );
  }
  const { data: revisor } = await sb.rpc("es_revisor");
  if (!revisor)
    return (
      <p className="text-sm text-suave">
        Esta página es solo para el equipo de revisión.
      </p>
    );

  const { data } = await sb
    .from("casas")
    .select(
      "id,titulo,descripcion,municipio,provincia,plazas,tipo,zona,extras,creada_en," +
        "propietario:perfiles!casas_propietario_id_fkey(id,nombre,identidad_estado)",
    )
    .eq("estado", "en_revision")
    .order("creada_en", { ascending: true });
  const casas = (data ?? []) as unknown as Pendiente[];

  if (casas.length === 0)
    return (
      <p className="text-sm text-suave">No hay casas pendientes de revisar.</p>
    );
  return (
    <ul className="flex flex-col gap-4">
      {casas.map((c) => {
        const verificada = c.propietario?.identidad_estado === "verificada";
        return (
          <li
            key={c.id}
            className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-3"
          >
            <div>
              <h2 className="font-semibold">{c.titulo}</h2>
              <p className="text-xs text-gris">
                {c.municipio}, {c.provincia} · {c.plazas} plazas · {c.tipo} ·
                zona {c.zona.replace("_", " ")}
                {c.extras.length > 0 && ` · ${c.extras.join(", ")}`}
              </p>
            </div>
            {c.descripcion && (
              <p className="text-sm text-suave whitespace-pre-line">
                {c.descripcion}
              </p>
            )}
            <div className="flex flex-col gap-1.5 text-sm">
              <p>
                Propietario: <strong>{c.propietario?.nombre ?? "—"}</strong> ·
                Identidad:{" "}
                <span
                  className={
                    verificada
                      ? "text-pino-oscuro font-semibold"
                      : "text-ocre font-semibold"
                  }
                >
                  {IDENTIDAD[c.propietario?.identidad_estado ?? "pendiente"]}
                </span>
              </p>
              {!verificada && c.propietario && (
                <VerificarPorVideollamada perfil={c.propietario.id} />
              )}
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
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">
          Revisión de casas
        </h1>
        <p className="text-[13px] text-suave">
          Comprueba que la identidad está verificada y que la vivienda es del
          socio (nota simple o recibo del IBI) antes de publicar.
        </p>
      </header>
      <Suspense fallback={<p className="text-sm text-gris">Cargando…</p>}>
        <Panel />
      </Suspense>
      <Suspense fallback={null}>
        <FuerzaMayor />
      </Suspense>
      <h2 className="font-display text-2xl font-bold mt-4">
        Reseñas recientes
      </h2>
      <p className="text-[13px] text-suave">
        Oculta solo insultos, datos personales o contenido ajeno a la estancia.
        Nunca una reseña por ser negativa.
      </p>
      <Suspense fallback={<p className="text-sm text-gris">Cargando…</p>}>
        <Resenas />
      </Suspense>
    </div>
  );
}

async function Resenas() {
  const sb = await supabaseServidor();
  if (!sb) return null;
  const { data: revisor } = await sb.rpc("es_revisor");
  if (!revisor) return null;
  const { data } = await sb
    .from("resenas")
    .select(
      "id,rol_autor,nota_general,texto,nota_privada,oculta,motivo_ocultacion,creada_en",
    )
    .order("creada_en", { ascending: false })
    .limit(20);
  const lista = (data ?? []) as {
    id: string;
    rol_autor: string;
    nota_general: number;
    texto: string;
    nota_privada: string | null;
    oculta: boolean;
    motivo_ocultacion: string | null;
    creada_en: string;
  }[];
  if (lista.length === 0)
    return <p className="text-sm text-suave">Aún no hay reseñas.</p>;
  return (
    <ul className="flex flex-col gap-3">
      {lista.map((r) => (
        <li
          key={r.id}
          className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-2 text-sm"
        >
          <p className="text-xs text-gris">
            {r.rol_autor === "huesped"
              ? "Huésped sobre la casa"
              : "Anfitrión sobre el huésped"}{" "}
            · {r.nota_general}/5
            {r.oculta && (
              <strong className="text-[#a33]">
                {" "}
                · Oculta: {r.motivo_ocultacion}
              </strong>
            )}
          </p>
          <p className="whitespace-pre-line">{r.texto}</p>
          {r.nota_privada && (
            <p className="text-xs bg-ocre-claro text-ocre rounded-xl p-2">
              Nota privada: {r.nota_privada}
            </p>
          )}
          <ModerarResena resena={r.id} oculta={r.oculta} />
        </li>
      ))}
    </ul>
  );
}

type CasoFuerzaMayor = { intercambio_id: string; motivo: string; quien: string; creada_en: string; retirados: number; dias_antes: number };

async function FuerzaMayor() {
  const sb = await supabaseServidor();
  if (!sb) return null;
  const { data } = await sb.rpc("fuerza_mayor_pendiente");
  const casos = (data ?? []) as CasoFuerzaMayor[];
  if (!casos.length) return null;
  return (
    <section className="flex flex-col gap-3 mt-4">
      <h2 className="font-display text-2xl font-bold">Cancelaciones por fuerza mayor</h2>
      <p className="text-[13px] text-suave">
        Pide el justificante por correo, compruébalo y bórralo después de decidir. Si apruebas, se devuelven los puntos retirados y se quita la marca del perfil.
      </p>
      <ul className="flex flex-col gap-3">
        {casos.map((c) => (
          <li key={c.intercambio_id} className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-2 text-sm">
            <p>
              <span className="font-semibold">{c.quien}</span> canceló a {c.dias_antes} días de la llegada
              {c.retirados > 0 && <> · {c.retirados} pts retirados</>}
            </p>
            <p className="text-suave whitespace-pre-line">{c.motivo}</p>
            <ResolverFuerzaMayor intercambio={c.intercambio_id} />
          </li>
        ))}
      </ul>
    </section>
  );
}

"use client";

import { useState, useTransition } from "react";
import type { IntercambioChat } from "@/lib/data/repositorio";
import { pts } from "@/lib/format";
import { CUOTA_ANUAL_EUR, CUOTA_FUNDADOR_EUR, requiereCuota } from "@/lib/points/config";
import { responderPropuesta } from "../acciones";
import { Cancelar } from "./Cancelar";

const fecha = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

const ESTADOS: Record<IntercambioChat["estado"], string> = {
  propuesto: "Propuesta pendiente",
  aceptado: "Aceptada",
  confirmado: "Confirmado",
  en_curso: "En curso",
  completado: "Completado",
  cancelado: "Cancelada",
  caducado: "Caducada",
};

export function TarjetaIntercambio({
  intercambio: i,
  yo,
  nombres,
  conversacion,
  cuotaVigente,
  hoy,
}: {
  intercambio: IntercambioChat;
  yo: string;
  nombres: Record<string, string>;
  conversacion: string;
  cuotaVigente: boolean;
  hoy: string;
}) {
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState("");
  const mia = i.propuesto_por === yo;
  const activo = ["confirmado", "en_curso", "completado"].includes(i.estado);
  const soyHuesped = i.estancias.some((e) => e.huesped_id === yo);
  const avisoCuota =
    soyHuesped && requiereCuota({ rol: "huesped", modo: i.modo, cuotaVigente });

  const responder = (aceptar: boolean) =>
    iniciar(async () => {
      setError("");
      const r = await responderPropuesta(conversacion, i.id, aceptar);
      if (r && !r.ok) setError(r.mensaje);
    });

  return (
    <article
      className={`mx-3 mt-3 rounded-2xl border p-3.5 flex flex-col gap-2 text-sm ${
        activo ? "bg-pino-claro border-pino/30" : i.estado === "propuesto" ? "bg-white border-[#cbd0c8]" : "bg-white/60 border-linea text-gris"
      }`}
    >
      <header className="flex justify-between gap-2">
        <h2 className="font-semibold">{i.modo === "directo" ? "Intercambio directo" : "Estancia con puntos"}</h2>
        <span className="text-xs font-semibold">{ESTADOS[i.estado]}</span>
      </header>
      <ul className="flex flex-col gap-1">
        {i.estancias.map((e) => (
          <li key={e.id}>
            <span className="font-medium">{e.huesped_id === yo ? "Tú" : nombres[e.huesped_id] ?? "La otra persona"}</span> en {e.casa} ({e.municipio}): {fecha(e.llegada)} → {fecha(e.salida)}
            {e.puntos_huesped > 0 && (
              <span className="block text-xs text-gris">
                {e.huesped_id === yo ? "Pagas" : "Paga"} {pts(e.puntos_huesped)}
                {e.puntos_anfitrion !== e.puntos_huesped && ` · el anfitrión recibe ${pts(e.puntos_anfitrion)}`}
              </span>
            )}
          </li>
        ))}
        {i.estancias.every((e) => e.puntos_huesped === 0) && <li className="text-xs text-gris">Sin puntos de por medio.</li>}
      </ul>

      {i.estado === "propuesto" && (
        <>
          <p className="text-xs text-gris">
            {mia ? "Esperando respuesta." : "Si aceptas, queda confirmado."} Caduca el{" "}
            {new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Madrid" }).format(new Date(i.caduca_en))}.
          </p>
          <div className="flex gap-2">
            {mia ? (
              <button type="button" disabled={pendiente} onClick={() => responder(false)} className="flex-1 border border-[#cbd0c8] bg-white font-semibold rounded-xl min-h-11">
                Retirar propuesta
              </button>
            ) : (
              <>
                <button type="button" disabled={pendiente} onClick={() => responder(false)} className="flex-1 border border-[#cbd0c8] bg-white font-semibold rounded-xl min-h-11">
                  Rechazar
                </button>
                <button type="button" disabled={pendiente} onClick={() => responder(true)} className="flex-1 bg-pino text-white font-semibold rounded-xl min-h-11 disabled:opacity-50">
                  {pendiente ? "Confirmando…" : "Aceptar y confirmar"}
                </button>
              </>
            )}
          </div>
          {!mia && avisoCuota && (
            <p className="text-xs text-gris">
              Es tu primer viaje como huésped: activa la cuota anual ({CUOTA_FUNDADOR_EUR} € para fundadores, {CUOTA_ANUAL_EUR} € después). Los pagos aún no están activos, así que de momento no se cobra nada.
            </p>
          )}
        </>
      )}
      {activo && avisoCuota && (
        <p className="text-xs">
          Este viaje activa tu cuota anual ({CUOTA_FUNDADOR_EUR} € para fundadores, {CUOTA_ANUAL_EUR} € después). Los pagos aún no están activos: no se te ha cobrado nada.
        </p>
      )}
      {i.estado === "confirmado" && i.estancias.every((e) => e.llegada > hoy) && (
        <Cancelar intercambio={i} yo={yo} hoy={hoy} conversacion={conversacion} />
      )}
      {error && <p role="alert" className="text-[#9a2a12]">{error}</p>}
    </article>
  );
}

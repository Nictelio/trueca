import type { Metadata } from "next";
import Link from "next/link";
import { CUOTA_ANUAL_EUR, CUOTA_FUNDADOR_EUR } from "@/lib/points/config";
import { num } from "@/lib/format";
import { Suspense } from "react";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { usuarioActual } from "@/lib/supabase/server";
import { miPerfil, misCasas, misIntercambios, misMovimientos, miSaldo, resenasPendientes, resenasRecibidas } from "@/lib/data/repositorio";
import { MisIntercambios, Movimientos } from "./Panel";
import { aIso, sumarDias } from "@/lib/calendario";
import { ListaResenas } from "@/components/Resenas";
import { FormularioRespuesta } from "../resenas/Formularios";

const IDENTIDAD: Record<string, string> = { pendiente: "Sin verificar", verificada: "Verificada", rechazada: "No superada" };

const ESTADOS: Record<string, string> = {
  borrador: "Borrador",
  en_revision: "En revisión",
  publicada: "Publicada",
  pausada: "Pausada",
  rechazada: "Rechazada",
};

async function CuentaReal() {
  const usuario = await usuarioActual();
  if (!usuario) {
    return (
      <div className="px-5 pt-8 pb-8 flex flex-col gap-3">
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Tu cuenta</h1>
        <p className="text-sm text-suave">Entra para ver tus casas, tus mensajes y tu saldo de puntos.</p>
        <Link href="/entrar?siguiente=/perfil" className="self-start bg-pino text-white font-semibold rounded-xl px-5 min-h-12 grid place-items-center">
          Entrar o crear cuenta
        </Link>
      </div>
    );
  }
  const hoy = aIso(new Date());
  const [casas, perfil, pendientes, recibidas, saldo, movimientos, intercambios] = await Promise.all([
    misCasas(usuario.id),
    miPerfil(usuario.id),
    resenasPendientes(usuario.id, hoy, sumarDias(hoy, -14)),
    resenasRecibidas(usuario.id),
    miSaldo(),
    misMovimientos(),
    misIntercambios(),
  ]);
  // Puntos apartados en estancias propias como huésped que aún no se han pagado ni devuelto.
  const apartados = intercambios
    .filter((i) => i.estado === "confirmado" || i.estado === "en_curso")
    .flatMap((i) => i.estancias)
    .filter((e) => e.huesped_id === usuario.id)
    .reduce((s, e) => s + e.puntos_huesped, 0);
  const tieneBienvenida = movimientos.some((m) => m.concepto === "bienvenida");
  const identidad = perfil?.identidad_estado ?? "pendiente";
  return (
    <div className="px-5 pt-5 pb-8 flex flex-col gap-4">
      <div className="flex justify-between items-start gap-3">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Tu cuenta</h1>
          <p className="text-[13px] text-gris break-all">{usuario.email}</p>
          <Link href="/cuenta/contrasena" className="text-xs font-semibold text-pino min-h-8 inline-flex items-center">Cambiar contraseña</Link>
        </div>
        <form action="/auth/salir" method="post">
          <button type="submit" className="border border-[#cbd0c8] bg-white rounded-xl px-3 min-h-10 text-sm font-semibold">Salir</button>
        </form>
      </div>
      <section className="bg-pino-oscuro text-white rounded-2xl p-4 flex flex-col gap-1">
        <h2 className="text-[13px] text-[#ddebe3] font-normal">Saldo de puntos</h2>
        <p className="font-display font-bold text-[34px]">{num(saldo)} pts</p>
        {apartados > 0 && <p className="text-xs text-[#ddebe3]">Además tienes {num(apartados)} pts apartados para tus próximas estancias.</p>}
        {!tieneBienvenida && (
          <p className="text-xs text-[#ddebe3]">Recibirás 150 puntos de bienvenida cuando verifiquemos tu identidad y aprobemos tu primera casa.</p>
        )}
      </section>
      <section className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-2.5">
        <div className="flex justify-between items-center">
          <h2 className="font-semibold">Mis casas</h2>
          <Link href="/publicar" className="text-pino font-semibold text-sm min-h-10 inline-flex items-center">Publicar otra</Link>
        </div>
        {casas.length === 0 ? (
          <p className="text-sm text-suave">Aún no has publicado ninguna casa.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {casas.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-x-3 gap-y-1 text-sm">
                <span>{c.titulo}<span className="block text-xs text-gris">{c.municipio}, {c.provincia}</span></span>
                <span className="flex flex-col items-end gap-1">
                  <span className="text-xs font-semibold text-ocre whitespace-nowrap">{ESTADOS[c.estado] ?? c.estado}</span>
                  <Link href={`/perfil/casas/${c.id}/editar`} className="text-xs font-semibold text-pino min-h-8 inline-flex items-center">
                    Editar
                  </Link>
                  <Link href={`/perfil/casas/${c.id}/fotos`} className="text-xs font-semibold text-pino min-h-8 inline-flex items-center">
                    Fotos
                  </Link>
                  <Link href={`/perfil/casas/${c.id}/calendario`} className="text-xs font-semibold text-pino min-h-8 inline-flex items-center">
                    Calendario
                  </Link>
                  <Link href={`/perfil/casas/${c.id}/direccion`} className="text-xs font-semibold text-pino min-h-8 inline-flex items-center">
                    Dirección
                  </Link>
                </span>
                {c.estado === "rechazada" && c.motivo_rechazo && (
                  <span className="basis-full text-xs text-suave">Motivo: {c.motivo_rechazo}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <MisIntercambios intercambios={intercambios} yo={usuario.id} />
      <Movimientos movimientos={movimientos} />
      {pendientes.length > 0 && (
        <section className="bg-ocre-claro border border-[#f0d9c2] rounded-3xl p-4 flex flex-col gap-2">
          <h2 className="font-semibold">Reseñas pendientes</h2>
          <ul className="flex flex-col gap-1.5">
            {pendientes.map((e) => (
              <li key={e.id}>
                <Link href={`/resenas/${e.id}`} className="text-sm font-semibold text-ocre min-h-10 inline-flex items-center">
                  {e.rol === "huesped" ? `Valora tu estancia en ${e.titulo}` : `Valora a tus huéspedes en ${e.titulo}`} →
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-3">
        <h2 className="font-semibold">Reseñas sobre ti</h2>
        <ListaResenas resenas={recibidas} vacio="Todavía no tienes reseñas. Llegarán después de tus primeros intercambios." />
        {recibidas.filter((r) => !r.respuesta).map((r) => (
          <FormularioRespuesta key={r.id} resena={r.id} />
        ))}
      </section>
      <section className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-1.5">
        <h2 className="font-semibold">Verificación</h2>
        <div className="flex justify-between text-sm">
          <span>Identidad</span>
          <span className={identidad === "verificada" ? "text-pino-oscuro font-semibold" : "text-ocre font-semibold"}>
            {IDENTIDAD[identidad] ?? identidad}
          </span>
        </div>
        {identidad !== "verificada" && (
          <form action="/verificar/iniciar" method="post" className="flex flex-col gap-1.5">
            <p className="text-[13px] text-suave">
              Necesitas verificar tu identidad para publicar tu casa y recibir los 150 puntos de bienvenida. Tarda unos 2 minutos: foto de tu DNI y un selfie.
            </p>
            <button type="submit" className="self-start bg-pino text-white font-semibold rounded-xl px-4 min-h-11">
              {identidad === "rechazada" ? "Intentarlo de nuevo" : "Verificar mi identidad"}
            </button>
            <p className="text-xs text-gris">¿Prefieres no usar biometría? Te verificamos por videollamada.</p>
          </form>
        )}
      </section>
      {perfil?.es_revisor && (
        <Link href="/revision" className="self-start text-pino font-semibold text-sm min-h-10 inline-flex items-center">
          Ir al panel de revisión
        </Link>
      )}
    </div>
  );
}

export const metadata: Metadata = { title: "Mi perfil" };

// Datos de ejemplo hasta conectar autenticación y base de datos.
const MOVIMIENTOS = [
  { concepto: "Hospedaste a una familia de Valencia (4 noches, temporada baja)", fecha: "12 nov 2026", puntos: 400 },
  { concepto: "Bienvenida por verificar tu identidad y tu vivienda", fecha: "3 nov 2026", puntos: 150 },
  { concepto: "Estancia en Sober, Lugo (2 noches)", fecha: "18 oct 2026", puntos: -170 },
  { concepto: "Hospedaste a una pareja de Madrid (6 noches)", fecha: "2 sep 2026", puntos: 690 },
];

export default function Perfil() {
  if (supabaseConfigurado) {
    return (
      <Suspense fallback={<p className="px-5 pt-6 text-sm text-gris">Cargando tu cuenta…</p>}>
        <CuentaReal />
      </Suspense>
    );
  }
  return <PerfilEjemplo />;
}

function PerfilEjemplo() {
  const saldo = MOVIMIENTOS.reduce((s, m) => s + m.puntos, 0);
  return (
    <div className="px-5 pt-5 pb-8 flex flex-col gap-4">
      <div className="flex gap-3.5 items-center">
        <span className="size-15 rounded-full bg-[#d8e2ec] grid place-items-center font-bold text-xl text-[#2a3b4d]" aria-hidden="true">L</span>
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Lucía R.</h1>
          <p className="text-[13px] text-gris">Cortijo en la Sierra de Cazorla, Jaén</p>
        </div>
      </div>

      <section className="bg-pino-oscuro text-white rounded-2xl p-4 flex flex-col gap-1">
        <h2 className="text-[13px] text-[#ddebe3] font-normal">Saldo de puntos</h2>
        <p className="font-display font-bold text-[34px]">{num(saldo)} pts</p>
        <Link href="/como-funcionan-los-puntos" className="self-start mt-1.5 bg-white text-pino-oscuro font-semibold text-[13px] rounded-xl px-3.5 min-h-10 grid place-items-center">
          Cómo funcionan los puntos
        </Link>
      </section>

      <section className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-2.5">
        <h2 className="font-semibold">Verificación</h2>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between"><dt>Identidad</dt><dd className="text-pino-oscuro font-semibold">Verificada</dd></div>
          <div className="flex justify-between"><dt>Teléfono y correo</dt><dd className="text-pino-oscuro font-semibold">Verificados</dd></div>
          <div className="flex justify-between"><dt>Titularidad de la vivienda</dt><dd className="text-ocre font-semibold">En revisión</dd></div>
        </dl>
      </section>

      <section className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-2.5">
        <h2 className="font-semibold">Movimientos de puntos</h2>
        <ul className="flex flex-col gap-2.5">
          {MOVIMIENTOS.map((m) => (
            <li key={m.concepto} className="flex justify-between gap-3 text-[13px]">
              <span>{m.concepto}<span className="block text-xs text-gris">{m.fecha}</span></span>
              <span className={`font-bold whitespace-nowrap ${m.puntos > 0 ? "text-pino-oscuro" : "text-ocre"}`}>
                {m.puntos > 0 ? "+" : "−"}{num(Math.abs(m.puntos))}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-1.5">
        <h2 className="font-semibold">Cuota anual</h2>
        <p className="text-[13px] leading-relaxed text-[#33403a]">
          Aún no pagas nada. La cuota de {CUOTA_ANUAL_EUR} € al año ({CUOTA_FUNDADOR_EUR} € con precio de fundador para las 200
          primeras casas) se cobra cuando confirmas tu primer viaje como huésped, o al confirmar un intercambio recíproco o directo. Hospedar no genera ningún cobro. Puedes pagar con tarjeta, Apple Pay, Google Pay
          o PayPal, y recibes la factura por correo. Si en 12 meses no repites, el año siguiente es gratis.
        </p>
      </section>
    </div>
  );
}

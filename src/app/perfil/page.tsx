import type { Metadata } from "next";
import Link from "next/link";
import { CUOTA_ANUAL_EUR, CUOTA_FUNDADOR_EUR } from "@/lib/points/config";
import { num } from "@/lib/format";

export const metadata: Metadata = { title: "Mi perfil" };

// Datos de ejemplo hasta conectar autenticación y base de datos.
const MOVIMIENTOS = [
  { concepto: "Hospedaste a una familia de Valencia (4 noches, temporada baja)", fecha: "12 nov 2026", puntos: 400 },
  { concepto: "Bienvenida por verificar tu identidad y tu vivienda", fecha: "3 nov 2026", puntos: 150 },
  { concepto: "Estancia en Sober, Lugo (2 noches)", fecha: "18 oct 2026", puntos: -170 },
  { concepto: "Hospedaste a una pareja de Madrid (6 noches)", fecha: "2 sep 2026", puntos: 690 },
];

export default function Perfil() {
  const saldo = MOVIMIENTOS.reduce((s, m) => s + m.puntos, 0);
  return (
    <div className="px-5 pt-5 pb-8 flex flex-col gap-4">
      <div className="flex gap-3.5 items-center">
        <span className="size-15 rounded-full bg-[#d8e2ec] grid place-items-center font-bold text-xl text-[#2a3b4d]" aria-hidden="true">L</span>
        <div>
          <h1 className="font-display text-[22px] font-bold">Lucía R.</h1>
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

      <section className="bg-white border border-linea rounded-2xl p-4 flex flex-col gap-2.5">
        <h2 className="font-semibold">Verificación</h2>
        <dl className="flex flex-col gap-2 text-sm">
          <div className="flex justify-between"><dt>Identidad</dt><dd className="text-pino-oscuro font-semibold">Verificada</dd></div>
          <div className="flex justify-between"><dt>Teléfono y correo</dt><dd className="text-pino-oscuro font-semibold">Verificados</dd></div>
          <div className="flex justify-between"><dt>Titularidad de la vivienda</dt><dd className="text-ocre font-semibold">En revisión</dd></div>
        </dl>
      </section>

      <section className="bg-white border border-linea rounded-2xl p-4 flex flex-col gap-2.5">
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

      <section className="bg-white border border-linea rounded-2xl p-4 flex flex-col gap-1.5">
        <h2 className="font-semibold">Cuota anual</h2>
        <p className="text-[13px] leading-relaxed text-[#33403a]">
          Aún no pagas nada. La cuota de {CUOTA_ANUAL_EUR} € al año ({CUOTA_FUNDADOR_EUR} € con precio de fundador para las 200
          primeras casas) se activa cuando cierras tu primer intercambio. Puedes pagar con tarjeta, Apple Pay, Google Pay
          o PayPal, y recibes la factura por correo. Si en 12 meses no repites, el año siguiente es gratis.
        </p>
      </section>
    </div>
  );
}

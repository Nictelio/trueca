import type { Metadata } from "next";
import {
  BONUS_POCA_OFERTA, BONUS_TEMPORADA_BAJA, EXTRAS, HORAS_PAGO_ANFITRION, MAX_REFERIDOS_ANUALES,
  MESES_CADUCIDAD, PUNTOS_BIENVENIDA, PUNTOS_REFERIDO, TEMPORADAS, TIPOS, UMBRAL_POCA_OFERTA, ZONAS,
} from "@/lib/points/config";
import { factor, pct } from "@/lib/format";

export const metadata: Metadata = {
  title: "Cómo funcionan los puntos",
  description: "La fórmula transparente con la que se calcula el valor de cada noche en Trueca, los bonus y las reglas de cancelación.",
};

function Tabla({ titulo, filas }: { titulo: string; filas: [string, string][] }) {
  return (
    <table className="w-full text-[13px]">
      <caption className="text-left font-semibold text-sm pb-1.5">{titulo}</caption>
      <tbody>
        {filas.map(([k, v]) => (
          <tr key={k} className="border-b border-linea last:border-0">
            <th scope="row" className="text-left font-normal py-1.5 pr-3">{k}</th>
            <td className="text-right py-1.5 whitespace-nowrap">{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const Tarjeta = ({ children }: { children: React.ReactNode }) => (
  <section className="bg-white border border-linea rounded-3xl shadow-sm p-4 flex flex-col gap-2.5">{children}</section>
);

export default function ComoFuncionanLosPuntos() {
  return (
    <div className="px-5 pt-6 pb-8 flex flex-col gap-4">
      <header>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight leading-tight mb-1.5">Cómo funcionan los puntos</h1>
        <p className="text-sm leading-relaxed text-suave">
          Ganas puntos cuando alguien se aloja en tu casa y los gastas cuando tú viajas. No se compran, no se venden y
          no se cambian por dinero: solo se consiguen hospedando.
        </p>
      </header>

      <Tarjeta>
        <h2 className="font-semibold">1. Lo que vale una noche</h2>
        <p className="font-display font-semibold text-pino-oscuro bg-pino-claro rounded-xl px-3 py-2.5">
          Base × Tipo × Extras × Zona × Temporada × Valoraciones
        </p>
        <p className="text-[13px] text-suave">
          La base es 15 + 10 puntos por plaza para dormir (máximo 10 plazas). El resultado se redondea a múltiplos de 5.
          El anfitrión no fija el precio: solo puede bajarlo hasta un 20 %.
        </p>
        <Tabla titulo="Tipo de vivienda" filas={Object.values(TIPOS).map((t) => [t.nombre, factor(t.factor)])} />
        <Tabla titulo="Extras" filas={Object.values(EXTRAS).map((e) => [e.nombre, `+${pct(e.suma)}`])} />
        <Tabla titulo="Zona" filas={Object.values(ZONAS).map((z) => [z.nombre, factor(z.factor)])} />
        <Tabla titulo="Temporada" filas={Object.values(TEMPORADAS).map((t) => [`${t.nombre} (${t.detalle})`, factor(t.factor)])} />
        <Tabla titulo="Valoraciones" filas={[["Sin valoraciones aún", "×1"], ["4,8 o más", "×1,1"], ["Entre 4,0 y 4,7", "×1"], ["Menos de 4,0", "×0,9"]]} />
      </Tarjeta>

      <Tarjeta>
        <h2 className="font-semibold">2. Lo que gana el anfitrión</h2>
        <p className="text-[13px] leading-relaxed text-[#33403a]">
          Recibe lo que paga el huésped y, además, un bonus que pone la plataforma para que haya casas todo el año y en
          todas partes. El huésped nunca paga de más por ese bonus.
        </p>
        <p className="flex justify-between text-[13px] text-[#6e300a] bg-[#fff6ee] rounded-lg px-3 py-2">
          <span>Si hospedas en temporada baja</span><strong>+{pct(BONUS_TEMPORADA_BAJA)}</strong>
        </p>
        <p className="flex justify-between gap-3 text-[13px] text-[#6e300a] bg-[#fff6ee] rounded-lg px-3 py-2">
          <span>Si tu casa está en una zona con poca oferta (menos de {UMBRAL_POCA_OFERTA} casas en 30 km)</span>
          <strong>+{pct(BONUS_POCA_OFERTA)}</strong>
        </p>
      </Tarjeta>

      <Tarjeta>
        <h2 className="font-semibold">Un ejemplo</h2>
        <p className="text-[13px] leading-relaxed text-[#33403a]">
          Casa de pueblo de 6 plazas con jardín, en una zona poco conocida, sin valoraciones, en noviembre:
          75 × 1,05 × 1,05 × 0,8 × 0,8 × 1 = 52,9, que se redondea a 55 puntos por noche. Por 7 noches el huésped paga
          385 puntos y el anfitrión recibe 560, porque suma el bonus de temporada baja y el de poca oferta.
        </p>
      </Tarjeta>

      <Tarjeta>
        <h2 className="font-semibold">Intercambio directo entre dos socios</h2>
        <p className="text-[13px] leading-relaxed text-[#33403a]">
          Si os ponéis de acuerdo por chat, por defecto no se mueven puntos. Si los dos marcáis compensar, quien
          recibe las noches de más valor paga la diferencia calculada con la fórmula. No se puede poner otra cifra y
          en estos acuerdos no hay bonus.
        </p>
      </Tarjeta>

      <Tarjeta>
        <h2 className="font-semibold">Reglas básicas</h2>
        <ul className="list-disc pl-5 text-[13px] leading-relaxed text-[#33403a] flex flex-col gap-1">
          <li>{PUNTOS_BIENVENIDA} puntos de bienvenida al verificar tu identidad y tu vivienda.</li>
          <li>{PUNTOS_REFERIDO} puntos por invitar a alguien que cierre su primer intercambio, hasta {MAX_REFERIDOS_ANUALES} al año.</li>
          <li>Los puntos del huésped se bloquean al confirmar y llegan al anfitrión {HORAS_PAGO_ANFITRION} horas después de la llegada.</li>
          <li>Caducan tras {MESES_CADUCIDAD} meses sin actividad. Te avisamos 60 y 15 días antes.</li>
          <li>Solo puedes pasar puntos a tu pareja o a familiares de primer grado verificados.</li>
        </ul>
      </Tarjeta>

      <Tarjeta>
        <h2 className="font-semibold">Si hay que cancelar</h2>
        <ul className="list-disc pl-5 text-[13px] leading-relaxed text-[#33403a] flex flex-col gap-1">
          <li>Cancelas tú con más de 30 días: recuperas todos tus puntos.</li>
          <li>Entre 30 y 8 días: recuperas la mitad. La otra mitad se retira de circulación, no va al anfitrión.</li>
          <li>Con 7 días o menos, o si no te presentas: no se devuelven y consta en tu perfil.</li>
          <li>Si cancela el anfitrión: recuperas todo y un 20 % extra. Con 30 días o menos, consta en su perfil y su casa baja en las búsquedas 3 meses.</li>
          <li>Fuerza mayor justificada (enfermedad grave, fallecimiento de un familiar, vivienda inutilizable o restricción oficial): devolución íntegra y sin marca. El justificante se revisa y se borra.</li>
          <li>En recíprocos y cadenas, si alguien cancela, los demás pueden cancelar sin consecuencias.</li>
        </ul>
      </Tarjeta>
    </div>
  );
}

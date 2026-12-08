import Link from "next/link";
import { CASAS } from "@/lib/data/casas";
import { TarjetaCasa } from "@/components/TarjetaCasa";
import { Paisaje } from "@/components/Paisaje";
import { IconoCadena, IconoPuntos, IconoReciproco } from "@/components/Iconos";
import { CUOTA_ANUAL_EUR, CUOTA_FUNDADOR_EUR, CASAS_FUNDADORAS, PUNTOS_BIENVENIDA } from "@/lib/points/config";

const MODOS = [
  {
    Icono: IconoReciproco,
    titulo: "Recíproco",
    texto: "Tú vas a su casa y esa familia viene a la tuya. En las mismas fechas o en otras: lo acordáis entre vosotros.",
  },
  {
    Icono: IconoPuntos,
    titulo: "Con puntos",
    texto: "Hospedas y ganas puntos. Viajas y los gastas. Sin coincidir en fechas ni en destino. Los puntos nunca se compran.",
  },
  {
    Icono: IconoCadena,
    titulo: "En cadena",
    texto: "Nosotros cerramos el círculo: tú vas a Asturias, Asturias viaja a Cádiz y Cádiz viene a tu casa.",
  },
];

const PASOS = [
  { n: "1", titulo: "Publica tu casa gratis", texto: "Fotos, plazas y cuándo está libre. Verificamos tu identidad y que la vivienda es tuya." },
  { n: "2", titulo: "Encuentra tu destino", texto: "Pueblos, sierra o costa fuera de temporada. Ves los puntos por noche antes de pedir nada." },
  { n: "3", titulo: "Intercambia y viaja", texto: "Habláis por mensajes, confirmáis fechas y a disfrutar. Sin pagar alquiler." },
];

const VENTAJAS = [
  { titulo: "Solo particulares verificados", texto: "Identidad y titularidad comprobadas antes de publicar." },
  { titulo: "Sin pagar alquiler", texto: "Intercambias casa por casa o usas puntos. Nunca dinero entre socios." },
  { titulo: "Pensado para España", texto: "Segundas residencias de pueblo, interior y costa." },
  { titulo: "Puntos transparentes", texto: "Fórmula pública: plazas, zona y temporada. Sin sorpresas." },
];

const COMPARATIVA: { aspecto: string; nosotros: string; otras: string }[] = [
  { aspecto: "Cuota anual", nosotros: `${CUOTA_ANUAL_EUR} € (${CUOTA_FUNDADOR_EUR} € fundadores)`, otras: "Entre 110 € y 200 € aprox." },
  { aspecto: "Cuándo pagas", nosotros: "Al confirmar tu primer viaje", otras: "Normalmente al darte de alta" },
  { aspecto: "Hospedar", nosotros: "Siempre gratis", otras: "Incluido en la cuota" },
  { aspecto: "Intercambio en cadena automático", nosotros: "Sí", otras: "Poco habitual" },
  { aspecto: "Cálculo de puntos público", nosotros: "Sí, fórmula abierta", otras: "No siempre" },
];

const PREGUNTAS = [
  {
    p: "¿Es legal intercambiar mi casa?",
    r: "Sí. Un intercambio sin dinero de por medio no es un alquiler turístico. Por eso los puntos no se pueden comprar ni cambiar por euros.",
  },
  {
    p: "¿Qué pasa si cancelan?",
    r: "Si cancela el anfitrión, te devolvemos todos los puntos y un 20 % extra, y queda reflejado en su perfil. Si cancelas tú con más de 30 días, recuperas el 100 %.",
  },
  {
    p: "¿Cuánto cuesta?",
    r: `Registrarte, publicar y hablar con otros socios es gratis. La cuota de ${CUOTA_ANUAL_EUR} € al año se paga solo cuando confirmas tu primer viaje como huésped. Las primeras ${CASAS_FUNDADORAS} casas pagan ${CUOTA_FUNDADOR_EUR} €.`,
  },
  {
    p: "¿Cómo sé con quién intercambio?",
    r: "Todos los socios verifican su identidad y la titularidad de la vivienda. Además verás sus valoraciones de intercambios anteriores.",
  },
  {
    p: "¿Puedo pagar con tarjeta o PayPal?",
    r: "Sí: tarjeta, Apple Pay, Google Pay y PayPal. Recibirás tu factura por correo.",
  },
];

export default function Inicio() {
  const destacadas = CASAS.slice(0, 6);
  return (
    <div className="flex flex-col">
      {/* Portada */}
      <section className="relative overflow-hidden bg-[#fbf3e6]">
        <div className="max-w-6xl mx-auto px-5 pt-10 pb-14 md:pt-20 md:pb-24 grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
          <div className="flex flex-col gap-5 relative z-10 min-w-0">
            <p className="self-start bg-white text-ocre text-xs font-semibold rounded-full px-3 py-1.5 border border-[#f0d9c2]">
              Precio de fundador: {CUOTA_FUNDADOR_EUR} €/año para las primeras {CASAS_FUNDADORAS} casas
            </p>
            <h1 className="font-display text-[38px] md:text-[58px] leading-[1.05] font-bold tracking-tight">
              Tu segunda casa, vacía la mitad del año. <span className="text-pino">Intercámbiala.</span>
            </h1>
            <p className="text-[17px] md:text-lg leading-relaxed text-suave max-w-xl">
              Viaja por España alojándote en casas de otros propietarios como tú. Sin pagar alquiler: casa por casa,
              con puntos o en cadena.
            </p>
            <form action="/buscar" className="bg-white rounded-2xl shadow-xl shadow-[#c9a77a]/20 border border-[#efe2cf] p-2 flex gap-2 max-w-xl">
              <label htmlFor="destino" className="sr-only">Destino o pueblo</label>
              <input
                id="destino"
                name="q"
                placeholder="¿A dónde te apetece ir?"
                className="flex-1 min-w-0 px-3 min-h-12 rounded-xl text-[15px] outline-none focus-visible:outline-2"
              />
              <button type="submit" className="bg-pino hover:bg-pino-oscuro text-white font-semibold rounded-xl px-5 min-h-12">
                Buscar
              </button>
            </form>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-suave">
              <span>✓ Publicar es gratis</span>
              <span>✓ Socios verificados</span>
              <span>✓ {PUNTOS_BIENVENIDA} puntos de bienvenida</span>
            </div>
          </div>

          <div className="relative h-[320px] md:h-[480px]">
            <div className="absolute inset-y-0 right-0 w-[78%] rounded-[28px] overflow-hidden shadow-2xl rotate-2">
              <Paisaje region="interior" className="size-full" titulo="Pueblo de interior con casas de tejado rojo" />
            </div>
            <div className="absolute left-0 bottom-4 w-[52%] h-[46%] rounded-3xl overflow-hidden shadow-2xl -rotate-3 border-4 border-white">
              <Paisaje region="costa" className="size-full" titulo="Casas blancas junto al mar" />
            </div>
            <div className="absolute left-[6%] top-6 bg-white rounded-2xl shadow-lg px-4 py-3 text-sm max-w-[210px]">
              <p className="font-semibold">Molina de Aragón ⇄ Níjar</p>
              <p className="text-gris text-xs">Intercambio recíproco · 5 noches</p>
            </div>
            <div className="absolute right-3 bottom-[52%] md:bottom-auto md:top-[60%] bg-pino text-white rounded-2xl shadow-lg px-4 py-3 text-sm">
              <p className="font-semibold">+25 % de puntos</p>
              <p className="text-xs text-[#d7e9df]">por hospedar en temporada baja</p>
            </div>
          </div>
        </div>
      </section>

      {/* Ventajas */}
      <section aria-label="Ventajas" className="border-y border-linea bg-white">
        <ul className="max-w-6xl mx-auto px-5 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          {VENTAJAS.map((v) => (
            <li key={v.titulo}>
              <h2 className="font-semibold text-[15px]">{v.titulo}</h2>
              <p className="text-[13px] text-suave mt-1">{v.texto}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="max-w-6xl mx-auto px-5 py-16 md:py-24 scroll-mt-20">
        <p className="text-pino font-semibold text-sm uppercase tracking-wider">Cómo funciona</p>
        <h2 className="font-display text-3xl md:text-[42px] font-bold tracking-tight mt-2 max-w-2xl">
          Tres pasos y tu casa empieza a abrirte puertas
        </h2>
        <ol className="grid md:grid-cols-3 gap-6 mt-10">
          {PASOS.map((p) => (
            <li key={p.n} className="bg-white border border-linea rounded-3xl p-6 flex flex-col gap-3">
              <span className="size-11 rounded-full bg-pino-claro text-pino-oscuro font-display font-bold text-lg grid place-items-center">
                {p.n}
              </span>
              <h3 className="font-display font-semibold text-xl">{p.titulo}</h3>
              <p className="text-[15px] text-suave leading-relaxed">{p.texto}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Modos */}
      <section className="bg-pino-oscuro text-white">
        <div className="max-w-6xl mx-auto px-5 py-16 md:py-24">
          <p className="text-[#a9d1bb] font-semibold text-sm uppercase tracking-wider">Tú eliges</p>
          <h2 className="font-display text-3xl md:text-[42px] font-bold tracking-tight mt-2">Tres formas de intercambiar</h2>
          <div className="grid md:grid-cols-3 gap-6 mt-10">
            {MODOS.map(({ Icono, titulo, texto }) => (
              <div key={titulo} className="bg-white/5 border border-white/10 rounded-3xl p-6 flex flex-col gap-3">
                <span className="size-12 rounded-2xl bg-white text-pino-oscuro grid place-items-center"><Icono /></span>
                <h3 className="font-display font-semibold text-xl">{titulo}</h3>
                <p className="text-[15px] text-[#cfe0d6] leading-relaxed">{texto}</p>
              </div>
            ))}
          </div>
          <Link href="/como-funcionan-los-puntos" className="inline-flex mt-8 bg-white text-pino-oscuro font-semibold rounded-full px-5 min-h-12 items-center">
            Ver cómo se calculan los puntos
          </Link>
        </div>
      </section>

      {/* Casas */}
      <section className="max-w-6xl mx-auto px-5 py-16 md:py-24 w-full">
        <div className="flex flex-wrap justify-between items-end gap-4">
          <div>
            <p className="text-pino font-semibold text-sm uppercase tracking-wider">Inspiración</p>
            <h2 className="font-display text-3xl md:text-[42px] font-bold tracking-tight mt-2">Casas que te esperan</h2>
            <p className="text-sm text-gris mt-1">Ejemplos de cómo se verán las casas mientras llegan las primeras.</p>
          </div>
          <Link href="/buscar" className="text-pino font-semibold min-h-11 inline-flex items-center">Ver todas las casas →</Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
          {destacadas.map((c) => <TarjetaCasa key={c.id} casa={c} />)}
        </div>
      </section>

      {/* Comparativa */}
      <section className="bg-white border-y border-linea">
        <div className="max-w-4xl mx-auto px-5 py-16 md:py-24">
          <p className="text-pino font-semibold text-sm uppercase tracking-wider text-center">Por qué Trueca</p>
          <h2 className="font-display text-3xl md:text-[42px] font-bold tracking-tight mt-2 text-center">Más claro y más barato</h2>
          <div className="mt-10 overflow-x-auto rounded-3xl border border-linea">
            <table className="w-full text-left text-[15px]">
              <thead>
                <tr className="bg-fondo">
                  <th scope="col" className="p-4 font-semibold"><span className="sr-only">Aspecto</span></th>
                  <th scope="col" className="p-4 font-display font-bold text-pino-oscuro bg-pino-claro">Trueca</th>
                  <th scope="col" className="p-4 font-semibold text-suave">Otras plataformas de intercambio</th>
                </tr>
              </thead>
              <tbody>
                {COMPARATIVA.map((f) => (
                  <tr key={f.aspecto} className="border-t border-linea">
                    <th scope="row" className="p-4 font-medium">{f.aspecto}</th>
                    <td className="p-4 font-semibold text-pino-oscuro bg-pino-claro/50">{f.nosotros}</td>
                    <td className="p-4 text-suave">{f.otras}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gris mt-3">Precios públicos de plataformas internacionales de intercambio de casas consultados en diciembre de 2026.</p>
        </div>
      </section>

      {/* Precio */}
      <section id="precio" className="max-w-6xl mx-auto px-5 py-16 md:py-24 scroll-mt-20 w-full">
        <div className="grid md:grid-cols-2 gap-10 items-center">
          <div>
            <p className="text-pino font-semibold text-sm uppercase tracking-wider">Precio</p>
            <h2 className="font-display text-3xl md:text-[42px] font-bold tracking-tight mt-2">Pagas solo cuando viajas</h2>
            <p className="text-[17px] text-suave mt-4 leading-relaxed">
              Registrarte, publicar tu casa y hablar con otros socios no cuesta nada. Hospedar tampoco. La cuota anual
              se paga cuando confirmas tu primer viaje como huésped.
            </p>
            <p className="text-sm text-gris mt-3">Tarjeta, Apple Pay, Google Pay o PayPal. Sin recargos.</p>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-3xl border-2 border-ocre bg-ocre-claro p-6 flex flex-col gap-2">
              <p className="text-ocre font-semibold text-sm">Precio de fundador</p>
              <p className="font-display font-bold text-5xl">{CUOTA_FUNDADOR_EUR} €</p>
              <p className="text-sm text-suave">al año, para las primeras {CASAS_FUNDADORAS} casas</p>
              <Link href="/publicar" className="mt-3 bg-ocre text-white font-semibold rounded-full min-h-12 grid place-items-center">
                Quiero ser fundador
              </Link>
            </div>
            <div className="rounded-3xl border border-linea bg-white p-6 flex flex-col gap-2">
              <p className="text-gris font-semibold text-sm">Cuota anual</p>
              <p className="font-display font-bold text-5xl">{CUOTA_ANUAL_EUR} €</p>
              <p className="text-sm text-suave">al año, todos los intercambios que quieras</p>
              <Link href="/buscar" className="mt-3 border border-pino text-pino font-semibold rounded-full min-h-12 grid place-items-center">
                Ver casas
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Preguntas */}
      <section id="preguntas" className="bg-white border-y border-linea scroll-mt-20">
        <div className="max-w-3xl mx-auto px-5 py-16 md:py-24">
          <h2 className="font-display text-3xl md:text-[42px] font-bold tracking-tight text-center">Preguntas frecuentes</h2>
          <div className="mt-8 flex flex-col divide-y divide-linea">
            {PREGUNTAS.map((q) => (
              <details key={q.p} className="group py-4">
                <summary className="cursor-pointer list-none flex justify-between gap-4 font-semibold text-[17px] min-h-11 items-center">
                  {q.p}
                  <span className="text-pino text-2xl leading-none transition-transform group-open:rotate-45" aria-hidden="true">+</span>
                </summary>
                <p className="text-[15px] text-suave leading-relaxed mt-2">{q.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Llamada final */}
      <section className="max-w-6xl mx-auto px-5 py-16 md:py-20 w-full">
        <div className="relative overflow-hidden rounded-[32px] bg-pino text-white">
          <Paisaje region="montana" className="absolute inset-0 size-full opacity-25" />
          <div className="relative px-6 py-12 md:px-14 md:py-16 flex flex-col gap-4 max-w-2xl">
            <h2 className="font-display text-3xl md:text-[42px] font-bold tracking-tight">Tu casa puede ser tu próximo viaje</h2>
            <p className="text-[17px] text-[#e3f0e8]">
              Publícala gratis hoy y recibe {PUNTOS_BIENVENIDA} puntos de bienvenida al verificarte.
            </p>
            <div className="flex flex-wrap gap-3 mt-2">
              <Link href="/publicar" className="bg-white text-pino-oscuro font-semibold rounded-full px-6 min-h-12 inline-flex items-center">
                Publicar mi casa gratis
              </Link>
              <Link href="/buscar" className="border border-white/60 text-white font-semibold rounded-full px-6 min-h-12 inline-flex items-center">
                Explorar casas
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseNavegador } from "@/lib/supabase/cliente";
import { EXTRAS, TIPOS, ZONAS, type Extra, type Tipo, type Zona } from "@/lib/points/config";
import { valorNoche } from "@/lib/points/formula";
import { MODOS, REGIONES, type Modo, type Region } from "@/lib/data/casas";
import { pts } from "@/lib/format";

const campo = "border border-[#cbd0c8] rounded-xl px-3.5 min-h-12 text-[15px] font-normal bg-white";

export function FormularioPublicar() {
  const [titulo, setTitulo] = useState("");
  const [municipio, setMunicipio] = useState("");
  const [provincia, setProvincia] = useState("");
  const [region, setRegion] = useState<Region>("interior");
  const [descripcion, setDescripcion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [deEjemplo, setDeEjemplo] = useState(false);
  const router = useRouter();
  const [plazas, setPlazas] = useState(4);
  const [tipo, setTipo] = useState<Tipo>("pueblo");
  const [zona, setZona] = useState<Zona>("media");
  const [extras, setExtras] = useState<Extra[]>(["jardin"]);
  const [modos, setModos] = useState<Modo[]>(["reciproco", "puntos", "cadena"]);
  const [enviado, setEnviado] = useState(false);

  const casa = { plazas, tipo, extras, zona, pocaOferta: false, valoracionMedia: null };
  const media = valorNoche(casa, "media").huespedNoche;
  const baja = valorNoche(casa, "baja");

  const alternar = <T,>(lista: T[], v: T) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);

  if (enviado) {
    return (
      <div className="px-5 pt-10 pb-8 flex flex-col gap-3.5">
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">¡Recibida! Tu casa está en revisión</h1>
        <p className="text-sm leading-relaxed text-suave">
          «{titulo.trim() || "Tu casa"}» aparecerá en la búsqueda cuando comprobemos tu identidad y la titularidad de la
          vivienda. Mientras tanto ya puedes escribir a otros propietarios.
        </p>
        {deEjemplo && <p className="text-xs text-gris">Versión de pruebas: todavía no se guarda nada.</p>}
        <button type="button" onClick={() => setEnviado(false)} className="self-start border border-pino text-pino font-semibold rounded-xl px-4 min-h-11">
          Publicar otra casa
        </button>
      </div>
    );
  }

  return (
    <form
      className="px-5 pt-5 pb-8 flex flex-col gap-4 md:bg-white/95 md:rounded-3xl md:shadow-xl md:shadow-[#c9a77a]/15 md:border md:border-linea md:p-10 md:mx-5 md:mb-10"
      onSubmit={async (e) => {
        e.preventDefault();
        setError("");
        const sb = supabaseNavegador();
        if (!sb) {
          setDeEjemplo(true);
          setEnviado(true);
          return;
        }
        const { data: sesion } = await sb.auth.getUser();
        if (!sesion.user) {
          router.push("/entrar?siguiente=/publicar");
          return;
        }
        setGuardando(true);
        const { error } = await sb.from("casas").insert({
          propietario_id: sesion.user.id,
          titulo: titulo.trim(),
          descripcion: descripcion.trim(),
          municipio: municipio.trim(),
          provincia: provincia.trim(),
          region,
          plazas,
          tipo,
          zona,
          extras,
          modos,
          estado: "en_revision",
        });
        setGuardando(false);
        if (error) setError("No hemos podido guardar la casa. Inténtalo de nuevo en unos minutos.");
        else setEnviado(true);
      }}
    >
      <header>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight mb-1">Publica tu casa</h1>
        <p className="text-sm text-suave leading-relaxed">Gratis. Antes de aparecer en la búsqueda verificamos que eres el propietario.</p>
      </header>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Título del anuncio
        <input required value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ej.: Casa de pueblo con patio" className={campo} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Municipio
          <input required value={municipio} onChange={(e) => setMunicipio(e.target.value)} placeholder="Ej.: Cazorla" className={campo} />
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Provincia
          <input required value={provincia} onChange={(e) => setProvincia(e.target.value)} placeholder="Ej.: Jaén" className={campo} />
        </label>
      </div>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Entorno
        <select value={region} onChange={(e) => setRegion(e.target.value as Region)} className={campo}>
          {(Object.keys(REGIONES) as Region[]).map((r) => <option key={r} value={r}>{REGIONES[r]}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Descripción
        <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={4} maxLength={2000} placeholder="Cómo es la casa, qué hay cerca, normas…" className="border border-[#cbd0c8] rounded-xl px-3.5 py-2.5 text-[15px] font-normal bg-white" />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value as Tipo)} className={campo}>
            {(Object.keys(TIPOS) as Tipo[]).map((t) => <option key={t} value={t}>{TIPOS[t].nombre}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
          Plazas para dormir
          <input type="number" min={1} max={20} value={plazas} onChange={(e) => setPlazas(Math.max(1, Number(e.target.value) || 1))} className={campo} />
        </label>
      </div>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">
        Atractivo de la zona
        <select value={zona} onChange={(e) => setZona(e.target.value as Zona)} className={campo}>
          {(Object.keys(ZONAS) as Zona[]).map((z) => <option key={z} value={z}>{ZONAS[z].nombre}</option>)}
        </select>
        <span className="font-normal text-xs text-gris">Lo revisamos al verificar la casa.</span>
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-[13px] font-semibold mb-2">Extras</legend>
        {(Object.keys(EXTRAS) as Extra[]).map((x) => (
          <label key={x} className="flex items-center gap-2.5 text-sm min-h-9">
            <input type="checkbox" checked={extras.includes(x)} onChange={() => setExtras(alternar(extras, x))} className="size-5 accent-pino" />
            {EXTRAS[x].nombre}
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-[13px] font-semibold mb-2">Modos que aceptas</legend>
        {(Object.keys(MODOS) as Modo[]).map((m) => (
          <label key={m} className="flex items-center gap-2.5 text-sm min-h-9">
            <input type="checkbox" checked={modos.includes(m)} onChange={() => setModos(alternar(modos, m))} className="size-5 accent-pino" />
            {MODOS[m]}
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="text-[13px] font-semibold mb-2">Verificación de la vivienda</legend>
        <label className="flex flex-col gap-1 text-sm bg-white border border-dashed border-[#b9c0b6] rounded-xl p-3">
          Recibo del IBI, de un suministro o nota simple a tu nombre
          <input type="file" accept="application/pdf,image/*" className="text-xs" />
        </label>
        <label className="flex flex-col gap-1 text-sm bg-white border border-dashed border-[#b9c0b6] rounded-xl p-3">
          Fotos de la vivienda (mínimo 6). Les quitamos la ubicación GPS al subirlas.
          <input type="file" accept="image/*" multiple className="text-xs" />
        </label>
      </fieldset>
      <section aria-live="polite" className="bg-pino-claro rounded-2xl p-4 flex flex-col gap-1 text-pino-oscuro">
        <p className="text-[13px]">Valor estimado de tu casa</p>
        <p className="font-display font-bold text-[26px]">{pts(media)}/noche</p>
        <p className="text-xs leading-relaxed">
          En temporada baja, {pts(baja.huespedNoche)}/noche, y tú recibirías {pts(baja.anfitrionNoche)} con el bonus del 25 %.
        </p>
      </section>
      {error && <p role="alert" className="text-sm text-ocre">{error}</p>}
      <button type="submit" disabled={guardando} className="bg-pino text-white font-semibold rounded-xl min-h-12 disabled:opacity-60">
        {guardando ? "Guardando…" : "Enviar a verificación"}
      </button>
    </form>
  );
}

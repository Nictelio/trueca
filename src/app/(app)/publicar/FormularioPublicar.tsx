"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseNavegador } from "@/lib/supabase/cliente";
import { EXTRAS, TIPOS, ZONAS, type Extra, type Tipo, type Zona } from "@/lib/points/config";
import { valorNoche } from "@/lib/points/formula";
import { MODOS, REGIONES, type Modo, type Region } from "@/lib/data/casas";
import { pts } from "@/lib/format";
import { editarCasa } from "./acciones";
import { subirDocumento, subirFotos } from "@/lib/subidas";
import { MAX_FOTOS } from "@/lib/fotos";

export interface CasaEditable {
  id: string;
  titulo: string;
  descripcion: string;
  municipio: string;
  provincia: string;
  region: Region;
  plazas: number;
  tipo: Tipo;
  zona: Zona;
  extras: Extra[];
  modos: Modo[];
  estado: string;
}

const campo = "border border-[#cbd0c8] rounded-xl px-3.5 min-h-12 text-[15px] font-normal bg-white";

/** Alta de una casa nueva o, con `inicial`, edición de una ya enviada. */
export function FormularioPublicar({ inicial }: { inicial?: CasaEditable } = {}) {
  const editando = Boolean(inicial);
  const [titulo, setTitulo] = useState(inicial?.titulo ?? "");
  const [municipio, setMunicipio] = useState(inicial?.municipio ?? "");
  const [provincia, setProvincia] = useState(inicial?.provincia ?? "");
  const [region, setRegion] = useState<Region>(inicial?.region ?? "interior");
  const [descripcion, setDescripcion] = useState(inicial?.descripcion ?? "");
  const [estadoTras, setEstadoTras] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [deEjemplo, setDeEjemplo] = useState(false);
  const router = useRouter();
  const [plazas, setPlazas] = useState(inicial?.plazas ?? 4);
  const [tipo, setTipo] = useState<Tipo>(inicial?.tipo ?? "pueblo");
  const [zona, setZona] = useState<Zona>(inicial?.zona ?? "media");
  const [extras, setExtras] = useState<Extra[]>(inicial?.extras ?? ["jardin"]);
  const [modos, setModos] = useState<Modo[]>(inicial?.modos ?? ["reciproco", "puntos", "cadena"]);
  const [enviado, setEnviado] = useState(false);
  const [documento, setDocumento] = useState<File | null>(null);
  const [fotos, setFotos] = useState<File[]>([]);
  const [aviso, setAviso] = useState("");

  const casa = { plazas, tipo, extras, zona, pocaOferta: false, valoracionMedia: null };
  const media = valorNoche(casa, "media").huespedNoche;
  const baja = valorNoche(casa, "baja");

  const alternar = <T,>(lista: T[], v: T) => (lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]);

  if (enviado && editando) {
    return (
      <div className="px-5 pt-10 pb-8 flex flex-col gap-3.5">
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">Cambios guardados</h1>
        <p className="text-sm leading-relaxed text-suave">
          {estadoTras === "en_revision"
            ? "Como has cambiado datos que afectan al valor en puntos o a la ubicación, la casa vuelve a revisión. Te avisaremos cuando esté publicada de nuevo."
            : "Los cambios ya se ven en tu anuncio."}
        </p>
        <button type="button" onClick={() => router.push("/perfil")} className="self-start border border-pino text-pino font-semibold rounded-xl px-4 min-h-11">
          Volver a mi perfil
        </button>
      </div>
    );
  }

  if (enviado) {
    return (
      <div className="px-5 pt-10 pb-8 flex flex-col gap-3.5">
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight">¡Recibida! Tu casa está en revisión</h1>
        <p className="text-sm leading-relaxed text-suave">
          «{titulo.trim() || "Tu casa"}» aparecerá en la búsqueda cuando comprobemos tu identidad y la titularidad de la
          vivienda. Mientras tanto ya puedes escribir a otros propietarios.
        </p>
        {aviso && <p role="alert" className="text-sm text-ocre">{aviso}</p>}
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
        if (inicial) {
          if (modos.length === 0) return setError("Elige al menos un modo de intercambio.");
          setGuardando(true);
          const r = await editarCasa(inicial.id, {
            titulo, descripcion, municipio, provincia, region, plazas, tipo, zona, extras, modos,
          });
          setGuardando(false);
          if (!r.ok) return setError(r.mensaje);
          setEstadoTras(r.estado ?? "");
          setEnviado(true);
          return;
        }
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
        if (!documento) return setError("Sube el recibo del IBI, de un suministro o la nota simple.");
        setGuardando(true);
        const { data: nueva, error } = await sb.from("casas").insert({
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
        }).select("id").single();
        if (error || !nueva) {
          setGuardando(false);
          return setError("No hemos podido guardar la casa. Inténtalo de nuevo en unos minutos.");
        }
        const fallos: string[] = [];
        try {
          await subirDocumento(sb, nueva.id, documento);
        } catch (e) {
          fallos.push(e instanceof Error ? e.message : "No se pudo subir el documento");
        }
        try {
          await subirFotos(sb, nueva.id, fotos.slice(0, MAX_FOTOS));
        } catch (e) {
          fallos.push(e instanceof Error ? e.message : "No se pudieron subir las fotos");
        }
        setGuardando(false);
        setAviso(fallos.length ? `${fallos.join(". ")}. Puedes volver a intentarlo desde tu perfil.` : "");
        setEnviado(true);
      }}
    >
      <header>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight mb-1">{editando ? "Editar tu casa" : "Publica tu casa"}</h1>
        <p className="text-sm text-suave leading-relaxed">
          {editando
            ? "Si cambias la ubicación, las plazas, el tipo, la zona o los extras, la casa vuelve a revisión porque cambia su valor en puntos."
            : "Gratis. Antes de aparecer en la búsqueda verificamos que eres el propietario."}
        </p>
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
      {!editando && <fieldset className="flex flex-col gap-2">
        <legend className="text-[13px] font-semibold mb-2">Verificación de la vivienda</legend>
        <label className="flex flex-col gap-1 text-sm bg-white border border-dashed border-[#b9c0b6] rounded-xl p-3">
          Recibo del IBI, de un suministro o nota simple a tu nombre
          <input type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => setDocumento(e.target.files?.[0] ?? null)} className="text-xs" />
          <span className="text-xs text-gris">Solo lo ve el equipo de revisión y lo borramos en cuanto decidimos.</span>
        </label>
        <label className="flex flex-col gap-1 text-sm bg-white border border-dashed border-[#b9c0b6] rounded-xl p-3">
          Fotos de la vivienda (recomendamos al menos 6, máximo {MAX_FOTOS}). Les quitamos la ubicación GPS al subirlas.
          <input type="file" accept="image/*" multiple onChange={(e) => setFotos(Array.from(e.target.files ?? []))} className="text-xs" />
          {fotos.length > 0 && <span className="text-xs text-gris">{fotos.length} foto{fotos.length === 1 ? "" : "s"} elegida{fotos.length === 1 ? "" : "s"}</span>}
        </label>
      </fieldset>}
      <section aria-live="polite" className="bg-pino-claro rounded-2xl p-4 flex flex-col gap-1 text-pino-oscuro">
        <p className="text-[13px]">Valor estimado de tu casa</p>
        <p className="font-display font-bold text-[26px]">{pts(media)}/noche</p>
        <p className="text-xs leading-relaxed">
          En temporada baja, {pts(baja.huespedNoche)}/noche, y tú recibirías {pts(baja.anfitrionNoche)} con el bonus del 25 %.
        </p>
      </section>
      {error && <p role="alert" className="text-sm text-ocre">{error}</p>}
      <button type="submit" disabled={guardando} className="bg-pino text-white font-semibold rounded-xl min-h-12 disabled:opacity-60">
        {guardando ? (editando ? "Guardando…" : "Subiendo casa y fotos…") : editando ? "Guardar cambios" : "Enviar a verificación"}
      </button>
    </form>
  );
}

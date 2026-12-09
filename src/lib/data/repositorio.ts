import "server-only";
import { CASAS, getCasa as getCasaEjemplo, type Casa, type Modo, type Region } from "./casas";
import { supabaseServidor } from "@/lib/supabase/server";
import type { Extra, Tipo, Zona } from "@/lib/points/config";
import { periodosEjemplo, type Periodo } from "@/lib/calendario";
import { urlFoto } from "@/lib/fotos";

const TONOS = ["#dce7df", "#e4e9ef", "#dde6d6", "#eae5d8", "#e6e2ec", "#d9e4e2"];

interface FilaCasa {
  id: string;
  titulo: string;
  descripcion: string;
  municipio: string;
  provincia: string;
  region: Region;
  plazas: number;
  tipo: Tipo;
  extras: Extra[];
  zona: Zona;
  poca_oferta: boolean;
  descuento: number;
  modos: Modo[];
  propietario_id: string;
}

export const COLUMNAS_CASA =
  "id,titulo,descripcion,municipio,provincia,region,plazas,tipo,extras,zona,poca_oferta,descuento,modos,propietario_id";

export function filaACasa(f: FilaCasa): Casa {
  const tono = TONOS[[...f.id].reduce((s, c) => s + c.charCodeAt(0), 0) % TONOS.length];
  return {
    id: f.id,
    titulo: f.titulo,
    descripcion: f.descripcion,
    municipio: f.municipio,
    provincia: f.provincia,
    region: f.region,
    plazas: f.plazas,
    tipo: f.tipo,
    extras: f.extras,
    zona: f.zona,
    pocaOferta: f.poca_oferta,
    valoracionMedia: null,
    descuento: Number(f.descuento),
    modos: f.modos,
    anfitrion: { id: f.propietario_id, nombre: "Particular verificado" },
    tono,
  };
}

/** Casas publicadas. Si no hay base de datos o aún está vacía, devuelve las de ejemplo. */
export async function listarCasas(): Promise<{ casas: Casa[]; deEjemplo: boolean }> {
  const sb = await supabaseServidor();
  if (!sb) return { casas: CASAS, deEjemplo: true };
  const { data, error } = await sb
    .from("casas")
    .select(COLUMNAS_CASA)
    .eq("estado", "publicada")
    // Las casas cuyo anfitrión canceló hace poco salen al final.
    .order("baja_busqueda_hasta", { ascending: true, nullsFirst: true })
    .limit(200);
  if (error || !data?.length) return { casas: CASAS, deEjemplo: true };
  return { casas: await conFotos(await conMedias((data as FilaCasa[]).map(filaACasa)), true), deEjemplo: false };
}

/** Añade las fotos (todas o solo la portada). */
async function conFotos(casas: Casa[], soloPortada: boolean): Promise<Casa[]> {
  const sb = await supabaseServidor();
  if (!sb || casas.length === 0) return casas;
  const { data } = await sb
    .from("fotos_casa")
    .select("casa_id,ruta,orden")
    .in("casa_id", casas.map((c) => c.id))
    .order("orden")
    .order("creada_en");
  const porCasa = new Map<string, string[]>();
  for (const f of (data ?? []) as { casa_id: string; ruta: string }[]) {
    const lista = porCasa.get(f.casa_id) ?? [];
    if (!soloPortada || lista.length === 0) lista.push(urlFoto(f.ruta));
    porCasa.set(f.casa_id, lista);
  }
  return casas.map((c) => ({ ...c, fotos: porCasa.get(c.id) ?? [] }));
}

/** Añade la nota media que dejan los huéspedes (vista medias_casa). */
async function conMedias(casas: Casa[]): Promise<Casa[]> {
  const sb = await supabaseServidor();
  if (!sb || casas.length === 0) return casas;
  const { data } = await sb.from("medias_casa").select("casa_id,media").in("casa_id", casas.map((c) => c.id));
  const medias = new Map((data ?? []).map((m: { casa_id: string; media: number }) => [m.casa_id, Number(m.media)]));
  return casas.map((c) => ({ ...c, valoracionMedia: medias.get(c.id) ?? null }));
}

export async function obtenerCasa(id: string): Promise<Casa | undefined> {
  const ejemplo = getCasaEjemplo(id);
  if (ejemplo) return ejemplo;
  const sb = await supabaseServidor();
  if (!sb || !/^[0-9a-f-]{36}$/i.test(id)) return undefined;
  const { data } = await sb.from("casas").select(COLUMNAS_CASA).eq("id", id).maybeSingle();
  if (!data) return undefined;
  const [casa] = await conFotos(await conMedias([filaACasa(data as FilaCasa)]), false);
  return casa;
}

/** Periodos libres de una casa desde hoy. Las de ejemplo tienen periodos inventados. */
export async function disponibilidadCasa(casaId: string, hoy: string): Promise<Periodo[]> {
  const i = CASAS.findIndex((c) => c.id === casaId);
  if (i >= 0) return periodosEjemplo(i, hoy);
  const sb = await supabaseServidor();
  if (!sb) return [];
  const { data } = await sb
    .from("disponibilidad")
    .select("desde,hasta")
    .eq("casa_id", casaId)
    .gt("hasta", hoy)
    .order("desde");
  return (data ?? []) as Periodo[];
}

export type ResenaPublica = {
  id: string;
  rol_autor: "huesped" | "anfitrion";
  nota_general: number;
  nota_limpieza: number | null;
  nota_fidelidad: number | null;
  nota_llegada: number | null;
  nota_comunicacion: number | null;
  nota_cuidado: number | null;
  nota_normas: number | null;
  texto: string;
  respuesta: string | null;
  publicada_en: string;
  autor_nombre: string;
  destinatario_id: string;
  casa_id: string;
};

const COLUMNAS_RESENA =
  "id,rol_autor,nota_general,nota_limpieza,nota_fidelidad,nota_llegada,nota_comunicacion,nota_cuidado,nota_normas,texto,respuesta,publicada_en,autor_nombre,destinatario_id,casa_id";

/** Lo que han escrito los huéspedes sobre una casa. */
export async function resenasCasa(casaId: string): Promise<ResenaPublica[]> {
  if (getCasaEjemplo(casaId)) return [];
  const sb = await supabaseServidor();
  if (!sb) return [];
  const { data } = await sb
    .from("resenas_publicas")
    .select(COLUMNAS_RESENA)
    .eq("casa_id", casaId)
    .eq("rol_autor", "huesped")
    .order("publicada_en", { ascending: false })
    .limit(30);
  return (data ?? []) as ResenaPublica[];
}

/** Reseñas publicadas sobre el socio (como anfitrión o como huésped). */
export async function resenasRecibidas(usuarioId: string): Promise<ResenaPublica[]> {
  const sb = await supabaseServidor();
  if (!sb) return [];
  const { data } = await sb
    .from("resenas_publicas")
    .select(COLUMNAS_RESENA)
    .eq("destinatario_id", usuarioId)
    .order("publicada_en", { ascending: false })
    .limit(30);
  return (data ?? []) as ResenaPublica[];
}

export type EstanciaPorResenar = { id: string; salida: string; titulo: string; rol: "huesped" | "anfitrion" };

/** Estancias terminadas hace 14 días o menos en las que el socio aún no ha dejado su reseña. */
export async function resenasPendientes(usuarioId: string, hoy: string, hace14: string): Promise<EstanciaPorResenar[]> {
  const sb = await supabaseServidor();
  if (!sb) return [];
  const [{ data: estancias }, { data: mias }] = await Promise.all([
    sb
      .from("estancias")
      .select("id,salida,huesped_id,casa:casas(titulo,propietario_id),intercambio:intercambios(estado)")
      .lte("salida", hoy)
      .gte("salida", hace14),
    sb.from("resenas").select("estancia_id").eq("autor_id", usuarioId),
  ]);
  const hechas = new Set((mias ?? []).map((r: { estancia_id: string }) => r.estancia_id));
  type Fila = {
    id: string;
    salida: string;
    huesped_id: string;
    casa: { titulo: string; propietario_id: string } | null;
    intercambio: { estado: string } | null;
  };
  const noRealizada = new Set(["cancelado", "caducado", "propuesto"]);
  return ((estancias ?? []) as unknown as Fila[])
    .filter((e) => !hechas.has(e.id) && e.casa && !noRealizada.has(e.intercambio?.estado ?? "propuesto"))
    .map((e) => ({ id: e.id, salida: e.salida, titulo: e.casa!.titulo, rol: e.huesped_id === usuarioId ? "huesped" : "anfitrion" }));
}

export async function misCasas(usuarioId: string) {
  const sb = await supabaseServidor();
  if (!sb) return [];
  const { data } = await sb
    .from("casas")
    .select("id,titulo,municipio,provincia,estado,motivo_rechazo,creada_en")
    .eq("propietario_id", usuarioId)
    .order("creada_en", { ascending: false });
  return data ?? [];
}

/** Datos de verificación del socio que ha entrado (su propia fila de perfiles). */
export async function miPerfil(usuarioId: string) {
  const sb = await supabaseServidor();
  if (!sb) return null;
  const { data } = await sb
    .from("perfiles")
    .select("nombre,identidad_estado,identidad_proveedor,es_revisor")
    .eq("id", usuarioId)
    .maybeSingle();
  return data;
}

/** Primera casa publicada de un socio (para el acuerdo directo). */
export async function casaPublicadaDe(perfilId: string): Promise<Casa | null> {
  const sb = await supabaseServidor();
  if (!sb) return null;
  const { data } = await sb
    .from("casas")
    .select(COLUMNAS_CASA)
    .eq("propietario_id", perfilId)
    .eq("estado", "publicada")
    .order("creada_en", { ascending: true })
    .limit(1)
    .maybeSingle();
  return data ? filaACasa(data as FilaCasa) : null;
}

export type ConversacionResumen = {
  id: string;
  casa_id: string | null;
  casa_titulo: string | null;
  casa_municipio: string | null;
  otro_id: string | null;
  otro_nombre: string;
  ultimo_texto: string | null;
  ultimo_en: string;
  confirmada: boolean;
};

export async function misConversaciones(): Promise<ConversacionResumen[]> {
  const sb = await supabaseServidor();
  if (!sb) return [];
  const { data } = await sb.rpc("mis_conversaciones");
  return (data ?? []) as ConversacionResumen[];
}

export type Mensaje = { id: number; autor_id: string | null; texto: string; creado_en: string; filtrado: boolean };

export async function mensajesDe(conversacionId: string): Promise<Mensaje[]> {
  const sb = await supabaseServidor();
  if (!sb) return [];
  const { data } = await sb
    .from("mensajes")
    .select("id,autor_id,texto,creado_en,filtrado")
    .eq("conversacion_id", conversacionId)
    .order("id")
    .limit(500);
  return (data ?? []) as Mensaje[];
}

export async function miSaldo(): Promise<number> {
  const sb = await supabaseServidor();
  if (!sb) return 0;
  const { data } = await sb.rpc("mi_saldo");
  return typeof data === "number" ? data : 0;
}

/** Dirección exacta: la base de datos solo la devuelve al dueño o al huésped con intercambio confirmado. */
export async function direccionCasa(casaId: string) {
  const sb = await supabaseServidor();
  if (!sb) return null;
  const { data } = await sb.from("direcciones_casa").select("direccion,indicaciones").eq("casa_id", casaId).maybeSingle();
  return data as { direccion: string; indicaciones: string } | null;
}

export type EstanciaPropuesta = {
  id: string;
  huesped_id: string;
  casa_id: string;
  casa: string;
  municipio: string;
  llegada: string;
  salida: string;
  temporada: "alta" | "media" | "baja";
  puntos_huesped: number;
  puntos_anfitrion: number;
};
export type IntercambioChat = {
  id: string;
  modo: "puntos" | "directo" | "reciproco" | "cadena";
  estado: "propuesto" | "aceptado" | "confirmado" | "en_curso" | "completado" | "cancelado" | "caducado";
  propuesto_por: string | null;
  caduca_en: string;
  compensar: boolean;
  estancias: EstanciaPropuesta[];
};

export async function intercambiosConversacion(conversacionId: string): Promise<IntercambioChat[]> {
  const sb = await supabaseServidor();
  if (!sb) return [];
  const { data } = await sb.rpc("intercambios_conversacion", { p_conv: conversacionId });
  return (data ?? []) as IntercambioChat[];
}

export async function tengoCuotaVigente(): Promise<boolean> {
  const sb = await supabaseServidor();
  if (!sb) return false;
  const { data } = await sb.rpc("tengo_cuota_vigente");
  return data === true;
}

export type Movimiento = {
  id: number;
  importe: number;
  concepto: string;
  creado_en: string;
  casa: string | null;
  llegada: string | null;
  soy_huesped: boolean | null;
};

export async function misMovimientos(): Promise<Movimiento[]> {
  const sb = await supabaseServidor();
  if (!sb) return [];
  const { data } = await sb.rpc("mis_movimientos");
  return (data ?? []) as Movimiento[];
}

export type MiIntercambio = {
  id: string;
  modo: IntercambioChat["modo"];
  estado: IntercambioChat["estado"];
  conversacion_id: string | null;
  otro: string | null;
  estancias: { huesped_id: string; casa: string; municipio: string; llegada: string; salida: string; puntos_huesped: number; puntos_anfitrion: number }[];
};

export async function misIntercambios(): Promise<MiIntercambio[]> {
  const sb = await supabaseServidor();
  if (!sb) return [];
  const { data } = await sb.rpc("mis_intercambios");
  return (data ?? []) as MiIntercambio[];
}

/** Datos de una casa propia para editarla. */
export async function miCasaParaEditar(casaId: string, usuarioId: string) {
  const sb = await supabaseServidor();
  if (!sb) return null;
  const { data } = await sb
    .from("casas")
    .select("id,titulo,descripcion,municipio,provincia,region,plazas,tipo,zona,extras,modos,estado")
    .eq("id", casaId)
    .eq("propietario_id", usuarioId)
    .maybeSingle();
  return data as {
    id: string; titulo: string; descripcion: string; municipio: string; provincia: string; region: Region;
    plazas: number; tipo: Tipo; zona: Zona; extras: Extra[]; modos: Modo[]; estado: string;
  } | null;
}

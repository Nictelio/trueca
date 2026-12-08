import "server-only";
import { CASAS, getCasa as getCasaEjemplo, type Casa, type Modo, type Region } from "./casas";
import { supabaseServidor } from "@/lib/supabase/server";
import type { Extra, Tipo, Zona } from "@/lib/points/config";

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
  const { data, error } = await sb.from("casas").select(COLUMNAS_CASA).eq("estado", "publicada").limit(200);
  if (error || !data?.length) return { casas: CASAS, deEjemplo: true };
  return { casas: (data as FilaCasa[]).map(filaACasa), deEjemplo: false };
}

export async function obtenerCasa(id: string): Promise<Casa | undefined> {
  const ejemplo = getCasaEjemplo(id);
  if (ejemplo) return ejemplo;
  const sb = await supabaseServidor();
  if (!sb || !/^[0-9a-f-]{36}$/i.test(id)) return undefined;
  const { data } = await sb.from("casas").select(COLUMNAS_CASA).eq("id", id).maybeSingle();
  return data ? filaACasa(data as FilaCasa) : undefined;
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

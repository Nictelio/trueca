import {
  BASE_FIJA,
  BONUS_POCA_OFERTA,
  BONUS_TEMPORADA_BAJA,
  DESCUENTO_MAXIMO_ANFITRION,
  EXTRAS,
  MAX_PLAZAS_COMPUTABLES,
  PUNTOS_POR_PLAZA,
  REDONDEO,
  TEMPORADAS,
  TIPOS,
  ZONAS,
  factorValoraciones,
  type Extra,
  type Temporada,
  type Tipo,
  type Zona,
} from "./config";

export interface DatosCasa {
  plazas: number;
  tipo: Tipo;
  extras: Extra[];
  zona: Zona;
  pocaOferta: boolean;
  /** Nota media de valoraciones, o null si aún no tiene. */
  valoracionMedia: number | null;
  /** Descuento voluntario del anfitrión, entre 0 y 0,2. */
  descuento?: number;
}

export interface Desglose {
  base: number;
  factorTipo: number;
  factorExtras: number;
  factorZona: number;
  factorTemporada: number;
  factorValoraciones: number;
  descuento: number;
  sinRedondear: number;
  /** Puntos por noche que paga el huésped. */
  huespedNoche: number;
  bonusTemporadaBaja: number;
  bonusPocaOferta: number;
  /** Puntos por noche que recibe el anfitrión, con bonus. */
  anfitrionNoche: number;
}

export const redondear = (x: number) => Math.round(x / REDONDEO) * REDONDEO;

export function baseCasa(plazas: number): number {
  const p = Math.max(1, Math.min(MAX_PLAZAS_COMPUTABLES, Math.floor(plazas)));
  return BASE_FIJA + PUNTOS_POR_PLAZA * p;
}

/**
 * Valor de una noche.
 * Valor = Base × Tipo × Extras × Zona × Temporada × Valoraciones × (1 − descuento), redondeado a 5.
 * El anfitrión recibe el valor × (1 + bonus temporada baja + bonus poca oferta), salvo en acuerdos directos.
 */
export function valorNoche(
  casa: DatosCasa,
  temporada: Temporada,
  opciones: { conBonus?: boolean } = {},
): Desglose {
  const conBonus = opciones.conBonus ?? true;
  const base = baseCasa(casa.plazas);
  const factorTipo = TIPOS[casa.tipo].factor;
  const factorExtras = 1 + [...new Set(casa.extras)].reduce((s, e) => s + EXTRAS[e].suma, 0);
  const factorZona = ZONAS[casa.zona].factor;
  const factorTemporada = TEMPORADAS[temporada].factor;
  const fVal = factorValoraciones(casa.valoracionMedia);
  const descuento = Math.max(0, Math.min(DESCUENTO_MAXIMO_ANFITRION, casa.descuento ?? 0));

  const sinRedondear =
    base * factorTipo * factorExtras * factorZona * factorTemporada * fVal * (1 - descuento);
  const huespedNoche = Math.max(REDONDEO, redondear(sinRedondear));

  const bonusTemporadaBaja = conBonus && temporada === "baja" ? BONUS_TEMPORADA_BAJA : 0;
  const bonusPocaOferta = conBonus && casa.pocaOferta ? BONUS_POCA_OFERTA : 0;
  const anfitrionNoche = redondear(huespedNoche * (1 + bonusTemporadaBaja + bonusPocaOferta));

  return {
    base,
    factorTipo,
    factorExtras,
    factorZona,
    factorTemporada,
    factorValoraciones: fVal,
    descuento,
    sinRedondear,
    huespedNoche,
    bonusTemporadaBaja,
    bonusPocaOferta,
    anfitrionNoche,
  };
}

export function estancia(casa: DatosCasa, temporada: Temporada, noches: number) {
  const d = valorNoche(casa, temporada);
  const n = Math.max(1, Math.floor(noches));
  return {
    desglose: d,
    noches: n,
    huespedTotal: d.huespedNoche * n,
    anfitrionTotal: d.anfitrionNoche * n,
    /** Puntos nuevos que emite la plataforma (bonus). */
    emitidos: (d.anfitrionNoche - d.huespedNoche) * n,
  };
}

export interface LadoAcuerdo {
  socioId: string;
  /** Casa en la que se aloja este socio. */
  casaDestino: DatosCasa;
  temporada: Temporada;
  noches: number;
}

/**
 * Acuerdo directo entre dos socios (decidido por Gus el 8-dic-2026).
 * Por defecto no se mueven puntos. Si los dos marcan compensar, quien recibe
 * las noches de más valor paga la diferencia según la fórmula, sin bonus y sin cifra libre.
 */
export function acuerdoDirecto(a: LadoAcuerdo, b: LadoAcuerdo, compensar: boolean) {
  const valorA = valorNoche(a.casaDestino, a.temporada, { conBonus: false }).huespedNoche * a.noches;
  const valorB = valorNoche(b.casaDestino, b.temporada, { conBonus: false }).huespedNoche * b.noches;
  const diferencia = Math.abs(valorA - valorB);
  if (!compensar || diferencia === 0) {
    return { valorA, valorB, diferencia, pagador: null, receptor: null, puntos: 0 };
  }
  const pagaA = valorA > valorB;
  return {
    valorA,
    valorB,
    diferencia,
    pagador: pagaA ? a.socioId : b.socioId,
    receptor: pagaA ? b.socioId : a.socioId,
    puntos: diferencia,
  };
}

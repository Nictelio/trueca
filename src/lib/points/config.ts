// Parámetros de la fórmula de puntos (propuesta de producto aprobada el 8-dic-2026).
// Están aquí, y no repartidos por el código, para poder ajustarlos sin tocar la lógica.
// En producción se leerán de la tabla `points_config` de la base de datos.

export const BASE_FIJA = 15;
export const PUNTOS_POR_PLAZA = 10;
export const MAX_PLAZAS_COMPUTABLES = 10;
export const REDONDEO = 5;
export const DESCUENTO_MAXIMO_ANFITRION = 0.2;

export const TIPOS = {
  piso: { nombre: "Piso o apartamento", factor: 1 },
  pueblo: { nombre: "Casa de pueblo", factor: 1.05 },
  rural: { nombre: "Casa rural o cortijo", factor: 1.15 },
  chalet: { nombre: "Chalet o casa independiente", factor: 1.2 },
} as const;
export type Tipo = keyof typeof TIPOS;

export const EXTRAS = {
  piscina: { nombre: "Piscina", suma: 0.1 },
  jardin: { nombre: "Jardín o terraza", suma: 0.05 },
  parking: { nombre: "Aparcamiento", suma: 0.03 },
  vistas: { nombre: "Vistas al mar o montaña", suma: 0.05 },
} as const;
export type Extra = keyof typeof EXTRAS;

export const ZONAS = {
  muy_demandada: { nombre: "Muy demandada (costa, capitales)", factor: 1.3 },
  demandada: { nombre: "Demandada", factor: 1.15 },
  media: { nombre: "Media", factor: 1 },
  tranquila: { nombre: "Tranquila", factor: 0.9 },
  poco_conocida: { nombre: "Poco conocida", factor: 0.8 },
} as const;
export type Zona = keyof typeof ZONAS;

export const TEMPORADAS = {
  alta: { nombre: "Alta", detalle: "verano, Semana Santa y puentes", factor: 1.25 },
  media: { nombre: "Media", detalle: "resto del año", factor: 1 },
  baja: { nombre: "Baja", detalle: "fuera de temporada", factor: 0.8 },
} as const;
export type Temporada = keyof typeof TEMPORADAS;

/** Factor según la nota media de valoraciones (null = sin valoraciones). */
export function factorValoraciones(media: number | null): number {
  if (media === null) return 1;
  if (media >= 4.8) return 1.1;
  if (media >= 4.0) return 1;
  return 0.9;
}

export const BONUS_TEMPORADA_BAJA = 0.25;
export const BONUS_POCA_OFERTA = 0.2;
/** Una zona tiene "poca oferta" si hay menos de este número de casas activas en 30 km. */
export const UMBRAL_POCA_OFERTA = 10;

export const PUNTOS_BIENVENIDA = 150;
export const PUNTOS_REFERIDO = 50;
export const MAX_REFERIDOS_ANUALES = 10;
export const MESES_CADUCIDAD = 24;
export const HORAS_PAGO_ANFITRION = 48;

export const CUOTA_ANUAL_EUR = 81;
export const CUOTA_FUNDADOR_EUR = 51;
export const CASAS_FUNDADORAS = 200;

/**
 * Cuándo se cobra la cuota (decisión de Gus, 8-dic-2026): al confirmar el primer viaje como huésped,
 * o al confirmar un intercambio recíproco o directo. Hospedar nunca genera cobro.
 */
export function requiereCuota(params: {
  rol: "huesped" | "anfitrion";
  modo: "reciproco" | "puntos" | "cadena" | "directo";
  cuotaVigente: boolean;
}): boolean {
  if (params.cuotaVigente) return false;
  if (params.modo === "reciproco" || params.modo === "directo") return true;
  return params.rol === "huesped";
}

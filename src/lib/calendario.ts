/** Fechas en formato AAAA-MM-DD. Un periodo libre va de "desde" (incluido) a "hasta" (excluido: día de salida). */
export type Periodo = { desde: string; hasta: string };

export const MAX_NOCHES_PERIODO = 366;

export function aIso(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dia = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dia}`;
}

export function sumarDias(iso: string, dias: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return aIso(d);
}

export function noches(p: Periodo): number {
  return Math.round((Date.parse(`${p.hasta}T00:00:00Z`) - Date.parse(`${p.desde}T00:00:00Z`)) / 86_400_000);
}

/** ¿Está libre la noche que empieza ese día? */
export function nocheLibre(periodos: Periodo[], iso: string): boolean {
  return periodos.some((p) => p.desde <= iso && iso < p.hasta);
}

export function seSolapan(a: Periodo, b: Periodo): boolean {
  return a.desde < b.hasta && b.desde < a.hasta;
}

/** Devuelve el motivo por el que no se puede guardar el periodo, o null si es válido. */
export function validarPeriodo(p: Periodo, existentes: Periodo[], hoy: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(p.desde) || !/^\d{4}-\d{2}-\d{2}$/.test(p.hasta)) return "Elige las dos fechas.";
  if (p.hasta <= p.desde) return "La fecha de salida tiene que ser posterior a la de llegada.";
  if (p.desde < hoy) return "No se pueden marcar fechas pasadas.";
  if (noches(p) > MAX_NOCHES_PERIODO) return "Un periodo puede durar como mucho un año.";
  if (existentes.some((e) => seSolapan(e, p))) return "Se solapa con otro periodo que ya tienes marcado.";
  return null;
}

export type DiaMes = { iso: string; dia: number; libre: boolean; pasado: boolean } | null;

/** Cuadrícula de un mes empezando en lunes: semanas de 7 casillas, null para los huecos. */
export function cuadriculaMes(anio: number, mes0: number, periodos: Periodo[], hoy: string): DiaMes[][] {
  const primero = new Date(Date.UTC(anio, mes0, 1));
  const diasMes = new Date(Date.UTC(anio, mes0 + 1, 0)).getUTCDate();
  const hueco = (primero.getUTCDay() + 6) % 7; // lunes = 0
  const celdas: DiaMes[] = Array.from({ length: hueco }, () => null);
  for (let d = 1; d <= diasMes; d++) {
    const iso = aIso(new Date(Date.UTC(anio, mes0, d)));
    celdas.push({ iso, dia: d, libre: nocheLibre(periodos, iso), pasado: iso < hoy });
  }
  while (celdas.length % 7) celdas.push(null);
  const semanas: DiaMes[][] = [];
  for (let i = 0; i < celdas.length; i += 7) semanas.push(celdas.slice(i, i + 7));
  return semanas;
}

/** Noches libres a partir de hoy, para mostrar un resumen. */
export function nochesLibresDesde(periodos: Periodo[], hoy: string): number {
  return periodos.reduce((s, p) => {
    if (p.hasta <= hoy) return s;
    return s + noches({ desde: p.desde < hoy ? hoy : p.desde, hasta: p.hasta });
  }, 0);
}

/** Periodos de ejemplo para las casas inventadas, relativos a hoy. */
export function periodosEjemplo(semilla: number, hoy: string): Periodo[] {
  const a = 4 + (semilla % 5);
  return [
    { desde: sumarDias(hoy, a), hasta: sumarDias(hoy, a + 10 + (semilla % 4)) },
    { desde: sumarDias(hoy, a + 30), hasta: sumarDias(hoy, a + 52) },
    { desde: sumarDias(hoy, a + 75), hasta: sumarDias(hoy, a + 82) },
  ];
}

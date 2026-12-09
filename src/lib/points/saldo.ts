/**
 * Compensación en un acuerdo directo: quien paga tiene que tener saldo.
 * Nunca se queda nadie en negativo; si no llega, se ofrecen alternativas.
 */
export type Alternativa = "ajustar" | "sin_compensacion" | "hospedar_antes";

export interface Comprobacion {
  ok: boolean;
  falta: number;
  alternativas: Alternativa[];
  /** Noches que caben con el saldo actual si se ajusta la estancia (null si ni una). */
  nochesQueCaben: number | null;
}

export function comprobarCompensacion(opts: {
  puntos: number;
  saldo: number;
  /** Valor por noche de la estancia del que paga y cuántas noches pide. */
  valorNocheMia: number;
  misNoches: number;
  /** Valor total de la estancia de la otra persona (lo que se descuenta). */
  valorSuyo: number;
}): Comprobacion {
  const { puntos, saldo, valorNocheMia, misNoches, valorSuyo } = opts;
  if (puntos <= saldo) return { ok: true, falta: 0, alternativas: [], nochesQueCaben: null };
  let caben: number | null = null;
  for (let n = misNoches - 1; n >= 1; n--) {
    if (n * valorNocheMia - valorSuyo <= saldo) {
      caben = n;
      break;
    }
  }
  return {
    ok: false,
    falta: puntos - Math.max(0, saldo),
    alternativas: ["ajustar", "sin_compensacion", "hospedar_antes"],
    nochesQueCaben: caben,
  };
}

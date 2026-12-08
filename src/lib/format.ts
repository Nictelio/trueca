const nf = new Intl.NumberFormat("es-ES");
export const pts = (n: number) => `${nf.format(n)} pts`;
export const num = (n: number) => nf.format(n);
export const factor = (f: number) =>
  "×" + f.toLocaleString("es-ES", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const pct = (f: number) => `${Math.round(f * 100)} %`;

import { describe, expect, it } from "vitest";
import { comprobarCompensacion } from "./saldo";

describe("comprobarCompensacion", () => {
  it("deja seguir si hay saldo", () => {
    expect(comprobarCompensacion({ puntos: 100, saldo: 150, valorNocheMia: 50, misNoches: 7, valorSuyo: 250 }).ok).toBe(true);
  });
  it("bloquea si falta saldo y dice cuánto", () => {
    const r = comprobarCompensacion({ puntos: 300, saldo: 150, valorNocheMia: 80, misNoches: 7, valorSuyo: 260 });
    expect(r.ok).toBe(false);
    expect(r.falta).toBe(150);
    expect(r.alternativas).toEqual(["ajustar", "sin_compensacion", "hospedar_antes"]);
    // 5 noches × 80 = 400 − 260 = 140 ≤ 150
    expect(r.nochesQueCaben).toBe(5);
  });
  it("con saldo cero propone las noches que igualan las dos estancias", () => {
    const r = comprobarCompensacion({ puntos: 100, saldo: 0, valorNocheMia: 50, misNoches: 7, valorSuyo: 250 });
    expect(r.nochesQueCaben).toBe(5);
  });
});

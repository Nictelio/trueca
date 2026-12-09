import { describe, expect, it } from "vitest";
import { cuadriculaMes, nocheLibre, noches, nochesLibresDesde, sumarDias, validarPeriodo } from "./calendario";

const hoy = "2027-03-10";
const p = { desde: "2027-04-01", hasta: "2027-04-08" };

describe("calendario de disponibilidad", () => {
  it("cuenta noches y sabe qué noche está libre (el día de salida no)", () => {
    expect(noches(p)).toBe(7);
    expect(nocheLibre([p], "2027-04-01")).toBe(true);
    expect(nocheLibre([p], "2027-04-07")).toBe(true);
    expect(nocheLibre([p], "2027-04-08")).toBe(false);
  });
  it("valida fechas, pasado, solapes y duración", () => {
    expect(validarPeriodo(p, [], hoy)).toBeNull();
    expect(validarPeriodo({ desde: "2027-04-08", hasta: "2027-04-01" }, [], hoy)).toMatch(/posterior/);
    expect(validarPeriodo({ desde: "2027-03-01", hasta: "2027-03-05" }, [], hoy)).toMatch(/pasadas/);
    expect(validarPeriodo({ desde: "2027-04-05", hasta: "2027-04-10" }, [p], hoy)).toMatch(/solapa/);
    expect(validarPeriodo({ desde: "2027-04-08", hasta: "2027-04-10" }, [p], hoy)).toBeNull();
    expect(validarPeriodo({ desde: "2027-04-01", hasta: sumarDias("2027-04-01", 400) }, [], hoy)).toMatch(/año/);
    expect(validarPeriodo({ desde: "", hasta: "" }, [], hoy)).toMatch(/fechas/);
  });
  it("monta la cuadrícula empezando en lunes", () => {
    const semanas = cuadriculaMes(2027, 3, [p], hoy); // abril 2027: el 1 es jueves
    expect(semanas[0].slice(0, 3)).toEqual([null, null, null]);
    expect(semanas[0][3]?.dia).toBe(1);
    expect(semanas[0][3]?.libre).toBe(true);
    expect(semanas.flat().filter(Boolean)).toHaveLength(30);
  });
  it("suma noches libres desde hoy", () => {
    expect(nochesLibresDesde([p, { desde: "2027-03-08", hasta: "2027-03-12" }], hoy)).toBe(9);
  });
});

import { describe, expect, it } from "vitest";
import { acuerdoDirecto, baseCasa, estancia, valorNoche, type DatosCasa } from "./formula";
import { cancelarEstancia } from "./cancelacion";

const pisoPlaya: DatosCasa = {
  plazas: 4, tipo: "piso", extras: ["piscina"], zona: "muy_demandada", pocaOferta: false, valoracionMedia: 4.9,
};
const casaPueblo: DatosCasa = {
  plazas: 6, tipo: "pueblo", extras: ["jardin"], zona: "poco_conocida", pocaOferta: true, valoracionMedia: null,
};

describe("fórmula de puntos", () => {
  it("base = 15 + 10 por plaza, máximo 10 plazas", () => {
    expect(baseCasa(4)).toBe(55);
    expect(baseCasa(14)).toBe(115);
  });

  it("piso de playa en agosto coincide con el documento de producto (110 pts)", () => {
    expect(valorNoche(pisoPlaya, "alta").huespedNoche).toBe(110);
  });

  it("casa de pueblo en noviembre: el anfitrión gana un 45 % más", () => {
    const d = valorNoche(casaPueblo, "baja");
    expect(d.huespedNoche).toBe(55);
    expect(d.anfitrionNoche).toBe(80);
  });

  it("estancia calcula totales y puntos emitidos", () => {
    const e = estancia(casaPueblo, "baja", 7);
    expect(e.huespedTotal).toBe(385);
    expect(e.anfitrionTotal).toBe(560);
    expect(e.emitidos).toBe(175);
  });

  it("descuento del anfitrión limitado al 20 %", () => {
    const d = valorNoche({ ...pisoPlaya, descuento: 0.5 }, "alta");
    expect(d.descuento).toBe(0.2);
  });
});

describe("acuerdo directo", () => {
  const ladoLuis = { socioId: "luis", casaDestino: pisoPlaya, temporada: "alta" as const, noches: 7 };
  const ladoAna = { socioId: "ana", casaDestino: casaPueblo, temporada: "baja" as const, noches: 7 };

  it("por defecto no se mueven puntos", () => {
    expect(acuerdoDirecto(ladoLuis, ladoAna, false).puntos).toBe(0);
  });

  it("compensando, quien recibe más paga la diferencia sin bonus (ejemplo del documento: 385)", () => {
    const r = acuerdoDirecto(ladoLuis, ladoAna, true);
    expect(r.valorA).toBe(770);
    expect(r.valorB).toBe(385);
    expect(r.pagador).toBe("luis");
    expect(r.receptor).toBe("ana");
    expect(r.puntos).toBe(385);
  });
});

describe("cancelaciones", () => {
  it("huésped con más de 30 días: devolución íntegra", () => {
    expect(cancelarEstancia({ quien: "huesped", puntosPagados: 400, diasAntes: 40 }).devueltosHuesped).toBe(400);
  });
  it("huésped entre 30 y 8 días: 50 % y el resto se retira", () => {
    const r = cancelarEstancia({ quien: "huesped", puntosPagados: 401, diasAntes: 10 });
    expect(r.devueltosHuesped).toBe(200);
    expect(r.retirados).toBe(201);
  });
  it("huésped con 7 días o menos: todo se retira y consta en perfil", () => {
    const r = cancelarEstancia({ quien: "huesped", puntosPagados: 400, diasAntes: 7 });
    expect(r.retirados).toBe(400);
    expect(r.constaEnPerfil).toBe(true);
  });
  it("fuerza mayor: devolución íntegra sin marca", () => {
    const r = cancelarEstancia({ quien: "huesped", puntosPagados: 400, diasAntes: 2, fuerzaMayor: true });
    expect(r.devueltosHuesped).toBe(400);
    expect(r.constaEnPerfil).toBe(false);
  });
  it("anfitrión cancela: 100 % + 20 % y, con poca antelación, baja en búsquedas 3 meses", () => {
    const r = cancelarEstancia({ quien: "anfitrion", puntosPagados: 400, diasAntes: 10 });
    expect(r.compensacionHuesped).toBe(80);
    expect(r.diasBajaBusqueda).toBe(90);
    expect(r.constaEnPerfil).toBe(true);
  });
  it("anfitrión: primera vez con más de 30 días sin consecuencias; tercera en 12 meses suspende", () => {
    expect(cancelarEstancia({ quien: "anfitrion", puntosPagados: 100, diasAntes: 45 }).constaEnPerfil).toBe(false);
    expect(cancelarEstancia({ quien: "anfitrion", puntosPagados: 100, diasAntes: 45, cancelacionesAnfitrion12m: 2 }).suspension).toBe(true);
  });
});

import { requiereCuota } from "./config";
describe("cuándo se cobra la cuota", () => {
  it("huésped con puntos paga; anfitrión no", () => {
    expect(requiereCuota({ rol: "huesped", modo: "puntos", cuotaVigente: false })).toBe(true);
    expect(requiereCuota({ rol: "anfitrion", modo: "puntos", cuotaVigente: false })).toBe(false);
  });
  it("recíproco y directo se cobran al confirmar; con cuota vigente, nunca", () => {
    expect(requiereCuota({ rol: "anfitrion", modo: "reciproco", cuotaVigente: false })).toBe(true);
    expect(requiereCuota({ rol: "huesped", modo: "directo", cuotaVigente: true })).toBe(false);
  });
});

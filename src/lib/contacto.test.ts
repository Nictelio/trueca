import { describe, expect, it } from "vitest";
import { ocultarContacto, tieneContacto } from "./contacto";

describe("ocultarContacto", () => {
  it("oculta teléfonos con y sin espacios", () => {
    expect(ocultarContacto("llámame al 612 345 678")).toBe("llámame al [teléfono oculto]");
    expect(ocultarContacto("+34612345678")).toBe("[teléfono oculto]");
    expect(ocultarContacto("612-34-56-78")).toBe("[teléfono oculto]");
  });
  it("oculta correos, también escritos con arroba", () => {
    expect(ocultarContacto("ana@mail.com")).toBe("[contacto oculto]");
    expect(ocultarContacto("ana arroba mail.com")).toBe("[contacto oculto]");
  });
  it("oculta enlaces", () => {
    expect(ocultarContacto("mira www.casa.es y https://x.com/a")).toBe("mira [enlace oculto] y [enlace oculto]");
  });
  it("deja en paz fechas, plazas y precios en puntos", () => {
    const t = "¿Del 3 al 10 de julio de 2027 para 4 personas? Son 350 pts.";
    expect(ocultarContacto(t)).toBe(t);
    expect(tieneContacto(t)).toBe(false);
  });
});

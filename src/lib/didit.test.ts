import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { estadoDesdeDidit, firmaValida } from "./didit";

const secreto = "secreto-de-prueba";
const cuerpo = '{"session_id":"abc","status":"Approved","vendor_data":"u1","webhook_type":"status.updated"}';
const firma = createHmac("sha256", secreto).update(cuerpo).digest("hex");
const ahora = 1_800_000_000;

describe("webhook de Didit", () => {
  it("acepta una firma correcta y reciente", () => {
    expect(firmaValida({ cuerpo, firma, marcaTiempo: String(ahora - 10), secreto, ahora })).toBe(true);
  });
  it("acepta la firma con el secreto anterior tras rotarlo", () => {
    expect(firmaValida({ cuerpo, firma: "x", firmaAnterior: firma, marcaTiempo: String(ahora), secreto, ahora })).toBe(true);
  });
  it("rechaza cuerpo alterado, firma ausente o aviso de hace más de 5 minutos", () => {
    expect(firmaValida({ cuerpo: cuerpo.replace("Approved", "Declined"), firma, marcaTiempo: String(ahora), secreto, ahora })).toBe(false);
    expect(firmaValida({ cuerpo, firma: null, marcaTiempo: String(ahora), secreto, ahora })).toBe(false);
    expect(firmaValida({ cuerpo, firma, marcaTiempo: String(ahora - 301), secreto, ahora })).toBe(false);
    expect(firmaValida({ cuerpo, firma, marcaTiempo: String(ahora), secreto: "", ahora })).toBe(false);
  });
  it("traduce los estados", () => {
    expect(estadoDesdeDidit("Approved")).toBe("verificada");
    expect(estadoDesdeDidit("Declined")).toBe("rechazada");
    expect(estadoDesdeDidit("In Review")).toBe("pendiente");
    expect(estadoDesdeDidit("Abandoned")).toBe("pendiente");
  });
});

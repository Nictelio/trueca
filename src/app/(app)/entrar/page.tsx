import type { Metadata } from "next";
import { FormularioEntrar } from "./FormularioEntrar";
import { supabaseConfigurado } from "@/lib/supabase/config";

export const metadata: Metadata = { title: "Entrar" };

export default function Entrar() {
  return (
    <div className="px-5 pt-8 pb-8 flex flex-col gap-4">
      <header>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight mb-1.5">Entra o crea tu cuenta</h1>
        <p className="text-sm leading-relaxed text-suave">
          Te enviamos un enlace a tu correo para entrar. No hace falta contraseña. Si es la primera vez, la cuenta se
          crea sola.
        </p>
      </header>
      {supabaseConfigurado ? (
        <FormularioEntrar />
      ) : (
        <p className="bg-ocre-claro text-ocre rounded-xl p-3 text-sm">
          El registro todavía no está activado en esta versión de pruebas.
        </p>
      )}
      <p className="text-xs text-gris leading-relaxed">
        Al crear la cuenta aceptas las condiciones de uso y la política de privacidad. Para publicar una casa te
        pediremos verificar tu identidad y que la vivienda es tuya.
      </p>
    </div>
  );
}

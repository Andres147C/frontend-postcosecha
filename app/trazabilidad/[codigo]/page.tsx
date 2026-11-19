import type { Metadata } from "next";
import { TrazabilidadPublica } from "@/components/trazabilidad-publica";

export const metadata: Metadata = {
  title: "Trazabilidad del producto | AgroGestión",
  description: "Origen de la pulpa de guanábana: lote, fecha de cosecha, clasificación de la fruta y elaboración.",
};

/** Sprint 5 (HU05): página que abre el QR de la etiqueta. Pública: no pide iniciar sesión. */
export default async function Pagina(props: PageProps<"/trazabilidad/[codigo]">) {
  const { codigo } = await props.params;
  return <TrazabilidadPublica codigo={codigo} />;
}

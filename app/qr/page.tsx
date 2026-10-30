import { QrCode } from "lucide-react";
import { CodigosQr } from "@/components/codigos-qr";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function CodigosQrPage() {
  return (
    <RequierePermiso permisos={["POST_TRAZABILIDAD"]} titulo="Códigos QR">
      <div className="space-y-6">
        <Encabezado
          icono={<QrCode size={24} />}
          titulo="Códigos QR"
          descripcion="Código QR de cada lote de producto con su lote de origen, fecha de cosecha, peso y clasificación."
        />
        <CodigosQr />
      </div>
    </RequierePermiso>
  );
}

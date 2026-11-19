import { BarChart3 } from "lucide-react";
import { Reportes } from "@/components/reportes";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function ReportesPage() {
  return (
    <RequierePermiso permisos={["POST_REPORTES"]} titulo="Reportes">
      <div className="space-y-6">
        <Encabezado
          icono={<BarChart3 size={24} />}
          titulo="Reportes"
          descripcion="Producción, cosecha por lote, pérdidas, almacenamiento, procesamiento, ventas y trazabilidad, en pantalla o en PDF."
        />
        <Reportes />
      </div>
    </RequierePermiso>
  );
}

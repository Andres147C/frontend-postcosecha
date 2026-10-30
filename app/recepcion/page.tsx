import { PackageCheck } from "lucide-react";
import { Recepcion } from "@/components/recepcion";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function RecepcionPage() {
  return (
    <RequierePermiso permisos={["POST_COSECHA"]} titulo="Recepción de fruta">
      <div className="space-y-6">
        <Encabezado
          icono={<PackageCheck size={24} />}
          titulo="Recepción de fruta"
          descripcion="Cosechas finalizadas en gestión agronómica. Elige una y registra la fruta que llega a postcosecha."
        />
        <Recepcion />
      </div>
    </RequierePermiso>
  );
}

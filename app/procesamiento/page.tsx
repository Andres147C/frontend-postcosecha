import { FlaskConical } from "lucide-react";
import { Procesamiento } from "@/components/procesamiento";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function ProcesamientoPage() {
  return (
    <RequierePermiso permisos={["POST_PROCESAMIENTO"]} titulo="Procesamiento">
      <div className="space-y-6">
        <Encabezado
          icono={<FlaskConical size={24} />}
          titulo="Procesamiento"
          descripcion="Pulpado de la fruta recibida: materia prima, pulpa obtenida, rendimiento y envasado en productos."
        />
        <Procesamiento />
      </div>
    </RequierePermiso>
  );
}

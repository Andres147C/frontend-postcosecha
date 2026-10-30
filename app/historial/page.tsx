import { History } from "lucide-react";
import { Historial } from "@/components/historial";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function HistorialPage() {
  return (
    <RequierePermiso permisos={["POST_COSECHA"]} titulo="Historial de recepciones">
      <div className="space-y-6">
        <Encabezado
          icono={<History size={24} />}
          titulo="Historial de recepciones"
          descripcion="Fruta recibida por lote, planta y fecha, con la cosecha de la que proviene."
        />
        <Historial />
      </div>
    </RequierePermiso>
  );
}

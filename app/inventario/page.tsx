import { Warehouse } from "lucide-react";
import { Inventario } from "@/components/inventario";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function InventarioPage() {
  return (
    <RequierePermiso permisos={["POST_INVENTARIO"]} titulo="Inventario">
      <div className="space-y-6">
        <Encabezado
          icono={<Warehouse size={24} />}
          titulo="Inventario"
          descripcion="Productos de pulpa, existencias y movimientos de entrada y salida."
        />
        <Inventario />
      </div>
    </RequierePermiso>
  );
}

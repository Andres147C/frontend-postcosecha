import { Store } from "lucide-react";
import { Ventas } from "@/components/ventas";
import { Encabezado, RequierePermiso } from "@/components/ui";

/**
 * Comercialización (HU04): ventas de pulpa de la carrera de Alimentos.
 * La versión con clientes y pedidos (components/comercializacion.tsx) quedó
 * fuera del menú, pero se conserva.
 */
export default function ComercializacionPage() {
  return (
    <RequierePermiso permisos={["POST_COMERCIALIZACION"]} titulo="Ventas">
      <div className="space-y-6">
        <Encabezado
          icono={<Store size={24} />}
          titulo="Ventas de pulpa"
          descripcion="Productos que se sacan del congelador para vender, unidades vendidas y lo recaudado."
        />
        <Ventas />
      </div>
    </RequierePermiso>
  );
}

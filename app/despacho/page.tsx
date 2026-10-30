import { Truck } from "lucide-react";
import { Despacho } from "@/components/despacho";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function DespachoPage() {
  return (
    <RequierePermiso permisos={["POST_DESPACHO"]} titulo="Solicitudes de fruta">
      <div className="space-y-6">
        <Encabezado
          icono={<Truck size={24} />}
          titulo="Solicitudes de fruta"
          descripcion="Pedidos de Alimentos. Apruébalos, recházalos o entrega la fruta recibida, completa o por partes."
        />
        <Despacho />
      </div>
    </RequierePermiso>
  );
}

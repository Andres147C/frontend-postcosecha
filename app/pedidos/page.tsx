import { ShoppingCart } from "lucide-react";
import { Pedidos } from "@/components/pedidos";
import { Encabezado, RequierePermiso } from "@/components/ui";

export default function PedidosPage() {
  return (
    <RequierePermiso permisos={["POST_COMPRAS"]} titulo="Pedir fruta">
      <div className="space-y-6">
        <Encabezado
          icono={<ShoppingCart size={24} />}
          titulo="Pedir fruta"
          descripcion="Solicita a Agropecuaria la guanábana que necesitas para tus prácticas de procesamiento y sigue tu pedido."
        />
        <Pedidos />
      </div>
    </RequierePermiso>
  );
}

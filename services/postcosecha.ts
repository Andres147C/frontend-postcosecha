import { API_URL, ApiError, apiDescargar, apiFetch } from "./api";

/** Usuario de la sesión, con sus permisos (GET /auth/me de la API Gateway). */
export interface PerfilSesion {
  sub: number;
  nombres: string;
  apellidos: string;
  rol: string;
  permisos: string[];
}

export type Tamano = "PEQUENO" | "MEDIANO" | "GRANDE";
export type Calidad = "EXTRA" | "PRIMERA" | "SEGUNDA";

export const TAMANOS: Record<Tamano, { etiqueta: string; ayuda: string }> = {
  PEQUENO: { etiqueta: "Pequeño", ayuda: "Menos de 1 kg por fruto" },
  MEDIANO: { etiqueta: "Mediano", ayuda: "De 1 a 2 kg por fruto" },
  GRANDE: { etiqueta: "Grande", ayuda: "Más de 2 kg por fruto" },
};

export const CALIDADES: Record<Calidad, { etiqueta: string; ayuda: string }> = {
  EXTRA: { etiqueta: "Extra", ayuda: "Sin daños, forma y color uniformes" },
  PRIMERA: { etiqueta: "Primera", ayuda: "Daños leves en la cáscara" },
  SEGUNDA: { etiqueta: "Segunda", ayuda: "Daños visibles; solo para pulpa" },
};

/** Etiquetas de los valores que el estudiante eligió al registrar la cosecha. */
export const MADUREZ: Record<string, string> = { VERDE: "Verde", SAZON: "Sazón", MADURO: "Maduro" };
export const CALIDAD_COSECHA: Record<string, string> = { BUENA: "Buena", REGULAR: "Regular", MALA: "Mala" };

/** Cosecha finalizada en gestión agronómica (un registro por planta). */
export interface Cosecha {
  registro_id: number;
  tarea_id: number;
  lote_id: number;
  codigo_lote: string;
  nombre_lote: string;
  planta_id: number | null;
  codigo_planta: string | null;
  fecha_cosecha: string | null;
  frutos: number | null;
  peso_cosechado: number | null;
  frutos_descartados: number | null;
  madurez: string | null;
  calidad_cosecha: string | null;
  cosechado_por: string | null;
  /** Id de la recepción si ya se recibió; null si está pendiente. */
  recepcion_id: number | null;
}

export interface Recepcion {
  id: number;
  registro_id: number;
  fecha_recepcion: string;
  peso_recibido: number;
  perdidas: number;
  peso_util: number;
  tamano: Tamano;
  calidad: Calidad;
  observacion: string | null;
  lote_id: number;
  codigo_lote: string;
  nombre_lote: string;
  planta_id: number | null;
  codigo_planta: string | null;
  fecha_cosecha: string | null;
  frutos: number | null;
  peso_cosechado: number | null;
  registrado_por: string;
}

export interface Catalogos {
  lotes: { id: number; codigo_lote: string; nombre_lote: string }[];
  plantas: { id: number; lote_id: number; codigo_planta: string }[];
}

export interface NuevaRecepcion {
  registro_id: number;
  fecha_recepcion: string;
  peso_recibido: number;
  tamano: Tamano;
  calidad: Calidad;
  perdidas: number;
  observacion?: string;
}

// ------------------------------------------------ solicitudes de fruta

export type EstadoSolicitud = "PENDIENTE" | "APROBADA" | "PARCIAL" | "ENTREGADA" | "CERRADA" | "RECHAZADA" | "CANCELADA";

export const ESTADOS: Record<EstadoSolicitud, { etiqueta: string; clase: string }> = {
  PENDIENTE: { etiqueta: "Pendiente", clase: "bg-warning/15 text-warning-foreground dark:text-warning" },
  APROBADA: { etiqueta: "Aprobada", clase: "bg-info/10 text-info" },
  PARCIAL: { etiqueta: "Entrega parcial", clase: "bg-secondary/20 text-leaf" },
  ENTREGADA: { etiqueta: "Entregada", clase: "bg-success/10 text-success" },
  CERRADA: { etiqueta: "Cerrada", clase: "bg-muted text-muted-foreground" },
  RECHAZADA: { etiqueta: "Rechazada", clase: "bg-destructive/10 text-destructive" },
  CANCELADA: { etiqueta: "Cancelada", clase: "bg-muted text-muted-foreground" },
};

/** Estados en los que todavía falta atender algo. */
export const POR_ATENDER: EstadoSolicitud[] = ["PENDIENTE", "APROBADA", "PARCIAL"];

/** Entrega que espera que Alimentos diga si le llegó. */
export interface EntregaPorConfirmar {
  id: number;
  cantidad_kg: number;
  fecha_entrega: string;
  entregado_por: string;
}

export interface Solicitud {
  id: number;
  cantidad_kg: number;
  kg_entregados: number;
  /** Lo que Alimentos confirmó que recibió (solo eso se puede procesar). */
  kg_recibidos: number;
  por_confirmar: EntregaPorConfirmar[];
  kg_pendientes: number;
  fecha_requerida: string;
  motivo: string;
  observacion: string | null;
  estado: EstadoSolicitud;
  motivo_rechazo: string | null;
  creado_at: string;
  solicitante_id: number;
  solicitante: string;
  carrera: string | null;
  atendido_por: string | null;
}

export interface Entrega {
  id: number;
  cantidad_kg: number;
  fecha_entrega: string;
  observacion: string | null;
  entregado_por: string;
  /** POR_CONFIRMAR hasta que Alimentos confirma que le llegó (RECIBIDA) o avisa que NO_LLEGO. */
  estado_recepcion: EstadoRecepcion;
  recibido_at: string | null;
  recibido_por: string | null;
  /** Comentario al confirmar, o el motivo si no llegó. */
  observacion_recepcion: string | null;
  /** De qué recepciones (lote y planta) salió la fruta. */
  origen: { codigo_lote: string; codigo_planta: string | null; fecha_recepcion: string; kg: number }[];
}

export type EstadoRecepcion = "POR_CONFIRMAR" | "RECIBIDA" | "NO_LLEGO";

export const ESTADOS_RECEPCION: Record<EstadoRecepcion, { etiqueta: string; clase: string }> = {
  POR_CONFIRMAR: { etiqueta: "Por confirmar", clase: "bg-warning/15 text-foreground" },
  RECIBIDA: { etiqueta: "Recibida", clase: "bg-success/10 text-success" },
  NO_LLEGO: { etiqueta: "No llegó", clase: "bg-destructive/10 text-destructive" },
};

export interface Stock {
  kg_disponibles: number;
  por_lote: { lote_id: number; codigo_lote: string; nombre_lote: string; kg_disponibles: number }[];
}

// ------------------------------------------------ Sprint 3: procesamiento e inventario

/** Pedido entregado con fruta pendiente de procesar (materia prima disponible). */
export interface OrigenProceso {
  solicitud_id: number;
  motivo: string;
  solicitante: string;
  fecha_requerida: string;
  kg_recibidos: number;
  kg_procesados: number;
  kg_por_procesar: number;
  primera_entrega: string | null;
  lotes: string | null;
}

export interface Proceso {
  id: number;
  fecha_proceso: string;
  materia_prima_kg: number;
  pulpa_kg: number;
  residuo_kg: number;
  rendimiento: number;
  observacion: string | null;
  solicitud_id: number;
  motivo: string;
  responsable: string;
  envasado: { producto: string; cantidad: number }[];
}

export interface Producto {
  id: number;
  nombre_producto: string;
  presentacion: string | null;
  peso_neto_kg: number | null;
  precio_unitario: number | null;
  descripcion: string | null;
  estado: "ACTIVO" | "INACTIVO";
  stock_actual: number;
  valor_inventario: number;
  kg_en_inventario: number;
}

export type MotivoMovimiento = "PROCESO" | "VENTA" | "DEVOLUCION" | "MERMA" | "USO_PRACTICA" | "DONACION" | "AJUSTE";

export const MOTIVOS: Record<MotivoMovimiento, string> = {
  PROCESO: "Procesamiento",
  VENTA: "Venta",
  DEVOLUCION: "Devolución (no vendido o venta anulada)",
  MERMA: "Merma (dañado o vencido)",
  USO_PRACTICA: "Uso en práctica",
  DONACION: "Donación",
  AJUSTE: "Ajuste de inventario",
};

export interface Movimiento {
  id: number;
  tipo: "ENTRADA" | "SALIDA";
  motivo: MotivoMovimiento | null;
  proceso_id: number | null;
  observacion: string | null;
  fecha_movimiento: string;
  usuario: string;
  items: { producto_id: number; producto: string; cantidad: number; subtotal: number }[];
}

export interface Linea {
  producto_id: number;
  cantidad: number;
}

// ------------------------------------------------ Sprint 4: comercialización y QR

export type TipoIdentificacion = "CEDULA" | "RUC";

export interface Cliente {
  id: number;
  tipo_identificacion: TipoIdentificacion;
  identificacion: string;
  nombre: string;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  estado: "ACTIVO" | "INACTIVO";
  pedidos: number;
  comprado: number;
}

export type DatosCliente = Pick<Cliente, "tipo_identificacion" | "identificacion" | "nombre" | "estado"> & {
  telefono?: string;
  correo?: string;
  direccion?: string;
};

export type EstadoPedido = "PENDIENTE" | "CONFIRMADO" | "ENTREGADO" | "CANCELADO";

export const ESTADOS_PEDIDO: Record<EstadoPedido, { etiqueta: string; clase: string }> = {
  PENDIENTE: { etiqueta: "Pendiente", clase: "bg-warning/15 text-warning-foreground dark:text-warning" },
  CONFIRMADO: { etiqueta: "Confirmado", clase: "bg-info/10 text-info" },
  ENTREGADO: { etiqueta: "Entregado", clase: "bg-success/10 text-success" },
  CANCELADO: { etiqueta: "Cancelado", clase: "bg-muted text-muted-foreground" },
};

/** Diagrama de estados del pedido (lo valida también el servidor). */
export const TRANSICIONES: Record<EstadoPedido, EstadoPedido[]> = {
  PENDIENTE: ["CONFIRMADO", "CANCELADO"],
  CONFIRMADO: ["ENTREGADO", "CANCELADO"],
  ENTREGADO: [],
  CANCELADO: [],
};

export interface ItemPedido {
  producto_id: number;
  producto: string;
  presentacion?: string | null;
  cantidad: number;
  precio_unitario: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  fecha_pedido: string;
  estado: EstadoPedido;
  total: number;
  observacion: string | null;
  motivo_cancelacion: string | null;
  cliente_id: number;
  cliente: string;
  identificacion: string;
  registrado_por: string;
  items: ItemPedido[];
}

export interface DetallePedido {
  id: number;
  fecha_pedido: string;
  estado: EstadoPedido;
  total: number;
  observacion: string | null;
  motivo_cancelacion: string | null;
  cliente: Omit<Cliente, "estado" | "pedidos" | "comprado">;
  items: ItemPedido[];
  historial: { estado: EstadoPedido; observacion: string | null; creado_at: string; usuario: string }[];
}

/** Lote de producto: un producto envasado en un proceso. */
export interface LoteProducto {
  proceso_id: number;
  fecha_proceso: string;
  rendimiento: number;
  producto_id: number;
  producto: string;
  presentacion: string | null;
  peso_neto_kg: number | null;
  unidades: number;
  codigo: string | null;
  lotes: string | null;
}

export interface Trazabilidad {
  codigo: string;
  producto: string;
  presentacion: string | null;
  peso_neto_kg: number | null;
  descripcion: string | null;
  proceso_id: number;
  fecha_proceso: string;
  materia_prima_kg: number;
  pulpa_kg: number;
  rendimiento: number;
  unidades: number;
  origen: {
    codigo_lote: string;
    nombre_lote: string;
    codigo_planta: string | null;
    fecha_cosecha: string | null;
    fecha_recepcion: string;
    tamano: Tamano;
    calidad: Calidad;
    kg: number;
  }[];
}

// ------------------------------------------------ Sprint 4 (ajuste): ventas de Alimentos

export type EstadoVenta = "EN_CURSO" | "FINALIZADA" | "ANULADA";

export const ESTADOS_VENTA: Record<EstadoVenta, { etiqueta: string; clase: string }> = {
  EN_CURSO: { etiqueta: "En curso", clase: "bg-warning/15 text-warning-foreground dark:text-warning" },
  FINALIZADA: { etiqueta: "Finalizada", clase: "bg-success/10 text-success" },
  ANULADA: { etiqueta: "Anulada", clase: "bg-muted text-muted-foreground" },
};

export interface ItemVenta {
  producto_id: number;
  producto: string;
  presentacion: string | null;
  unidades_sacadas: number;
  unidades_vendidas: number | null;
  precio_unitario: number;
}

export interface Venta {
  id: number;
  fecha_venta: string;
  lugar: string;
  observacion: string | null;
  estado: EstadoVenta;
  total_esperado: number | null;
  total_recaudado: number | null;
  motivo_anulacion: string | null;
  responsable: string;
  finalizado_at: string | null;
  items: ItemVenta[];
}

export interface DatosVenta {
  fecha_venta: string;
  lugar: string;
  observacion?: string;
  items: Linea[];
}

/** Arma ?a=1&b=2 sin los filtros vacíos. */
const consulta = (filtros: Record<string, string | number | boolean | undefined>) => {
  const p = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== "" && valor !== false) p.set(clave, String(valor));
  }
  const texto = p.toString();
  return texto ? `?${texto}` : "";
};

/** API del módulo de postcosecha (API Gateway → microservicio de recepción). */
// ------------------------------------------------ Sprint 5: reportes y trazabilidad pública

export type TipoReporte = "produccion" | "cosecha_lote" | "perdidas" | "almacenamiento" | "procesamiento" | "ventas" | "trazabilidad";

export interface ColumnaReporte {
  clave: string;
  titulo: string;
  tipo: "texto" | "numero" | "kg" | "usd" | "pct" | "fecha";
}

export interface Reporte {
  tipo: TipoReporte;
  titulo: string;
  desde: string;
  hasta: string;
  generado_at: string;
  columnas: ColumnaReporte[];
  filas: Record<string, string | number | null>[];
  totales: Record<string, string | number | null> | null;
  resumen: { titulo: string; valor: string }[];
}

/** Lo que ve cualquier persona al escanear el QR de la etiqueta (sin sesión). */
export interface TrazabilidadPublica {
  codigo: string;
  producto: string;
  presentacion: string | null;
  peso_neto_kg: number | null;
  descripcion: string | null;
  fecha_elaboracion: string;
  rendimiento: number | null;
  cosecha_desde: string | null;
  cosecha_hasta: string | null;
  origen: {
    lote: string;
    nombre_lote: string;
    planta: string | null;
    fecha_cosecha: string | null;
    fecha_recepcion: string;
    tamano: Tamano;
    calidad: Calidad;
    kg: number;
  }[];
  /** Cuidado de cada planta de origen en los 12 meses previos a la cosecha (gestión agronómica y sanidad). */
  manejo: ManejoPlanta[];
}

export interface CasoSanidad {
  tipo: string;
  nombre: string;
  nombre_cientifico: string | null;
  severidad: string | null;
  fecha_deteccion: string;
  validado: boolean;
  tratamientos: { fecha: string; producto: string; dosis: string | null }[];
  seguimientos: { fecha: string; resultado: string | null; severidad: string | null }[];
}

export interface ManejoPlanta {
  lote: string;
  planta: string | null;
  fecha_cosecha: string | null;
  desde: string | null;
  sanidad: CasoSanidad[];
  labores: { labor: string; fecha: string; detalle: string[] }[];
}

/** Consulta pública: no lleva token (la página se abre desde el celular de cualquier persona). */
export async function trazabilidadPublica(codigo: string): Promise<TrazabilidadPublica> {
  let r: Response;
  try {
    r = await fetch(`${API_URL}/publico/trazabilidad/${encodeURIComponent(codigo)}`);
  } catch {
    throw new ApiError("No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo.", 0);
  }
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(r.status === 404 ? "No encontramos ese código. Revisa que esté bien escrito." : datos.message || "Ocurrió un error en el servidor", r.status);
  return datos as TrazabilidadPublica;
}

export const postcosecha = {
  perfil: () => apiFetch<PerfilSesion>("/auth/me"),
  catalogos: () => apiFetch<Catalogos>("/postcosecha/catalogos"),
  cosechas: (filtros: { lote_id?: number; desde?: string; hasta?: string; pendientes?: boolean }) =>
    apiFetch<Cosecha[]>(`/postcosecha/cosechas${consulta(filtros)}`),
  registrar: (datos: NuevaRecepcion) =>
    apiFetch<{ id: number }>("/postcosecha/recepciones", { method: "POST", body: JSON.stringify(datos) }),
  recepciones: (filtros: { lote_id?: number; planta_id?: number; desde?: string; hasta?: string }) =>
    apiFetch<Recepcion[]>(`/postcosecha/recepciones${consulta(filtros)}`),

  stock: () => apiFetch<Stock>("/postcosecha/stock"),
  solicitudes: (todas = false) => apiFetch<Solicitud[]>(`/postcosecha/solicitudes${consulta({ todas })}`),
  solicitud: (id: number) => apiFetch<Solicitud & { entregas: Entrega[] }>(`/postcosecha/solicitudes/${id}`),
  solicitar: (datos: { cantidad_kg: number; fecha_requerida: string; motivo: string; observacion?: string }) =>
    apiFetch<{ id: number }>("/postcosecha/solicitudes", { method: "POST", body: JSON.stringify(datos) }),
  cancelar: (id: number) => apiFetch<{ ok: boolean }>(`/postcosecha/solicitudes/${id}/cancelar`, { method: "PATCH" }),
  aprobar: (id: number) => apiFetch<{ ok: boolean }>(`/postcosecha/solicitudes/${id}/aprobar`, { method: "PATCH" }),
  rechazar: (id: number, motivo: string) =>
    apiFetch<{ ok: boolean }>(`/postcosecha/solicitudes/${id}/rechazar`, { method: "PATCH", body: JSON.stringify({ motivo }) }),
  entregar: (id: number, datos: { cantidad_kg: number; fecha_entrega: string; observacion?: string }) =>
    apiFetch<{ id: number; estado: EstadoSolicitud }>(`/postcosecha/solicitudes/${id}/entregas`, {
      method: "POST",
      body: JSON.stringify(datos),
    }),
  cerrar: (id: number) => apiFetch<{ ok: boolean }>(`/postcosecha/solicitudes/${id}/cerrar`, { method: "PATCH" }),
  /** Alimentos confirma que la entrega le llegó (comentario opcional). */
  confirmarEntrega: (entregaId: number, observacion?: string) =>
    apiFetch<{ ok: boolean }>(`/postcosecha/entregas/${entregaId}/recibida`, { method: "PATCH", body: JSON.stringify({ observacion }) }),
  /** Alimentos avisa que la entrega no le llegó: la fruta vuelve a estar disponible. */
  reportarEntrega: (entregaId: number, observacion: string) =>
    apiFetch<{ ok: boolean; estado: EstadoSolicitud }>(`/postcosecha/entregas/${entregaId}/no-llego`, {
      method: "PATCH",
      body: JSON.stringify({ observacion }),
    }),

  origenesProceso: () => apiFetch<OrigenProceso[]>("/postcosecha/procesamiento/origenes"),
  procesos: (filtros: { desde?: string; hasta?: string }) => apiFetch<Proceso[]>(`/postcosecha/procesos${consulta(filtros)}`),
  registrarProceso: (datos: {
    solicitud_id: number;
    fecha_proceso: string;
    materia_prima_kg: number;
    pulpa_kg: number;
    observacion?: string;
    envasado: Linea[];
  }) =>
    apiFetch<{ id: number; rendimiento: number; pulpa_envasada_kg: number }>("/postcosecha/procesos", {
      method: "POST",
      body: JSON.stringify(datos),
    }),
  productos: (activos = false) => apiFetch<Producto[]>(`/postcosecha/productos${consulta({ activos })}`),
  guardarProducto: (
    id: number | null,
    datos: Pick<Producto, "nombre_producto" | "presentacion" | "peso_neto_kg" | "precio_unitario" | "descripcion" | "estado">,
  ) =>
    apiFetch<{ id: number }>(id ? `/postcosecha/productos/${id}` : "/postcosecha/productos", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(datos),
    }),
  movimientos: (filtros: { producto_id?: number; tipo?: string; desde?: string; hasta?: string }) =>
    apiFetch<Movimiento[]>(`/postcosecha/movimientos${consulta(filtros)}`),
  registrarMovimiento: (datos: { tipo: "ENTRADA" | "SALIDA"; motivo: MotivoMovimiento; observacion?: string; items: Linea[] }) =>
    apiFetch<{ id: number }>("/postcosecha/movimientos", { method: "POST", body: JSON.stringify(datos) }),

  clientes: (activos = false) => apiFetch<Cliente[]>(`/postcosecha/clientes${consulta({ activos })}`),
  guardarCliente: (id: number | null, datos: DatosCliente) =>
    apiFetch<{ id: number }>(id ? `/postcosecha/clientes/${id}` : "/postcosecha/clientes", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(datos),
    }),
  pedidos: (filtros: { estado?: EstadoPedido; cliente_id?: number; desde?: string; hasta?: string }) =>
    apiFetch<Pedido[]>(`/postcosecha/pedidos${consulta(filtros)}`),
  pedido: (id: number) => apiFetch<DetallePedido>(`/postcosecha/pedidos/${id}`),
  crearPedido: (datos: {
    cliente_id: number;
    fecha_pedido: string;
    observacion?: string;
    items: { producto_id: number; cantidad: number; precio_unitario: number }[];
  }) => apiFetch<{ id: number; total: number }>("/postcosecha/pedidos", { method: "POST", body: JSON.stringify(datos) }),
  cambiarEstadoPedido: (id: number, estado: EstadoPedido, observacion?: string) =>
    apiFetch<{ id: number; estado: EstadoPedido }>(`/postcosecha/pedidos/${id}/estado`, {
      method: "PATCH",
      body: JSON.stringify({ estado, observacion }),
    }),

  ventas: (filtros: { estado?: EstadoVenta; desde?: string; hasta?: string } = {}) =>
    apiFetch<Venta[]>(`/postcosecha/ventas${consulta(filtros)}`),
  guardarVenta: (id: number | null, datos: DatosVenta) =>
    apiFetch<{ id: number }>(id ? `/postcosecha/ventas/${id}` : "/postcosecha/ventas", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(datos),
    }),
  finalizarVenta: (id: number, datos: { items: { producto_id: number; vendidas: number }[]; total_recaudado: number; observacion?: string }) =>
    apiFetch<{ id: number; total_esperado: number; total_recaudado: number }>(`/postcosecha/ventas/${id}/finalizar`, {
      method: "PATCH",
      body: JSON.stringify(datos),
    }),
  anularVenta: (id: number, motivo: string) =>
    apiFetch<{ id: number }>(`/postcosecha/ventas/${id}/anular`, { method: "PATCH", body: JSON.stringify({ motivo }) }),

  lotesProducto: () => apiFetch<LoteProducto[]>("/postcosecha/trazabilidad/lotes"),
  generarQr: (proceso_id: number, producto_id: number) =>
    apiFetch<{ codigo: string; nuevo: boolean }>("/postcosecha/trazabilidad/qr", {
      method: "POST",
      body: JSON.stringify({ proceso_id, producto_id }),
    }),
  trazabilidad: (codigo: string) => apiFetch<Trazabilidad>(`/postcosecha/trazabilidad/${encodeURIComponent(codigo)}`),

  reportes: () => apiFetch<{ tipo: TipoReporte; titulo: string }[]>("/postcosecha/reportes"),
  reporte: (tipo: TipoReporte, desde: string, hasta: string) => apiFetch<Reporte>(`/postcosecha/reportes/${tipo}${consulta({ desde, hasta })}`),
  reportePdf: (tipo: TipoReporte, desde: string, hasta: string) => apiDescargar(`/postcosecha/reportes/${tipo}/pdf${consulta({ desde, hasta })}`),
};

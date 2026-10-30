"use client";

import { useState } from "react";
import {
  Ban,
  Building2,
  CheckCircle2,
  ClipboardList,
  DollarSign,
  Eye,
  Hourglass,
  Pencil,
  Plus,
  ShoppingBag,
  Trash2,
  Truck,
  User,
  Users,
} from "lucide-react";
import {
  Cliente,
  ESTADOS_PEDIDO,
  EstadoPedido,
  Pedido,
  Producto,
  TRANSICIONES,
  TipoIdentificacion,
  postcosecha,
} from "@/services/postcosecha";
import { fechaCorta, hoy } from "@/lib/fechas";
import { identificacionValida } from "@/lib/identificacion";
import {
  Campo,
  Cargando,
  ErrorCarga,
  Indicador,
  Modal,
  Vacio,
  claseBoton,
  claseBotonSecundario,
  claseControl,
  mensajeError,
  useAvisos,
  useCarga,
} from "./ui";

export const dolares = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : n.toLocaleString("es-EC", { style: "currency", currency: "USD" });

const redondear = (n: number) => Math.round(n * 100) / 100;

function EstadoPedidoBadge({ estado }: { estado: EstadoPedido }) {
  const e = ESTADOS_PEDIDO[estado];
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${e.clase}`}>{e.etiqueta}</span>;
}

/** Botón de cada transición permitida del pedido. */
const ACCIONES: Record<EstadoPedido, { etiqueta: string; icono: React.ReactNode; principal: boolean }> = {
  CONFIRMADO: { etiqueta: "Confirmar venta", icono: <CheckCircle2 size={14} />, principal: true },
  ENTREGADO: { etiqueta: "Marcar entregado", icono: <Truck size={14} />, principal: true },
  CANCELADO: { etiqueta: "Cancelar", icono: <Ban size={14} />, principal: false },
  PENDIENTE: { etiqueta: "", icono: null, principal: false },
};

/** HU04: clientes, pedidos y estado de las ventas. */
export function Comercializacion() {
  const [vista, setVista] = useState<"pedidos" | "clientes">("pedidos");
  const [filtro, setFiltro] = useState<EstadoPedido | "">("");
  const [nuevoPedido, setNuevoPedido] = useState(false);
  const [cliente, setCliente] = useState<Cliente | "nuevo" | null>(null);
  const [cambio, setCambio] = useState<{ pedido: Pedido; estado: EstadoPedido } | null>(null);
  const [detalle, setDetalle] = useState<number | null>(null);
  const { mostrar, nodo: avisos } = useAvisos();
  const pedidos = useCarga(() => postcosecha.pedidos({}), []);
  const clientes = useCarga(() => postcosecha.clientes(false), []);

  const todos = pedidos.datos ?? [];
  const lista = filtro ? todos.filter((p) => p.estado === filtro) : todos;
  const ingresos = todos.filter((p) => p.estado === "ENTREGADO").reduce((s, p) => s + p.total, 0);
  const porEntregar = todos.filter((p) => p.estado === "CONFIRMADO").reduce((s, p) => s + p.total, 0);
  const pendientes = todos.filter((p) => p.estado === "PENDIENTE").length;
  const recargar = () => {
    pedidos.recargar();
    clientes.recargar();
  };

  return (
    <div className="space-y-6">
      {avisos}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador titulo="Ingresos (pedidos entregados)" valor={dolares(ingresos)} icono={<DollarSign size={20} />} />
        <Indicador titulo="Ventas confirmadas por entregar" valor={dolares(porEntregar)} icono={<Truck size={20} />} />
        <Indicador titulo="Pedidos pendientes de confirmar" valor={String(pendientes)} icono={<Hourglass size={20} />} />
        <Indicador
          titulo="Clientes activos"
          valor={String((clientes.datos ?? []).filter((c) => c.estado === "ACTIVO").length)}
          icono={<Users size={20} />}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1.5 rounded-xl bg-muted/60 p-1">
          {(["pedidos", "clientes"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setVista(v)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                vista === v ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" onClick={() => setCliente("nuevo")} className={claseBotonSecundario}>
            <Plus size={16} /> Nuevo cliente
          </button>
          <button type="button" onClick={() => setNuevoPedido(true)} className={claseBoton}>
            <ShoppingBag size={16} /> Nuevo pedido
          </button>
        </div>
      </div>

      {vista === "pedidos" ? (
        <>
          <div className="flex flex-wrap gap-1.5">
            {(["", "PENDIENTE", "CONFIRMADO", "ENTREGADO", "CANCELADO"] as const).map((e) => (
              <button
                key={e || "todos"}
                type="button"
                onClick={() => setFiltro(e)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  filtro === e ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {e ? ESTADOS_PEDIDO[e].etiqueta : "Todos"}
                <span className="ml-1 opacity-70">{e ? todos.filter((p) => p.estado === e).length : todos.length}</span>
              </button>
            ))}
          </div>
          {pedidos.error && !pedidos.datos ? (
            <ErrorCarga mensaje={pedidos.error} onReintentar={pedidos.recargar} />
          ) : !pedidos.datos ? (
            <Cargando />
          ) : lista.length === 0 ? (
            <Vacio
              icono={<ClipboardList size={22} />}
              titulo={filtro ? "No hay pedidos en este estado" : "Aún no hay pedidos"}
              texto="Registra el pedido de un cliente con los productos, cantidades y precios."
            />
          ) : (
            <ul className="space-y-3">
              {lista.map((p) => (
                <li key={p.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-foreground">Pedido #{p.id}</span>
                        <EstadoPedidoBadge estado={p.estado} />
                        <span className="text-xs text-muted-foreground">{fechaCorta(p.fecha_pedido, true)}</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-foreground">{p.cliente}</p>
                      <p className="text-xs text-muted-foreground">
                        {(p.items ?? []).map((i) => `${i.cantidad} × ${i.producto}`).join(" · ")}
                      </p>
                      {p.motivo_cancelacion && (
                        <p className="mt-1 text-xs text-muted-foreground">Cancelado: “{p.motivo_cancelacion}”</p>
                      )}
                    </div>
                    <p className="text-lg font-black tabular-nums text-foreground">{dolares(p.total)}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap justify-end gap-2">
                    <button type="button" onClick={() => setDetalle(p.id)} className={`${claseBotonSecundario} h-9 px-3 text-xs`}>
                      <Eye size={14} /> Detalle
                    </button>
                    {TRANSICIONES[p.estado].map((e) => (
                      <button
                        key={e}
                        type="button"
                        onClick={() => setCambio({ pedido: p, estado: e })}
                        className={`${ACCIONES[e].principal ? claseBoton : claseBotonSecundario} h-9 px-3 text-xs`}
                      >
                        {ACCIONES[e].icono} {ACCIONES[e].etiqueta}
                      </button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : clientes.error && !clientes.datos ? (
        <ErrorCarga mensaje={clientes.error} onReintentar={clientes.recargar} />
      ) : !clientes.datos ? (
        <Cargando />
      ) : clientes.datos.length === 0 ? (
        <Vacio icono={<Users size={22} />} titulo="No hay clientes" texto="Registra personas o empresas con su cédula o RUC." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-xs font-semibold text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Contacto</th>
                <th className="px-4 py-3 text-right">Pedidos</th>
                <th className="px-4 py-3 text-right">Comprado</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {clientes.datos.map((c) => (
                <tr key={c.id} className={`transition-colors hover:bg-muted/40 ${c.estado === "INACTIVO" ? "opacity-60" : ""}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        {c.tipo_identificacion === "RUC" ? <Building2 size={15} /> : <User size={15} />}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground">{c.nombre}</p>
                        <p className="text-xs text-muted-foreground">
                          {c.tipo_identificacion === "RUC" ? "RUC" : "Cédula"} {c.identificacion}
                          {c.estado === "INACTIVO" && " · inactivo"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    <p>{c.telefono ?? "—"}</p>
                    <p>{c.correo ?? ""}</p>
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums">{c.pedidos}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">{dolares(c.comprado)}</td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => setCliente(c)} className={`${claseBotonSecundario} h-9 px-3 text-xs`} aria-label="Editar cliente">
                      <Pencil size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {nuevoPedido && (
        <FormularioPedido
          clientes={(clientes.datos ?? []).filter((c) => c.estado === "ACTIVO")}
          onNuevoCliente={() => setCliente("nuevo")}
          onCerrar={() => setNuevoPedido(false)}
          onHecho={(id) => {
            setNuevoPedido(false);
            mostrar(`Pedido #${id} registrado`);
            recargar();
          }}
        />
      )}
      {cliente && (
        <FormularioCliente
          cliente={cliente === "nuevo" ? null : cliente}
          onCerrar={() => setCliente(null)}
          onHecho={() => {
            setCliente(null);
            mostrar("Cliente guardado");
            clientes.recargar();
          }}
        />
      )}
      {cambio && (
        <CambiarEstado
          pedido={cambio.pedido}
          estado={cambio.estado}
          onCerrar={() => setCambio(null)}
          onHecho={() => {
            mostrar(`Pedido #${cambio.pedido.id}: ${ESTADOS_PEDIDO[cambio.estado].etiqueta.toLowerCase()}`);
            setCambio(null);
            recargar();
          }}
        />
      )}
      {detalle !== null && <DetallePedidoModal id={detalle} onCerrar={() => setDetalle(null)} />}
    </div>
  );
}

function FormularioCliente({ cliente, onCerrar, onHecho }: { cliente: Cliente | null; onCerrar: () => void; onHecho: () => void }) {
  const [tipo, setTipo] = useState<TipoIdentificacion>(cliente?.tipo_identificacion ?? "CEDULA");
  const [identificacion, setIdentificacion] = useState(cliente?.identificacion ?? "");
  const [nombre, setNombre] = useState(cliente?.nombre ?? "");
  const [telefono, setTelefono] = useState(cliente?.telefono ?? "");
  const [correo, setCorreo] = useState(cliente?.correo ?? "");
  const [direccion, setDireccion] = useState(cliente?.direccion ?? "");
  const [activo, setActivo] = useState(cliente ? cliente.estado === "ACTIVO" : true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const largo = tipo === "RUC" ? 13 : 10;
  const errorId =
    identificacion.length === 0
      ? null
      : identificacion.length !== largo
        ? `${tipo === "RUC" ? "El RUC" : "La cédula"} debe tener ${largo} dígitos`
        : !identificacionValida(tipo, identificacion)
          ? `${tipo === "RUC" ? "El RUC" : "La cédula"} no es válido${tipo === "RUC" ? "" : "a"}`
          : null;
  const errorTelefono = telefono && !/^\+?[0-9 ]{7,15}$/.test(telefono) ? "Solo números (7 a 15)" : null;
  const errorCorreo = correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo) ? "Correo no válido" : null;
  const valido = identificacion.length === largo && !errorId && nombre.trim().length >= 3 && !errorTelefono && !errorCorreo;

  const guardar = async () => {
    setGuardando(true);
    setError("");
    try {
      await postcosecha.guardarCliente(cliente?.id ?? null, {
        tipo_identificacion: tipo,
        identificacion,
        nombre: nombre.trim(),
        telefono: telefono.trim() || undefined,
        correo: correo.trim() || undefined,
        direccion: direccion.trim() || undefined,
        estado: activo ? "ACTIVO" : "INACTIVO",
      });
      onHecho();
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      titulo={cliente ? "Editar cliente" : "Nuevo cliente"}
      subtitulo="Persona (cédula) o empresa (RUC)."
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="button" onClick={guardar} disabled={!valido || guardando} className={claseBoton}>
            {guardando ? "Guardando…" : "Guardar"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
          <Campo etiqueta="Identificación">
            <select
              value={tipo}
              onChange={(e) => {
                setTipo(e.target.value as TipoIdentificacion);
                setIdentificacion("");
              }}
              className={claseControl}
            >
              <option value="CEDULA">Cédula</option>
              <option value="RUC">RUC</option>
            </select>
          </Campo>
          <Campo etiqueta={tipo === "RUC" ? "RUC (13 dígitos)" : "Cédula (10 dígitos)"}>
            <input
              value={identificacion}
              inputMode="numeric"
              maxLength={largo}
              onChange={(e) => setIdentificacion(e.target.value.replace(/\D/g, "").slice(0, largo))}
              className={`${claseControl} tabular-nums ${errorId ? "border-destructive" : ""}`}
              aria-invalid={!!errorId}
            />
            {errorId && <span className="text-[11px] font-medium text-destructive">{errorId}</span>}
          </Campo>
        </div>
        <Campo etiqueta={tipo === "RUC" ? "Razón social" : "Nombres y apellidos"}>
          <input value={nombre} maxLength={150} onChange={(e) => setNombre(e.target.value)} className={claseControl} />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Teléfono (opcional)">
            <input value={telefono} inputMode="tel" maxLength={15} onChange={(e) => setTelefono(e.target.value)} className={claseControl} />
            {errorTelefono && <span className="text-[11px] font-medium text-destructive">{errorTelefono}</span>}
          </Campo>
          <Campo etiqueta="Correo (opcional)">
            <input value={correo} type="email" maxLength={120} onChange={(e) => setCorreo(e.target.value)} className={claseControl} />
            {errorCorreo && <span className="text-[11px] font-medium text-destructive">{errorCorreo}</span>}
          </Campo>
        </div>
        <Campo etiqueta="Dirección (opcional)">
          <input value={direccion} maxLength={250} onChange={(e) => setDireccion(e.target.value)} className={claseControl} />
        </Campo>
        {cliente && (
          <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-foreground">
            <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
            Cliente activo (se le pueden registrar pedidos)
          </label>
        )}
      </div>
    </Modal>
  );
}

type LineaForm = { producto_id: string; cantidad: string; precio: string };

function FormularioPedido({
  clientes,
  onNuevoCliente,
  onCerrar,
  onHecho,
}: {
  clientes: Cliente[];
  onNuevoCliente: () => void;
  onCerrar: () => void;
  onHecho: (id: number) => void;
}) {
  const productos = useCarga(() => postcosecha.productos(true), []);
  const [clienteId, setClienteId] = useState("");
  const [fecha, setFecha] = useState(hoy());
  const [lineas, setLineas] = useState<LineaForm[]>([{ producto_id: "", cantidad: "", precio: "" }]);
  const [observacion, setObservacion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const disponibles = (productos.datos ?? []).filter((p) => p.stock_actual > 0);
  const buscar = (id: string): Producto | undefined => disponibles.find((p) => p.id === Number(id));
  const cambiar = (i: number, cambios: Partial<LineaForm>) => setLineas((ls) => ls.map((x, j) => (j === i ? { ...x, ...cambios } : x)));
  const total = redondear(lineas.reduce((s, l) => s + (Number(l.cantidad) || 0) * (Number(l.precio) || 0), 0));

  const errorLineas = lineas.some((l) => !l.producto_id)
    ? "Elige el producto de cada línea"
    : new Set(lineas.map((l) => l.producto_id)).size !== lineas.length
      ? "No repitas un producto"
      : lineas.some((l) => !Number.isInteger(Number(l.cantidad)) || Number(l.cantidad) <= 0)
        ? "La cantidad debe ser un entero mayor que 0"
        : lineas.some((l) => Number(l.cantidad) > (buscar(l.producto_id)?.stock_actual ?? 0))
          ? "La cantidad no puede ser mayor que las existencias"
          : lineas.some((l) => !(Number(l.precio) > 0) || !/^\d+(\.\d{1,2})?$/.test(l.precio))
            ? "El precio unitario debe ser mayor que 0 (hasta 2 decimales)"
            : null;
  const errorFecha = !fecha ? "Indica la fecha" : fecha > hoy() ? "No puede ser posterior a hoy" : null;
  const valido = !!clienteId && !errorLineas && !errorFecha;

  const guardar = async () => {
    setGuardando(true);
    setError("");
    try {
      const r = await postcosecha.crearPedido({
        cliente_id: Number(clienteId),
        fecha_pedido: fecha,
        observacion: observacion.trim() || undefined,
        items: lineas.map((l) => ({ producto_id: Number(l.producto_id), cantidad: Number(l.cantidad), precio_unitario: Number(l.precio) })),
      });
      onHecho(r.id);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      ancho="max-w-2xl"
      titulo="Nuevo pedido"
      subtitulo="Queda pendiente; los productos salen del inventario al confirmar la venta."
      onCerrar={onCerrar}
      pie={
        <>
          <p className="mr-auto text-sm text-muted-foreground">
            Total <span className="text-lg font-black tabular-nums text-foreground">{dolares(total)}</span>
          </p>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="button" onClick={guardar} disabled={!valido || guardando} className={claseBoton}>
            {guardando ? "Guardando…" : "Registrar pedido"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-[1fr_170px]">
          <Campo etiqueta="Cliente">
            <div className="flex gap-2">
              <select value={clienteId} onChange={(e) => setClienteId(e.target.value)} className={claseControl}>
                <option value="">Elige el cliente</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre} ({c.identificacion})
                  </option>
                ))}
              </select>
              <button type="button" onClick={onNuevoCliente} className={`${claseBotonSecundario} shrink-0 px-3`} aria-label="Nuevo cliente" title="Nuevo cliente">
                <Plus size={16} />
              </button>
            </div>
          </Campo>
          <Campo etiqueta="Fecha del pedido">
            <input type="date" value={fecha} max={hoy()} onChange={(e) => setFecha(e.target.value)} className={claseControl} />
            {errorFecha && <span className="text-[11px] font-medium text-destructive">{errorFecha}</span>}
          </Campo>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-xs font-bold text-foreground">Productos</legend>
          {productos.error && !productos.datos ? (
            <ErrorCarga mensaje={productos.error} onReintentar={productos.recargar} />
          ) : !productos.datos ? (
            <Cargando texto="Cargando productos…" />
          ) : disponibles.length === 0 ? (
            <p className="rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">No hay productos con existencias para vender.</p>
          ) : (
            <>
              <div className="hidden grid-cols-[1fr_90px_110px_90px_40px] gap-2 px-1 text-[11px] font-semibold text-muted-foreground sm:grid">
                <span>Producto</span>
                <span>Cantidad</span>
                <span>Precio unit.</span>
                <span className="text-right">Subtotal</span>
              </div>
              {lineas.map((l, i) => {
                const prod = buscar(l.producto_id);
                const subtotal = redondear((Number(l.cantidad) || 0) * (Number(l.precio) || 0));
                return (
                  <div key={i} className="grid grid-cols-[1fr_1fr] gap-2 sm:grid-cols-[1fr_90px_110px_90px_40px] sm:items-center">
                    <select
                      value={l.producto_id}
                      onChange={(e) => {
                        const p = buscar(e.target.value);
                        cambiar(i, { producto_id: e.target.value, precio: p?.precio_unitario ? String(p.precio_unitario) : "" });
                      }}
                      className={`${claseControl} col-span-2 sm:col-span-1`}
                      aria-label="Producto"
                    >
                      <option value="">Elige el producto</option>
                      {disponibles.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nombre_producto} (hay {p.stock_actual})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max={prod?.stock_actual}
                      step="1"
                      value={l.cantidad}
                      onChange={(e) => cambiar(i, { cantidad: e.target.value })}
                      className={claseControl}
                      placeholder="Cant."
                      aria-label="Cantidad"
                    />
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0.01"
                      step="0.01"
                      value={l.precio}
                      onChange={(e) => cambiar(i, { precio: e.target.value })}
                      className={claseControl}
                      placeholder="USD"
                      aria-label="Precio unitario"
                    />
                    <span className="text-right text-sm font-semibold tabular-nums text-foreground">{dolares(subtotal)}</span>
                    {lineas.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => setLineas((ls) => ls.filter((_, j) => j !== i))}
                        className={`${claseBotonSecundario} px-0`}
                        aria-label="Quitar producto"
                      >
                        <Trash2 size={15} />
                      </button>
                    ) : (
                      <span />
                    )}
                  </div>
                );
              })}
              {errorLineas && <p className="text-xs font-medium text-destructive">{errorLineas}</p>}
              {lineas.length < disponibles.length && (
                <button
                  type="button"
                  onClick={() => setLineas((ls) => [...ls, { producto_id: "", cantidad: "", precio: "" }])}
                  className={`${claseBotonSecundario} h-9 text-xs`}
                >
                  <Plus size={14} /> Agregar producto
                </button>
              )}
            </>
          )}
        </fieldset>
        <Campo etiqueta="Observación (opcional)">
          <textarea value={observacion} maxLength={500} rows={2} onChange={(e) => setObservacion(e.target.value)} className={`${claseControl} h-auto py-2`} />
        </Campo>
      </div>
    </Modal>
  );
}

function CambiarEstado({
  pedido,
  estado,
  onCerrar,
  onHecho,
}: {
  pedido: Pedido;
  estado: EstadoPedido;
  onCerrar: () => void;
  onHecho: () => void;
}) {
  const [observacion, setObservacion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const cancelar = estado === "CANCELADO";
  const items = (pedido.items ?? []).map((i) => `${i.cantidad} × ${i.producto}`).join(", ");

  const aviso =
    estado === "CONFIRMADO"
      ? `Se descontarán del inventario: ${items}.`
      : estado === "ENTREGADO"
        ? "El cliente recibió los productos; la venta se cuenta en los ingresos."
        : pedido.estado === "CONFIRMADO"
          ? `Los productos vuelven al inventario: ${items}.`
          : "El pedido no había descontado nada del inventario.";

  const guardar = async () => {
    setGuardando(true);
    setError("");
    try {
      await postcosecha.cambiarEstadoPedido(pedido.id, estado, observacion.trim() || undefined);
      onHecho();
    } catch (e) {
      setError(mensajeError(e));
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      titulo={`${ACCIONES[estado].etiqueta} · pedido #${pedido.id}`}
      subtitulo={`${pedido.cliente} · ${dolares(pedido.total)}`}
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Volver
          </button>
          <button
            type="button"
            onClick={guardar}
            disabled={guardando || (cancelar && !observacion.trim())}
            className={cancelar ? claseBoton.replace("bg-primary", "bg-destructive").replace("text-primary-foreground", "text-white") : claseBoton}
          >
            {guardando ? "Guardando…" : ACCIONES[estado].etiqueta}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
        <p className="rounded-xl bg-muted/60 p-3 text-sm text-foreground">{aviso}</p>
        <Campo etiqueta={cancelar ? "Motivo de la cancelación (obligatorio)" : "Observación (opcional)"}>
          <textarea value={observacion} maxLength={500} rows={2} onChange={(e) => setObservacion(e.target.value)} className={`${claseControl} h-auto py-2`} />
        </Campo>
      </div>
    </Modal>
  );
}

function DetallePedidoModal({ id, onCerrar }: { id: number; onCerrar: () => void }) {
  const detalle = useCarga(() => postcosecha.pedido(id), [id]);
  const d = detalle.datos;
  return (
    <Modal abierto ancho="max-w-2xl" titulo={`Pedido #${id}`} subtitulo={d ? `${fechaCorta(d.fecha_pedido, true)} · ${dolares(d.total)}` : undefined} onCerrar={onCerrar}>
      {detalle.error && !d ? (
        <ErrorCarga mensaje={detalle.error} onReintentar={detalle.recargar} />
      ) : !d ? (
        <Cargando />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-muted/50 p-4">
            <div className="text-sm">
              <p className="font-bold text-foreground">{d.cliente.nombre}</p>
              <p className="text-xs text-muted-foreground">
                {d.cliente.tipo_identificacion === "RUC" ? "RUC" : "Cédula"} {d.cliente.identificacion}
                {d.cliente.telefono && ` · ${d.cliente.telefono}`}
                {d.cliente.correo && ` · ${d.cliente.correo}`}
              </p>
              {d.cliente.direccion && <p className="text-xs text-muted-foreground">{d.cliente.direccion}</p>}
            </div>
            <EstadoPedidoBadge estado={d.estado} />
          </div>
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="py-2 text-left font-semibold">Producto</th>
                <th className="py-2 text-right font-semibold">Cant.</th>
                <th className="py-2 text-right font-semibold">Precio</th>
                <th className="py-2 text-right font-semibold">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {d.items.map((i) => (
                <tr key={i.producto_id}>
                  <td className="py-2">
                    {i.producto}
                    {i.presentacion && <span className="text-xs text-muted-foreground"> · {i.presentacion}</span>}
                  </td>
                  <td className="py-2 text-right tabular-nums">{i.cantidad}</td>
                  <td className="py-2 text-right tabular-nums">{dolares(i.precio_unitario)}</td>
                  <td className="py-2 text-right font-semibold tabular-nums">{dolares(i.subtotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border">
                <td colSpan={3} className="py-2 text-right text-xs font-bold text-muted-foreground">
                  TOTAL
                </td>
                <td className="py-2 text-right text-base font-black tabular-nums text-foreground">{dolares(d.total)}</td>
              </tr>
            </tfoot>
          </table>
          {d.observacion && <p className="text-xs text-muted-foreground">Observación: “{d.observacion}”</p>}
          <div>
            <p className="mb-2 text-xs font-bold text-foreground">Historial del estado</p>
            <ol className="space-y-2 border-l-2 border-border pl-4">
              {d.historial.map((h, i) => (
                <li key={i} className="text-xs">
                  <span className="font-bold text-foreground">{ESTADOS_PEDIDO[h.estado].etiqueta}</span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {new Date(h.creado_at).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" })} · {h.usuario}
                  </span>
                  {h.observacion && <p className="text-muted-foreground">“{h.observacion}”</p>}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </Modal>
  );
}

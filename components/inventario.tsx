"use client";

import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Boxes, DollarSign, History, Package, Pencil, Plus, Scale, Trash2, Warehouse } from "lucide-react";
import { MOTIVOS, MotivoMovimiento, Producto, postcosecha } from "@/services/postcosecha";
import { fechaCorta } from "@/lib/fechas";
import { kg } from "./solicitudes-comun";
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

const dolares = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : n.toLocaleString("es-EC", { style: "currency", currency: "USD" });

/** Por debajo de esto se avisa que quedan pocas unidades. */
const STOCK_BAJO = 5;

/** RF05: productos obtenidos del procesamiento y su inventario. */
export function Inventario() {
  const [vista, setVista] = useState<"existencias" | "movimientos">("existencias");
  const [editando, setEditando] = useState<Producto | "nuevo" | null>(null);
  const [moviendo, setMoviendo] = useState<"SALIDA" | "ENTRADA" | null>(null);
  const { mostrar, nodo: avisos } = useAvisos();
  const productos = useCarga(() => postcosecha.productos(false), []);
  const movimientos = useCarga(() => postcosecha.movimientos({}), []);

  const lista = productos.datos ?? [];
  const activos = lista.filter((p) => p.estado === "ACTIVO");
  const recargar = () => {
    productos.recargar();
    movimientos.recargar();
  };

  return (
    <div className="space-y-6">
      {avisos}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador titulo="Productos activos" valor={String(activos.length)} icono={<Package size={20} />} />
        <Indicador titulo="Unidades en existencia" valor={activos.reduce((s, p) => s + p.stock_actual, 0).toLocaleString("es-EC")} icono={<Boxes size={20} />} />
        <Indicador titulo="Pulpa en inventario" valor={kg(activos.reduce((s, p) => s + p.kg_en_inventario, 0))} icono={<Scale size={20} />} />
        <Indicador titulo="Valor del inventario" valor={dolares(activos.reduce((s, p) => s + p.valor_inventario, 0))} icono={<DollarSign size={20} />} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1.5 rounded-xl bg-muted/60 p-1">
          {(["existencias", "movimientos"] as const).map((v) => (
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
          <button type="button" onClick={() => setEditando("nuevo")} className={claseBotonSecundario}>
            <Plus size={16} /> Nuevo producto
          </button>
          <button type="button" onClick={() => setMoviendo("ENTRADA")} className={claseBotonSecundario}>
            <ArrowDownLeft size={16} /> Ajuste de entrada
          </button>
          <button type="button" onClick={() => setMoviendo("SALIDA")} className={claseBoton}>
            <ArrowUpRight size={16} /> Registrar salida
          </button>
        </div>
      </div>

      {vista === "existencias" ? (
        productos.error && !productos.datos ? (
          <ErrorCarga mensaje={productos.error} onReintentar={productos.recargar} />
        ) : !productos.datos ? (
          <Cargando />
        ) : lista.length === 0 ? (
          <Vacio icono={<Warehouse size={22} />} titulo="No hay productos" texto="Crea los productos (presentaciones de pulpa) para envasar lo que se procesa." />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-border bg-card">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs font-semibold text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-4 py-3">Producto</th>
                  <th className="px-4 py-3 text-right">Peso neto</th>
                  <th className="px-4 py-3 text-right">Precio</th>
                  <th className="px-4 py-3 text-right">Existencias</th>
                  <th className="px-4 py-3 text-right">Valor</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lista.map((p) => (
                  <tr key={p.id} className={`transition-colors hover:bg-muted/40 ${p.estado === "INACTIVO" ? "opacity-60" : ""}`}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">{p.nombre_producto}</p>
                      <p className="text-xs text-muted-foreground">
                        {p.presentacion ?? "Sin presentación"}
                        {p.estado === "INACTIVO" && " · inactivo"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{p.peso_neto_kg ? kg(p.peso_neto_kg) : <span className="text-xs text-destructive">Falta</span>}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{dolares(p.precio_unitario)}</td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${
                          p.stock_actual === 0 ? "bg-destructive/10 text-destructive" : p.stock_actual < STOCK_BAJO ? "bg-warning/15 text-foreground" : "bg-success/10 text-success"
                        }`}
                      >
                        {p.stock_actual} u.
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">{dolares(p.valor_inventario)}</td>
                    <td className="px-4 py-3 text-right">
                      <button type="button" onClick={() => setEditando(p)} className={`${claseBotonSecundario} h-9 px-3 text-xs`} aria-label="Editar producto">
                        <Pencil size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : movimientos.error && !movimientos.datos ? (
        <ErrorCarga mensaje={movimientos.error} onReintentar={movimientos.recargar} />
      ) : !movimientos.datos ? (
        <Cargando />
      ) : movimientos.datos.length === 0 ? (
        <Vacio icono={<History size={22} />} titulo="No hay movimientos" texto="Las entradas llegan del procesamiento; las salidas las registras aquí." />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {movimientos.datos.map((m) => (
            <li key={m.id} className="flex flex-wrap items-start gap-3 p-4">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  m.tipo === "ENTRADA" ? "bg-success/10 text-success" : "bg-tertiary/10 text-tertiary"
                }`}
              >
                {m.tipo === "ENTRADA" ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground">
                  {m.tipo === "ENTRADA" ? "Entrada" : "Salida"} · {m.motivo ? MOTIVOS[m.motivo] : "Sin motivo"}
                  {m.proceso_id && <span className="text-muted-foreground"> (proceso #{m.proceso_id})</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {m.items.map((i) => `${m.tipo === "ENTRADA" ? "+" : "−"}${i.cantidad} ${i.producto}`).join(" · ")}
                </p>
                {m.observacion && <p className="mt-0.5 text-xs text-muted-foreground">“{m.observacion}”</p>}
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <p>{fechaCorta(String(m.fecha_movimiento).slice(0, 10), true)}</p>
                <p>{m.usuario}</p>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editando && (
        <FormularioProducto
          producto={editando === "nuevo" ? null : editando}
          onCerrar={() => setEditando(null)}
          onHecho={() => {
            setEditando(null);
            mostrar("Producto guardado");
            recargar();
          }}
        />
      )}
      {moviendo && (
        <FormularioMovimiento
          tipo={moviendo}
          productos={activos}
          onCerrar={() => setMoviendo(null)}
          onHecho={() => {
            setMoviendo(null);
            mostrar(moviendo === "SALIDA" ? "Salida registrada" : "Ajuste registrado");
            recargar();
          }}
        />
      )}
    </div>
  );
}

function FormularioProducto({ producto, onCerrar, onHecho }: { producto: Producto | null; onCerrar: () => void; onHecho: () => void }) {
  const [nombre, setNombre] = useState(producto?.nombre_producto ?? "");
  const [presentacion, setPresentacion] = useState(producto?.presentacion ?? "");
  const [peso, setPeso] = useState(producto?.peso_neto_kg ? String(producto.peso_neto_kg) : "");
  const [precio, setPrecio] = useState(producto?.precio_unitario !== null && producto?.precio_unitario !== undefined ? String(producto.precio_unitario) : "");
  const [descripcion, setDescripcion] = useState(producto?.descripcion ?? "");
  const [activo, setActivo] = useState(producto ? producto.estado === "ACTIVO" : true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const valido = nombre.trim().length >= 3 && presentacion.trim().length >= 2 && Number(peso) > 0 && precio !== "" && Number(precio) >= 0;

  const guardar = async () => {
    setGuardando(true);
    setError("");
    try {
      await postcosecha.guardarProducto(producto?.id ?? null, {
        nombre_producto: nombre.trim(),
        presentacion: presentacion.trim(),
        peso_neto_kg: Number(peso),
        precio_unitario: Math.round(Number(precio) * 100) / 100,
        descripcion: descripcion.trim() || null,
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
      titulo={producto ? "Editar producto" : "Nuevo producto"}
      subtitulo="Las existencias solo cambian con el procesamiento y los movimientos."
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
        <Campo etiqueta="Nombre">
          <input value={nombre} maxLength={100} onChange={(e) => setNombre(e.target.value)} className={claseControl} placeholder="Ej.: Pulpa de guanábana 500 g" />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo etiqueta="Presentación">
            <input value={presentacion} maxLength={60} onChange={(e) => setPresentacion(e.target.value)} className={claseControl} placeholder="Funda, frasco…" />
          </Campo>
          <Campo etiqueta="Peso neto (kg)">
            <input type="number" inputMode="decimal" min="0.001" step="0.001" value={peso} onChange={(e) => setPeso(e.target.value)} className={claseControl} />
          </Campo>
          <Campo etiqueta="Precio (USD)">
            <input type="number" inputMode="decimal" min="0" step="0.01" value={precio} onChange={(e) => setPrecio(e.target.value)} className={claseControl} />
          </Campo>
        </div>
        <Campo etiqueta="Descripción (opcional)">
          <textarea value={descripcion} maxLength={500} rows={2} onChange={(e) => setDescripcion(e.target.value)} className={`${claseControl} h-auto py-2`} />
        </Campo>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-foreground">
          <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
          Producto activo (se puede envasar)
        </label>
      </div>
    </Modal>
  );
}

function FormularioMovimiento({
  tipo,
  productos,
  onCerrar,
  onHecho,
}: {
  tipo: "ENTRADA" | "SALIDA";
  productos: Producto[];
  onCerrar: () => void;
  onHecho: () => void;
}) {
  const motivos: MotivoMovimiento[] = tipo === "SALIDA" ? ["USO_PRACTICA", "MERMA", "DONACION", "AJUSTE"] : ["AJUSTE"];
  const [motivo, setMotivo] = useState<MotivoMovimiento>(motivos[0]);
  const [lineas, setLineas] = useState<{ producto_id: string; cantidad: string }[]>([{ producto_id: "", cantidad: "" }]);
  const [observacion, setObservacion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const errorLineas = lineas.some((l) => !l.producto_id || !Number.isInteger(Number(l.cantidad)) || Number(l.cantidad) <= 0)
    ? "Completa cada producto con unidades enteras"
    : new Set(lineas.map((l) => l.producto_id)).size !== lineas.length
      ? "No repitas un producto"
      : tipo === "SALIDA" && lineas.some((l) => Number(l.cantidad) > (productos.find((p) => p.id === Number(l.producto_id))?.stock_actual ?? 0))
        ? "No puedes sacar más de lo que hay en existencia"
        : null;
  const valido = !errorLineas && (motivo !== "AJUSTE" || observacion.trim().length > 0);

  const guardar = async () => {
    setGuardando(true);
    setError("");
    try {
      await postcosecha.registrarMovimiento({
        tipo,
        motivo,
        observacion: observacion.trim() || undefined,
        items: lineas.map((l) => ({ producto_id: Number(l.producto_id), cantidad: Number(l.cantidad) })),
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
      titulo={tipo === "SALIDA" ? "Registrar salida" : "Ajuste de entrada"}
      subtitulo={tipo === "SALIDA" ? "Las ventas se registrarán en Comercialización (Sprint 4)." : "Solo para corregir el inventario (ej. conteo físico)."}
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="button" onClick={guardar} disabled={!valido || guardando} className={claseBoton}>
            {guardando ? "Guardando…" : "Registrar"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
        <Campo etiqueta="Motivo">
          <select value={motivo} onChange={(e) => setMotivo(e.target.value as MotivoMovimiento)} className={claseControl} disabled={motivos.length === 1}>
            {motivos.map((m) => (
              <option key={m} value={m}>
                {MOTIVOS[m]}
              </option>
            ))}
          </select>
        </Campo>
        <fieldset className="space-y-2">
          <legend className="text-xs font-bold text-foreground">Productos</legend>
          {lineas.map((l, i) => {
            const prod = productos.find((p) => p.id === Number(l.producto_id));
            return (
              <div key={i} className="flex gap-2">
                <select
                  value={l.producto_id}
                  onChange={(e) => setLineas((ls) => ls.map((x, j) => (j === i ? { ...x, producto_id: e.target.value } : x)))}
                  className={claseControl}
                >
                  <option value="">Elige el producto</option>
                  {productos.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nombre_producto} (hay {p.stock_actual})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max={tipo === "SALIDA" ? prod?.stock_actual : undefined}
                  step="1"
                  value={l.cantidad}
                  onChange={(e) => setLineas((ls) => ls.map((x, j) => (j === i ? { ...x, cantidad: e.target.value } : x)))}
                  className={`${claseControl} w-28`}
                  placeholder="Unidades"
                  aria-label="Unidades"
                />
                {lineas.length > 1 && (
                  <button type="button" onClick={() => setLineas((ls) => ls.filter((_, j) => j !== i))} className={`${claseBotonSecundario} px-3`} aria-label="Quitar producto">
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            );
          })}
          {errorLineas && <p className="text-xs font-medium text-destructive">{errorLineas}</p>}
          <button type="button" onClick={() => setLineas((ls) => [...ls, { producto_id: "", cantidad: "" }])} className={`${claseBotonSecundario} h-9 text-xs`}>
            <Plus size={14} /> Agregar producto
          </button>
        </fieldset>
        <Campo etiqueta={motivo === "AJUSTE" ? "Explica el ajuste (obligatorio)" : "Observación (opcional)"}>
          <textarea value={observacion} maxLength={500} rows={2} onChange={(e) => setObservacion(e.target.value)} className={`${claseControl} h-auto py-2`} />
        </Campo>
      </div>
    </Modal>
  );
}

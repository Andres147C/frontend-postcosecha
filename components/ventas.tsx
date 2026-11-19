"use client";

import { useState } from "react";
import { Ban, CheckCircle2, DollarSign, MapPin, Package, Pencil, Plus, ShoppingBag, Snowflake, Store, Trash2, TrendingUp } from "lucide-react";
import { ESTADOS_VENTA, EstadoVenta, Producto, Venta, postcosecha } from "@/services/postcosecha";
import { fechaCorta, haceUnAno, hoy } from "@/lib/fechas";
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
const redondear = (n: number) => Math.round(n * 100) / 100;

function EstadoVentaBadge({ estado }: { estado: EstadoVenta }) {
  const e = ESTADOS_VENTA[estado];
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap ${e.clase}`}>{e.etiqueta}</span>;
}

/**
 * HU04: ventas de pulpa de la carrera de Alimentos. Se registra lo que se saca
 * del congelador; al finalizar se indica lo vendido y lo recaudado, y lo que
 * no se vendió vuelve al inventario.
 */
export function Ventas() {
  const [filtro, setFiltro] = useState<EstadoVenta | "">("");
  const [editando, setEditando] = useState<Venta | "nueva" | null>(null);
  const [finalizando, setFinalizando] = useState<Venta | null>(null);
  const [anulando, setAnulando] = useState<Venta | null>(null);
  const { mostrar, nodo: avisos } = useAvisos();
  const ventas = useCarga(() => postcosecha.ventas(), []);

  const todas = ventas.datos ?? [];
  const lista = filtro ? todas.filter((v) => v.estado === filtro) : todas;
  const finalizadas = todas.filter((v) => v.estado === "FINALIZADA");
  const recaudado = finalizadas.reduce((s, v) => s + (v.total_recaudado ?? 0), 0);
  const sacadas = finalizadas.reduce((s, v) => s + v.items.reduce((t, i) => t + i.unidades_sacadas, 0), 0);
  const vendidas = finalizadas.reduce((s, v) => s + v.items.reduce((t, i) => t + (i.unidades_vendidas ?? 0), 0), 0);

  return (
    <div className="space-y-6">
      {avisos}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador titulo="Recaudado (ventas finalizadas)" valor={dolares(recaudado)} icono={<DollarSign size={20} />} />
        <Indicador titulo="Unidades vendidas" valor={vendidas.toLocaleString("es-EC")} icono={<Package size={20} />} />
        <Indicador
          titulo="De lo que se sacó, se vendió"
          valor={sacadas ? `${Math.round((vendidas / sacadas) * 100)} %` : "—"}
          icono={<TrendingUp size={20} />}
        />
        <Indicador titulo="Ventas en curso" valor={String(todas.filter((v) => v.estado === "EN_CURSO").length)} icono={<Store size={20} />} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(["", "EN_CURSO", "FINALIZADA", "ANULADA"] as const).map((e) => (
            <button
              key={e || "todas"}
              type="button"
              onClick={() => setFiltro(e)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                filtro === e ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {e ? ESTADOS_VENTA[e].etiqueta : "Todas"}
              <span className="ml-1 opacity-70">{e ? todas.filter((v) => v.estado === e).length : todas.length}</span>
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setEditando("nueva")} className={`${claseBoton} ml-auto`}>
          <ShoppingBag size={16} /> Nueva venta
        </button>
      </div>

      {ventas.error && !ventas.datos ? (
        <ErrorCarga mensaje={ventas.error} onReintentar={ventas.recargar} />
      ) : !ventas.datos ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <Vacio
          icono={<Store size={22} />}
          titulo={filtro ? "No hay ventas en este estado" : "Aún no hay ventas"}
          texto="Registra una venta con los productos que se sacan del congelador; al terminar, indica cuánto se vendió y cuánto se recaudó."
        />
      ) : (
        <ul className="space-y-3">
          {lista.map((v) => (
            <li key={v.id} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-black text-foreground">Venta #{v.id}</span>
                    <EstadoVentaBadge estado={v.estado} />
                    <span className="text-xs text-muted-foreground">{fechaCorta(v.fecha_venta, true)}</span>
                  </div>
                  <p className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-foreground">
                    <MapPin size={14} className="text-muted-foreground" /> {v.lugar}
                  </p>
                  <ul className="mt-1 space-y-0.5 text-xs text-muted-foreground">
                    {v.items.map((i) => (
                      <li key={i.producto_id}>
                        {i.producto}: {i.unidades_sacadas} sacadas
                        {i.unidades_vendidas !== null && (
                          <>
                            {" "}
                            · <span className="font-semibold text-foreground">{i.unidades_vendidas} vendidas</span>
                            {i.unidades_vendidas < i.unidades_sacadas && ` · ${i.unidades_sacadas - i.unidades_vendidas} devueltas`}
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 text-[11px] text-muted-foreground">Responsable: {v.responsable}</p>
                  {v.observacion && <p className="mt-1 text-xs whitespace-pre-line text-muted-foreground">“{v.observacion}”</p>}
                  {v.motivo_anulacion && <p className="mt-1 text-xs text-muted-foreground">Anulada: “{v.motivo_anulacion}”</p>}
                </div>
                <div className="text-right">
                  {v.estado === "FINALIZADA" ? (
                    <>
                      <p className="text-lg font-black tabular-nums text-foreground">{dolares(v.total_recaudado)}</p>
                      {v.total_esperado !== null && v.total_recaudado !== v.total_esperado && (
                        <p className="text-[11px] text-muted-foreground">esperado {dolares(v.total_esperado)}</p>
                      )}
                    </>
                  ) : v.estado === "EN_CURSO" ? (
                    <p className="text-xs text-muted-foreground">
                      hasta {dolares(v.items.reduce((s, i) => s + i.unidades_sacadas * i.precio_unitario, 0))}
                    </p>
                  ) : null}
                </div>
              </div>
              {v.estado === "EN_CURSO" && (
                <div className="mt-3 flex flex-wrap justify-end gap-2">
                  <button type="button" onClick={() => setAnulando(v)} className={`${claseBotonSecundario} h-9 px-3 text-xs`}>
                    <Ban size={14} /> Anular
                  </button>
                  <button type="button" onClick={() => setEditando(v)} className={`${claseBotonSecundario} h-9 px-3 text-xs`}>
                    <Pencil size={14} /> Editar
                  </button>
                  <button type="button" onClick={() => setFinalizando(v)} className={`${claseBoton} h-9 px-3 text-xs`}>
                    <CheckCircle2 size={14} /> Finalizar venta
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editando && (
        <FormularioVenta
          venta={editando === "nueva" ? null : editando}
          onCerrar={() => setEditando(null)}
          onHecho={(id) => {
            mostrar(editando === "nueva" ? `Venta #${id} registrada: los productos salieron del inventario` : "Venta actualizada");
            setEditando(null);
            ventas.recargar();
          }}
        />
      )}
      {finalizando && (
        <FinalizarVenta
          venta={finalizando}
          onCerrar={() => setFinalizando(null)}
          onHecho={() => {
            mostrar(`Venta #${finalizando.id} finalizada`);
            setFinalizando(null);
            ventas.recargar();
          }}
        />
      )}
      {anulando && (
        <AnularVenta
          venta={anulando}
          onCerrar={() => setAnulando(null)}
          onHecho={() => {
            mostrar(`Venta #${anulando.id} anulada: los productos volvieron al inventario`);
            setAnulando(null);
            ventas.recargar();
          }}
        />
      )}
    </div>
  );
}

type LineaForm = { producto_id: string; unidades: string };

function FormularioVenta({ venta, onCerrar, onHecho }: { venta: Venta | null; onCerrar: () => void; onHecho: (id: number) => void }) {
  const productos = useCarga(() => postcosecha.productos(false), []);
  const [fecha, setFecha] = useState(venta?.fecha_venta ?? hoy());
  const [lugar, setLugar] = useState(venta?.lugar ?? "");
  const [observacion, setObservacion] = useState(venta?.observacion ?? "");
  const [lineas, setLineas] = useState<LineaForm[]>(
    venta ? venta.items.map((i) => ({ producto_id: String(i.producto_id), unidades: String(i.unidades_sacadas) })) : [{ producto_id: "", unidades: "" }],
  );
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  /** Lo que ya se sacó en esta venta también está disponible al editarla. */
  const yaSacadas = (id: number) => venta?.items.find((i) => i.producto_id === id)?.unidades_sacadas ?? 0;
  const disponible = (p: Producto) => p.stock_actual + yaSacadas(p.id);
  const opciones = (productos.datos ?? []).filter((p) => (p.estado === "ACTIVO" && p.stock_actual > 0) || yaSacadas(p.id) > 0);
  const buscar = (id: string) => opciones.find((p) => p.id === Number(id));
  const cambiar = (i: number, c: Partial<LineaForm>) => setLineas((ls) => ls.map((x, j) => (j === i ? { ...x, ...c } : x)));
  const valor = redondear(lineas.reduce((s, l) => s + (Number(l.unidades) || 0) * (buscar(l.producto_id)?.precio_unitario ?? 0), 0));

  const errorLineas = lineas.some((l) => !l.producto_id)
    ? "Elige el producto de cada línea"
    : new Set(lineas.map((l) => l.producto_id)).size !== lineas.length
      ? "No repitas un producto"
      : lineas.some((l) => !Number.isInteger(Number(l.unidades)) || Number(l.unidades) <= 0)
        ? "Las unidades deben ser enteros mayores que 0"
        : lineas.some((l) => Number(l.unidades) > disponible(buscar(l.producto_id)!))
          ? "No puedes sacar más de lo que hay en el congelador"
          : lineas.some((l) => !buscar(l.producto_id)?.precio_unitario)
            ? "Uno de los productos no tiene precio; defínelo en Inventario"
            : null;
  const minimo = haceUnAno();
  const errorFecha = !fecha
    ? "Indica la fecha"
    : fecha > hoy()
      ? "No puede ser posterior a hoy"
      : fecha < minimo
        ? "No puede ser de hace más de un año"
        : null;
  const valido = !errorLineas && !errorFecha && lugar.trim().length >= 3;

  const guardar = async () => {
    setGuardando(true);
    setError("");
    try {
      const r = await postcosecha.guardarVenta(venta?.id ?? null, {
        fecha_venta: fecha,
        lugar: lugar.trim(),
        observacion: observacion.trim() || undefined,
        items: lineas.map((l) => ({ producto_id: Number(l.producto_id), cantidad: Number(l.unidades) })),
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
      titulo={venta ? `Editar venta #${venta.id}` : "Nueva venta"}
      subtitulo="Registra lo que se saca del congelador para vender; sale del inventario en este momento."
      onCerrar={onCerrar}
      pie={
        <>
          <p className="mr-auto text-sm text-muted-foreground">
            Si se vende todo <span className="text-lg font-black tabular-nums text-foreground">{dolares(valor)}</span>
          </p>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="button" onClick={guardar} disabled={!valido || guardando} className={claseBoton}>
            {guardando ? "Guardando…" : venta ? "Guardar cambios" : "Registrar venta"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-[170px_1fr]">
          <Campo etiqueta="Fecha de la venta">
            <input type="date" value={fecha} min={minimo} max={hoy()} onChange={(e) => setFecha(e.target.value)} className={claseControl} />
            {errorFecha && <span className="text-[11px] font-medium text-destructive">{errorFecha}</span>}
          </Campo>
          <Campo etiqueta="Lugar o evento">
            <input
              value={lugar}
              maxLength={120}
              onChange={(e) => setLugar(e.target.value)}
              className={claseControl}
              placeholder="Ej.: feria de la universidad, bar, casa abierta"
            />
          </Campo>
        </div>

        <fieldset className="space-y-2">
          <legend className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <Snowflake size={14} className="text-info" /> Productos que se sacan del congelador
          </legend>
          {productos.error && !productos.datos ? (
            <ErrorCarga mensaje={productos.error} onReintentar={productos.recargar} />
          ) : !productos.datos ? (
            <Cargando texto="Cargando productos…" />
          ) : opciones.length === 0 ? (
            <p className="rounded-xl bg-muted/60 p-3 text-xs text-muted-foreground">No hay productos en el congelador para vender.</p>
          ) : (
            <>
              {lineas.map((l, i) => {
                const p = buscar(l.producto_id);
                return (
                  <div key={i} className="grid grid-cols-[1fr_110px_40px] items-center gap-2">
                    <select value={l.producto_id} onChange={(e) => cambiar(i, { producto_id: e.target.value })} className={claseControl} aria-label="Producto">
                      <option value="">Elige el producto</option>
                      {opciones.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.nombre_producto} · {dolares(o.precio_unitario)} (hay {disponible(o)})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max={p ? disponible(p) : undefined}
                      step="1"
                      value={l.unidades}
                      onChange={(e) => cambiar(i, { unidades: e.target.value })}
                      className={claseControl}
                      placeholder="Unidades"
                      aria-label="Unidades"
                    />
                    {lineas.length > 1 ? (
                      <button type="button" onClick={() => setLineas((ls) => ls.filter((_, j) => j !== i))} className={`${claseBotonSecundario} px-0`} aria-label="Quitar producto">
                        <Trash2 size={15} />
                      </button>
                    ) : (
                      <span />
                    )}
                  </div>
                );
              })}
              {errorLineas && <p className="text-xs font-medium text-destructive">{errorLineas}</p>}
              {lineas.length < opciones.length && (
                <button type="button" onClick={() => setLineas((ls) => [...ls, { producto_id: "", unidades: "" }])} className={`${claseBotonSecundario} h-9 text-xs`}>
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

function FinalizarVenta({ venta, onCerrar, onHecho }: { venta: Venta; onCerrar: () => void; onHecho: () => void }) {
  const [vendidas, setVendidas] = useState<Record<number, string>>(
    Object.fromEntries(venta.items.map((i) => [i.producto_id, String(i.unidades_sacadas)])),
  );
  const [recaudadoManual, setRecaudadoManual] = useState<string | null>(null);
  const [observacion, setObservacion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const esperado = redondear(venta.items.reduce((s, i) => s + (Number(vendidas[i.producto_id]) || 0) * i.precio_unitario, 0));
  const recaudado = recaudadoManual ?? esperado.toFixed(2);
  const diferencia = redondear((Number(recaudado) || 0) - esperado);
  const errorVendidas = venta.items.some((i) => {
    const v = Number(vendidas[i.producto_id]);
    return vendidas[i.producto_id] === "" || !Number.isInteger(v) || v < 0 || v > i.unidades_sacadas;
  })
    ? "Las unidades vendidas deben ser enteras, de 0 hasta las que se sacaron"
    : null;
  const errorRecaudado = recaudado === "" || Number(recaudado) < 0 || !/^\d+(\.\d{1,2})?$/.test(recaudado) ? "Indica lo recaudado (hasta 2 decimales)" : null;
  // Igual que el backend: si lo recaudado se aleja más del 20 % de lo esperado, se explica.
  const recaudadoNum = Number(recaudado) || 0;
  const fueraDeRango = esperado <= 0 ? recaudadoNum > 0 : Math.abs(recaudadoNum - esperado) > esperado * 0.2;
  const errorObservacion = !errorRecaudado && fueraDeRango && observacion.trim().length < 5
    ? "Lo recaudado difiere en más del 20 % de lo esperado: explica la diferencia (al menos 5 caracteres)"
    : null;
  const devueltas = venta.items.reduce((s, i) => s + Math.max(0, i.unidades_sacadas - (Number(vendidas[i.producto_id]) || 0)), 0);

  const guardar = async () => {
    setGuardando(true);
    setError("");
    try {
      await postcosecha.finalizarVenta(venta.id, {
        items: venta.items.map((i) => ({ producto_id: i.producto_id, vendidas: Number(vendidas[i.producto_id]) })),
        total_recaudado: Number(recaudado),
        observacion: observacion.trim() || undefined,
      });
      onHecho();
    } catch (e) {
      setError(mensajeError(e));
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      ancho="max-w-2xl"
      titulo={`Finalizar venta #${venta.id}`}
      subtitulo={`${venta.lugar} · ${fechaCorta(venta.fecha_venta, true)}`}
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Volver
          </button>
          <button type="button" onClick={guardar} disabled={guardando || !!errorVendidas || !!errorRecaudado || !!errorObservacion} className={claseBoton}>
            {guardando ? "Guardando…" : "Finalizar venta"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[480px] text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-3 py-2 text-left font-semibold">Producto</th>
                <th className="px-3 py-2 text-right font-semibold">Sacadas</th>
                <th className="px-3 py-2 text-right font-semibold">Vendidas</th>
                <th className="px-3 py-2 text-right font-semibold">Vuelven</th>
                <th className="px-3 py-2 text-right font-semibold">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {venta.items.map((i) => {
                const v = Number(vendidas[i.producto_id]) || 0;
                return (
                  <tr key={i.producto_id}>
                    <td className="px-3 py-2">
                      <p className="font-semibold text-foreground">{i.producto}</p>
                      <p className="text-[11px] text-muted-foreground">{dolares(i.precio_unitario)} c/u</p>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{i.unidades_sacadas}</td>
                    <td className="px-3 py-2 text-right">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={i.unidades_sacadas}
                        step={1}
                        value={vendidas[i.producto_id]}
                        onChange={(e) => setVendidas((x) => ({ ...x, [i.producto_id]: e.target.value }))}
                        className={`${claseControl} ml-auto h-9 w-24 text-right`}
                        aria-label={`Unidades vendidas de ${i.producto}`}
                      />
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">{Math.max(0, i.unidades_sacadas - v)}</td>
                    <td className="px-3 py-2 text-right font-semibold tabular-nums">{dolares(redondear(v * i.precio_unitario))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {errorVendidas && <p className="text-xs font-medium text-destructive">{errorVendidas}</p>}
        {devueltas > 0 && (
          <p className="rounded-xl bg-info/10 p-3 text-xs font-medium text-foreground">
            {devueltas} {devueltas === 1 ? "unidad vuelve" : "unidades vuelven"} al congelador (inventario).
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-muted/50 p-3">
            <p className="text-[11px] font-semibold text-muted-foreground">Esperado (vendidas × precio)</p>
            <p className="text-lg font-black tabular-nums text-foreground">{dolares(esperado)}</p>
          </div>
          <Campo etiqueta="Recaudado (USD)" ayuda={diferencia !== 0 && !errorRecaudado ? `Diferencia con lo esperado: ${dolares(diferencia)}` : "Corrígelo si se cobró un monto distinto."}>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={recaudado}
              onChange={(e) => setRecaudadoManual(e.target.value)}
              className={claseControl}
            />
            {errorRecaudado && <span className="text-[11px] font-medium text-destructive">{errorRecaudado}</span>}
          </Campo>
        </div>
        <Campo etiqueta={fueraDeRango ? "Observación (obligatoria)" : "Observación (opcional)"}>
          <textarea
            value={observacion}
            maxLength={500}
            rows={2}
            onChange={(e) => setObservacion(e.target.value)}
            className={`${claseControl} h-auto py-2`}
            placeholder="Ej.: se regalaron dos fundas de degustación"
          />
          {errorObservacion && <span className="text-[11px] font-medium text-destructive">{errorObservacion}</span>}
        </Campo>
      </div>
    </Modal>
  );
}

function AnularVenta({ venta, onCerrar, onHecho }: { venta: Venta; onCerrar: () => void; onHecho: () => void }) {
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const guardar = async () => {
    setGuardando(true);
    setError("");
    try {
      await postcosecha.anularVenta(venta.id, motivo.trim());
      onHecho();
    } catch (e) {
      setError(mensajeError(e));
      setGuardando(false);
    }
  };
  return (
    <Modal
      abierto
      titulo={`Anular venta #${venta.id}`}
      subtitulo={venta.lugar}
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Volver
          </button>
          <button
            type="button"
            onClick={guardar}
            disabled={guardando || motivo.trim().length < 3}
            className={claseBoton.replace("bg-primary", "bg-destructive").replace("text-primary-foreground", "text-white")}
          >
            {guardando ? "Anulando…" : "Anular venta"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
        <p className="rounded-xl bg-muted/60 p-3 text-sm text-foreground">
          Todos los productos vuelven al congelador: {venta.items.map((i) => `${i.unidades_sacadas} × ${i.producto}`).join(", ")}.
        </p>
        <Campo etiqueta="Motivo de la anulación">
          <textarea value={motivo} maxLength={500} rows={2} onChange={(e) => setMotivo(e.target.value)} className={`${claseControl} h-auto py-2`} />
        </Campo>
      </div>
    </Modal>
  );
}

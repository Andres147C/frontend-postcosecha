"use client";

import { useMemo, useState } from "react";
import { FlaskConical, Gauge, MapPin, Package, Plus, Scale, Sprout, Trash2 } from "lucide-react";
import { Linea, OrigenProceso, postcosecha } from "@/services/postcosecha";
import { fechaCorta, hoy } from "@/lib/fechas";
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

const porcentaje = (n: number | null | undefined) =>
  n === null || n === undefined || !Number.isFinite(n) ? "—" : `${n.toLocaleString("es-EC", { maximumFractionDigits: 1 })} %`;

/** Color del rendimiento: la guanábana suele rendir entre 55 % y 70 % de pulpa. */
const claseRendimiento = (r: number) =>
  r >= 60 ? "bg-success/10 text-success" : r >= 45 ? "bg-warning/15 text-foreground" : "bg-destructive/10 text-destructive";

/** HU03: procesamiento (pulpado) de la fruta recibida y su rendimiento. */
export function Procesamiento() {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [origen, setOrigen] = useState<OrigenProceso | null>(null);
  const { mostrar, nodo: avisos } = useAvisos();
  const origenes = useCarga(() => postcosecha.origenesProceso(), []);
  const procesos = useCarga(
    () => postcosecha.procesos({ desde: desde || undefined, hasta: hasta || undefined }),
    [desde, hasta],
  );

  const pendientes = origenes.datos ?? [];
  const lista = procesos.datos ?? [];
  const totalMateria = lista.reduce((s, p) => s + p.materia_prima_kg, 0);
  const totalPulpa = lista.reduce((s, p) => s + p.pulpa_kg, 0);

  return (
    <div className="space-y-6">
      {avisos}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador titulo="Fruta por procesar" valor={kg(pendientes.reduce((s, o) => s + o.kg_por_procesar, 0))} icono={<Sprout size={20} />} />
        <Indicador titulo="Procesos registrados" valor={String(lista.length)} icono={<FlaskConical size={20} />} />
        <Indicador titulo="Pulpa obtenida" valor={kg(totalPulpa)} icono={<Package size={20} />} />
        <Indicador titulo="Rendimiento promedio" valor={totalMateria ? porcentaje((totalPulpa / totalMateria) * 100) : "—"} icono={<Gauge size={20} />} />
      </div>

      {/* Fruta entregada que falta procesar */}
      <section>
        <h2 className="mb-3 text-lg font-black tracking-tight text-foreground">Fruta recibida por procesar</h2>
        {origenes.error && !origenes.datos ? (
          <ErrorCarga mensaje={origenes.error} onReintentar={origenes.recargar} />
        ) : !origenes.datos ? (
          <Cargando />
        ) : pendientes.length === 0 ? (
          <Vacio
            icono={<Sprout size={22} />}
            titulo="No hay fruta pendiente de procesar"
            texto="Aparece aquí cuando confirmas en «Pedir fruta» que te llegó la fruta que entregó Agropecuaria."
          />
        ) : (
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {pendientes.map((o) => (
              <li key={o.solicitud_id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xl font-black tracking-tight text-foreground">{kg(o.kg_por_procesar)}</p>
                    <p className="truncate text-sm text-muted-foreground">{o.motivo}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-foreground">Pedido #{o.solicitud_id}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {o.solicitante} · recibidos {kg(o.kg_recibidos)}
                  {o.kg_procesados > 0 ? ` · procesados ${kg(o.kg_procesados)}` : ""}
                </p>
                {o.lotes && (
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin size={12} className="text-leaf" /> Lotes: {o.lotes}
                  </p>
                )}
                <button type="button" onClick={() => setOrigen(o)} className={`${claseBoton} mt-auto`}>
                  <FlaskConical size={16} /> Registrar proceso
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Historial */}
      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
          <h2 className="mr-auto text-lg font-black tracking-tight text-foreground">Procesos registrados</h2>
          <Campo etiqueta="Desde" className="w-[calc(50%-0.375rem)] sm:w-40">
            <input type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} className={claseControl} />
          </Campo>
          <Campo etiqueta="Hasta" className="w-[calc(50%-0.375rem)] sm:w-40">
            <input type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} className={claseControl} />
          </Campo>
        </div>
        {procesos.error && !procesos.datos ? (
          <div className="p-4">
            <ErrorCarga mensaje={procesos.error} onReintentar={procesos.recargar} />
          </div>
        ) : !procesos.datos ? (
          <Cargando />
        ) : lista.length === 0 ? (
          <div className="p-4">
            <Vacio icono={<FlaskConical size={22} />} titulo="Todavía no hay procesos" texto="Registra el pulpado de la fruta recibida para ver aquí su rendimiento." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead className="text-xs font-semibold text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Pedido de origen</th>
                  <th className="px-4 py-3 text-right">Materia prima</th>
                  <th className="px-4 py-3 text-right">Pulpa</th>
                  <th className="px-4 py-3 text-right">Residuo</th>
                  <th className="px-4 py-3 text-right">Rendimiento</th>
                  <th className="px-4 py-3">Envasado</th>
                  <th className="px-4 py-3">Responsable</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lista.map((p) => (
                  <tr key={p.id} className="align-top transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3 font-semibold text-foreground">{fechaCorta(p.fecha_proceso, true)}</td>
                    <td className="px-4 py-3">
                      <p className="text-foreground">#{p.solicitud_id}</p>
                      <p className="max-w-48 truncate text-xs text-muted-foreground">{p.motivo}</p>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">{kg(p.materia_prima_kg)}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">{kg(p.pulpa_kg)}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">{kg(p.residuo_kg)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${claseRendimiento(p.rendimiento)}`}>{porcentaje(p.rendimiento)}</span>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {p.envasado.length ? p.envasado.map((e) => `${e.cantidad} × ${e.producto}`).join(", ") : "Sin envasar"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{p.responsable}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {origen && (
        <RegistrarProceso
          origen={origen}
          onCerrar={() => setOrigen(null)}
          onHecho={(rendimiento) => {
            setOrigen(null);
            mostrar(`Proceso registrado · rendimiento ${porcentaje(rendimiento)}`);
            origenes.recargar();
            procesos.recargar();
          }}
        />
      )}
    </div>
  );
}

function RegistrarProceso({
  origen,
  onCerrar,
  onHecho,
}: {
  origen: OrigenProceso;
  onCerrar: () => void;
  onHecho: (rendimiento: number) => void;
}) {
  const hoyTexto = hoy();
  const productos = useCarga(() => postcosecha.productos(true), []);
  const [fecha, setFecha] = useState(hoyTexto);
  const [materia, setMateria] = useState(String(origen.kg_por_procesar));
  const [pulpa, setPulpa] = useState("");
  const [lineas, setLineas] = useState<{ producto_id: string; cantidad: string }[]>([]);
  const [observacion, setObservacion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const conPeso = useMemo(() => (productos.datos ?? []).filter((p) => p.peso_neto_kg), [productos.datos]);
  const m = Number(materia);
  const p = Number(pulpa);
  const rendimiento = m > 0 && p > 0 ? (p / m) * 100 : null;
  const envasadoKg = lineas.reduce((s, l) => {
    const prod = conPeso.find((x) => x.id === Number(l.producto_id));
    return s + (prod ? Number(l.cantidad || 0) * (prod.peso_neto_kg ?? 0) : 0);
  }, 0);

  const errores = {
    fecha:
      !fecha
        ? "Indica la fecha"
        : fecha > hoyTexto
          ? "No puede ser posterior a hoy"
          : origen.primera_entrega && fecha < origen.primera_entrega
            ? "No puede ser anterior a la entrega de la fruta"
            : null,
    materia: !(m > 0) ? "Debe ser mayor que 0" : m > origen.kg_por_procesar + 1e-9 ? `No puede pasar de ${kg(origen.kg_por_procesar)}` : null,
    pulpa: !(p > 0) ? "Debe ser mayor que 0" : p > m ? "No puede ser mayor que la materia prima" : null,
    lineas: lineas.some((l) => !l.producto_id || !Number.isInteger(Number(l.cantidad)) || Number(l.cantidad) <= 0)
      ? "Completa cada producto con unidades enteras"
      : new Set(lineas.map((l) => l.producto_id)).size !== lineas.length
        ? "No repitas un producto"
        : envasadoKg > p + 1e-6
          ? `Envasas ${kg(envasadoKg)} y solo hay ${kg(p)} de pulpa`
          : null,
  };
  const valido = Object.values(errores).every((e) => e === null);

  const guardar = async () => {
    if (!valido) return;
    setGuardando(true);
    setError("");
    try {
      const envasado: Linea[] = lineas.map((l) => ({ producto_id: Number(l.producto_id), cantidad: Number(l.cantidad) }));
      const r = await postcosecha.registrarProceso({
        solicitud_id: origen.solicitud_id,
        fecha_proceso: fecha,
        materia_prima_kg: Math.round(m * 100) / 100,
        pulpa_kg: Math.round(p * 100) / 100,
        observacion: observacion.trim() || undefined,
        envasado,
      });
      onHecho(r.rendimiento);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      titulo="Registrar proceso de pulpado"
      subtitulo={`Pedido #${origen.solicitud_id} · ${origen.motivo}`}
      onCerrar={onCerrar}
      ancho="max-w-2xl"
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="button" onClick={guardar} disabled={!valido || guardando} className={claseBoton}>
            {guardando ? "Guardando…" : "Registrar proceso"}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {error && <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}

        <div className="grid gap-4 sm:grid-cols-3">
          <Campo etiqueta="Fecha del proceso" ayuda={errores.fecha ?? undefined}>
            <input type="date" value={fecha} min={origen.primera_entrega ?? undefined} max={hoyTexto} onChange={(e) => setFecha(e.target.value)} className={claseControl} />
          </Campo>
          <Campo etiqueta="Materia prima ingresada (kg)" ayuda={errores.materia ?? `Disponible: ${kg(origen.kg_por_procesar)}`}>
            <input type="number" inputMode="decimal" min="0.01" step="0.01" value={materia} onChange={(e) => setMateria(e.target.value)} className={claseControl} />
          </Campo>
          <Campo etiqueta="Pulpa obtenida (kg)" ayuda={errores.pulpa ?? undefined}>
            <input type="number" inputMode="decimal" min="0.01" step="0.01" value={pulpa} onChange={(e) => setPulpa(e.target.value)} className={claseControl} />
          </Campo>
        </div>

        {/* Rendimiento calculado */}
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-accent/60 p-4">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground">Rendimiento (pulpa ÷ materia prima × 100)</p>
            <p className="text-2xl font-black text-primary">{porcentaje(rendimiento)}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground">Residuo (cáscara, semillas, fibra)</p>
            <p className="text-2xl font-black text-foreground">{m > 0 && p > 0 && p <= m ? kg(m - p) : "—"}</p>
          </div>
        </div>

        {/* Envasado → entra al inventario */}
        <fieldset className="space-y-2">
          <legend className="flex w-full items-center justify-between text-xs font-bold text-foreground">
            <span>Envasado (entra al inventario)</span>
            <span className={`font-semibold ${envasadoKg > p ? "text-destructive" : "text-muted-foreground"}`}>
              {kg(envasadoKg)} de {kg(p || 0)} de pulpa
            </span>
          </legend>
          {lineas.map((l, i) => (
            <div key={i} className="flex gap-2">
              <select
                value={l.producto_id}
                onChange={(e) => setLineas((ls) => ls.map((x, j) => (j === i ? { ...x, producto_id: e.target.value } : x)))}
                className={claseControl}
              >
                <option value="">Elige el producto</option>
                {conPeso.map((prod) => (
                  <option key={prod.id} value={prod.id}>
                    {prod.nombre_producto} ({prod.peso_neto_kg} kg)
                  </option>
                ))}
              </select>
              <input
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={l.cantidad}
                onChange={(e) => setLineas((ls) => ls.map((x, j) => (j === i ? { ...x, cantidad: e.target.value } : x)))}
                className={`${claseControl} w-28`}
                placeholder="Unidades"
                aria-label="Unidades"
              />
              <button type="button" onClick={() => setLineas((ls) => ls.filter((_, j) => j !== i))} className={`${claseBotonSecundario} px-3`} aria-label="Quitar producto">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          {errores.lineas && <p className="text-xs font-medium text-destructive">{errores.lineas}</p>}
          <button
            type="button"
            onClick={() => setLineas((ls) => [...ls, { producto_id: "", cantidad: "" }])}
            disabled={!conPeso.length}
            className={`${claseBotonSecundario} h-9 text-xs`}
          >
            <Plus size={14} /> Agregar producto
          </button>
          {!conPeso.length && productos.datos && (
            <p className="text-xs text-muted-foreground">No hay productos activos con peso neto. Créalos en Inventario.</p>
          )}
        </fieldset>

        <Campo etiqueta="Observación (opcional)">
          <textarea value={observacion} maxLength={500} rows={2} onChange={(e) => setObservacion(e.target.value)} className={`${claseControl} h-auto py-2`} placeholder="Ej.: pulpado manual, fruta muy madura" />
        </Campo>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Scale size={13} /> La pulpa que no envases ahora queda registrada en el proceso.
        </p>
      </div>
    </Modal>
  );
}

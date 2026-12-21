"use client";

import { useState } from "react";
import { Ban, Check, Eye, Inbox, Lock, Truck } from "lucide-react";
import { POR_ATENDER, Solicitud, postcosecha } from "@/services/postcosecha";
import { hoy } from "@/lib/fechas";
import {
  Avance,
  DetalleSolicitud,
  EstadoSolicitudBadge,
  FechaRequerida,
  TarjetaStock,
  kg,
} from "./solicitudes-comun";
import {
  Campo,
  Cargando,
  ErrorCarga,
  Modal,
  Vacio,
  claseBoton,
  claseBotonSecundario,
  claseControl,
  mensajeError,
  useAvisos,
  useCarga,
} from "./ui";

type Vista = "atender" | "todas" | "finalizadas";
const VISTAS: { valor: Vista; etiqueta: string }[] = [
  { valor: "atender", etiqueta: "Por atender" },
  { valor: "finalizadas", etiqueta: "Finalizadas" },
  { valor: "todas", etiqueta: "Todas" },
];

/** Agropecuaria: atender los pedidos de fruta de Alimentos. */
export function Despacho() {
  const [vista, setVista] = useState<Vista>("atender");
  const [entregando, setEntregando] = useState<Solicitud | null>(null);
  const [rechazando, setRechazando] = useState<Solicitud | null>(null);
  const [detalle, setDetalle] = useState<number | null>(null);
  const { mostrar, nodo: avisos } = useAvisos();
  const stock = useCarga(() => postcosecha.stock(), []);
  const solicitudes = useCarga(() => postcosecha.solicitudes(true), []);

  const recargar = () => {
    solicitudes.recargar();
    stock.recargar();
  };
  const accion = async (hacer: () => Promise<unknown>, ok: string) => {
    try {
      await hacer();
      mostrar(ok);
      recargar();
    } catch (e) {
      mostrar(mensajeError(e), "error");
    }
  };

  const todas = solicitudes.datos ?? [];
  const lista = todas.filter((s) =>
    vista === "todas" ? true : vista === "atender" ? POR_ATENDER.includes(s.estado) : !POR_ATENDER.includes(s.estado),
  );
  const porAtender = todas.filter((s) => POR_ATENDER.includes(s.estado)).length;

  return (
    <div className="space-y-6">
      {avisos}
      <TarjetaStock stock={stock.datos} />

      <div className="flex flex-wrap gap-1.5 rounded-xl bg-muted/60 p-1 sm:w-fit">
        {VISTAS.map((v) => (
          <button
            key={v.valor}
            type="button"
            onClick={() => setVista(v.valor)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              vista === v.valor ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {v.etiqueta}
            {v.valor === "atender" && porAtender > 0 && (
              <span className="ml-1.5 rounded-full bg-destructive px-1.5 text-[10px] text-white">{porAtender}</span>
            )}
          </button>
        ))}
      </div>

      {solicitudes.error && !solicitudes.datos ? (
        <ErrorCarga mensaje={solicitudes.error} onReintentar={recargar} />
      ) : !solicitudes.datos ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <Vacio
          icono={<Inbox size={22} />}
          titulo={vista === "atender" ? "No hay solicitudes por atender" : "No hay solicitudes"}
          texto="Cuando Alimentos pida fruta, te llegará una notificación a la campanita y aparecerá aquí."
        />
      ) : (
        <ul className="space-y-3">
          {lista.map((s) => {
            const abierta = POR_ATENDER.includes(s.estado);
            return (
              <li key={s.id} className="grid gap-4 rounded-2xl border border-border bg-card p-4 lg:grid-cols-[1fr_15rem_auto] lg:items-center">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-lg font-black tracking-tight text-foreground">{kg(s.cantidad_kg)}</p>
                    <EstadoSolicitudBadge estado={s.estado} />
                    <FechaRequerida fecha={s.fecha_requerida} atendida={!abierta} />
                  </div>
                  <p className="truncate text-sm text-foreground">{s.motivo}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.solicitante}
                    {s.carrera ? ` · ${s.carrera}` : ""} · #{s.id}
                  </p>
                  {s.por_confirmar.length > 0 && (
                    <p className="text-xs font-semibold">
                      <span className="rounded-full bg-warning/15 px-2 py-0.5 text-foreground">
                        Esperando que Alimentos confirme {kg(s.por_confirmar.reduce((t, e) => t + e.cantidad_kg, 0))}
                      </span>
                    </p>
                  )}
                </div>
                <Avance solicitud={s} />
                <div className="flex flex-wrap gap-2 lg:justify-end">
                  {s.estado === "PENDIENTE" && (
                    <button type="button" onClick={() => accion(() => postcosecha.aprobar(s.id), "Solicitud aprobada")} className={`${claseBotonSecundario} h-9 px-3 text-xs`}>
                      <Check size={14} /> Aprobar
                    </button>
                  )}
                  {abierta && (
                    <button type="button" onClick={() => setEntregando(s)} className={`${claseBoton} h-9 px-3 text-xs`}>
                      <Truck size={14} /> Entregar
                    </button>
                  )}
                  {["PENDIENTE", "APROBADA"].includes(s.estado) && s.kg_entregados === 0 && (
                    <button type="button" onClick={() => setRechazando(s)} className={`${claseBotonSecundario} h-9 px-3 text-xs text-destructive`}>
                      <Ban size={14} /> Rechazar
                    </button>
                  )}
                  {s.estado === "PARCIAL" && (
                    <button
                      type="button"
                      onClick={() =>
                        window.confirm(`¿Cerrar la solicitud con ${kg(s.kg_entregados)} entregados de ${kg(s.cantidad_kg)}?`) &&
                        accion(() => postcosecha.cerrar(s.id), "Solicitud cerrada")
                      }
                      className={`${claseBotonSecundario} h-9 px-3 text-xs`}
                    >
                      <Lock size={14} /> Cerrar
                    </button>
                  )}
                  <button type="button" onClick={() => setDetalle(s.id)} className={`${claseBotonSecundario} h-9 px-3 text-xs`} aria-label="Ver detalle">
                    <Eye size={14} />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {entregando && (
        <Entregar
          solicitud={entregando}
          disponible={stock.datos?.kg_disponibles ?? 0}
          onCerrar={() => setEntregando(null)}
          onHecho={(completa) => {
            setEntregando(null);
            mostrar(completa ? "Pedido entregado completo" : "Entrega parcial registrada");
            recargar();
          }}
        />
      )}
      {rechazando && (
        <Rechazar
          solicitud={rechazando}
          onCerrar={() => setRechazando(null)}
          onHecho={() => {
            setRechazando(null);
            mostrar("Solicitud rechazada");
            recargar();
          }}
        />
      )}
      {detalle !== null && <DetalleSolicitud id={detalle} onCerrar={() => setDetalle(null)} />}
    </div>
  );
}

function Entregar({
  solicitud,
  disponible,
  onCerrar,
  onHecho,
}: {
  solicitud: Solicitud;
  disponible: number;
  onCerrar: () => void;
  onHecho: (completa: boolean) => void;
}) {
  const sugerido = Math.min(solicitud.kg_pendientes, disponible);
  const [cantidad, setCantidad] = useState(sugerido > 0 ? String(Math.round(sugerido * 100) / 100) : "");
  const [fecha, setFecha] = useState(hoy());
  const [observacion, setObservacion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const n = Number(cantidad);
  const errorCantidad =
    !cantidad || !(n > 0)
      ? "Debe ser mayor que 0"
      : n > solicitud.kg_pendientes + 1e-9
        ? `No puede pasar de lo que falta (${kg(solicitud.kg_pendientes)})`
        : n > disponible + 1e-9
          ? `Solo hay ${kg(disponible)} disponibles`
          : null;
  const valido = !errorCantidad && !!fecha && fecha <= hoy();

  const guardar = async () => {
    if (!valido) return;
    setGuardando(true);
    setError("");
    try {
      const r = await postcosecha.entregar(solicitud.id, {
        cantidad_kg: Math.round(n * 100) / 100,
        fecha_entrega: fecha,
        observacion: observacion.trim() || undefined,
      });
      onHecho(r.estado === "ENTREGADA");
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      titulo="Entregar fruta"
      subtitulo={`${solicitud.solicitante} · ${solicitud.motivo}`}
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="button" onClick={guardar} disabled={!valido || guardando} className={claseBoton}>
            {guardando ? "Guardando…" : "Registrar entrega"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>
        )}
        <div className="grid grid-cols-3 gap-3 rounded-xl bg-accent/60 p-4 text-center text-sm">
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground">Pidió</p>
            <p className="font-black text-foreground">{kg(solicitud.cantidad_kg)}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground">Falta</p>
            <p className="font-black text-foreground">{kg(solicitud.kg_pendientes)}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-muted-foreground">Disponible</p>
            <p className="font-black text-primary">{kg(disponible)}</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Cantidad a entregar (kg)" ayuda={errorCantidad ?? (n < solicitud.kg_pendientes ? "Quedará como entrega parcial" : "Completa el pedido")}>
            <input type="number" inputMode="decimal" min="0.01" step="0.01" value={cantidad} onChange={(e) => setCantidad(e.target.value)} className={claseControl} />
          </Campo>
          <Campo etiqueta="Fecha de entrega">
            <input type="date" value={fecha} max={hoy()} onChange={(e) => setFecha(e.target.value)} className={claseControl} />
          </Campo>
        </div>
        <Campo etiqueta="Observación (opcional)">
          <textarea value={observacion} maxLength={500} rows={2} onChange={(e) => setObservacion(e.target.value)} className={`${claseControl} h-auto py-2`} />
        </Campo>
        <p className="text-xs text-muted-foreground">
          La fruta se toma de las recepciones más antiguas primero, y queda registrado de qué lote y planta salió.
        </p>
      </div>
    </Modal>
  );
}

function Rechazar({ solicitud, onCerrar, onHecho }: { solicitud: Solicitud; onCerrar: () => void; onHecho: () => void }) {
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const guardar = async () => {
    setGuardando(true);
    setError("");
    try {
      await postcosecha.rechazar(solicitud.id, motivo.trim());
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
      titulo="Rechazar solicitud"
      subtitulo={`${kg(solicitud.cantidad_kg)} · ${solicitud.solicitante}`}
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="button" onClick={guardar} disabled={motivo.trim().length < 3 || guardando} className={`${claseBoton} bg-destructive`}>
            {guardando ? "Guardando…" : "Rechazar"}
          </button>
        </>
      }
    >
      <div className="space-y-3">
        {error && (
          <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>
        )}
        <Campo etiqueta="Motivo (se le notificará a quien pidió)">
          <textarea value={motivo} maxLength={300} rows={3} onChange={(e) => setMotivo(e.target.value)} className={`${claseControl} h-auto py-2`} placeholder="Ej.: no hay cosecha suficiente esta semana" />
        </Campo>
      </div>
    </Modal>
  );
}

"use client";

import { CalendarClock, MapPin, PackageOpen, Truck, UserRound } from "lucide-react";
import { ESTADOS, EstadoSolicitud, Solicitud, Stock, postcosecha } from "@/services/postcosecha";
import { diferenciaDias, fechaCorta, fechaRelativa, hoy } from "@/lib/fechas";
import { Cargando, ErrorCarga, Modal, useCarga } from "./ui";

export const kg = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : `${n.toLocaleString("es-EC", { maximumFractionDigits: 2 })} kg`;

export function EstadoSolicitudBadge({ estado }: { estado: EstadoSolicitud }) {
  const e = ESTADOS[estado];
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${e.clase}`}>{e.etiqueta}</span>;
}

/** Cuánto se ha entregado de lo pedido. */
export function Avance({ solicitud }: { solicitud: Solicitud }) {
  const porcentaje = Math.min(100, (solicitud.kg_entregados / solicitud.cantidad_kg) * 100);
  return (
    <div className="space-y-1">
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-secondary transition-all" style={{ width: `${porcentaje}%` }} />
      </div>
      <p className="text-[11px] text-muted-foreground">
        {kg(solicitud.kg_entregados)} entregados de {kg(solicitud.cantidad_kg)}
      </p>
    </div>
  );
}

/** Fecha en que se necesita, resaltada si es hoy, mañana o ya pasó. */
export function FechaRequerida({ fecha, atendida }: { fecha: string; atendida: boolean }) {
  const dias = diferenciaDias(hoy(), fecha);
  const urgente = !atendida && dias <= 1;
  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold ${urgente ? "text-destructive" : "text-muted-foreground"}`}
      title="Fecha en que se necesita la fruta"
    >
      <CalendarClock size={13} />
      {fechaRelativa(fecha)}
      {!atendida && dias < 0 && " (vencida)"}
    </span>
  );
}

/** Fruta disponible en postcosecha (recibida y aún no entregada). */
export function TarjetaStock({ stock }: { stock: Stock | null }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <PackageOpen size={20} />
        </span>
        <div>
          <p className="text-2xl font-black tracking-tight text-foreground">{stock ? kg(stock.kg_disponibles) : "—"}</p>
          <p className="text-xs font-medium text-muted-foreground">Fruta disponible en postcosecha</p>
        </div>
      </div>
      {stock && stock.por_lote.length > 0 && (
        <div className="flex flex-wrap gap-1.5 sm:ml-auto">
          {stock.por_lote.map((l) => (
            <span key={l.lote_id} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground" title={l.nombre_lote}>
              {l.codigo_lote}: <b>{kg(l.kg_disponibles)}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Detalle de una solicitud: sus entregas y de qué lotes y plantas salió la fruta. */
export function DetalleSolicitud({ id, onCerrar }: { id: number; onCerrar: () => void }) {
  const { datos, error, recargar } = useCarga(() => postcosecha.solicitud(id), [id]);

  return (
    <Modal abierto titulo={`Solicitud #${id}`} subtitulo={datos?.motivo} onCerrar={onCerrar} ancho="max-w-2xl">
      {error && !datos ? (
        <ErrorCarga mensaje={error} onReintentar={recargar} />
      ) : !datos ? (
        <Cargando />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-accent/60 p-4 text-sm sm:grid-cols-4">
            <Dato titulo="Pidió" valor={datos.solicitante} />
            <Dato titulo="Carrera" valor={datos.carrera ?? "—"} />
            <Dato titulo="Para el" valor={fechaCorta(datos.fecha_requerida, true)} />
            <Dato titulo="Estado" valor={<EstadoSolicitudBadge estado={datos.estado} />} />
          </div>
          <Avance solicitud={datos} />
          {datos.observacion && <p className="text-sm text-muted-foreground">“{datos.observacion}”</p>}
          {datos.motivo_rechazo && (
            <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">
              <b>Motivo del rechazo:</b> {datos.motivo_rechazo}
            </p>
          )}
          {datos.atendido_por && (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <UserRound size={13} /> Atendió: {datos.atendido_por}
            </p>
          )}

          <div>
            <h3 className="mb-2 text-sm font-bold text-foreground">Entregas</h3>
            {datos.entregas.length === 0 ? (
              <p className="text-sm text-muted-foreground">Todavía no se ha entregado fruta.</p>
            ) : (
              <ul className="space-y-3">
                {datos.entregas.map((e) => (
                  <li key={e.id} className="rounded-xl border border-border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                        <Truck size={15} className="text-primary" /> {kg(e.cantidad_kg)} · {fechaCorta(e.fecha_entrega, true)}
                      </p>
                      <p className="text-xs text-muted-foreground">Entregó: {e.entregado_por}</p>
                    </div>
                    {e.observacion && <p className="mt-1 text-xs text-muted-foreground">{e.observacion}</p>}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {e.origen.map((o, i) => (
                        <span key={i} className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-foreground">
                          <MapPin size={11} className="text-leaf" />
                          {o.codigo_lote}
                          {o.codigo_planta ? ` · ${o.codigo_planta}` : ""} — {kg(o.kg)}
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold text-muted-foreground">{titulo}</p>
      <div className="truncate font-bold text-foreground">{valor}</div>
    </div>
  );
}

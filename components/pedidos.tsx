"use client";

import { useState } from "react";
import { Eye, Plus, ShoppingCart, X } from "lucide-react";
import { EntregaPorConfirmar, POR_ATENDER, postcosecha } from "@/services/postcosecha";
import { hoy, sumarDias } from "@/lib/fechas";
import {
  Avance,
  ConfirmarEntrega,
  DetalleSolicitud,
  EntregasPorConfirmar,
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

/** Ejemplos de motivo para pedir rápido. */
const MOTIVOS = ["Práctica de pulpado", "Práctica de procesamiento de néctar", "Elaboración de mermelada", "Análisis de laboratorio"];

/** Alimentos: pedir guanábana a Agropecuaria y seguir sus pedidos. */
export function Pedidos() {
  const [creando, setCreando] = useState(false);
  const [detalle, setDetalle] = useState<number | null>(null);
  const [confirmando, setConfirmando] = useState<{ entrega: EntregaPorConfirmar; llego: boolean } | null>(null);
  const { mostrar, nodo: avisos } = useAvisos();
  const stock = useCarga(() => postcosecha.stock(), []);
  const solicitudes = useCarga(() => postcosecha.solicitudes(false), []);

  const cancelar = async (id: number) => {
    if (!window.confirm("¿Cancelar esta solicitud?")) return;
    try {
      await postcosecha.cancelar(id);
      mostrar("Solicitud cancelada");
      solicitudes.recargar();
    } catch (e) {
      mostrar(mensajeError(e), "error");
    }
  };

  const lista = solicitudes.datos ?? [];

  return (
    <div className="space-y-6">
      {avisos}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
        <div className="flex-1">
          <TarjetaStock stock={stock.datos} />
        </div>
        <button type="button" onClick={() => setCreando(true)} className={`${claseBoton} h-auto min-h-12 px-6`}>
          <Plus size={18} /> Pedir fruta
        </button>
      </div>

      <div>
        <h2 className="mb-3 text-lg font-black tracking-tight text-foreground">Mis solicitudes</h2>
        {solicitudes.error && !solicitudes.datos ? (
          <ErrorCarga mensaje={solicitudes.error} onReintentar={solicitudes.recargar} />
        ) : !solicitudes.datos ? (
          <Cargando />
        ) : lista.length === 0 ? (
          <Vacio
            icono={<ShoppingCart size={22} />}
            titulo="Todavía no has pedido fruta"
            texto="Pide la guanábana que necesitas para tu práctica; a Agropecuaria le llegará una notificación."
            accion={
              <button type="button" onClick={() => setCreando(true)} className={claseBoton}>
                <Plus size={16} /> Pedir fruta
              </button>
            }
          />
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {lista.map((s) => {
              const abierta = POR_ATENDER.includes(s.estado);
              return (
                <li key={s.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xl font-black tracking-tight text-foreground">{kg(s.cantidad_kg)}</p>
                      <p className="truncate text-sm text-muted-foreground">{s.motivo}</p>
                    </div>
                    <EstadoSolicitudBadge estado={s.estado} />
                  </div>
                  <Avance solicitud={s} />
                  <EntregasPorConfirmar entregas={s.por_confirmar} onElegir={(entrega, llego) => setConfirmando({ entrega, llego })} />
                  {s.motivo_rechazo && (
                    <p className="rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">Rechazo: {s.motivo_rechazo}</p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <FechaRequerida fecha={s.fecha_requerida} atendida={!abierta} />
                    <div className="flex gap-2">
                      {["PENDIENTE", "APROBADA"].includes(s.estado) && s.kg_entregados === 0 && (
                        <button type="button" onClick={() => cancelar(s.id)} className={`${claseBotonSecundario} h-9 px-3 text-xs`}>
                          <X size={14} /> Cancelar
                        </button>
                      )}
                      <button type="button" onClick={() => setDetalle(s.id)} className={`${claseBotonSecundario} h-9 px-3 text-xs`}>
                        <Eye size={14} /> Detalle
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {creando && (
        <NuevaSolicitud
          disponible={stock.datos?.kg_disponibles ?? null}
          onCerrar={() => setCreando(false)}
          onCreada={() => {
            setCreando(false);
            mostrar("Solicitud enviada. Agropecuaria recibirá una notificación.");
            solicitudes.recargar();
          }}
        />
      )}
      {confirmando && (
        <ConfirmarEntrega
          entrega={confirmando.entrega}
          llego={confirmando.llego}
          onCerrar={() => setConfirmando(null)}
          onHecho={() => {
            mostrar(
              confirmando.llego
                ? "Recepción confirmada. Ya puedes registrar el procesamiento de esta fruta."
                : "Aviso enviado. Agropecuaria podrá entregarte la fruta de nuevo.",
            );
            setConfirmando(null);
            solicitudes.recargar();
            stock.recargar();
          }}
        />
      )}
      {detalle !== null && <DetalleSolicitud id={detalle} onCerrar={() => setDetalle(null)} />}
    </div>
  );
}

function NuevaSolicitud({
  disponible,
  onCerrar,
  onCreada,
}: {
  disponible: number | null;
  onCerrar: () => void;
  onCreada: () => void;
}) {
  const hoyTexto = hoy();
  const [cantidad, setCantidad] = useState("");
  const [fecha, setFecha] = useState(sumarDias(hoyTexto, 2));
  const [motivo, setMotivo] = useState("");
  const [observacion, setObservacion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const n = Number(cantidad);
  const errores = {
    cantidad: !cantidad || !(n > 0) ? "Debe ser mayor que 0" : null,
    fecha: !fecha ? "Indica la fecha" : fecha < hoyTexto ? "No puede ser anterior a hoy" : null,
    motivo: motivo.trim().length < 5 ? "Explica brevemente para qué la necesitas" : null,
  };
  const valido = Object.values(errores).every((e) => e === null);
  const excede = disponible !== null && n > disponible;

  const enviar = async () => {
    if (!valido) return;
    setGuardando(true);
    setError("");
    try {
      await postcosecha.solicitar({
        cantidad_kg: Math.round(n * 100) / 100,
        fecha_requerida: fecha,
        motivo: motivo.trim(),
        observacion: observacion.trim() || undefined,
      });
      onCreada();
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      titulo="Pedir fruta a Agropecuaria"
      subtitulo="Al enviarla, los encargados de Agropecuaria reciben una notificación."
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="button" onClick={enviar} disabled={!valido || guardando} className={claseBoton}>
            {guardando ? "Enviando…" : "Enviar solicitud"}
          </button>
        </>
      }
    >
      <div className="space-y-4">
        {error && (
          <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo etiqueta="Cantidad (kg)" ayuda={errores.cantidad ?? undefined}>
            <input type="number" inputMode="decimal" min="0.01" step="0.01" value={cantidad} onChange={(e) => setCantidad(e.target.value)} className={claseControl} placeholder="Ej.: 50" />
          </Campo>
          <Campo etiqueta="La necesito para el" ayuda={errores.fecha ?? undefined}>
            <input type="date" value={fecha} min={hoyTexto} onChange={(e) => setFecha(e.target.value)} className={claseControl} />
          </Campo>
        </div>
        {excede && (
          <p className="rounded-xl bg-warning/15 p-3 text-xs font-medium text-foreground">
            Ahora hay {kg(disponible)} disponibles. Puedes pedir más: Agropecuaria te puede entregar por partes a medida que reciba fruta.
          </p>
        )}
        <Campo etiqueta="¿Para qué la necesitas?" ayuda={errores.motivo ?? undefined}>
          <input value={motivo} maxLength={150} onChange={(e) => setMotivo(e.target.value)} className={claseControl} placeholder="Ej.: Práctica de pulpado - Procesos I" />
        </Campo>
        <div className="flex flex-wrap gap-1.5">
          {MOTIVOS.map((m) => (
            <button key={m} type="button" onClick={() => setMotivo(m)} className="rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary">
              {m}
            </button>
          ))}
        </div>
        <Campo etiqueta="Observación (opcional)">
          <textarea value={observacion} maxLength={500} rows={2} onChange={(e) => setObservacion(e.target.value)} className={`${claseControl} h-auto py-2`} placeholder="Ej.: fruta madura, en gavetas" />
        </Campo>
      </div>
    </Modal>
  );
}

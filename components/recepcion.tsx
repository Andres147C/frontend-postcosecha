"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ClipboardList, History, PackageCheck, Scale, Sprout } from "lucide-react";
import {
  CALIDAD_COSECHA,
  CALIDADES,
  Calidad,
  Cosecha,
  MADUREZ,
  TAMANOS,
  Tamano,
  postcosecha,
} from "@/services/postcosecha";
import { fechaCorta, hoy } from "@/lib/fechas";
import { EnlaceShell } from "./sesion";
import {
  Cargando,
  Campo,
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

const kg = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : `${n.toLocaleString("es-EC", { maximumFractionDigits: 2 })} kg`;

/** Tarjeta de un indicador del resumen. */
function Indicador({ titulo, valor, icono }: { titulo: string; valor: string; icono: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icono}
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-black tracking-tight text-foreground">{valor}</p>
        <p className="truncate text-xs font-medium text-muted-foreground">{titulo}</p>
      </div>
    </div>
  );
}

/** HU02 + HU01: cosechas finalizadas en gestión agronómica y registro de su recepción. */
export function Recepcion() {
  const [loteId, setLoteId] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const [soloPendientes, setSoloPendientes] = useState(true);
  const [elegida, setElegida] = useState<Cosecha | null>(null);
  const { mostrar, nodo: avisos } = useAvisos();

  const catalogos = useCarga(() => postcosecha.catalogos(), []);
  const cosechas = useCarga(
    () =>
      postcosecha.cosechas({
        lote_id: loteId ? Number(loteId) : undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
        pendientes: soloPendientes,
      }),
    [loteId, desde, hasta, soloPendientes],
  );

  const lista = useMemo(() => cosechas.datos ?? [], [cosechas.datos]);
  const pendientes = lista.filter((c) => !c.recepcion_id);
  const kgPendientes = pendientes.reduce((s, c) => s + (c.peso_cosechado ?? 0), 0);

  return (
    <div className="space-y-6">
      {avisos}

      <div className="grid gap-3 sm:grid-cols-3">
        <Indicador titulo="Cosechas por recibir" valor={String(pendientes.length)} icono={<ClipboardList size={20} />} />
        <Indicador titulo="Kg cosechados por recibir" valor={kg(kgPendientes)} icono={<Scale size={20} />} />
        <Indicador
          titulo={soloPendientes ? "Mostrando solo pendientes" : "Ya recibidas en la lista"}
          valor={soloPendientes ? "—" : String(lista.length - pendientes.length)}
          icono={<PackageCheck size={20} />}
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
          <Campo etiqueta="Lote" className="w-full sm:w-56">
            <select value={loteId} onChange={(e) => setLoteId(e.target.value)} className={claseControl}>
              <option value="">Todos los lotes</option>
              {catalogos.datos?.lotes.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.codigo_lote} · {l.nombre_lote}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Cosechadas desde" className="w-[calc(50%-0.375rem)] sm:w-40">
            <input type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} className={claseControl} />
          </Campo>
          <Campo etiqueta="Hasta" className="w-[calc(50%-0.375rem)] sm:w-40">
            <input type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} className={claseControl} />
          </Campo>
          <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-muted/60 px-3 text-sm font-semibold text-foreground">
            <input
              type="checkbox"
              checked={soloPendientes}
              onChange={(e) => setSoloPendientes(e.target.checked)}
              className="h-4 w-4 accent-[var(--primary)]"
            />
            Solo pendientes de recibir
          </label>
          <EnlaceShell href="/dashboard/postcosecha/historial" className={`${claseBotonSecundario} sm:ml-auto`}>
            <History size={16} /> Ver historial
          </EnlaceShell>
        </div>

        {cosechas.error && !cosechas.datos ? (
          <div className="p-4">
            <ErrorCarga mensaje={cosechas.error} onReintentar={cosechas.recargar} />
          </div>
        ) : !cosechas.datos ? (
          <Cargando texto="Cargando cosechas…" />
        ) : lista.length === 0 ? (
          <div className="p-4">
            <Vacio
              icono={<Sprout size={22} />}
              titulo={soloPendientes ? "No hay cosechas pendientes de recibir" : "No hay cosechas finalizadas"}
              texto="Aparecen aquí cuando un estudiante registra una tarea de cosecha y la marca como finalizada en gestión agronómica."
            />
          </div>
        ) : (
          <>
            {/* Escritorio: tabla */}
            <table className="hidden w-full text-left text-sm md:table">
              <thead className="text-xs font-semibold text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-4 py-3">Lote / planta</th>
                  <th className="px-4 py-3">Cosecha</th>
                  <th className="px-4 py-3 text-right">Frutos</th>
                  <th className="px-4 py-3 text-right">Peso cosechado</th>
                  <th className="px-4 py-3">Madurez / calidad</th>
                  <th className="px-4 py-3">Cosechó</th>
                  <th className="px-4 py-3 text-right">Recepción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lista.map((c) => (
                  <tr key={c.registro_id} className="transition-colors hover:bg-muted/40">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">{c.codigo_lote}</p>
                      <p className="text-xs text-muted-foreground">{c.codigo_planta ?? "Sin planta"}</p>
                    </td>
                    <td className="px-4 py-3 text-foreground">{c.fecha_cosecha ? fechaCorta(c.fecha_cosecha, true) : "—"}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-foreground">{c.frutos ?? "—"}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">{kg(c.peso_cosechado)}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {[c.madurez && MADUREZ[c.madurez], c.calidad_cosecha && CALIDAD_COSECHA[c.calidad_cosecha]]
                        .filter(Boolean)
                        .join(" · ") || "—"}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{c.cosechado_por ?? "—"}</td>
                    <td className="px-4 py-3 text-right">
                      {c.recepcion_id ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                          <CheckCircle2 size={13} /> Recibida
                        </span>
                      ) : (
                        <button type="button" onClick={() => setElegida(c)} className={claseBoton}>
                          Registrar recepción
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pantallas angostas: tarjetas */}
            <ul className="divide-y divide-border md:hidden">
              {lista.map((c) => (
                <li key={c.registro_id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">
                        {c.codigo_lote} · {c.codigo_planta ?? "Sin planta"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {c.fecha_cosecha ? fechaCorta(c.fecha_cosecha, true) : "—"} · {c.frutos ?? "—"} frutos ·{" "}
                        {kg(c.peso_cosechado)}
                      </p>
                    </div>
                    {c.recepcion_id && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                        <CheckCircle2 size={13} /> Recibida
                      </span>
                    )}
                  </div>
                  {!c.recepcion_id && (
                    <button type="button" onClick={() => setElegida(c)} className={`${claseBoton} w-full`}>
                      Registrar recepción
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {elegida && (
        <FormularioRecepcion
          cosecha={elegida}
          onCerrar={() => setElegida(null)}
          onRegistrada={() => {
            setElegida(null);
            mostrar("Recepción registrada correctamente");
            cosechas.recargar();
          }}
        />
      )}
    </div>
  );
}

/** HU01: formulario de la recepción de una cosecha (mismas reglas que el backend). */
function FormularioRecepcion({
  cosecha,
  onCerrar,
  onRegistrada,
}: {
  cosecha: Cosecha;
  onCerrar: () => void;
  onRegistrada: () => void;
}) {
  const hoyTexto = hoy();
  const [fecha, setFecha] = useState(hoyTexto);
  const [peso, setPeso] = useState(cosecha.peso_cosechado ? String(cosecha.peso_cosechado) : "");
  const [tamano, setTamano] = useState<Tamano | "">("");
  const [calidad, setCalidad] = useState<Calidad | "">("");
  const [perdidas, setPerdidas] = useState("0");
  const [observacion, setObservacion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const pesoNum = Number(peso);
  const perdidasNum = Number(perdidas);
  const errores = {
    fecha:
      !fecha
        ? "Indica la fecha de recepción"
        : fecha > hoyTexto
          ? "No puede ser posterior a hoy"
          : cosecha.fecha_cosecha && fecha < cosecha.fecha_cosecha
            ? "No puede ser anterior a la fecha de cosecha"
            : null,
    peso:
      !peso || !(pesoNum > 0)
        ? "Debe ser mayor que 0"
        : cosecha.peso_cosechado && pesoNum > cosecha.peso_cosechado
          ? `No puede ser mayor que lo cosechado (${kg(cosecha.peso_cosechado)})`
          : null,
    perdidas:
      perdidas === "" || perdidasNum < 0
        ? "Debe ser 0 o más"
        : pesoNum > 0 && perdidasNum > pesoNum
          ? "No puede ser mayor que el peso recibido"
          : null,
    tamano: tamano ? null : "Elige el tamaño",
    calidad: calidad ? null : "Elige la calidad",
  };
  const valido = Object.values(errores).every((e) => e === null);
  const pesoUtil = pesoNum > 0 && perdidasNum >= 0 ? Math.max(pesoNum - perdidasNum, 0) : null;

  const guardar = async () => {
    if (!valido || !tamano || !calidad) return;
    setGuardando(true);
    setError("");
    try {
      await postcosecha.registrar({
        registro_id: cosecha.registro_id,
        fecha_recepcion: fecha,
        peso_recibido: Math.round(pesoNum * 100) / 100,
        tamano,
        calidad,
        perdidas: Math.round(perdidasNum * 100) / 100,
        observacion: observacion.trim() || undefined,
      });
      onRegistrada();
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      titulo="Registrar recepción"
      subtitulo={`${cosecha.codigo_lote} · ${cosecha.codigo_planta ?? "Sin planta"}`}
      onCerrar={onCerrar}
      ancho="max-w-2xl"
      pie={
        <>
          <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
            Cancelar
          </button>
          <button type="button" onClick={guardar} disabled={!valido || guardando} className={claseBoton}>
            {guardando ? "Guardando…" : "Registrar recepción"}
          </button>
        </>
      }
    >
      <div className="space-y-5">
        {/* Cosecha de origen (gestión agronómica) */}
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-accent/60 p-4 text-sm sm:grid-cols-4">
          <Dato titulo="Cosechada" valor={cosecha.fecha_cosecha ? fechaCorta(cosecha.fecha_cosecha, true) : "—"} />
          <Dato titulo="Frutos" valor={cosecha.frutos ?? "—"} />
          <Dato titulo="Peso cosechado" valor={kg(cosecha.peso_cosechado)} />
          <Dato titulo="Cosechó" valor={cosecha.cosechado_por ?? "—"} />
        </div>

        {error && (
          <p className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">
            {error}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <Campo etiqueta="Fecha de recepción" ayuda={errores.fecha ?? undefined}>
            <input
              type="date"
              value={fecha}
              min={cosecha.fecha_cosecha ?? undefined}
              max={hoyTexto}
              onChange={(e) => setFecha(e.target.value)}
              className={claseControl}
            />
          </Campo>
          <Campo etiqueta="Peso recibido (kg)" ayuda={errores.peso ?? undefined}>
            <input
              type="number"
              inputMode="decimal"
              min="0.01"
              step="0.01"
              value={peso}
              onChange={(e) => setPeso(e.target.value)}
              className={claseControl}
            />
          </Campo>
          <Campo etiqueta="Pérdidas (kg)" ayuda={errores.perdidas ?? "Fruta dañada o descartada al recibir"}>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={perdidas}
              onChange={(e) => setPerdidas(e.target.value)}
              className={claseControl}
            />
          </Campo>
        </div>

        <Opciones
          titulo="Tamaño"
          opciones={TAMANOS}
          valor={tamano}
          onCambiar={(v) => setTamano(v as Tamano)}
        />
        <Opciones
          titulo="Calidad"
          opciones={CALIDADES}
          valor={calidad}
          onCambiar={(v) => setCalidad(v as Calidad)}
        />

        <Campo etiqueta="Observación (opcional)">
          <textarea
            value={observacion}
            maxLength={500}
            rows={2}
            onChange={(e) => setObservacion(e.target.value)}
            className={`${claseControl} h-auto py-2`}
            placeholder="Ej.: frutos con golpes por el transporte"
          />
        </Campo>

        <div className="flex items-center justify-between rounded-xl border border-border px-4 py-3 text-sm">
          <span className="font-semibold text-muted-foreground">Peso útil (recibido − pérdidas)</span>
          <span className="text-lg font-black text-primary">{kg(pesoUtil)}</span>
        </div>
      </div>
    </Modal>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold text-muted-foreground">{titulo}</p>
      <p className="truncate font-bold text-foreground">{valor}</p>
    </div>
  );
}

/** Selector de categoría en tarjetas (tamaño o calidad). */
function Opciones({
  titulo,
  opciones,
  valor,
  onCambiar,
}: {
  titulo: string;
  opciones: Record<string, { etiqueta: string; ayuda: string }>;
  valor: string;
  onCambiar: (v: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs font-bold text-foreground">{titulo}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {Object.entries(opciones).map(([clave, o]) => {
          const activa = valor === clave;
          return (
            <button
              key={clave}
              type="button"
              aria-pressed={activa}
              onClick={() => onCambiar(clave)}
              className={`rounded-xl border p-3 text-left transition-colors ${
                activa
                  ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                  : "border-border bg-card hover:border-primary/40 hover:bg-muted/50"
              }`}
            >
              <p className={`text-sm font-bold ${activa ? "text-primary" : "text-foreground"}`}>{o.etiqueta}</p>
              <p className="text-[11px] text-muted-foreground">{o.ayuda}</p>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

"use client";

import { useMemo, useState } from "react";
import { History, PackageCheck, Scale, TrendingDown, Wheat } from "lucide-react";
import { CALIDADES, TAMANOS, postcosecha } from "@/services/postcosecha";
import { fechaCorta } from "@/lib/fechas";
import { EnlaceShell } from "./sesion";
import { Cargando, Campo, ErrorCarga, Vacio, claseBotonSecundario, claseControl, useCarga } from "./ui";

const kg = (n: number | null | undefined) =>
  n === null || n === undefined ? "—" : `${n.toLocaleString("es-EC", { maximumFractionDigits: 2 })} kg`;

const ESTILO_CALIDAD: Record<string, string> = {
  EXTRA: "bg-primary/10 text-primary",
  PRIMERA: "bg-secondary/20 text-leaf",
  SEGUNDA: "bg-tertiary/10 text-tertiary",
};

function Total({ titulo, valor, icono }: { titulo: string; valor: string; icono: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        {icono}
      </span>
      <div className="min-w-0">
        <p className="text-xl font-black tracking-tight text-foreground">{valor}</p>
        <p className="truncate text-xs font-medium text-muted-foreground">{titulo}</p>
      </div>
    </div>
  );
}

/** HU01: historial de recepciones por lote, planta y fecha, con la cosecha de origen. */
export function Historial() {
  const [loteId, setLoteId] = useState("");
  const [plantaId, setPlantaId] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const catalogos = useCarga(() => postcosecha.catalogos(), []);
  const recepciones = useCarga(
    () =>
      postcosecha.recepciones({
        lote_id: loteId ? Number(loteId) : undefined,
        planta_id: plantaId ? Number(plantaId) : undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
      }),
    [loteId, plantaId, desde, hasta],
  );

  const plantasDelLote = useMemo(
    () => (catalogos.datos?.plantas ?? []).filter((p) => !loteId || p.lote_id === Number(loteId)),
    [catalogos.datos, loteId],
  );
  const lista = recepciones.datos ?? [];
  const recibido = lista.reduce((s, r) => s + r.peso_recibido, 0);
  const perdidas = lista.reduce((s, r) => s + r.perdidas, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Total titulo="Recepciones" valor={String(lista.length)} icono={<PackageCheck size={20} />} />
        <Total titulo="Kg recibidos" valor={kg(recibido)} icono={<Scale size={20} />} />
        <Total
          titulo="Kg de pérdidas"
          valor={`${kg(perdidas)}${recibido > 0 ? ` (${((perdidas / recibido) * 100).toFixed(1)} %)` : ""}`}
          icono={<TrendingDown size={20} />}
        />
        <Total titulo="Kg útiles" valor={kg(recibido - perdidas)} icono={<Wheat size={20} />} />
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
          <Campo etiqueta="Lote" className="w-full sm:w-56">
            <select
              value={loteId}
              onChange={(e) => {
                setLoteId(e.target.value);
                setPlantaId("");
              }}
              className={claseControl}
            >
              <option value="">Todos los lotes</option>
              {catalogos.datos?.lotes.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.codigo_lote} · {l.nombre_lote}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Planta" className="w-full sm:w-52">
            <select value={plantaId} onChange={(e) => setPlantaId(e.target.value)} className={claseControl} disabled={!loteId}>
              <option value="">{loteId ? "Todas las plantas" : "Elige primero un lote"}</option>
              {plantasDelLote.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.codigo_planta}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Recibidas desde" className="w-[calc(50%-0.375rem)] sm:w-40">
            <input type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} className={claseControl} />
          </Campo>
          <Campo etiqueta="Hasta" className="w-[calc(50%-0.375rem)] sm:w-40">
            <input type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} className={claseControl} />
          </Campo>
          <EnlaceShell href="/dashboard/postcosecha/recepcion" className={`${claseBotonSecundario} sm:ml-auto`}>
            <PackageCheck size={16} /> Registrar recepción
          </EnlaceShell>
        </div>

        {recepciones.error && !recepciones.datos ? (
          <div className="p-4">
            <ErrorCarga mensaje={recepciones.error} onReintentar={recepciones.recargar} />
          </div>
        ) : !recepciones.datos ? (
          <Cargando texto="Cargando historial…" />
        ) : lista.length === 0 ? (
          <div className="p-4">
            <Vacio
              icono={<History size={22} />}
              titulo="No hay recepciones con esos filtros"
              texto="Cuando registres la recepción de una cosecha aparecerá aquí."
            />
          </div>
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-[960px] text-left text-sm">
                <thead className="text-xs font-semibold text-muted-foreground">
                  <tr className="border-b border-border">
                    <th className="px-4 py-3">Recibida</th>
                    <th className="px-4 py-3">Lote / planta</th>
                    <th className="px-4 py-3">Cosecha de origen</th>
                    <th className="px-4 py-3 text-right">Recibido</th>
                    <th className="px-4 py-3 text-right">Pérdidas</th>
                    <th className="px-4 py-3 text-right">Útil</th>
                    <th className="px-4 py-3">Tamaño / calidad</th>
                    <th className="px-4 py-3">Registró</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {lista.map((r) => (
                    <tr key={r.id} className="align-top transition-colors hover:bg-muted/40">
                      <td className="px-4 py-3 font-semibold text-foreground">{fechaCorta(r.fecha_recepcion, true)}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{r.codigo_lote}</p>
                        <p className="text-xs text-muted-foreground">{r.codigo_planta ?? "Sin planta"}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {r.fecha_cosecha ? fechaCorta(r.fecha_cosecha, true) : "—"} · {r.frutos ?? "—"} frutos ·{" "}
                        {kg(r.peso_cosechado)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-foreground">{kg(r.peso_recibido)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-destructive">{kg(r.perdidas)}</td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums text-foreground">{kg(r.peso_util)}</td>
                      <td className="px-4 py-3">
                        <span className="flex flex-wrap gap-1.5">
                          <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground">
                            {TAMANOS[r.tamano]?.etiqueta ?? r.tamano}
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ESTILO_CALIDAD[r.calidad] ?? ""}`}>
                            {CALIDADES[r.calidad]?.etiqueta ?? r.calidad}
                          </span>
                        </span>
                        {r.observacion && <p className="mt-1 max-w-56 text-xs text-muted-foreground">{r.observacion}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{r.registrado_por}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-border md:hidden">
              {lista.map((r) => (
                <li key={r.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground">
                        {r.codigo_lote} · {r.codigo_planta ?? "Sin planta"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Recibida el {fechaCorta(r.fecha_recepcion, true)} · {r.registrado_por}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-black text-foreground">{kg(r.peso_util)}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Recibido {kg(r.peso_recibido)} · pérdidas {kg(r.perdidas)} · {TAMANOS[r.tamano]?.etiqueta} ·{" "}
                    {CALIDADES[r.calidad]?.etiqueta}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </div>
  );
}

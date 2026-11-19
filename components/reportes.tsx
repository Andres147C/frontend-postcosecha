"use client";

import { useState } from "react";
import { BarChart3, Download, FileSearch, Loader2 } from "lucide-react";
import { postcosecha, type ColumnaReporte, type Reporte, type TipoReporte } from "@/services/postcosecha";
import { fechaCorta, hoy, sumarDias } from "@/lib/fechas";
import { Campo, Cargando, ErrorCarga, Vacio, claseBoton, claseBotonSecundario, claseControl, mensajeError, useCarga } from "./ui";

/** Qué muestra cada reporte (ayuda bajo el selector). */
const AYUDA: Record<TipoReporte, string> = {
  produccion: "Fruta recibida en postcosecha por día: peso recibido, pérdidas y fruta útil.",
  cosecha_lote: "Lo cosechado en campo frente a lo recibido y lo perdido, por lote.",
  perdidas: "Pérdidas en la recepción y bajas del inventario (merma, donación, prácticas y ajustes).",
  almacenamiento: "Existencias del congelador, entradas y salidas del periodo y valor del inventario.",
  procesamiento: "Procesos de pulpa: materia prima, pulpa obtenida, rendimiento y unidades envasadas.",
  ventas: "Ventas finalizadas: unidades sacadas, vendidas y devueltas, lo esperado y lo recaudado.",
  trazabilidad: "Cada lote de producto con su código QR, lotes de origen y fecha de cosecha.",
};

/** Valor de una celda con el formato de su columna (igual que en el PDF). */
function formatear(valor: unknown, tipo: ColumnaReporte["tipo"]) {
  if (valor === null || valor === undefined || valor === "") return "—";
  const n = Number(valor);
  switch (tipo) {
    case "kg":
      return `${n.toLocaleString("es-EC", { maximumFractionDigits: 2 })} kg`;
    case "usd":
      return n.toLocaleString("es-EC", { style: "currency", currency: "USD" });
    case "pct":
      return `${n.toLocaleString("es-EC", { maximumFractionDigits: 2 })} %`;
    case "numero":
      return n.toLocaleString("es-EC", { maximumFractionDigits: 2 });
    case "fecha":
      return /^\d{4}-\d{2}-\d{2}/.test(String(valor)) ? fechaCorta(String(valor).slice(0, 10), true) : String(valor);
    default:
      return String(valor);
  }
}

const derecha = (c: ColumnaReporte) => c.tipo !== "texto" && c.tipo !== "fecha";

/**
 * Sprint 5 (RF08): reportes de producción y trazabilidad. Se elige el tipo y
 * el periodo, se ve en pantalla y se descarga en PDF.
 */
export function Reportes() {
  const tipos = useCarga(() => postcosecha.reportes(), []);
  const [tipo, setTipo] = useState<TipoReporte>("produccion");
  const [desde, setDesde] = useState(sumarDias(hoy(), -30));
  const [hasta, setHasta] = useState(hoy());
  const [reporte, setReporte] = useState<Reporte | null>(null);
  const [cargando, setCargando] = useState(false);
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState("");

  const errorFechas = !desde || !hasta ? "Indica las dos fechas" : hasta < desde ? "La fecha de fin no puede ser anterior a la de inicio" : null;

  const generar = async () => {
    setCargando(true);
    setError("");
    try {
      setReporte(await postcosecha.reporte(tipo, desde, hasta));
    } catch (e) {
      setError(mensajeError(e));
      setReporte(null);
    } finally {
      setCargando(false);
    }
  };

  const descargar = async () => {
    setDescargando(true);
    setError("");
    try {
      const { blob, nombre } = await postcosecha.reportePdf(tipo, desde, hasta);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = nombre;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setDescargando(false);
    }
  };

  if (tipos.error && !tipos.datos) return <ErrorCarga mensaje={tipos.error} onReintentar={tipos.recargar} />;
  if (!tipos.datos) return <Cargando texto="Cargando reportes…" />;

  // El reporte en pantalla corresponde a lo elegido solo si no se cambió nada después.
  const vigente = reporte && reporte.tipo === tipo && reporte.desde === desde && reporte.hasta === hasta ? reporte : null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.4fr)_170px_170px_auto] md:items-end">
          <Campo etiqueta="Tipo de reporte" ayuda={AYUDA[tipo]}>
            <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoReporte)} className={claseControl}>
              {tipos.datos.map((t) => (
                <option key={t.tipo} value={t.tipo}>
                  {t.titulo}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Desde">
            <input type="date" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} className={claseControl} />
          </Campo>
          <Campo etiqueta="Hasta">
            <input type="date" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} className={claseControl} />
          </Campo>
          <div className="flex flex-wrap gap-2 md:pb-[22px]">
            <button type="button" onClick={generar} disabled={!!errorFechas || cargando} className={claseBoton}>
              {cargando ? <Loader2 size={15} className="animate-spin" /> : <FileSearch size={15} />} Generar
            </button>
            <button type="button" onClick={descargar} disabled={!!errorFechas || descargando} className={claseBotonSecundario}>
              {descargando ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} PDF
            </button>
          </div>
        </div>
        {errorFechas && <p className="mt-2 text-xs font-medium text-destructive">{errorFechas}</p>}
        {error && <p className="mt-3 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
      </section>

      {!vigente ? (
        <Vacio
          icono={<BarChart3 size={26} />}
          titulo={reporte ? "Cambiaste el tipo o el periodo" : "Elige un reporte y su periodo"}
          texto="Presiona «Generar» para verlo aquí o «PDF» para descargarlo."
        />
      ) : (
        <VistaReporte r={vigente} />
      )}
    </div>
  );
}

function VistaReporte({ r }: { r: Reporte }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-black text-foreground">{r.titulo}</h2>
        <p className="text-xs text-muted-foreground">
          Del {fechaCorta(r.desde, true)} al {fechaCorta(r.hasta, true)}
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {r.resumen.map((s) => (
          <div key={s.titulo} className="rounded-2xl border border-border bg-card p-4">
            <p className="text-xl font-black tracking-tight text-foreground">{s.valor}</p>
            <p className="text-xs font-medium text-muted-foreground">{s.titulo}</p>
          </div>
        ))}
      </div>
      {r.filas.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No hay datos registrados en este periodo.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-muted/60 text-xs text-muted-foreground">
              <tr>
                {r.columnas.map((c) => (
                  <th key={c.clave} className={`px-4 py-3 font-semibold whitespace-nowrap ${derecha(c) ? "text-right" : "text-left"}`}>
                    {c.titulo}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {r.filas.map((f, i) => (
                <tr key={i}>
                  {r.columnas.map((c) => (
                    <td key={c.clave} className={`px-4 py-2.5 ${derecha(c) ? "text-right tabular-nums" : "text-left"} ${c.clave === "codigo" ? "font-mono text-xs" : ""}`}>
                      {formatear(f[c.clave], c.tipo)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {r.totales && (
              <tfoot className="border-t-2 border-border bg-accent/50 font-bold">
                <tr>
                  {r.columnas.map((c) => {
                    const v = r.totales![c.clave];
                    return (
                      <td key={c.clave} className={`px-4 py-2.5 ${derecha(c) ? "text-right tabular-nums" : "text-left"}`}>
                        {v === undefined ? "" : c.tipo === "texto" || c.tipo === "fecha" ? String(v) : formatear(v, c.tipo)}
                      </td>
                    );
                  })}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  );
}

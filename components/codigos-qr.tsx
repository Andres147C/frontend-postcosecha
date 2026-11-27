"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import QRCode from "qrcode";
import { Download, MapPin, Package, Printer, QrCode, Sprout } from "lucide-react";
import { CALIDADES, LoteProducto, TAMANOS, Trazabilidad, postcosecha } from "@/services/postcosecha";
import { fechaCorta } from "@/lib/fechas";
import { kg } from "./solicitudes-comun";
import {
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

/** Dirección que abre el QR: la consulta pública de trazabilidad (Sprint 5). */
const urlTrazabilidad = (codigo: string) => {
  const base = (process.env.NEXT_PUBLIC_TRAZABILIDAD_URL ?? (typeof window === "undefined" ? "" : window.location.origin)).replace(/\/+$/, "");
  return `${base}/trazabilidad/${codigo}`;
};

const MAX_COPIAS = 200;

/** Imagen del QR (data URL) del código; nivel de corrección M para que se lea aunque se ensucie la etiqueta. */
function useImagenQr(codigo: string | null) {
  const [imagen, setImagen] = useState<{ codigo: string; url: string } | null>(null);
  useEffect(() => {
    if (!codigo) return;
    let vigente = true;
    QRCode.toDataURL(urlTrazabilidad(codigo), { errorCorrectionLevel: "M", margin: 1, width: 480 }).then((url) => {
      if (vigente) setImagen({ codigo, url });
    });
    return () => {
      vigente = false;
    };
  }, [codigo]);
  return imagen?.codigo === codigo ? imagen.url : null;
}

/** HU05: código QR único de cada lote de producto, con su trazabilidad. */
export function CodigosQr() {
  const [seleccion, setSeleccion] = useState<LoteProducto | null>(null);
  const { mostrar, nodo: avisos } = useAvisos();
  const lotes = useCarga(() => postcosecha.lotesProducto(), []);
  const lista = lotes.datos ?? [];
  const conCodigo = lista.filter((l) => l.codigo).length;

  return (
    <div className="space-y-6">
      {avisos}
      <div className="grid gap-3 sm:grid-cols-3">
        <Indicador titulo="Lotes de producto" valor={String(lista.length)} icono={<Package size={20} />} />
        <Indicador titulo="Con código QR" valor={String(conCodigo)} icono={<QrCode size={20} />} />
        <Indicador titulo="Sin código todavía" valor={String(lista.length - conCodigo)} icono={<Sprout size={20} />} />
      </div>

      {lotes.error && !lotes.datos ? (
        <ErrorCarga mensaje={lotes.error} onReintentar={lotes.recargar} />
      ) : !lotes.datos ? (
        <Cargando />
      ) : lista.length === 0 ? (
        <Vacio
          icono={<QrCode size={22} />}
          titulo="Aún no hay lotes de producto"
          texto="Un lote se crea al envasar la pulpa en Procesamiento; luego aquí se genera su código QR."
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {lista.map((l) => (
            <button
              key={`${l.proceso_id}-${l.producto_id}`}
              type="button"
              onClick={() => setSeleccion(l)}
              className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/40"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">{l.producto}</p>
                  <p className="text-xs text-muted-foreground">
                    {l.presentacion ?? "—"}
                    {l.peso_neto_kg ? ` · ${kg(l.peso_neto_kg)}` : ""} · {l.unidades} u.
                  </p>
                </div>
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    l.codigo ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                  }`}
                >
                  <QrCode size={20} />
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>Proceso #{l.proceso_id} · {fechaCorta(l.fecha_proceso, true)}</span>
                {l.lotes && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={12} /> {l.lotes}
                  </span>
                )}
              </div>
              <span
                className={`self-start rounded-full px-2.5 py-1 font-mono text-[11px] font-bold ${
                  l.codigo ? "bg-success/10 text-success" : "bg-warning/15 text-foreground"
                }`}
              >
                {l.codigo ?? "Sin código QR"}
              </span>
            </button>
          ))}
        </div>
      )}

      {seleccion && (
        <DetalleLote
          lote={seleccion}
          onCerrar={() => setSeleccion(null)}
          onGenerado={(codigo) => {
            mostrar("Código QR generado");
            setSeleccion({ ...seleccion, codigo });
            lotes.recargar();
          }}
        />
      )}
    </div>
  );
}

function DetalleLote({ lote, onCerrar, onGenerado }: { lote: LoteProducto; onCerrar: () => void; onGenerado: (codigo: string) => void }) {
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState("");
  const [copias, setCopias] = useState(String(Math.min(lote.unidades, MAX_COPIAS)));
  const info = useCarga(() => (lote.codigo ? postcosecha.trazabilidad(lote.codigo) : Promise.resolve(null)), [lote.codigo]);
  const imagen = useImagenQr(lote.codigo);
  const nCopias = Math.max(1, Math.min(MAX_COPIAS, Math.floor(Number(copias) || 1)));
  const [formato, setFormato] = useFormatoEtiqueta();

  const generar = async () => {
    setGenerando(true);
    setError("");
    try {
      const r = await postcosecha.generarQr(lote.proceso_id, lote.producto_id);
      onGenerado(r.codigo);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setGenerando(false);
    }
  };

  const descargar = () => {
    if (!imagen || !lote.codigo) return;
    const a = document.createElement("a");
    a.href = imagen;
    a.download = `qr-${lote.codigo}.png`;
    a.click();
  };

  return (
    <Modal
      abierto
      ancho="max-w-2xl"
      titulo={lote.producto}
      subtitulo={`Lote del proceso #${lote.proceso_id} · ${fechaCorta(lote.fecha_proceso, true)} · ${lote.unidades} unidades`}
      onCerrar={onCerrar}
      pie={
        lote.codigo ? (
          <>
            <label className="mr-auto flex items-center gap-2 text-xs font-semibold text-foreground">
              Etiquetas
              <input
                type="number"
                min={1}
                max={MAX_COPIAS}
                step={1}
                value={copias}
                onChange={(e) => setCopias(e.target.value)}
                className={`${claseControl} h-9 w-20`}
                aria-label="Cantidad de etiquetas"
              />
            </label>
            <select
              value={formato}
              onChange={(e) => setFormato(e.target.value as FormatoEtiqueta)}
              className={`${claseControl} h-9 w-auto`}
              aria-label="Formato de impresión"
              title="Formato de impresión"
            >
              {(Object.keys(FORMATOS_ETIQUETA) as FormatoEtiqueta[]).map((f) => (
                <option key={f} value={f}>
                  {FORMATOS_ETIQUETA[f].nombre}
                </option>
              ))}
            </select>
            <button type="button" onClick={descargar} disabled={!imagen} className={claseBotonSecundario}>
              <Download size={16} /> PNG
            </button>
            <button type="button" onClick={() => window.print()} disabled={!imagen || !info.datos} className={claseBoton}>
              <Printer size={16} /> Imprimir {nCopias}
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={onCerrar} className={claseBotonSecundario}>
              Cerrar
            </button>
            <button type="button" onClick={generar} disabled={generando} className={claseBoton}>
              <QrCode size={16} /> {generando ? "Generando…" : "Generar código QR"}
            </button>
          </>
        )
      }
    >
      {error && <p className="mb-4 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm font-semibold text-destructive">{error}</p>}
      {!lote.codigo ? (
        <div className="space-y-3 text-sm text-muted-foreground">
          <p>Este lote todavía no tiene código. Al generarlo se le asigna un código único que no cambia.</p>
          <p>
            El QR lleva a la información de trazabilidad del producto: lote de origen, fecha de cosecha, peso y clasificación de la
            fruta, y el proceso en que se elaboró.
          </p>
        </div>
      ) : info.error && !info.datos ? (
        <ErrorCarga mensaje={info.error} onReintentar={info.recargar} />
      ) : !info.datos || !imagen ? (
        <Cargando texto="Preparando el código…" />
      ) : (
        <div className="grid gap-5 sm:grid-cols-[200px_1fr]">
          <div className="flex flex-col items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL generada en el navegador */}
            <img src={imagen} alt={`Código QR ${lote.codigo}`} className="h-48 w-48 rounded-xl border border-border bg-white p-2" />
            <span className="font-mono text-sm font-black tracking-widest text-foreground">{lote.codigo}</span>
          </div>
          <FichaTrazabilidad t={info.datos} />
        </div>
      )}
      {lote.codigo && info.datos && imagen && <Etiquetas t={info.datos} imagen={imagen} copias={nCopias} formato={formato} />}
    </Modal>
  );
}

const clasificacion = (o: Trazabilidad["origen"][number]) =>
  `${TAMANOS[o.tamano]?.etiqueta ?? o.tamano} · ${CALIDADES[o.calidad]?.etiqueta ?? o.calidad}`;

/** Lo que muestra el QR: producto, proceso y fruta de origen. */
function FichaTrazabilidad({ t }: { t: Trazabilidad }) {
  return (
    <div className="space-y-4 text-sm">
      <dl className="grid grid-cols-2 gap-3">
        {[
          ["Presentación", `${t.presentacion ?? "—"}${t.peso_neto_kg ? ` · ${kg(t.peso_neto_kg)}` : ""}`],
          ["Elaborado", fechaCorta(t.fecha_proceso, true)],
          ["Materia prima → pulpa", `${kg(t.materia_prima_kg)} → ${kg(t.pulpa_kg)}`],
          ["Rendimiento", `${t.rendimiento.toLocaleString("es-EC")} %`],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl bg-muted/50 p-3">
            <dt className="text-[11px] font-semibold text-muted-foreground">{k}</dt>
            <dd className="font-bold text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      <div>
        <p className="mb-2 text-xs font-bold text-foreground">Fruta de origen</p>
        <ul className="divide-y divide-border rounded-xl border border-border">
          {t.origen.map((o, i) => (
            <li key={i} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
              <span>
                <span className="font-bold text-foreground">{o.codigo_lote}</span>
                <span className="text-muted-foreground">
                  {" "}
                  {o.nombre_lote}
                  {o.codigo_planta && ` · planta ${o.codigo_planta}`}
                </span>
              </span>
              <span className="text-muted-foreground">
                Cosecha {o.fecha_cosecha ? fechaCorta(o.fecha_cosecha, true) : "—"} · {kg(o.kg)} · {clasificacion(o)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * Formatos de impresión de las etiquetas.
 * - ticket: impresora térmica de rollo de 80 mm (Star LDT124 / POS-80C, área
 *   imprimible de 72 mm). Una etiqueta debajo de otra, en negro puro (la
 *   térmica no imprime grises) y con una línea de corte entre cada una.
 * - a4: hoja A4 en una impresora normal, 3 etiquetas por fila.
 * - etiqueta: rollo de etiquetas adhesivas de 100 × 50 mm (impresora de
 *   etiquetas 4BARCODE 4B-2064B). Una etiqueta por hoja, así cada copia cae
 *   en su propio adhesivo.
 */
export const FORMATOS_ETIQUETA = {
  etiqueta: { nombre: "Etiqueta adhesiva 100 × 50 mm" },
  ticket: { nombre: "Ticket 80 mm (térmica)" },
  a4: { nombre: "Hoja A4" },
} as const;

/** Alto fijo de cada etiqueta en el ticket y cuántas caben en una hoja del rollo (máx. 297 mm). */
const ALTO_ETIQUETA_MM = 37;
const ETIQUETAS_POR_HOJA = 7;

/**
 * Regla @page de cada formato. En el ticket la hoja mide lo que ocupan las
 * etiquetas (2 mm arriba y abajo + 37 mm cada una), para que la térmica no
 * avance papel en blanco; con más de 7 sigue en otra hoja.
 */
function reglaPagina(formato: FormatoEtiqueta, copias: number) {
  if (formato === "a4") return "size: A4; margin: 10mm";
  if (formato === "etiqueta") return "size: 100mm 50mm; margin: 0";
  const alto = 4 + Math.min(copias, ETIQUETAS_POR_HOJA) * ALTO_ETIQUETA_MM;
  return `size: 80mm ${alto}mm; margin: 0`;
}
export type FormatoEtiqueta = keyof typeof FORMATOS_ETIQUETA;

const CLAVE_FORMATO = "postcosecha.formatoEtiqueta";

/** Formato elegido; se recuerda en este navegador (la impresora es la misma en cada equipo). */
function useFormatoEtiqueta() {
  const [formato, setFormato] = useState<FormatoEtiqueta>(() => {
    try {
      const guardado = typeof window === "undefined" ? null : window.localStorage.getItem(CLAVE_FORMATO);
      return guardado && guardado in FORMATOS_ETIQUETA ? (guardado as FormatoEtiqueta) : "etiqueta";
    } catch {
      return "etiqueta";
    }
  });
  const cambiar = (f: FormatoEtiqueta) => {
    setFormato(f);
    try {
      window.localStorage.setItem(CLAVE_FORMATO, f);
    } catch {
      // Sin almacenamiento (modo privado): solo vale para esta vez.
    }
  };
  return [formato, cambiar] as const;
}

/** Etiquetas para imprimir (solo se ven al imprimir; ver .zona-impresion en globals.css). */
function Etiquetas({ t, imagen, copias, formato }: { t: Trazabilidad; imagen: string; copias: number; formato: FormatoEtiqueta }) {
  const primera = t.origen[0];
  const lotes = [...new Set(t.origen.map((o) => o.codigo_lote))].join(", ");
  const cosechas = [...new Set(t.origen.map((o) => o.fecha_cosecha).filter(Boolean))] as string[];
  const pagina = <style>{`@media print { @page { ${reglaPagina(formato, copias)}; } }`}</style>;

  if (formato === "etiqueta") {
    return createPortal(
      <div className="zona-impresion">
        {pagina}
        {Array.from({ length: copias }, (_, i) => (
          <div
            key={i}
            style={{
              width: "100mm",
              height: "50mm",
              boxSizing: "border-box",
              padding: "3mm 4mm",
              display: "flex",
              gap: "4mm",
              alignItems: "center",
              overflow: "hidden",
              fontFamily: "Arial, Helvetica, sans-serif",
              color: "#000",
              breakAfter: i < copias - 1 ? "page" : "auto",
              pageBreakAfter: i < copias - 1 ? "always" : "auto",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL generada en el navegador */}
            <img src={imagen} alt="" style={{ width: "38mm", height: "38mm", flexShrink: 0, imageRendering: "pixelated" }} />
            <div style={{ minWidth: 0, fontSize: "8.5pt", lineHeight: 1.3 }}>
              <div style={{ fontWeight: 800, fontSize: "11pt", lineHeight: 1.15, marginBottom: "0.5mm" }}>{t.producto}</div>
              <div>
                {t.presentacion}
                {t.peso_neto_kg ? ` · ${kg(t.peso_neto_kg)}` : ""}
              </div>
              <div>Lote: {lotes}</div>
              <div>Cosecha: {cosechas.map((f) => fechaCorta(f, true)).join(", ") || "—"}</div>
              {primera && <div>{clasificacion(primera)}</div>}
              <div>Elaborado: {fechaCorta(t.fecha_proceso, true)}</div>
              <div style={{ fontFamily: "'Courier New', monospace", fontWeight: 700, fontSize: "10pt", letterSpacing: "0.5px" }}>{t.codigo}</div>
              <div style={{ fontSize: "7.5pt", fontWeight: 700 }}>Escanea y conoce su origen</div>
            </div>
          </div>
        ))}
      </div>,
      document.body,
    );
  }

  if (formato === "ticket") {
    return createPortal(
      <div className="zona-impresion">
        {pagina}
        {/* 72 mm imprimibles dentro del rollo de 80 mm: 4 mm de margen a cada lado. */}
        <div style={{ width: "72mm", margin: "0 auto", padding: "2mm 0", fontFamily: "Arial, Helvetica, sans-serif", color: "#000" }}>
          {Array.from({ length: copias }, (_, i) => (
            <div
              key={i}
              style={{
                display: "flex",
                gap: "3mm",
                alignItems: "center",
                boxSizing: "border-box",
                height: `${ALTO_ETIQUETA_MM}mm`,
                overflow: "hidden",
                padding: "0 1mm",
                borderBottom: i < copias - 1 ? "0.3mm dashed #000" : "none",
                breakInside: "avoid",
                pageBreakInside: "avoid",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- data URL generada en el navegador */}
              <img src={imagen} alt="" style={{ width: "27mm", height: "27mm", flexShrink: 0, imageRendering: "pixelated" }} />
              <div style={{ minWidth: 0, fontSize: "8pt", lineHeight: 1.25 }}>
                <div style={{ fontWeight: 800, fontSize: "10pt", lineHeight: 1.15 }}>{t.producto}</div>
                <div>
                  {t.presentacion}
                  {t.peso_neto_kg ? ` · ${kg(t.peso_neto_kg)}` : ""}
                </div>
                <div>Lote: {lotes}</div>
                <div>Cosecha: {cosechas.map((f) => fechaCorta(f, true)).join(", ") || "—"}</div>
                {primera && <div>{clasificacion(primera)}</div>}
                <div>Elaborado: {fechaCorta(t.fecha_proceso, true)}</div>
                <div style={{ fontFamily: "'Courier New', monospace", fontWeight: 700, fontSize: "9pt", letterSpacing: "0.5px" }}>{t.codigo}</div>
                <div style={{ fontSize: "7pt", fontWeight: 700 }}>Escanea y conoce su origen</div>
              </div>
            </div>
          ))}
        </div>
      </div>,
      document.body,
    );
  }

  return createPortal(
    <div className="zona-impresion">
      {pagina}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "4mm" }}>
        {Array.from({ length: copias }, (_, i) => (
          <div
            key={i}
            style={{ border: "1px solid #999", borderRadius: "3mm", padding: "3mm", breakInside: "avoid", display: "flex", gap: "3mm", alignItems: "center", fontSize: "8pt", lineHeight: 1.3 }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL generada en el navegador */}
            <img src={imagen} alt="" style={{ width: "24mm", height: "24mm" }} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: "9pt" }}>{t.producto}</div>
              <div>
                {t.presentacion}
                {t.peso_neto_kg ? ` · ${kg(t.peso_neto_kg)}` : ""}
              </div>
              <div>Lote: {lotes}</div>
              <div>Cosecha: {cosechas.map((f) => fechaCorta(f, true)).join(", ") || "—"}</div>
              {primera && <div>{clasificacion(primera)}</div>}
              <div>Elaborado: {fechaCorta(t.fecha_proceso, true)}</div>
              <div style={{ fontFamily: "monospace", fontWeight: 700, letterSpacing: "1px" }}>{t.codigo}</div>
            </div>
          </div>
        ))}
      </div>
    </div>,
    document.body,
  );
}


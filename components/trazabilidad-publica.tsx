"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, Bug, CalendarDays, Factory, Leaf, Loader2, MapPin, Package, Search, ShieldCheck, Sprout, Tractor } from "lucide-react";
import {
  CALIDADES,
  TAMANOS,
  trazabilidadPublica,
  type CasoSanidad,
  type ManejoPlanta,
  type TrazabilidadPublica as Datos,
} from "@/services/postcosecha";
import { fechaCorta } from "@/lib/fechas";
import { kg } from "@/components/solicitudes-comun";
import { claseBoton, claseControl, mensajeError } from "@/components/ui";

const fechaLegible = (f: string | null) => (f ? fechaCorta(f, true) : "—");

/**
 * Lo que ve cualquier persona que escanea el QR de una funda de pulpa: el
 * producto, cuándo se elaboró y de qué lote, planta y cosecha viene la fruta.
 * Pensada para el celular.
 */
export function TrazabilidadPublica({ codigo }: { codigo: string }) {
  const [estado, setEstado] = useState<{ codigo: string; datos?: Datos; error?: string } | null>(null);

  useEffect(() => {
    let vigente = true;
    trazabilidadPublica(codigo)
      .then((datos) => vigente && setEstado({ codigo, datos }))
      .catch((e) => vigente && setEstado({ codigo, error: mensajeError(e) }));
    return () => {
      vigente = false;
    };
  }, [codigo]);

  const actual = estado?.codigo === codigo ? estado : null;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col gap-5 px-4 py-6 sm:py-10">
      <header className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Leaf size={22} />
        </span>
        <div>
          <p className="text-[11px] font-bold tracking-widest text-primary uppercase">AgroGestión · ULEAM El Carmen</p>
          <h1 className="text-lg font-black text-foreground">Trazabilidad del producto</h1>
        </div>
      </header>

      {!actual ? (
        <div className="flex flex-1 items-center justify-center py-20">
          <Loader2 className="animate-spin text-primary" size={28} />
        </div>
      ) : actual.error ? (
        <NoEncontrado mensaje={actual.error} codigo={codigo} />
      ) : (
        <Ficha t={actual.datos!} />
      )}

      <footer className="mt-auto pt-6 text-center text-[11px] text-muted-foreground">
        Granja de guanábana · Universidad Laica Eloy Alfaro de Manabí, extensión El Carmen
      </footer>
    </main>
  );
}

function Ficha({ t }: { t: Datos }) {
  const lotes = [...new Set(t.origen.map((o) => o.lote))];
  const cosecha =
    t.cosecha_desde && t.cosecha_hasta && t.cosecha_desde !== t.cosecha_hasta
      ? `${fechaLegible(t.cosecha_desde)} al ${fechaLegible(t.cosecha_hasta)}`
      : fechaLegible(t.cosecha_desde);

  return (
    <>
      <section className="rounded-3xl border border-border bg-card p-5 shadow-sm">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-success">
          <ShieldCheck size={15} /> Código verificado · <span className="font-mono tracking-wider">{t.codigo}</span>
        </p>
        <h2 className="mt-2 text-2xl leading-tight font-black text-foreground">{t.producto}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t.presentacion ?? "—"}
          {t.peso_neto_kg ? ` · ${kg(t.peso_neto_kg)}` : ""}
        </p>
        {t.descripcion && <p className="mt-3 text-sm text-foreground">{t.descripcion}</p>}

        <dl className="mt-5 grid grid-cols-2 gap-3">
          <Dato icono={<Sprout size={16} />} titulo="Cosecha" valor={cosecha} />
          <Dato icono={<Factory size={16} />} titulo="Elaboración" valor={fechaLegible(t.fecha_elaboracion)} />
          <Dato icono={<MapPin size={16} />} titulo={lotes.length === 1 ? "Lote" : "Lotes"} valor={lotes.join(", ") || "—"} />
          <Dato
            icono={<Package size={16} />}
            titulo="Rendimiento"
            valor={t.rendimiento != null ? `${t.rendimiento.toLocaleString("es-EC")} % de pulpa` : "—"}
          />
        </dl>
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-bold text-foreground">De dónde viene la fruta</h3>
        <ol className="space-y-3">
          {t.origen.map((o, i) => (
            <li key={i} className="rounded-2xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-bold text-foreground">
                  {o.lote} <span className="font-medium text-muted-foreground">· {o.nombre_lote}</span>
                </p>
                <span className="text-sm font-semibold tabular-nums text-foreground">{kg(o.kg)}</span>
              </div>
              {o.planta && <p className="mt-0.5 text-xs text-muted-foreground">Planta {o.planta}</p>}
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <Etiqueta>
                  <CalendarDays size={13} /> Cosechada {fechaLegible(o.fecha_cosecha)}
                </Etiqueta>
                <Etiqueta>Recibida {fechaLegible(o.fecha_recepcion)}</Etiqueta>
                <Etiqueta>Tamaño {TAMANOS[o.tamano]?.etiqueta ?? o.tamano}</Etiqueta>
                <Etiqueta>Calidad {CALIDADES[o.calidad]?.etiqueta ?? o.calidad}</Etiqueta>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {t.manejo?.length > 0 && <CuidadoCultivo manejo={t.manejo} />}
    </>
  );
}

// ------------------------------------------------------------------ cuidado del cultivo

const SEVERIDAD: Record<string, { etiqueta: string; clase: string }> = {
  LEVE: { etiqueta: "Leve", clase: "bg-success/10 text-success" },
  MODERADA: { etiqueta: "Moderada", clase: "bg-warning/15 text-foreground" },
  SEVERA: { etiqueta: "Severa", clase: "bg-destructive/10 text-destructive" },
};
const TIPO_CASO: Record<string, string> = { PLAGA: "Plaga", ENFERMEDAD: "Enfermedad" };

/**
 * Lo que se hizo en las plantas de origen antes de la cosecha: la sanidad
 * (plagas o enfermedades, cómo se trataron y cómo evolucionaron) y las labores
 * del cultivo (fertilización, riego, embolsado…).
 */
function CuidadoCultivo({ manejo }: { manejo: ManejoPlanta[] }) {
  const desde = manejo.map((m) => m.desde).filter(Boolean).sort()[0] ?? null;
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-sm font-bold text-foreground">Cuidado del cultivo</h3>
        <p className="text-xs text-muted-foreground">
          Lo registrado en la granja {desde ? `desde el ${fechaLegible(desde)} ` : ""}hasta la cosecha: sanidad de la planta y labores del cultivo.
        </p>
      </div>
      <ol className="space-y-3">
        {manejo.map((m, i) => (
          <li key={i} className="space-y-4 rounded-2xl border border-border bg-card p-4">
            <p className="font-bold text-foreground">
              {m.planta ? `Planta ${m.planta}` : `Lote ${m.lote}`}
              {m.planta && <span className="font-medium text-muted-foreground"> · {m.lote}</span>}
            </p>

            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <ShieldCheck size={14} className="text-primary" /> Sanidad
              </p>
              {m.sanidad.length === 0 ? (
                <p className="rounded-xl bg-success/10 px-3 py-2 text-xs font-semibold text-success">
                  No se registraron plagas ni enfermedades en esta planta.
                </p>
              ) : (
                m.sanidad.map((c, j) => <Caso key={j} c={c} />)
              )}
            </div>

            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Tractor size={14} className="text-primary" /> Labores del cultivo
              </p>
              {m.labores.length === 0 ? (
                <p className="text-xs text-muted-foreground">No hay labores registradas en este periodo.</p>
              ) : (
                <ul className="space-y-2">
                  {agrupar(m.labores).map((g) => (
                    <li key={g.labor} className="rounded-xl bg-muted/50 px-3 py-2 text-xs">
                      <p className="font-semibold text-foreground">
                        {g.labor}
                        <span className="font-medium text-muted-foreground">
                          {" · "}
                          {g.veces === 1
                            ? fechaLegible(g.desde)
                            : `${g.veces} veces, del ${fechaLegible(g.desde)} al ${fechaLegible(g.hasta)}`}
                        </span>
                      </p>
                      {g.detalle.length > 0 && <p className="mt-0.5 text-muted-foreground">{g.detalle.join(" · ")}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Una plaga o enfermedad: detección → tratamiento → seguimiento. */
function Caso({ c }: { c: CasoSanidad }) {
  const sev = c.severidad ? SEVERIDAD[c.severidad] : null;
  const pasos: { fecha: string; titulo: string; texto: string }[] = [
    ...c.tratamientos.map((t) => ({ fecha: t.fecha, titulo: "Tratamiento", texto: `${t.producto}${t.dosis ? `, ${t.dosis}` : ""}` })),
    ...c.seguimientos.map((s) => ({
      fecha: s.fecha,
      titulo: "Seguimiento",
      texto: [s.resultado, s.severidad ? `severidad ${SEVERIDAD[s.severidad]?.etiqueta.toLowerCase() ?? s.severidad}` : null].filter(Boolean).join(", "),
    })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha));
  return (
    <div className="rounded-xl border border-border p-3 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <Bug size={14} className="text-muted-foreground" />
        <span className="font-bold text-foreground">{c.nombre}</span>
        {c.nombre_cientifico && <span className="italic text-muted-foreground">{c.nombre_cientifico}</span>}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Etiqueta>{TIPO_CASO[c.tipo] ?? c.tipo}</Etiqueta>
        {sev && <span className={`rounded-full px-2.5 py-1 font-semibold ${sev.clase}`}>{sev.etiqueta}</span>}
        <Etiqueta>Detectada {fechaLegible(c.fecha_deteccion)}</Etiqueta>
        {c.validado && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 font-semibold text-primary">
            <BadgeCheck size={13} /> Validada por el docente
          </span>
        )}
      </div>
      {pasos.length > 0 ? (
        <ol className="mt-3 space-y-1.5 border-l-2 border-border pl-3">
          {pasos.map((p, k) => (
            <li key={k}>
              <span className="font-semibold text-foreground">{p.titulo}</span>
              <span className="text-muted-foreground"> · {fechaLegible(p.fecha)}</span>
              {p.texto && <p className="text-foreground">{p.texto}</p>}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-muted-foreground">Sin tratamiento registrado antes de la cosecha.</p>
      )}
    </div>
  );
}

/**
 * Agrupa las labores repetidas (por ejemplo, varios riegos) en una línea:
 * cuántas veces y entre qué fechas, con los datos de la más reciente.
 */
function agrupar(labores: ManejoPlanta["labores"]) {
  const grupos = new Map<string, { labor: string; veces: number; desde: string; hasta: string; detalle: string[] }>();
  for (const l of labores) {
    const g = grupos.get(l.labor);
    if (!g) grupos.set(l.labor, { labor: l.labor, veces: 1, desde: l.fecha, hasta: l.fecha, detalle: l.detalle });
    else {
      g.veces += 1;
      if (l.fecha < g.desde) g.desde = l.fecha;
      if (l.fecha >= g.hasta) {
        g.hasta = l.fecha;
        g.detalle = l.detalle;
      }
    }
  }
  return [...grupos.values()].sort((a, b) => a.desde.localeCompare(b.desde));
}

function Dato({ icono, titulo, valor }: { icono: React.ReactNode; titulo: string; valor: string }) {
  return (
    <div className="rounded-2xl bg-accent/60 p-3">
      <dt className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
        <span className="text-primary">{icono}</span>
        {titulo}
      </dt>
      <dd className="mt-1 text-sm font-bold text-foreground">{valor}</dd>
    </div>
  );
}

function Etiqueta({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-medium text-foreground">{children}</span>;
}

/** Código mal escrito o inexistente: se puede escribir a mano el de la etiqueta. */
function NoEncontrado({ mensaje, codigo }: { mensaje: string; codigo: string }) {
  const router = useRouter();
  const [texto, setTexto] = useState(codigo.toUpperCase().slice(0, 10));
  const valido = /^[2-9A-HJ-NP-Z]{10}$/.test(texto);
  return (
    <section className="rounded-3xl border border-border bg-card p-5">
      <p className="text-sm font-semibold text-destructive">{mensaje}</p>
      <p className="mt-2 text-sm text-muted-foreground">Escribe el código de 10 caracteres que aparece debajo del QR de la etiqueta.</p>
      <form
        className="mt-4 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (valido) router.push(`/trazabilidad/${texto}`);
        }}
      >
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 10))}
          className={`${claseControl} font-mono tracking-widest`}
          placeholder="Ej.: GY8WCDDYWS"
          aria-label="Código de la etiqueta"
          autoCapitalize="characters"
        />
        <button type="submit" disabled={!valido} className={claseBoton}>
          <Search size={15} /> Buscar
        </button>
      </form>
    </section>
  );
}

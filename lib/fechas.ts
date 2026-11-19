/** Fechas como texto AAAA-MM-DD (sin zona horaria) y su presentación en español. */

export const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
export const MESES_CORTOS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];
export const DIAS_CORTOS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];

const aFecha = (f: string) => new Date(`${f}T00:00:00Z`);
const aTexto = (d: Date) => d.toISOString().slice(0, 10);

/** Hoy en Ecuador. */
export const hoy = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Guayaquil" });

/** La misma fecha un año antes (29 de febrero → 28 de febrero), como en PostgreSQL. */
export function haceUnAno(fecha = hoy()) {
  const d = aFecha(fecha);
  const mes = d.getUTCMonth();
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  if (d.getUTCMonth() !== mes) d.setUTCDate(0);
  return aTexto(d);
}

export function sumarDias(fecha: string, dias: number) {
  const d = aFecha(fecha);
  d.setUTCDate(d.getUTCDate() + dias);
  return aTexto(d);
}

export const diferenciaDias = (desde: string, hasta: string) =>
  Math.round((aFecha(hasta).getTime() - aFecha(desde).getTime()) / 86_400_000);

/** 0 = lunes … 6 = domingo. */
export const diaSemana = (fecha: string) => (aFecha(fecha).getUTCDay() + 6) % 7;

export const inicioSemana = (fecha: string) => sumarDias(fecha, -diaSemana(fecha));
export const inicioMes = (fecha: string) => `${fecha.slice(0, 7)}-01`;

export function sumarMeses(fecha: string, meses: number) {
  const d = aFecha(inicioMes(fecha));
  d.setUTCMonth(d.getUTCMonth() + meses);
  return aTexto(d);
}

export const diaDelMes = (fecha: string) => Number(fecha.slice(8, 10));
export const mesDe = (fecha: string) => Number(fecha.slice(5, 7)) - 1;

/** «16 oct» o «16 oct 2026». */
export const fechaCorta = (fecha: string, conAnio = false) =>
  `${diaDelMes(fecha)} ${MESES_CORTOS[mesDe(fecha)]}${conAnio ? ` ${fecha.slice(0, 4)}` : ""}`;

/** «jueves 16 de octubre». */
export function fechaLarga(fecha: string) {
  const nombre = aFecha(fecha).toLocaleDateString("es-EC", { weekday: "long", timeZone: "UTC" });
  return `${nombre} ${diaDelMes(fecha)} de ${MESES[mesDe(fecha)]}`;
}

/** «Hoy», «Mañana», «Ayer» o la fecha corta. */
export function fechaRelativa(fecha: string) {
  const d = diferenciaDias(hoy(), fecha);
  if (d === 0) return "Hoy";
  if (d === 1) return "Mañana";
  if (d === -1) return "Ayer";
  return fechaCorta(fecha, fecha.slice(0, 4) !== hoy().slice(0, 4));
}

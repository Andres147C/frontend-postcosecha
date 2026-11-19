export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3008").replace(/\/+$/, "");
export const LOGIN_URL = process.env.NEXT_PUBLIC_LOGIN_URL ?? "http://localhost:3000";
/** Único origen al que se escuchan/envían mensajes (el shell de frontend-login). */
export const LOGIN_ORIGIN = new URL(LOGIN_URL).origin;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

// El token lo entrega el shell por postMessage y vive solo en memoria:
// no se guarda en localStorage ni viaja en la URL.
let tokenSesion: string | null = null;

export function establecerToken(token: string | null) {
  tokenSesion = token;
}

/** Avisa al shell (frontend-login) que la sesión ya no es válida; él cierra sesión. */
export function notificarSesionExpirada() {
  tokenSesion = null;
  if (typeof window !== "undefined" && window.parent !== window) {
    window.parent.postMessage({ type: "guanabana:sesion-expirada" }, LOGIN_ORIGIN);
  }
}

/**
 * Pide al shell que navegue a otra ruta del sistema (por ejemplo, de una
 * alerta del inicio al calendario). Solo rutas internas /dashboard/…
 */
export function navegarEnShell(ruta: string) {
  if (window.parent !== window) {
    window.parent.postMessage({ type: "guanabana:navegar", ruta }, LOGIN_ORIGIN);
  }
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!tokenSesion) {
    notificarSesionExpirada();
    throw new ApiError("No hay sesión activa", 401);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenSesion}`,
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor de postcosecha", 0);
  }

  if (response.status === 401) {
    notificarSesionExpirada();
    throw new ApiError("Tu sesión ha expirado", 401);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const mensaje = data.message || "Ocurrió un error en el servidor";
    throw new ApiError(Array.isArray(mensaje) ? mensaje[0] : mensaje, response.status);
  }

  return data as T;
}

/** Descarga un archivo (por ejemplo, un PDF) con la sesión; devuelve el contenido y su nombre. */
export async function apiDescargar(path: string): Promise<{ blob: Blob; nombre: string }> {
  if (!tokenSesion) {
    notificarSesionExpirada();
    throw new ApiError("No hay sesión activa", 401);
  }
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${tokenSesion}` } });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor de postcosecha", 0);
  }
  if (response.status === 401) {
    notificarSesionExpirada();
    throw new ApiError("Tu sesión ha expirado", 401);
  }
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const mensaje = data.message || "No se pudo generar el archivo";
    throw new ApiError(Array.isArray(mensaje) ? mensaje[0] : mensaje, response.status);
  }
  const nombre = /filename="([^"]+)"/.exec(response.headers.get("Content-Disposition") ?? "")?.[1] ?? "reporte.pdf";
  return { blob: await response.blob(), nombre };
}

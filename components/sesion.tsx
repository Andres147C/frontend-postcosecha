"use client";

import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { Loader2, ShieldOff } from "lucide-react";
import { postcosecha, PerfilSesion } from "@/services/postcosecha";
import { ApiError, LOGIN_ORIGIN, LOGIN_URL, establecerToken, navegarEnShell } from "@/services/api";

interface Sesion {
  perfil: PerfilSesion;
  permisos: Set<string>;
}

const ContextoSesion = createContext<Sesion | null>(null);

/** Usuario de la sesión y sus permisos (solo dentro de <SesionShell>). */
export function useSesion() {
  const sesion = useContext(ContextoSesion);
  if (!sesion) throw new Error("useSesion debe usarse dentro de <SesionShell>");
  return sesion;
}

/**
 * Puerta de acceso. Este módulo no tiene menú ni login propios: vive
 * incrustado (iframe) en frontend-login, que le entrega la sesión y el tema
 * por postMessage (ver components/modulo-embebido.tsx en frontend-login).
 *
 *  módulo → shell   { type: "guanabana:listo" }            pide la sesión
 *  shell  → módulo  { type: "guanabana:sesion", token }    entrega el token
 *  shell  → módulo  { type: "guanabana:tema", tema }       claro/oscuro
 *  módulo → shell   { type: "guanabana:sesion-expirada" }  el shell cierra sesión
 *  módulo → shell   { type: "guanabana:navegar", ruta }    ir a otra pantalla
 */
export function SesionShell({ children }: { children: ReactNode }) {
  // Sprint 5: la página que abre el QR de la etiqueta es pública (sin sesión ni shell).
  const publica = usePathname()?.startsWith("/trazabilidad/") ?? false;
  return publica ? <>{children}</> : <SesionEmbebida>{children}</SesionEmbebida>;
}

function SesionEmbebida({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { setTheme } = useTheme();

  useEffect(() => {
    // Abierto directamente (fuera del shell): se envía al sistema principal.
    if (window.parent === window) {
      window.location.replace(`${LOGIN_URL}/dashboard/postcosecha`);
      return;
    }

    const onMessage = async (event: MessageEvent) => {
      if (event.origin !== LOGIN_ORIGIN || event.source !== window.parent) return;
      switch (event.data?.type) {
        case "guanabana:tema":
          if (event.data.tema) setTheme(event.data.tema);
          break;
        case "guanabana:sesion":
          establecerToken(event.data.token ?? null);
          try {
            const perfil = await postcosecha.perfil();
            setSesion({ perfil, permisos: new Set(perfil.permisos) });
            setError(null);
          } catch (err) {
            // 401: apiFetch ya avisó al shell, que cierra la sesión.
            const sinConexion = err instanceof ApiError && (err.status === 0 || err.status === 503);
            setError(
              sinConexion
                ? "El servidor de postcosecha no responde. Intenta de nuevo en un momento."
                : "No se pudo validar tu sesión."
            );
          }
          break;
      }
    };

    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "guanabana:listo" }, LOGIN_ORIGIN);
    return () => window.removeEventListener("message", onMessage);
  }, [setTheme]);

  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldOff size={26} />
        </div>
        <p className="max-w-sm text-sm font-semibold text-foreground">{error}</p>
      </main>
    );
  }
  if (!sesion) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={28} />
      </main>
    );
  }
  return <ContextoSesion.Provider value={sesion}>{children}</ContextoSesion.Provider>;
}

/** Enlace a otra pantalla del sistema: la navegación la hace el shell. */
export function EnlaceShell({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        navegarEnShell(href);
      }}
    >
      {children}
    </a>
  );
}

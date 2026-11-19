import type { NextConfig } from "next";

const LOGIN_URL = process.env.NEXT_PUBLIC_LOGIN_URL ?? "http://localhost:3000";

/** Hosts (sin puerto) desde los que se permite abrir el servidor de desarrollo, p. ej. la IP de la PC para probar el QR con un celular. */
const ORIGENES_DEV = (process.env.ORIGENES_DEV ?? "").split(",").map((o) => o.trim()).filter(Boolean);

const nextConfig: NextConfig = {
  allowedDevOrigins: ORIGENES_DEV,
  poweredByHeader: false,
  // Este módulo solo puede mostrarse incrustado dentro de frontend-login.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `frame-ancestors ${new URL(LOGIN_URL).origin}; object-src 'none'; base-uri 'self'; form-action 'self'`,
          },
          { key: "X-Content-Type-Options", value: "nosniff" },
          // A otros sitios solo se envía el origen, nunca la ruta.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;

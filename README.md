# frontend-postcosecha

Pantallas del módulo de **postcosecha** (cultivo de guanábana) del proyecto de titulación de
Cárdenas Rocero Freddy Andrés. Next.js 16 + Tailwind 4, con la paleta GuanáSmart y la fuente
Inter del resto del sistema.

## Cómo encaja con los demás proyectos

Este proyecto **no tiene login ni menú propios**. Se muestra incrustado (iframe) dentro de
**frontend-login**, que es el panel que muestra todos los módulos:

| Ruta en frontend-login | Página de este proyecto |
|------------------------|-------------------------|
| `/dashboard/postcosecha/recepcion` | `/recepcion`: cosechas finalizadas (HU02) y registro de la recepción (HU01) |
| `/dashboard/postcosecha/historial` | `/historial`: historial de recepciones por lote, planta y fecha (HU01) |
| `/dashboard/postcosecha/pedidos` | `/pedidos`: Alimentos pide fruta y sigue sus pedidos |
| `/dashboard/postcosecha/despacho` | `/despacho`: Agropecuaria aprueba, rechaza y entrega (también por partes) |
| `/dashboard/postcosecha/procesamiento` | `/procesamiento`: pulpado de la fruta, rendimiento y envasado (HU03) |
| `/dashboard/postcosecha/inventario` | `/inventario`: productos, existencias y movimientos (RF05) |
| `/dashboard/postcosecha/comercializacion` | `/comercializacion`: ventas de pulpa de Alimentos: lo que se saca del congelador, lo vendido y lo recaudado (HU04) |
| `/dashboard/postcosecha/qr` | `/qr`: código QR de cada lote de producto y etiquetas para imprimir (HU05) |

frontend-login le entrega la sesión y el tema por `postMessage` (`components/sesion.tsx`); el
token vive solo en memoria. Si se abre directamente, redirige al sistema principal. Los datos
vienen de la API Gateway de **backend-postcosecha**.

## Instalación

```bash
yarn install
cp .env.example .env
yarn dev           # http://localhost:3007
```

En frontend-login agrega `NEXT_PUBLIC_POSTCOSECHA_URL=http://localhost:3007` (si no, usa ese
valor por defecto) y entra siempre por `http://localhost:3000`.

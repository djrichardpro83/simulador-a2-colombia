# Simulador Examen Teórico A2 Colombia · v7 Producción (226 preguntas)

Refactor completo de ingeniería frontend, accesibilidad WCAG 2.2 AA/AAA, PWA y seguridad OWASP sobre las 226 preguntas auditadas (44 Marco Legal Ley 769 + 50 Taller del Profesor + 132 CALE/Refuerzo) y 22 señales viales SVG.

## Mejoras clave v7
- **Carga única y no bloqueante:** `<script defer>` y carga exclusiva vía `fetch` de `.json` en HTTPS (~50 % menos transferencia y parseo inicial; fallback `.js` bajo demanda solo en `file://`).
- **CSP estricta (`style-src 'self'`):** `0` estilos inline en HTML y `0` mutaciones `.style.*` en JS (`data-font-scale` + `<progress>` nativo).
- **WCAG 2.2 AA/AAA:** 38/38 pares de contraste verificados ≥ 4.5:1 en modo oscuro y claro, `:focus-visible`, `prefers-reduced-motion`, `prefers-color-scheme`, objetivos táctiles ≥ 44 px, skip-link, `aria-live` y `<dialog>` nativo.
- **UX móvil PWA:** History API (`popstate`) para el botón Atrás en Android, restaurador completo de respaldo (`respaldo_simulador_a2_v7.json`) e iconos PNG `192×192`, `512×512`, `apple-touch-icon` y `og-image.png`.
- **Seguridad OWASP (`_headers`):** listo para conectar el mismo repositorio a **Cloudflare Pages** y servir HSTS, CSP estricta, `X-Content-Type-Options`, `Referrer-Policy` y `Permissions-Policy`.

## Despliegue
- **GitHub Pages (~9.2/10):** sube el contenido descomprimido a la raíz de `djrichardpro83/simulador-a2-colombia`.
- **Cloudflare Pages (~9.7/10):** conecta el mismo repositorio en Cloudflare Pages (Framework: None, Build output directory: `/`) para activar automáticamente `_headers`.

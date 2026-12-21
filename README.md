# Mi calendario

Calendario familiar para imprimir, con los feriados oficiales de Argentina y las fechas de cada perfil (cumpleaños, aniversarios y fechas especiales). Se personaliza en pantalla (colores, fondo, idioma, formato) y se imprime el año completo, un mes por página.

> Todos los datos son ficticios. Es una demo sin backend: los datos de los perfiles y las preferencias se guardan solo en el navegador (`localStorage`).

Demo: `https://mi-calendario.vercel.app/` (se confirma con el primer deploy).

## Contexto

Es la v1.3 de un proyecto personal anterior, reescrita desde cero para el portfolio de Juan Cruz Del Sarto. La idea no cambia: un calendario de pared o de agenda que la familia pueda armar, imprimir y colgar.

La demo trae 3 perfiles de ejemplo, todos con datos inventados:

- **Familia**: cumpleaños, aniversarios y fechas especiales de parientes y amigos.
- **Adolescente** ("Camila"): cumpleaños de amigos, fechas de la escuela (exámenes, actos, viaje de egresados como rango) y deportes.
- **Agenda de trabajo**: sin cumpleaños ni aniversarios, solo fechas especiales (entregas, reuniones, vacaciones como rango, capacitación, cierre de trimestre).

No hay servidor. La interfaz habla con un contrato de datos (`src/data/contract.ts`) y la demo lo implementa con un adaptador local (`src/data/local/`) sobre `localStorage`. Los feriados vienen de un snapshot guardado en el repo y se revalidan contra la API de ArgentinaDatos.

## Decisiones clave

- **Feriados: snapshot más revalidación.** El calendario pinta al instante con un snapshot del repo y revalida en segundo plano contra la API. La fecha del dato queda visible y los estados de carga y error son reales. Ver [`docs/decisions/holidays.md`](docs/decisions/holidays.md).
- **Embed y CSP.** `vercel.json` es la única fuente de los headers; `frame-ancestors` deja enmarcar la demo solo en el portfolio (dos orígenes, sin comodines) y `connect-src` permite un único host externo, el de los feriados. En un iframe la demo detecta que está embebida y tiene un modo vitrina para marcos chicos. Ver [`docs/decisions/embed-and-csp.md`](docs/decisions/embed-and-csp.md).
- **Impresión.** `PrintYear` es un render aparte de la vista en pantalla: 12 páginas, una por mes, con `@page` según el formato. Formatos: A4 apaisado y Agenda (A5 vertical). Ver [`docs/decisions/printing.md`](docs/decisions/printing.md).
- **Accesibilidad WCAG 2.2 AA.** Contraste calculado en `src/domain/contrast.ts`, navegación por teclado, nombres accesibles en el navegador de meses y en las celdas, y axe corriendo en los tests end-to-end del CI (`tests/e2e/a11y.spec.ts`).
- **Una sola área de scroll.** Los 12 meses van en scroll vertical dentro de un contenedor propio, con un navegador de meses a la izquierda. Ir a un mes mueve el `scrollTop` de ese contenedor y nunca usa `scrollIntoView`, que dentro de un iframe movería la página del portfolio. Ver "Modo embebido" en [`docs/decisions/embed-and-csp.md`](docs/decisions/embed-and-csp.md).
- **Todo lo técnico en inglés.** Nombres de archivos, tipos, campos y claves de `localStorage` están en inglés; el español queda en la interfaz, que vive en un solo módulo (`src/i18n/es.ts`).

## Stack

Vite 8 · React 19 · TypeScript 5 estricto · Tailwind CSS 4 + shadcn/ui (Radix) · zod 4 · pnpm · Vitest 5 (con `fast-check`) · Playwright + axe · ESLint 9 y Prettier · Vercel.

## Cómo correrlo

Node 22 o superior y pnpm, con la versión fijada en `packageManager` (se activa con corepack):

```
corepack enable
pnpm install
pnpm dev
```

La demo queda en la URL que muestra Vite (por defecto http://localhost:5173). No necesita variables de entorno.

`pnpm dev` no manda la CSP. Para probar los headers de producción:

```
pnpm build
pnpm preview
```

### Scripts

- `pnpm test`: tests unitarios con Vitest, con la zona horaria `America/Argentina/Buenos_Aires`. Incluye el escaneo de privacidad de README y planes.
- `pnpm test:e2e`: tests end-to-end con Playwright y axe, en Chromium y WebKit. La primera vez: `pnpm test:e2e:install` (equivale a `playwright install chromium webkit`).
- `pnpm lint`, `pnpm format:check` y `pnpm typecheck`: ESLint, Prettier y TypeScript. `pnpm format` aplica el formato.
- `pnpm holidays:update`: regenera el snapshot de feriados desde la API.
- `pnpm verify:embed <url>`: comprueba contra un deploy real que se puede enmarcar solo desde los orígenes permitidos.

El CI (`.github/workflows/ci.yml`) corre lint, formato, tipos, tests unitarios y build, después los tests end-to-end, y revisa secretos con gitleaks en cada PR.

## Estructura

- `src/app.tsx`, `src/main.tsx`: punto de entrada y composición.
- `src/domain/`: reglas puras (fechas, grilla de meses, feriados, combinación de fechas, contraste, formatos de impresión).
- `src/data/`: el contrato de datos, el adaptador local con el seed ficticio y la fuente de feriados con su snapshot.
- `src/state/`: preferencias, almacenamiento, link para compartir, colores y fondos.
- `src/components/calendar/`: vista del calendario, meses, navegador de meses, leyenda, aviso de feriados e impresión.
- `src/components/customize/`: panel de personalización.
- `src/components/ui/`: componentes de shadcn/ui.
- `src/embed/`: detección de iframe y modo vitrina.
- `src/i18n/`: textos de la interfaz y formato de fechas con `Intl`.
- `src/styles/print.css`: estilos de impresión.
- `scripts/`: actualización del snapshot y verificación del embed.
- `tests/e2e/`, `tests/unit/`: tests de Playwright y tests unitarios que no son de un módulo.
- `docs/decisions/`: decisiones técnicas.
- `plans/`: el plan de trabajo de esta versión.

## Estado y backlog

v1.3 construida: calendario en pantalla, personalización, impresión A4 y Agenda, feriados con revalidación, modo embebido y CSP. Falta publicarla y verificarla en producción.

Pendiente:

- Primer deploy en Vercel y confirmar la URL de la demo.
- `pnpm verify:embed` contra el deploy de producción.
- QA de impresión en Safari (los tests no verifican el PDF real; ver [`docs/decisions/printing.md`](docs/decisions/printing.md)).
- Tooltip "Datos de ejemplo" en pantallas táctiles, donde no hay hover.
- Leyenda del modo vitrina.

Backlog (v2):

- Agregar fechas con un clic en el día, guardadas por perfil.

## Feriados

Feriados oficiales: ArgentinaDatos (https://argentinadatos.com). Se usa la API pública `https://api.argentinadatos.com/v1/feriados` (un pedido por año), con un snapshot en el repo como respaldo.

## Licencia

© Juan Cruz Del Sarto. Todos los derechos reservados.

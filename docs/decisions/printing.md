# Impresión (etapa 6)

Fecha: 21 de diciembre de 2026. Decisión 5 del plan (formatos A4 apaisado y Agenda, sin Mediano).

## Decisión

La impresión es un render aparte y simple, no las diapositivas de la pantalla. `PrintYear` (`src/components/calendar/print-year.tsx`) dibuja los 12 meses, uno por página, con una tabla por mes. En pantalla está oculto (`display: none`); en `@media print` es lo único que se ve (`src/styles/print.css`).

Por qué no se reutilizan los slides de pantalla: usan `min-h-[100cqh]`, container queries y un contenedor con scroll, que en impresión producen páginas en blanco o cortes impredecibles.

## Qué se oculta

En `@media print` se oculta todo hijo de `#root` que no sea `.print-year` (encabezado, navegador de meses, leyenda, avisos, banner de impresión) y todo hijo de `body` fuera de `#root` (los portales de Radix: panel y diálogos). Así `PrintYear` tiene que ser hijo directo de `#root`.

## Formatos

| Formato | Papel                     | Margen | Área útil (ancho × alto) |
| ------- | ------------------------- | ------ | ------------------------ |
| A4      | A4 apaisado, 297 × 210 mm | 10 mm  | 277 × 189 mm             |
| Agenda  | A5 vertical, 148 × 210 mm | 8 mm   | 132 × 193 mm             |

- **Agenda = A5 vertical.** Es el tamaño habitual de las agendas de bolsillo y de las carpetas de anillos de 6 agujeros; entra dos veces en una hoja A4. Es una elección razonable, no una norma: el valor vive en `src/domain/print-format.ts` y se cambia en un solo lugar.
- Las medidas están en mm y no dependen del viewport.
- React renderiza un `<style>` con `@page { size: …; margin: … }` y las variables `--print-page-width` / `--print-page-height` del formato elegido. La CSP lo permite (`style-src 'unsafe-inline'`).
- El alto útil descuenta 1 mm de seguridad para que el redondeo nunca empuje el contenido a una hoja nueva.

## Sin páginas en blanco

- Cada `.print-page` tiene alto fijo en mm, `overflow: hidden` y `break-after: page`.
- La última página usa `break-after: auto`, así no queda una hoja vacía al final.
- Lo que no entra en una celda se recorta en vez de desbordar a otra página.

## Colores

`print-color-adjust: exact` (y `-webkit-print-color-adjust`) va en `.print-year` y en todos sus descendientes: celdas con feriado, rangos, fondos de cumpleaños y encabezados salen con color. La paleta sale de las mismas custom properties `--calendar-*` que usa la pantalla.

## Respeta las preferencias

Idioma del calendario (`Intl`, es/en), inicio de semana, interruptores de qué mostrar, paleta o colores propios y fondo decorativo.

## Imprimir desde un iframe

Ver `embed-and-csp.md`: embebido, "Imprimir" abre la demo en una pestaña nueva con `print=1`; fuera de un iframe llama a `window.print()`.

## Qué no se verificó

El PDF real (Chrome y Firefox) y Safari quedan para la QA manual: no se puede comprobar el número de páginas ni los colores sin un navegador real. Los tests unitarios cubren que se renderizan exactamente 12 páginas y que el `@page` coincide con el formato.

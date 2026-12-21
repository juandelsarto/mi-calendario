# Embed y CSP (etapa 7.1)

Fecha: 21 de diciembre de 2026. Decisiones 8, 9, 12 y 13 del plan.

## Decisión

La demo se publica en Vercel con los headers de `vercel.json`, que es la única fuente de verdad. `vite.config.ts` lee ese archivo y manda los mismos headers en `vite preview` (`preview.headers`). `pnpm dev` no manda CSP, a propósito: HMR y el cliente de desarrollo la romperían. Solo el portfolio puede mostrar la demo en un iframe.

## Directivas

| Directiva                   | Valor                                                                        | Por qué                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `default-src`               | `'self'`                                                                     | Base cerrada: todo lo no listado queda en el mismo origen.                                       |
| `script-src`                | `'self'`                                                                     | El HTML del build de Vite no tiene scripts inline. Sin `unsafe-inline` ni `unsafe-eval`.         |
| `style-src`                 | `'self' 'unsafe-inline'`                                                     | Ver "Estilos inline" abajo.                                                                      |
| `img-src`                   | `'self' data:`                                                               | Fondos SVG propios; `data:` por íconos o miniaturas inline.                                      |
| `font-src`                  | `'self'`                                                                     | Nunito Sans va autoalojada (`@fontsource-variable/nunito-sans`). Sin Google Fonts.               |
| `connect-src`               | `'self' https://api.argentinadatos.com`                                      | Feriados, opción C: snapshot en el repo y revalidación contra esa API. Es el único host externo. |
| `manifest-src`              | `'self'`                                                                     | Solo el propio.                                                                                  |
| `object-src`                | `'none'`                                                                     | Sin plugins.                                                                                     |
| `base-uri`                  | `'none'`                                                                     | Una etiqueta `<base>` inyectada no puede redirigir URLs relativas.                               |
| `form-action`               | `'none'`                                                                     | La demo no envía formularios.                                                                    |
| `frame-ancestors`           | `https://www.juancruzdelsarto.com https://portfolio-juandelsarto.vercel.app` | Decisión 9. Solo esos dos orígenes. Nada de `*`, `*.vercel.app` ni `localhost`.                  |
| `upgrade-insecure-requests` | (sin valor)                                                                  | Todo se pide por HTTPS.                                                                          |

Otros headers: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` sin cámara, micrófono, geolocalización, pagos ni USB, `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin` y `X-Robots-Tag: noindex, nofollow` (decisión 12, hasta la etapa 7). `/assets/*` lleva `Cache-Control: public, max-age=31536000, immutable` porque Vite le pone hash al nombre. HSTS lo agrega Vercel en sus dominios.

**Sin `X-Frame-Options`.** No admite una lista de orígenes y, si estuviera junto a `frame-ancestors`, los navegadores modernos priorizan `frame-ancestors`, pero un `SAMEORIGIN` o `DENY` bloquearía a los viejos y confundiría la lectura. `headers.test.ts` falla si aparece.

### Estilos inline

`style-src 'unsafe-inline'` queda por Radix: `react-remove-scroll` inyecta un `<style>` al abrir un panel o diálogo. Los colores elegidos por la persona van como custom properties por el atributo `style` de React, que se aplica por CSSOM y CSP no bloquea. Es un riesgo acotado: `script-src` es estricto, así que un estilo inyectado no ejecuta código. Si los e2e muestran que ningún componente inyecta estilos, se prueba quitarlo.

## Una sola fuente de verdad

- `vite.config.ts` lee la regla `/(.*)` de `vercel.json` y la usa en `preview.headers`.
- Solo si existe `process.env.EMBED_TEST_ORIGIN` (lo define Playwright), ese origen se suma a `frame-ancestors`. Sin la variable, el preview manda exactamente lo mismo que producción.
- `tests/unit/headers.test.ts` lee `vercel.json` y falla si `frame-ancestors` no es exactamente los dos orígenes, si aparece `*`, `localhost`, `127.0.0.1` o `*.vercel.app`, si existe `X-Frame-Options`, si `script-src` no es `'self'` o si `object-src` no es `'none'`.

## Cómo se prueba el embed

1. **Marco simulado en e2e (Playwright).** Una página de prueba con un origen inventado (`EMBED_TEST_ORIGIN`) enmarca `vite preview`. Se verifica que la demo carga, que la consola no tiene violaciones de CSP y que un origen no autorizado queda bloqueado.
2. **`pnpm verify:embed` contra el deploy real.** Script de la etapa 7.3: pide la URL desplegada y comprueba los headers (`frame-ancestors`, ausencia de `X-Frame-Options`, `noindex`).
3. **Revisión en producción al publicar.** Abrir la pieza en `https://www.juancruzdelsarto.com` y en `https://portfolio-juandelsarto.vercel.app`, y revisar la consola.

## Embed bloqueado en previews y local (decisión 8)

Los previews de Vercel de la demo y `localhost` no están en `frame-ancestors`, así que el iframe del portfolio queda bloqueado ahí. Se acepta: CSP solo admite el comodín al principio del host, no hay un patrón que cubra solo los previews de un proyecto, y `https://*.vercel.app` dejaría a cualquier sitio de Vercel enmarcar la demo. Fuera de un iframe, `frame-ancestors` no cambia nada: la demo se abre sola sin problema.

## Pendiente

- La toolbar de Vercel (decisión 13) se apaga en el proyecto; en un preview con la toolbar prendida cargaría scripts de `vercel.live` y la CSP los bloquearía.
- Confirmar que `juancruzdelsarto.com` redirige a `www` (etapa 7).

## Modo embebido (etapa 7.2)

- **Detección.** `useEmbedded` (`src/embed/use-embedded.ts`) compara `window.self !== window.top` dentro de un `try`; si acceder a `top` lanza (iframe de otro origen), se trata como embebido. Pone `data-embedded` en `<html>`. En el servidor devuelve `false`.
- **Modo vitrina.** `EmbedProvider` expone `isCompact` con `matchMedia('(max-height: 419.98px)')`, embebido o no. Con alto menor a 420 px se muestra el mes actual de solo lectura, un título corto y el enlace "Abrir la demo ↗" (`target="_blank"`, `rel="noopener noreferrer"`), sin navegador de meses ni panel. El enlace es la URL actual sin hash más `#p=<preferencias>`.
- **Imprimir.** Embebido, el botón pasa a ser el enlace "Imprimir en pestaña nueva ↗" hacia `#p=…&print=1`: `window.print()` dentro de un iframe es poco confiable (sobre todo en Safari) y la persona no ve qué se imprime. Fuera de un iframe llama a `window.print()`.
- **`print=1`.** Al abrir con ese parámetro no se llama a `print()` solo. Aparece un banner arriba con el botón "Imprimir o guardar en PDF". El hash se valida con el mismo esquema zod que las preferencias guardadas; un hash inválido se ignora sin avisar (el banner depende solo del parámetro `print`).

### Desvío respecto del plan

El plan (sección 5.3) decía que el botón "queda enfocado". Se deja **sin foco automático**: la regla de no enfocar nada al cargar (ni `autoFocus` ni `.focus()`) gana, porque dentro de un iframe un foco automático puede mover la página del portfolio y la vista previa en hover no debe robar el foco. El botón es grande y visible, y se llega con Tab como cualquier otro.

## Nota sobre `upgrade-insecure-requests` en el preview de pruebas

Cuando existe `EMBED_TEST_ORIGIN` (solo en la corrida e2e), el preview además quita `upgrade-insecure-requests` de la CSP. El preview corre por HTTP y WebKit convertiría los pedidos de assets a HTTPS, lo que rompe la página. La producción no cambia: `vercel.json` mantiene la directiva y `tests/unit/headers.test.ts` lo vigila.

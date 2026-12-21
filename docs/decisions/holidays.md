# Feriados: opción C (snapshot más revalidación)

## Decisión

Se eligió la opción C (híbrida): el calendario pinta al instante con un snapshot guardado en el repo (`src/data/holidays/snapshot.json`) y revalida en segundo plano contra la API pública de ArgentinaDatos. La fecha del dato queda visible y los estados de carga y error son reales.

## Por qué

- La vista previa en hover del portfolio necesita un primer cuadro completo, sin spinner: el snapshot lo da.
- Los feriados cambian por decreto (puentes, traslados). Solo con snapshot quedarían desactualizados sin que nadie lo note; la revalidación los corrige y la fecha visible lo explicita.
- Permite demostrar estados de éxito, error y demora con la API real.
- Costo: un host más en `connect-src` (`https://api.argentinadatos.com`).

## Cómo funciona

- `src/domain/holidays.ts`: tipos (`HolidayType = "fixed" | "movable" | "bridge" | "other"`), `parseApiResponse` (zod), `groupByMonth`, `mergeSnapshotWithFresh`.
- `src/data/holidays/holidays-source.ts`: `getHolidays(year, { signal, fetchImpl, now })` devuelve `initial` (snapshot, o la caché si es más nueva que el snapshot) y `settled` (estado final tras revalidar). Timeout de 5 s con `AbortController`, un solo pedido en vuelo por año, caché en `localStorage` bajo `my-calendar:holidays:<year>` con `fetchedAt` (todo en `try/catch`).
- `src/data/holidays/use-holidays.ts`: hook `useHolidays(year)` con `retry()`.
- Estados: `idle | revalidating | fresh | stale-error | missing-error`. Origen del dato: `snapshot | cache | network`, con `dataDate` (ISO). Si falla, `errorKind` es `timeout | http | not-found | invalid | network`.
- `stale-error` significa que hay datos para mostrar (snapshot o caché) pero no se pudo actualizar; `missing-error` significa que no hay nada para ese año (por ejemplo, un año todavía no publicado).
- El componente visual del aviso (con "Reintentar") se hace en la Etapa 5.

### Tipos de la API

| API (`tipo`)                                                | `HolidayType` |
| ----------------------------------------------------------- | ------------- |
| `inamovible`                                                | `fixed`       |
| `trasladable`                                               | `movable`     |
| `puente`                                                    | `bridge`      |
| cualquier otro valor (por ejemplo un futuro "no laborable") | `other`       |

Hoy la API solo devuelve `inamovible`, `trasladable` y `puente`. Los puentes ya traen "no laborable" en el nombre oficial. Un tipo desconocido nunca cae en `fixed`.

## Cómo actualizar el snapshot

```
pnpm holidays:update
```

Baja el año actual y el siguiente, valida, normaliza (`month`, `day`, `type`, `name`) y escribe `src/data/holidays/snapshot.json` con `generatedAt`. Si un año no está publicado (la API responde 404), se omite y el script lo avisa. Snapshot generado el 21 dic 2026: 2026 (20 feriados) y 2027 (16 feriados); 2028 responde 404. Un workflow que lo actualice solo queda en el backlog.

## CORS

Confirmado el 21 dic 2026:

```
curl -sI -H "Origin: https://example.com" https://api.argentinadatos.com/v1/feriados/2027
```

Responde `200` con `access-control-allow-origin: *`, así que el navegador puede llamarla desde cualquier origen, incluido el iframe de la demo.

## Atribución

Datos de feriados: [ArgentinaDatos](https://argentinadatos.com) (`https://api.argentinadatos.com`). Se muestra en la leyenda y en el README.

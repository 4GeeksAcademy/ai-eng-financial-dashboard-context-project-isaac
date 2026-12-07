## Accesibilidad de los gráficos — 2026-12-07

- Skill aplicada: `accessibility`.
- Antes: cada gráfico tenía dos paradas de Tab. Las flechas solo respondían en la parada interna de Recharts.
- Cambio: cada gráfico tiene un único elemento enfocable, con un nombre accesible vinculado a su encabezado, una descripción textual y un contorno de foco visible.
- Prueba manual en Chrome: pulsé Tab sin usar el mouse y el foco se detuvo una sola vez en «Income vs. Outcome» y una sola vez en «Profit Margin %». En ambos, las flechas izquierda y derecha cambiaron el mes y los valores del tooltip.
- Compilación: Copilot reportó que `tsc -b && vite build` terminó sin errores.

## Rendimiento del dashboard — 2026-12-07

- Apliqué `js-combine-iterations` de la skill `vercel-react-best-practices`.
- `computeAll` calcula los KPIs y agrupa los datos mensuales en un solo recorrido de los movimientos.
- Pasaron 8 de 8 pruebas, incluidas tres nuevas que cubren la equivalencia con el cálculo anterior, los importes decimales, un mes con solo egresos y la lista vacía.
- El build de TypeScript y Vite terminó sin errores.

## Skill comunitaria — Vitest — 2026-12-07

- Comparé `antfu/skills/vitest` con `patternsdev/skills/vite-bundle-optimization`. Elegí Vitest para cubrir un error de agrupación mensual con una prueba de regresión.
- Con `TZ=America/Los_Angeles`, `computeMonthlyData` y `computeAll` agrupaban `2025-12-01` en `Nov 2025`. Ambos ahora extraen `YYYY-MM` directamente de la fecha sin hora.
- Validé con Vitest 4.1.4 en una copia temporal del frontend. Antes del cambio hubo 3 fallos, incluidas las dos regresiones. Después pasaron 10 de 10 pruebas tanto en la ejecución focalizada como en la suite completa. El build de TypeScript y Vite terminó correctamente.
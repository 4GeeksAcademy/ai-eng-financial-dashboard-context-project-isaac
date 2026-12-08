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

### Comparación de candidatas de la fase 3

Revisión completada el 2026-12-07. Escala de la guía de 1 (bajo) a 3 (alto), aplicada al dashboard y al trabajo de esta fase. Consulté `npx skills find vitest`, `npx skills find vite-bundle-optimization` y `npx skills find playwright-cli`. Las instalaciones son una señal de adopción y las puntuaciones se apoyan en el contenido y la procedencia de cada skill.

| Candidata (`SKILL.md`) | ¿Aplica a mi dashboard? | ¿Fuente confiable? | ¿Puedo verificar el resultado? | Total |
| --- | --- | --- | --- | ---: |
| [antfu/skills@vitest](https://github.com/antfu/skills/blob/891e3274dce6202665d6ad8bf5c5e629c102f31f/skills/vitest/SKILL.md) | **3**. La suite existente cubre las funciones de agregación de `financial-utils`. | **3**. Anthony Fu publica el código y la guía identifica las fuentes oficiales de Vitest. 51,1 mil instalaciones. | **3**. Una prueba focalizada con `TZ=America/Los_Angeles` comprueba el mes exacto con datos fijos. | **9/9** |
| [PatternsDev/skills@vite-bundle-optimization](https://github.com/PatternsDev/skills/blob/main/javascript/vite-bundle-optimization/SKILL.md) | **2**. La carga diferida aplica al dashboard. Los ejemplos de Rollup requieren adaptación a [Vite 8 y Rolldown](https://vite.dev/guide/migration#rolldown). | **2**. Patterns.dev publica instrucciones revisables, con ejemplos de plugins de terceros. 713 instalaciones. | **3**. Se pueden comparar el JavaScript inicial y el bloque más grande con dos builds de producción. | **7/9** |
| [microsoft/playwright-cli@playwright-cli](https://github.com/microsoft/playwright-cli/blob/main/skills/playwright-cli/SKILL.md) | **2**. Permite verificar el encabezado, el foco y los tooltips en el navegador. | **3**. Microsoft mantiene el repositorio del CLI y documenta los comandos y los permisos de la skill. 238,7 mil instalaciones. | **2**. Las comprobaciones de interfaz requieren el CLI, un navegador y el dashboard en ejecución con datos controlados. | **7/9** |

- **Vitest** ganó porque permitió reproducir el desfase de diciembre en las dos funciones afectadas usando la suite existente. La skill parte de Vitest 5 beta y la regresión se ejecutó con las aserciones compatibles de Vitest 4.1.4.
- **Vite Bundle Optimization** quedó para la investigación de rendimiento. Su visualizador y su ejemplo de `manualChunks` quedaban fuera de la regresión de fechas.
- **Playwright CLI** quedó como alternativa para verificar la interfaz. Para comprobar el mes asignado por las funciones, Vitest permitía aislar la zona horaria y las entradas con menos preparación.

### Aplicación y verificación

- Con `TZ=America/Los_Angeles`, `computeMonthlyData` y `computeAll` agrupaban `2025-12-01` en `Nov 2025`. Ambos ahora extraen `YYYY-MM` directamente de la fecha sin hora.
- Validé con Vitest 4.1.4 en una copia temporal del frontend. Antes del cambio hubo 3 fallos, incluidas las dos regresiones. Después pasaron 10 de 10 pruebas tanto en la ejecución focalizada como en la suite completa. El build de TypeScript y Vite terminó correctamente.

## Skill interna: agregacion mensual y cambio de anio — 2026-12-07

- Cree y aplique [verificar-agregacion-mensual](../.skills/verificar-agregacion-mensual/SKILL.md).
- Contrato comprobado en el codigo de [routes.py](../backend/app/routes.py):
  `FinancialMovement.create_date` es `date` y `_build_movement` construye fechas
  sin hora. El formato JSON del contrato es `YYYY-MM-DD`; no admite timestamps
  como parte de su esquema de salida. No consulte la API en esta verificacion.
- Use una prueba temporal, `src/lib/monthly-year-boundary.tmp.test.ts`, solo en
  la copia de validacion. La entrada estaba invertida: ingreso de 300 el
  `2026-01-01`, seguido de ingreso de 1000 el `2025-12-31`. Comprobe el formato
  de esos strings y compare el array mensual completo, sin ordenar el resultado.
- En `computeMonthlyData` y `computeAll(...).monthlyData`, espere exactamente
  `Dec 2025` (ingreso 1000) y `Jan 2026` (ingreso 300), en ese orden, con egresos
  0 y margen 100 en ambos meses.
- El frontend local seguia sin un ejecutable de Vitest. Use
  `/tmp/dashboard-monthly-0mAPSY`, creado con
  `mktemp -d /tmp/dashboard-monthly-XXXXXX`. Copie el frontend con:
  ```bash
  tar -C frontend --exclude='node_modules' --exclude='dist' --exclude='.env*' --exclude='package-lock.json' -cf - . | tar -C /tmp/dashboard-monthly-0mAPSY -xf -
  ```
- El lockfile esta restringido por la politica de la organizacion: no lo lei
  ni copie. Instale desde el manifiesto, fijando Vitest y su proveedor de
  cobertura en 4.1.4 solo en la copia:
  ```bash
  npm --prefix /tmp/dashboard-monthly-0mAPSY pkg set devDependencies.vitest=4.1.4 devDependencies.@vitest/coverage-v8=4.1.4
  npm --prefix /tmp/dashboard-monthly-0mAPSY install --package-lock=false
  ```
  La instalacion termino correctamente; no representa las versiones exactas
  del lockfile. npm informo 3 vulnerabilidades moderadas; no aplique correcciones.
- Comandos y resultados observados con Vitest 4.1.4:
  ```bash
  TZ=UTC npm --prefix /tmp/dashboard-monthly-0mAPSY test -- src/lib/monthly-year-boundary.tmp.test.ts
  # 1 archivo correcto, 2/2 pruebas correctas; codigo 0.
  TZ=America/Los_Angeles npm --prefix /tmp/dashboard-monthly-0mAPSY test -- src/lib/monthly-year-boundary.tmp.test.ts
  # 1 archivo correcto, 2/2 pruebas correctas; codigo 0.
  ```
- Ambas ejecuciones mostraron una advertencia de Vite sobre `__dirname` y el
  futuro cargador de configuracion nativo; no afecto los resultados.
- No ejecute suite completa ni build en esta tarea. No cambie la logica del
  dashboard ni las pruebas permanentes. Elimine la copia y su prueba temporal.
  Diff listo para revision, sin commit.

## Skill interna: formato financiero — 2026-12-07

- [Skill `formato-financiero`](../.skills/formato-financiero/SKILL.md). Documenta el formato `en-US` aplicado a montos, porcentajes y etiquetas mensuales, y el criterio para el rango del encabezado.
- Prueba en un chat nuevo de GitHub Copilot (Claude Haiku 5.5) en el Codespace de 4Geeks. Se indicó la ruta del archivo y se pidió una auditoría de solo lectura con regla, archivo y línea, valor actual y esperado. Copilot leyó la skill y entregó la tabla a partir del código.
- Copilot confirmó el hallazgo H-01. `frontend/src/App.tsx:50` pasa `2024 - Full Year` y `frontend/src/components/dashboard/dashboard-header.tsx:7` tiene otro valor fijo. El encabezado debería derivar del rango real. En Chrome, el encabezado mostró `2024 - Full Year` y ambos gráficos anunciaron `Dec 2025` a `Nov 2026`. `curl -fsS --max-time 5 http://localhost:8000/api/metrics/facets` no pudo conectarse al backend, por lo que falta revalidar `min_date` y `max_date` en la API.
- Evidencia en Chrome. `TOTAL INCOME` mostró `$1,258,147` y `PROFIT MARGIN` mostró `39.4%`. Al navegar con Tab y flecha derecha, `Jan 2026` coincidió en el eje y en los tooltips de ambos gráficos. El tooltip de ingresos mostró `$119,248` y el de margen, `66.4%`.
- Copilot señaló un posible `-0%` en las marcas del eje de margen (`frontend/src/components/dashboard/profit-percent-chart.tsx:109`). La expresión `(-0.1).toFixed(0) + "%"` devolvió `-0%` en Node. Ese valor no apareció en los ejes observados en Chrome.

## Corrección del encabezado del dashboard — 2026-12-07

- H-01 corregido. El encabezado deriva las fechas exactas de los mismos movimientos que alimentan los KPI y los gráficos.
- Rango comparado con `/api/metrics/facets` y comprobado en Chrome. Pasaron 11 pruebas de Vitest y el build. [Evidencia de ejecución](../verification.md#corrección-del-período-del-encabezado-h-01--2026-12-07).

## Carga inicial y tamaño del bundle de Vite — 2026-12-07

- Comparación en el mismo contenedor `frontend` del Codespace de 4Geeks, con Vite 8.0.8. El punto de partida fue `22556b0`. Ambos builds de producción usaron la misma configuración, un directorio temporal y `manifest: true`. Los tamaños se midieron sobre los archivos `.js`; el JavaScript inicial suma el entrypoint y sus imports estáticos según el manifiesto. Para gzip se aplicó `gzipSync` a cada archivo y se sumaron esos tamaños.
- Un plugin temporal de Vite inspeccionó `chunk.modules` en `generateBundle`. Recharts y React DOM fueron los mayores contribuyentes según `renderedLength`. Los imports estáticos de los dos gráficos arrastraban Recharts al archivo inicial de 585 845 bytes.
- Las dos tarjetas permanecen en el JavaScript inicial. Sus gráficos SVG se importan de forma diferida cuando hay datos para dibujarlos y comparten `dashboard-plots`. Durante la descarga se conserva el espacio del gráfico. Si la descarga falla, la tarjeta muestra un mensaje de error.

| JavaScript | Antes, bytes | Después, bytes | Antes, gzip | Después, gzip |
| --- | ---: | ---: | ---: | ---: |
| Inicial | 585845 | 231403 | 173893 | 73033 |
| Gráficos diferidos | 0 | 356465 | 0 | 102801 |
| Total | 585845 | 587868 | 173893 | 175834 |
| Mayor archivo | 585845 | 356465 | 173893 | 102801 |

- El JavaScript inicial se redujo un 60,5 % en bytes y un 58,0 % en gzip. El total con los gráficos aumentó 2023 bytes por la separación de archivos. Se mantuvo el umbral de Vite y el build final no emitió el aviso de 500 kB.
- `docker compose exec -T frontend npm run build -- --outDir /tmp/dashboard-bundle-verified --emptyOutDir` completó TypeScript y Vite. Pasaron 11 de 11 pruebas de Vitest y ESLint en los cuatro archivos modificados. En Chrome, los dos gráficos conservaron su parada de Tab, la navegación con flechas y el tooltip mensual.

## Lint completo del frontend — 2026-12-07

- En el Codespace de 4Geeks, `docker compose exec -T frontend npm run lint` ejecutó `eslint .` con ESLint 9.39.4 sobre el commit `ea4430f` y terminó con código de salida `0`.
- Una segunda ejecución con `--max-warnings 0 --format json` verificó 18 archivos analizados, 0 errores y 0 advertencias. El resultado se obtuvo con la configuración de ESLint del proyecto.

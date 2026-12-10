## Inventario y estado del proyecto

El [registro consolidado](#registro-consolidado-de-skills--2026-12-07) describe las tres skills comunitarias y las dos internas, con sus decisiones y evidencias. Para las skills internas, abre [formato-financiero](../.skills/formato-financiero/SKILL.md) y [verificar-agregacion-mensual](../.skills/verificar-agregacion-mensual/SKILL.md) directamente en `.skills/`. [Estado actual](estado-actual.md) identifica los resultados vigentes y la línea base histórica.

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

## Registro consolidado de skills — 2026-12-07

El frontend usa React con TypeScript y Vite. [Su manifiesto](../frontend/package.json) declara `build` (`tsc -b && vite build`), `lint` (`eslint .`) y `test` (`vitest run`). La API vive en FastAPI. Las tres skills comunitarias están en `.agents/skills/` y sus orígenes están fijados en [skills-lock.json](../skills-lock.json). Las dos internas están en `.skills/`. Los informes anteriores de `estado-actual.md` y `verification.md` recogen la línea base. Los resultados posteriores están fechados en este registro.

| Skill y ubicación | Fuente | Recomendaciones aceptadas | Recomendaciones descartadas o pendientes | Evidencia |
| --- | --- | --- | --- | --- |
| [accessibility](../.agents/skills/accessibility/SKILL.md) | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills/tree/afa8da942115f2961fdbfa80807ea0b232ff6c00/skills/accessibility) | ✅ Una parada de Tab por gráfico, foco visible, nombre y descripción accesibles. Las flechas recorren los datos. ✅ Contraste WCAG AA en las etiquetas de ambos ejes. | Las alternativas de imágenes con `alt` no aplican a los gráficos SVG. En la página inspeccionada no hay elementos `<img>`. | Antes había dos paradas de Tab por gráfico. El cambio `2d83297` y la prueba en Chrome confirman una parada, `aria-labelledby` y `aria-describedby` resueltos, y tooltips con flechas. La [medición de contraste](#contraste-de-los-ejes-en-tema-oscuro--2026-12-07) pasó de 3,14:1 a 5,17:1 en el tema oscuro. |
| [vercel-react-best-practices](../.agents/skills/vercel-react-best-practices/SKILL.md) | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills/tree/5a37a6329fbad3666c3207392a6a7c0110e92efb/skills/react-best-practices) | ✅ [js-combine-iterations](../.agents/skills/vercel-react-best-practices/rules/js-combine-iterations.md) para calcular KPI y series en una pasada. ✅ [bundle-dynamic-imports](../.agents/skills/vercel-react-best-practices/rules/bundle-dynamic-imports.md) adaptada a React con `lazy` y `Suspense`. | ❌ `next/dynamic`, [server-cache-react](../.agents/skills/vercel-react-best-practices/rules/server-cache-react.md) y el ejemplo de Route Handlers y Server Actions de [async-api-routes](../.agents/skills/vercel-react-best-practices/rules/async-api-routes.md). Este proyecto renderiza React en el cliente y usa rutas Python para la API. | `0caea88` pasó 8 pruebas, incluidas las de equivalencia. `ea4430f` redujo el JavaScript inicial de 585,85 a 231,40 kB con la misma configuración de build. El manifiesto y la API de FastAPI respaldan los descartes. |
| [vitest](../.agents/skills/vitest/SKILL.md) | [antfu/skills](https://github.com/antfu/skills/tree/891e3274dce6202665d6ad8bf5c5e629c102f31f/skills/vitest) | ✅ Pruebas de regresión con datos fijos y `TZ=America/Los_Angeles` en ambas funciones de agregación. | ❌ Para esta regresión se descartaron Vite Bundle Optimization y Playwright CLI. La primera mide artefactos y la segunda requiere levantar la interfaz. Se empleó Vitest 4.1.4, compatible con las aserciones usadas, aunque la skill documenta una beta de la versión 5. | Candidatas puntuadas en la [comparación de la fase 3](#comparación-de-candidatas-de-la-fase-3). `de00f1d` corrigió la etiqueta de `2025-12-01` de `Nov 2025` a `Dec 2025`. La ejecución focalizada pasó de 3 fallos a 10 de 10 pruebas correctas. |
| [formato-financiero](../.skills/formato-financiero/SKILL.md) | Interna, `b62ba58` | ✅ USD entero, porcentajes con un decimal, etiquetas mensuales `en-US` y período real en el encabezado. | ❌ Se descartaron los años fijos en App y en el valor por defecto del encabezado, porque diferían de la API. ❓ `-0%` sigue como observación del formateador de marcas de eje. Node lo reproduce con `-0.1`. El caso no apareció en los ejes observados. | La auditoría de Copilot en una sesión nueva señaló ambos literales. En Chrome se comprobaron `$1,258,147` y `39.4%`. `22556b0` mostró `Dec 2, 2025 – Nov 27, 2026`, cotejado con [la verificación H-01](../verification.md#corrección-del-período-del-encabezado-h-01--2026-12-07). |
| [verificar-agregacion-mensual](../.skills/verificar-agregacion-mensual/SKILL.md) | Interna, `038bc1c` | ✅ Verificar `YYYY-MM-DD` y comparar el array mensual completo con movimientos de diciembre y enero en orden inverso. | ❌ Ordenar el resultado dentro de la prueba ocultaría un defecto del orden que entrega el cálculo. El contrato de fechas sin hora tampoco requiere convertir los movimientos a instantes UTC y extraer el mes local. | Prueba temporal con 2 de 2 casos en UTC y 2 de 2 en America/Los_Angeles. El contrato se comprobó en el modelo del backend y la prueba conservó el orden de salida. |

### Qué revisar antes de instalar otra skill

Usa las skills comunitarias para técnicas generales de accesibilidad, React o pruebas. Consulta las internas para las convenciones de presentación y el contrato de fechas de este dashboard. En las pruebas del proyecto se indicó al agente la ruta de cada skill interna. Su detección automática depende de la herramienta.

Identifica quién la publica y el alcance de la tarea, lee el `SKILL.md` y sus referencias, y comprueba que los ejemplos corresponden al stack y a sus versiones. Las instalaciones indican adopción. Revisa scripts, descargas, permisos y cualquier envío de datos antes de ejecutar comandos. Busca con `npx skills find` y evalúa primero. Si se aprueba, instala en el proyecto para el agente elegido, conserva el commit de origen y separa el commit de instalación del de aplicación.

### Cómo está escrita la skill de accesibilidad

La descripción indica activarla para auditorías WCAG, lectores de pantalla, navegación por teclado o mejoras de accesibilidad. Organiza el contenido en un flujo de auditoría con evidencias, los cuatro principios de WCAG, comprobaciones manuales y automáticas y referencias. Sus reglas son comprobables. Por ejemplo, puedes verificar que el foco se vea con Tab y que el contraste del texto normal alcance 4,5:1. Una regla del proyecto orienta todo el trabajo de su ámbito, mientras que la skill aporta un procedimiento que se usa cuando la tarea lo requiere.

## Revisión de la guía — 2026-12-07

| Etapa | Estado | Evidencia y límites |
| --- | --- | --- |
| Preparación | Cumplida | Rama `feature/agent-skills`, stack y scripts verificados en el manifiesto del frontend, y registro en el banco de memoria. |
| Fase 1. Accesibilidad | Entregables comprobados | Hay evidencia antes y después del teclado y de las relaciones ARIA de los gráficos. En Chrome se inspeccionaron los SVG de ambos gráficos y se comprobó foco visible. El contraste de las etiquetas de 11–12 px pasó a 5,17:1 en ambos ejes de los dos gráficos. |
| Fase 2. React | Entregables comprobados | Los commits `0caea88` y `ea4430f`, los builds comparables, el lint y Chrome respaldan los cambios. Se documentó por qué los ejemplos de Next.js y servidor citados en el registro quedan fuera del frontend Vite. La clasificación describe las reglas revisadas para este proyecto. |
| Fase 3. Skill elegida | Entregables comprobados | Se compararon tres candidatas con la escala de la guía. La regresión de `de00f1d` tiene evidencia de antes y después. |
| Fase 4. Skill interna | Entregables comprobados | `formato-financiero` tiene cabecera, objetivo, entradas, salida, cinco criterios comprobables y pasos de verificación. Un chat nuevo auditó sin editar. Se comprobaron dos valores en Chrome y los dos literales del encabezado quedaron registrados. La corrección del período está en el commit separado `22556b0`. `-0%` queda como observación por confirmar en la interfaz. |
| Fase 5. Documentación y comprobación | Parcial | Registro consolidado y prueba en frío repetida. En el Codespace pasó `docker compose exec -T frontend npm run build -- --outDir /tmp/dashboard-guide-final --emptyOutDir`, sin aviso de tamaño. Pasaron el lint completo y las 11 pruebas de Vitest. El `git status` inicial mostró 179 archivos sin seguimiento en `node_modules/` de la raíz. Son previos a este cierre y están fuera del PR. |

### Evidencia del proceso

- El historial separa los cambios de aplicación del código y el versionado de skills. `cbbad99` agrupó las tres skills externas y el lockfile después de los primeros cambios de aplicación. La guía pedía un commit de instalación por skill antes de aplicarla.
- El registro de instalación de Vitest muestra `npx skills add`, alcance de proyecto y confirmación. El instalador la registró como universal para varios agentes. El lockfile acredita el origen de las tres skills. La evidencia disponible no basta para confirmar, para cada una, la evaluación completa antes de instalarla, el alcance a un solo agente y toda la secuencia de auditoría sin cambios y aprobación previa.
- Las comprobaciones personales de la guía y la entrega al instructor requieren evidencia del estudiante o de la plataforma del curso.

### Prueba en frío y contraste

- La primera sesión de Copilot leyó el banco de memoria y las reglas. Explicó las tres skills de `.agents/skills/` y señaló que la línea base de `estado-actual.md` se prestaba a confusión. Se añadió el inventario con las rutas de `.skills/` y se etiquetaron los resultados históricos.
- En las sesiones nuevas de comprobación se indicaron ambas carpetas en el prompt de solo lectura. La última explicó propósito y cuándo usar cada una de las cinco skills. En esa sesión quedaron abiertas la autodetección de `.skills/`, la compatibilidad de ejemplos de Vitest 5 fuera de las aserciones probadas, el contraste y la aparición de `-0%` en los ejes. La [medición posterior](#contraste-de-los-ejes-en-tema-oscuro--2026-12-07) verifica la corrección del contraste. Para repetir la carga de una skill interna, indica la ruta de su `SKILL.md`.
- Contraste reproducible en Chrome. En ambos gráficos los textos de los ejes tenían relleno `oklch(0.5 0.01 240)` y tamaño 11–12 px. El fondo de las tarjetas era `oklch(0.18 0.012 240)`. La conversión a luminancia relativa dio 3,14:1. El [criterio WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) exige al menos 4,5:1 para ese texto.

## Contraste de los ejes en tema oscuro — 2026-12-07

Reutilicé `--muted-foreground`, la variable que el tema activo define para el texto secundario, en las cuatro configuraciones `tick` de [dashboard-plots.tsx](../frontend/src/components/dashboard/dashboard-plots.tsx). En Chrome, `--color-muted-foreground` se resolvía al color del tema claro en esos atributos SVG. Al usar la variable del tema directamente, el relleno pasó de `oklch(0.5 0.01 240)` a `oklch(0.62 0.01 240)` con el mismo fondo de tarjeta `oklch(0.18 0.012 240)`.

| Gráfico | Eje y etiquetas medidas | Antes | Después |
| --- | --- | ---: | ---: |
| Income vs. Outcome | X, 6 etiquetas de 12 px | 3,14:1 | **5,17:1** |
| Income vs. Outcome | Y, 5 etiquetas de 11 px | 3,14:1 | **5,17:1** |
| Profit Margin % | X, 6 etiquetas de 12 px | 3,14:1 | **5,17:1** |
| Profit Margin % | Y, 5 etiquetas de 11 px | 3,14:1 | **5,17:1** |

- Medí el `fill` calculado de cada etiqueta y el `backgroundColor` de su tarjeta en Chrome, con el tema oscuro activo en el Codespace de 4Geeks. Convertí los colores a luminancia relativa y apliqué el mínimo de 4,5:1 antes de redondear, según [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- Repetí Tab y flecha derecha en ambos gráficos y apareció el tooltip de `Jan 2026` en cada uno. Pasaron el lint completo, las 11 pruebas de Vitest y el build de TypeScript y Vite.

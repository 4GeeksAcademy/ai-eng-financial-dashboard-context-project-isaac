# Especificación del frontend: tres funcionalidades

Esta carpeta describe el contrato entre el frontend y la API para tres funcionalidades:

1. **Filtro de fechas**: acota el dashboard a un rango.
2. **Alertas de anomalías**: marca meses cuyo gasto supera la media de los tres meses anteriores.
3. **Comparativa B2B vs B2C**: compara ingresos, gastos, neto y categorías de ingresos de los dos grupos.

Documentos de la carpeta:

| Archivo | Contenido |
|---|---|
| [components.md](./components.md) | Componentes, estados, reglas de cálculo y evidencia de cada funcionalidad. Las decisiones de diseño están cerradas en su apartado 4. |
| [api-types.ts](./api-types.ts) | Tipos de respuesta de la API (`FacetsResponse`, `SummaryResponse`, `TopCategoriesResponse`, `AlertsResponse`…). |
| [param-types.ts](./param-types.ts) | Tipos de parámetros de petición y reglas de validación de la UI (`DateRangeFilter`, `SummaryParams`, `TopCategoriesParams`, `AlertsParams`, `AlertThresholdUiRule`). |

Convenciones comunes (todo en [components.md](./components.md), apartado 0):

- Todas las peticiones son `GET` contra el prefijo `/api/metrics`.
- Las fechas van en `YYYY-MM-DD`. Los rangos son inclusivos.
- En JSON, los decimales usan punto. En la interfaz, los importes usan `formatCurrency` y los porcentajes `formatPercent`, con formato español (coma decimal).
- Los textos de la interfaz de esta funcionalidad van en español.
- La interfaz no escribe periodos fijos en el código. El rango disponible sale de `/facets`, según la regla [periodo-del-dashboard.md](../../.agents/rules/periodo-del-dashboard.md).

Evidencia fechada: las cifras proceden de comprobaciones del **7 de diciembre de 2026**, listadas en el apartado 5 de [components.md](./components.md). Son una fotografía de esa fecha, no valores fijos: el backend calcula las fechas desde `date.today()`. En esa sesión el backend (`http://localhost:8000`) no respondió, así que hay que repetirlas antes de usarlas como fixtures de prueba.

---

## 1. Filtro de fechas

### Endpoints y tipos

| Petición | Parámetros | Respuesta | Uso en la interfaz |
|---|---|---|---|
| `GET /api/metrics` | `start_date` (opcional, `YYYY-MM-DD`), `end_date` (opcional, `YYYY-MM-DD`) | `FinancialMovement[]`, definido en [financial-types.ts](../src/lib/financial-types.ts) (`create_date`, `amount`, `operation_type`, `category`, `business_type`) | Movimientos del rango para KPIs y gráficos. |
| `GET /api/metrics/facets` | Ninguno | `FacetsResponse` (`min_date`, `max_date`, categorías, grupos) | Rango disponible y límites de los campos. Es el catálogo global: no depende del filtro. |
| — | `DateRangeFilter` (`start_date`, `end_date`, ambos opcionales) | — | Estado del filtro en la interfaz (`param-types.ts`). |

### Restricciones

- Cada fecha va en `YYYY-MM-DD`. El filtro es **inclusivo** en ambos extremos.
- Si una fecha está ausente, el rango queda abierto por ese lado. Un rango abierto no se envía como parámetro.
- La interfaz no envía una petición si la fecha inicial es posterior a la final.
- Los límites visibles y validados vienen de `/facets`: `min_date` y `max_date`.

### Qué muestra la interfaz

- Dos campos de fecha («Desde» y «Hasta») y el texto «Rango disponible: {min_date} – {max_date}».
- Etiqueta del rango efectivo, por ejemplo «Desde 2026-06-01 hasta 2026-11-27» o «Todo el período: 2025-12-02 – 2026-11-27». Comportamiento futuro: sustituirá al literal `2024 - Full Year` del encabezado (ver más abajo).
- Aviso «El primer o último mes del rango puede estar incompleto» cuando el rango corta un mes (ver meses parciales en el apartado 2).

### Casos límite

1. **Rango invertido** (`start_date` posterior a `end_date`): la API no valida. `start_date=2026-06-30&end_date=2026-06-01` responde HTTP 200 con `[]`. La interfaz bloquea la petición y muestra «La fecha inicial no puede ser posterior a la final.», conservando los resultados anteriores.
2. **Fecha fuera de `[min_date, max_date]`**: la API responde 200 con `[]` (`start_date=2030-01-01`). La interfaz muestra un error en línea con el rango disponible. Si `/facets` falló, no hay validación de límites y el filtro acepta cualquier fecha válida.
3. **Fecha mal formada** (`2026-13-01`, `01/06/2026`): la API responde 422. El `<input type="date">` ya entrega `YYYY-MM-DD` o vacío; cualquier otro valor se trata como vacío.
4. **Fecha vacía** (`?start_date=`): la API responde 422. La interfaz nunca la envía: un campo vacío se omite del query string.
5. **Un solo día** (`start_date = end_date`): válido. Devuelve solo los movimientos de ese día (4 registros en la comprobación).

### Por verificar

- **Comportamiento futuro (no implementado):** el encabezado dejará de mostrar el literal `2024 - Full Year` y mostrará la etiqueta del rango efectivo derivada de `/facets`. Hoy `App.tsx` y `DashboardHeader` todavía tienen el literal.

### Verificación de la respuesta

- **Verificación del 2026-12-07.** `GET /api/metrics?start_date=2025-12-02&end_date=2025-12-02` devolvió una lista con un movimiento cuyos cinco campos y tipos coinciden con `FinancialMovement`.

---

## 2. Alertas de anomalías

### Endpoints y tipos

| Petición | Parámetros | Respuesta | Uso en la interfaz |
|---|---|---|---|
| `GET /api/metrics/summary?group_by=month` | `group_by=month`, `start_date`, `end_date` (opcionales). **Sin** `business_type`: ambos grupos juntos. | `SummaryResponse` (`SummaryEntry[]`: `period`, `income`, `outcome`, `net`) | Fuente de cálculo de las alertas en el cliente. |
| `GET /api/metrics/alerts` | `threshold` (≥ 0, por defecto 0.3), `start_date`, `end_date` | `AlertsResponse` (`AlertEntry[]`) | **No se usa en la interfaz.** Documentado como referencia. |

### Decisión de diseño

Las alertas se calculan **en el cliente** a partir de `/summary`, dentro del rango seleccionado.

`/alerts` **devuelve una media acumulada**: promedia todos los `outcome` previos del conjunto filtrado (`detect_outcome_alerts` en `backend/app/routes.py`). No compara con los tres meses anteriores. Por ese motivo, la interfaz no la usa: con el mismo dato, los resultados difieren. Por ejemplo, con umbral 0.33 `/alerts` no marca 2026-08 (ratio 0,3118), mientras que la media de tres meses sí (0,3581). El detalle está en el apartado 2 de [components.md](./components.md).

### Regla de cálculo

Para cada mes `i` de las filas de `/summary` (ordenadas por `period`):

- `baseline = media(outcome[i-3], outcome[i-2], outcome[i-1])`
- Si `i < 3` (menos de tres filas previas), el mes **no se evalúa**.
- Si `baseline ≤ 0`, el mes **no se evalúa**.
- Si no, `increase_ratio = (outcome[i] − baseline) / baseline`. Hay alerta si `increase_ratio > threshold` (comparación estricta).

«Tres períodos anteriores» son las tres filas previas devueltas. `/summary` omite meses sin movimientos, así que pueden ser tres meses no consecutivos.

El umbral se usa como ratio: `0.3` equivale al 30 %. Rango de la interfaz: **0,01 a 1,0**, paso 0,01, valor inicial 0,3 (`AlertThresholdUiRule` en `param-types.ts`). Cambiar el umbral recalcula en el cliente sin volver a pedir datos; cambiar el rango sí pide datos de nuevo.

### Restricciones

- Los meses incompletos (el primero o el último del rango, si el rango lo corta) **se incluyen** y se avisan. No se excluyen.
- Los mensajes van en español, con coma decimal (por ejemplo «0,30 = 30 %»).
- Los tres primeros meses del rango se usan solo como historia: nunca aparecen como alerta.
- `/alerts` acepta `threshold` ≥ 0 sin máximo. La interfaz es más estricta (0,01–1,0). La regla de interfaz no es una validación del backend.

### Qué muestra la interfaz

| Estado | Qué se ve |
|---|---|
| Carga | Esqueleto de la tabla. El input de umbral sigue activo. |
| Error | «No se pudieron cargar los totales mensuales para las alertas.» y botón «Reintentar». |
| `insufficient-data` (0 a 3 meses, o ningún mes evaluable por media cero) | «No hay datos suficientes para evaluar alertas» |
| `no-alerts` (al menos un mes evaluado, ninguno supera el umbral) | «No se detectaron alertas para este rango y umbral» |
| `alerts` | Resumen «{n} alertas en {evaluated_periods} meses evaluados» y tabla con Mes, Gasto del mes, Media de los 3 meses anteriores y Aumento (%). Orden cronológico. |
| Meses parciales | Aviso: «Hay meses incompletos en el rango seleccionado: {periodos}. Sus importes pueden no ser comparables con los meses completos.» |

### Casos límite

1. **Menos de cuatro meses con datos** (por ejemplo, rango `2026-06-01` → `2026-11-27` con 6 meses, o un rango de un solo mes): no hay tres meses previos para evaluar ningún mes. El estado es `insufficient-data` y se muestra «No hay datos suficientes para evaluar alertas». No se calcula una media con menos de tres meses.
2. **Media de tres meses igual a cero** (caso límite de diseño): ese mes no se evalúa, porque no hay aumento relativo sobre cero. Si ningún mes del rango es evaluable, el resultado es `insufficient-data`, con el mismo mensaje que el caso anterior. Si al menos uno fue evaluado y ninguno supera el umbral, el resultado es `no-alerts`. No se ha observado con datos del 7 de diciembre de 2026 (los importes de gasto son positivos); se cubre con un caso de prueba unitario.
3. **Mes parcial dentro del rango**: `start_date=2026-06-15` devuelve `2026-06` con `outcome` 34 015,14, frente a 80 212,01 del mes completo. El mes se evalúa, pero la interfaz muestra el aviso de meses incompletos, porque una alerta puede ser falsa por el recorte.
4. **Umbral en los extremos**: `0,01` marca casi cualquier subida. `1,0` solo marca subidas del 100 %. Valores fuera de `[0,01; 1,0]` se rechazan en la interfaz con «Introduce un ratio entre 0,01 y 1,0» y no se recalcula. La API sí acepta `5` e `inf` (devuelven `[]`).
5. **Entrada no numérica o vacía** en el umbral: error en línea. Se conserva el último valor válido.

### Por verificar

- Las cifras de la tabla de verificación (apartado 2 de [components.md](./components.md)) son evidencia fechada del 7 de diciembre de 2026. Hay que repetirlas con el backend en marcha.
- Confirmar el texto exacto de los dos mensajes con el equipo de producto.

---

## 3. Comparativa B2B vs B2C

### Endpoints y tipos

Para cada grupo en `["B2B", "B2C"]`, con el mismo rango:

| Petición | Parámetros | Respuesta | Uso en la interfaz |
|---|---|---|---|
| `GET /api/metrics/summary` | `group_by=month`, `business_type` (`B2B` o `B2C`), `start_date`, `end_date` | `SummaryResponse` | Totales de ingresos, gastos y neto del grupo (suma de las filas). Alimenta también el gráfico. |
| `GET /api/metrics/categories/top` | `operation_type=income`, `limit` (1–20, por defecto 5), `business_type`, `start_date`, `end_date` | `TopCategoriesResponse` | Filas de la tabla de ingresos por categoría. |

Notas:

- `/api/metrics` **no** usa `business_type`: lo ignora y devuelve los 360 registros. Por eso la comparativa usa `/summary` y `/categories/top`.
- `/comparison`, `/b2b` y `/b2c` existen, pero la interfaz no los usa. `/comparison` compara el neto con el periodo anterior, no un grupo con otro.
- Los dos grupos usan **el mismo** rango, así que son comparables.

### Restricciones

- El porcentaje de cada categoría es `total_amount / Σ income del grupo y rango × 100`. El denominador es el total de ingresos del **mismo grupo** en el **mismo rango**, sacado de `/summary`, no de la suma de la tabla.
- La tabla muestra como máximo 5 filas, las que devuelve la API, en su orden. No se completa con categorías de cero.
- Hoy solo `sales` y `others` tienen ingresos. Cada tabla muestra normalmente dos filas.
- `limit=5` cubre todas las categorías posibles, así que la suma de `total_amount` coincide con `Σ income` de `/summary`. Si `limit` fuera menor, el porcentaje seguiría dividiéndose entre el total del grupo.

### Qué muestra la interfaz

- Dos paneles, uno por grupo, en paralelo. Cada uno tiene encabezado, tres totales (ingresos, gastos, neto) y la tabla de ingresos por categoría.
- Un gráfico de barras agrupadas bajo ambos paneles: B2B y B2C, con series de ingresos y gastos. Reutiliza los datos de `/summary`.
- Cifras con `formatCurrency` y porcentajes con `formatPercent`.

### Casos límite

1. **Grupo sin movimientos en el rango** (`business_type=B2B&start_date=2030-01-01`): `summary` y `top` devuelven `[]`. El panel muestra «Sin movimientos de B2B en el rango seleccionado.» y los totales «—», no `$0`. No hay tabla. En el gráfico, el grupo aparece como «B2C (sin movimientos)» con barras a 0. Si ambos grupos están vacíos, el gráfico se sustituye por «Sin datos para comparar en el rango seleccionado.»
2. **Ingresos cero con gastos** (`business_type=B2B` del `2025-12-03` al `2025-12-03`): `summary` devuelve `income: 0.0` y `outcome: 8 996,56`, y `top` devuelve `[]`. Los totales se muestran (ingresos `$0`, gastos 8 996,56, neto −8 996,56). En lugar de la tabla aparece «Sin ingresos de B2B en el rango seleccionado.» No se divide entre cero y no se calculan porcentajes.
3. **Un grupo falla y el otro responde**: el panel fallido muestra error con «Reintentar» solo en ese panel. En el gráfico, el grupo fallido aparece como «No disponible» y no se pinta como 0.
4. **Total de ingresos ≤ 0 con categorías** (no observado): el porcentaje se muestra como «—», nunca `NaN` ni `Infinity`.

### Por verificar

- Las cifras de porcentaje (B2B: `sales` 90,6 % y `others` 9,4 %; B2C: 89,4 % y 10,6 %) son evidencia fechada del 7 de diciembre de 2026. Hay que repetirlas.
- Confirmar que el orden de `top` (mayor a menor `total_amount`) es el que devuelve la API en todos los casos. La interfaz no lo reordena.

---

## Pendientes de verificación (resumen)

| # | Qué falta | Dónde |
|---|---|---|
| 1 | Volver a consultar las cifras del 7 de diciembre de 2026 si se necesitan valores vigentes. | [components.md](./components.md), apartado 5 |
| 2 | Implementar el encabezado con el rango efectivo de los datos. | Apartado 1 |
| 3 | Probar que un período con media previa cero se omite del cálculo de alertas. | Apartado 2 |
| 4 | Verificar el mensaje «No hay datos suficientes para evaluar alertas» y el mensaje «No se detectaron alertas para este rango y umbral» cuando se implemente la tabla. | Apartado 2 |

# Especificación de componentes — filtro de fechas, alertas y comparativa B2B vs B2C

Tipos de datos de la API: [api-types.ts](./api-types.ts) y [param-types.ts](./param-types.ts). Contrato fuente: `GET http://localhost:8000/openapi.json` y [routes.py](../../backend/app/routes.py).

## Cómo leer este documento

| Marca | Significado |
|---|---|
| ✅ **API** | Comportamiento comprobado con una petición GET (2026-12-07) o leyendo `routes.py`. La evidencia va en la propia fila o en la sección «Evidencia». |
| 🧩 **UI** | Decisión de diseño propuesta para la interfaz. No la impone ni la comprueba la API. |
| ✔️ | Decisión cerrada. Se recoge en «Decisiones cerradas» (apartado 4). |

Los datos de ejemplo son del 2026-12-07. El backend genera las fechas desde `date.today()`, así que el rango y las cifras se desplazan con el tiempo.

## 0. Convenciones comunes

| Tema | Decisión |
|---|---|
| 🧩 Estado de carga y error | Los componentes de presentación reciben `loading: boolean` y `error: string \| null`, igual que [KPIRow](../src/components/dashboard/kpi-row.tsx) y el `error` de [App.tsx](../src/App.tsx). Los contenedores hacen las peticiones. |
| 🧩 Estado compartido | `range: DateRangeFilter` vive en `App` y se pasa a alertas y comparativa (y a los KPIs y gráficos actuales). Una sola fuente de verdad. |
| 🧩 Parámetros opcionales | Una fecha vacía **no se envía**: se omite la clave, no se manda `""` ni `undefined`. ✅ **API**: `?start_date=` responde HTTP 422 («input is too short»). |
| 🧩 Peticiones obsoletas | Al cambiar el rango se cancela la petición anterior (`AbortController`) para que una respuesta tardía no pise a una más reciente. |
| ✅ Fechas sin zona horaria | El cliente **no** hace `new Date("YYYY-MM-DD")` para agrupar: con `TZ=America/Mexico_City` el `2026-03-01` cae en febrero. Se usan las claves `period` que devuelve la API y comparaciones de cadenas ISO (el orden lexicográfico coincide con el cronológico). |
| ✅ Período del encabezado | Según [periodo-del-dashboard.md](../../.agents/rules/periodo-del-dashboard.md), ningún texto de período se escribe a mano. 🧩 Comportamiento futuro: `DashboardHeader.period` se derivará del rango efectivo (apartado 1). Hoy `App.tsx` pasa el literal `2024 - Full Year`, que contradice los datos. |
| 🧩 Formato | Importes con `formatCurrency` y porcentajes con `formatPercent` de [financial-utils.ts](../src/lib/financial-utils.ts). `formatPercent` recibe un valor ya multiplicado por 100. |
| ✔️ Idioma de los textos | Todos los mensajes de estas funcionalidades se redactan en español; su texto exacto es el de este documento. Los títulos existentes en inglés no cambian en esta fase. |

Tipos de interfaz propuestos (no están en `specs/*.ts` y no son del contrato de la API):

```ts
import type {
  BusinessType,
  CategoryEntry,
  FacetsResponse,
  IsoDate,
  PeriodKey,
  SummaryResponse,
  TopCategoriesResponse,
} from "./api-types";
import type { DateRangeFilter } from "./param-types";

/** Resultado de validar un rango en el cliente. */
type RangeValidation =
  | { kind: "ok" }
  | { kind: "inverted" }
  | { kind: "out-of-bounds"; field: "start_date" | "end_date" };

/** Alerta calculada en el cliente con la media de los tres períodos anteriores. */
interface RollingAlert {
  period: PeriodKey;
  outcome_total: number;
  /** Media de los tres períodos anteriores. No es el `baseline_average` de `/alerts`. */
  rolling_baseline_average: number;
  /** Fracción, no porcentaje; misma unidad que `AlertEntry.increase_ratio`. */
  increase_ratio: number;
}

/** Resultado de evaluar los totales mensuales; `status` decide el mensaje. */
interface RollingAlertsResult {
  /**
   * `insufficient-data`: ningún período tiene tres anteriores con media > 0 (incluye rango sin filas).
   * `no-alerts`: al menos un período evaluado y ninguno supera el umbral.
   * `alerts`: al menos un período supera el umbral.
   */
  status: "insufficient-data" | "no-alerts" | "alerts";
  /** Filas de `/summary` recibidas. */
  total_periods: number;
  /** Períodos realmente comparados (con tres previos y media > 0). */
  evaluated_periods: number;
  /** Meses parciales en el rango efectivo. Se incluyen en el cálculo y se avisan. */
  partial_periods: PeriodKey[];
  alerts: RollingAlert[];
}

/** Totales de un grupo, derivados de `SummaryResponse`. */
interface SegmentTotals {
  business_type: BusinessType;
  income: number;
  outcome: number;
  net: number;
  /** `false` cuando `/summary` devolvió `[]` para ese grupo y rango. */
  has_movements: boolean;
}
```

---

## 1. Filtro de fechas

### Componentes

| Componente | Props | Responsabilidad |
|---|---|---|
| `DateRangeFilterBar` | `value: DateRangeFilter`<br>`onChange: (next: DateRangeFilter) => void`<br>`facets: FacetsResponse \| null`<br>`facetsLoading: boolean`<br>`facetsError: string \| null` | Dos campos `<input type="date">` (inicio y fin), botón «Limpiar», rango disponible y mensaje de validación. Mantiene el borrador del usuario y solo emite un `DateRangeFilter` válido. |
| `AvailableRangeHint` (interno) | `facets: FacetsResponse \| null`<br>`loading: boolean`<br>`error: string \| null` | Texto «Rango disponible: `min_date` – `max_date`» junto a los campos. |

### Qué muestra

- Campo «Desde» y campo «Hasta», con formato `YYYY-MM-DD`.
- Junto a ellos: «Rango disponible: 2025-12-02 – 2026-11-27», tomado de `FacetsResponse.min_date` y `max_date`.
- 🧩 Los inputs usan `min` y `max` de `facets` cuando están disponibles.
- Una etiqueta del rango efectivo (la usa también el encabezado, ver tabla siguiente).
- 🧩 Se emite `onChange` solo cuando el borrador es válido. Un borrador inválido no modifica `value`.

### Comportamiento por combinación

| Caso | Parámetros enviados | Etiqueta del rango efectivo | Comportamiento 🧩 | Respaldo ✅ API |
|---|---|---|---|---|
| Ambas vacías | Ninguno | «Todo el período: {min_date} – {max_date}» | Es el estado inicial y el de «Limpiar». | `GET /api/metrics` sin fechas devuelve los 360 registros. |
| Solo inicial | `start_date` | «Desde {start_date} hasta {max_date}» | Válido. `max_date` solo se muestra; no se envía. | `?start_date=2026-06-01` → 180 registros (2026-06-01 a 2026-11-27), límite inclusivo. |
| Solo final | `end_date` | «Desde {min_date} hasta {end_date}» | Válido. `min_date` solo se muestra; no se envía. | `?end_date=2026-06-01` → 184 registros (2025-12-02 a 2026-06-01), límite inclusivo. |
| Ambas, inicial ≤ final | `start_date`, `end_date` | «{start_date} – {end_date}» | Válido. Una sola fecha repetida selecciona ese día. | `start_date=end_date=2026-06-01` → 4 registros, los de ese día. |
| **Rango invertido** | Ninguno (no se lanza petición) | Se mantiene la del último rango válido | Error en línea: «La fecha inicial no puede ser posterior a la final.» Los resultados anteriores se conservan. | La API **no** valida: `start_date=2026-06-30&end_date=2026-06-01` responde HTTP 200 con `[]`. Sin esta validación, un rango invertido se leería como «sin datos». |
| Fecha fuera de `[min_date, max_date]` | Ninguno | Se mantiene la del último rango válido | Error en línea indicando el campo y el rango disponible. Solo se comprueba si `facets` cargó. | La API acepta cualquier fecha: `?start_date=2030-01-01` → `[]` con 200. |
| Fecha mal formada | Ninguno | — | El `<input type="date">` ya produce `YYYY-MM-DD` o cadena vacía. Si un valor no pasa el formato, se trata como vacío. | `2026-13-01` y `01/06/2026` dan HTTP 422. |

### Estados

| Estado | Comportamiento 🧩 |
|---|---|
| Carga de `/facets` | Los campos siguen activos (los endpoints no dependen de `/facets`). El rango disponible muestra un marcador «Cargando rango disponible…» y no hay validación de límites. |
| Error de `/facets` | Los campos siguen activos. El rango disponible muestra «No se pudo cargar el rango disponible» y se omite la validación de límites. Las etiquetas de rango abierto («Desde … hasta …») muestran solo la fecha conocida. |
| Sin datos | No aplica al filtro: `/facets` siempre devuelve `min_date` y `max_date` mientras haya movimientos (✅ `build_metrics_facets` usa `ordered[0]` y `ordered[-1]`, sin protección para lista vacía). |

### Qué es `/facets` y qué no

- ✅ **API** `GET /api/metrics/facets` no recibe parámetros y se calcula sobre **todos** los movimientos (`routes.py`, `get_metrics_facets`). Es el **catálogo global**: no cambia con el rango ni con el grupo.
- 🧩 Se usa solo para acotar y describir el rango. Los datos de métricas, alertas y comparativa salen de consultas filtradas.

### Cómo afecta el filtro a métricas y alertas

| Consumidor | Cómo recibe el rango | Efecto |
|---|---|---|
| KPIs y gráficos mensuales actuales | `GET /api/metrics` con `start_date` y `end_date` (✅ admitidos). Hoy se llama sin parámetros ([App.tsx](../src/App.tsx)). `FinancialMovement` se define en [financial-types.ts](../src/lib/financial-types.ts), no en `specs/`. | Los KPIs y las series se recalculan solo con los movimientos del rango. |
| Alertas (apartado 2) | `SummaryParams` con el rango | Cambia el conjunto de meses. Con la media de tres períodos, **los tres primeros meses del rango no se evalúan** aunque existan datos anteriores fuera del rango. ✅ Con `?start_date=2026-06-01` `/summary` devuelve solo `2026-06` … `2026-11` (6 meses). |
| Comparativa (apartado 3) | `SummaryParams` y `TopCategoriesParams` con el rango | Los dos grupos usan **el mismo** rango, así que son comparables. |
| Encabezado | Rango efectivo (tabla de arriba) | 🧩 **Comportamiento futuro, no implementado.** Sustituirá al literal `2024 - Full Year` (`App.tsx`) y al valor por defecto `2024 — Full Year` de `DashboardHeader`. Hasta entonces el encabezado muestra un texto que contradice los datos. |

⚠️ **Meses parciales** ✅ **API**: con `?start_date=2026-06-15`, `/summary` devuelve `2026-06` con `outcome` 34 015,14, frente a 80 212,01 del mes completo. Un mes recortado por el rango puede producir alertas falsas o ocultar otras. 🧩 **Decisión:** los meses parciales **se incluyen** en alertas y se avisan; no se excluyen. Para detectarlos se usa el **rango efectivo**: inicio = `start_date` o, si está abierto, `min_date`; fin = `end_date` o, si está abierto, `max_date` (ambos de `/facets`). Un mes es parcial si el primer mes del rango no empieza el día 1 o el último no termina el último día de su mes. `DateRangeFilterBar` muestra «El primer o último mes del rango puede estar incompleto». Sin filtro, el rango por defecto ya tiene parciales (2025-12 empieza el día 2; 2026-11 termina el día 27), así que el aviso aparece sin filtrar. Si `/facets` no cargó, solo se usan las fechas explícitas.

---

## 2. Alertas de anomalías

### Decisión de diseño: cuál es la media que se muestra

| | Media acumulada de `/api/metrics/alerts` | Media de los tres períodos anteriores |
|---|---|---|
| Estado | ✅ **API** (comportamiento actual) | 🧩 **UI** (requisito de la consigna, propuesta de cálculo) |
| Definición | Media de **todos** los `outcome` previos del conjunto filtrado (`detect_outcome_alerts`, `routes.py`) | Media de los **tres** `outcome` previos dentro del rango seleccionado |
| Primer período evaluado | El segundo | El cuarto |
| Umbral | Se envía a la API (`AlertsParams.threshold`) | Se aplica en el cliente; no se envía |
| Tipo | `AlertsResponse` / `AlertEntry` | `RollingAlert` (campo `rolling_baseline_average`, nombre distinto a propósito) |

**Decisión 🧩 (opción A):** calcular las alertas en el cliente a partir de `/summary`, con el rango seleccionado y sin `business_type` (ambos grupos juntos). `/alerts` **devuelve una media acumulada**: promedia todos los `outcome` previos del conjunto filtrado, no los tres anteriores. Por eso no se usa en la UI, y sus resultados difieren de la regla de tres períodos (ver verificación más abajo). `AlertsResponse`, `AlertEntry` y `AlertsParams` quedan como referencia del contrato; la interfaz **no los renderiza**.

**Opción B (descartada):** usar `/alerts` tal cual. No cumple la consigna de tres períodos. Cambiar el backend queda fuera de esta fase.

### Componentes

| Componente | Props | Responsabilidad |
|---|---|---|
| `AlertsSection` | `range: DateRangeFilter`<br>`facets: FacetsResponse \| null` | Contenedor. Guarda el umbral (inicial `0.3`), pide `/summary` con `SummaryParams = { group_by: "month", ...range }` (sin `business_type`: ambos grupos juntos), calcula las alertas y compone el resto. `facets` sirve para obtener el rango efectivo (apartado 1). |
| `AlertThresholdInput` | `value: number`<br>`onChange: (value: number) => void`<br>`disabled?: boolean` | Input numérico del umbral como ratio. |
| `AlertsPanel` | `summary: SummaryResponse \| null`<br>`threshold: number`<br>`loading: boolean`<br>`error: string \| null`<br>`onRetry?: () => void` | Llama a `computeRollingAlerts` y muestra el estado que corresponda. |
| `AlertsTable` | `alerts: RollingAlert[]` | Tabla de alertas. |

`computeRollingAlerts(summary: SummaryResponse, threshold: number, bounds: { start?: IsoDate; end?: IsoDate }): RollingAlertsResult` es una función pura, sin acceso a red. `bounds` son las fechas efectivas del rango y solo sirven para detectar meses parciales; si un extremo está ausente, ese mes no se marca.

### Umbral

- 🧩 Ratio de **0.01 a 1.0**, valor inicial **0.3**, enviado/usado como ratio sin conversión (`0.3` = 30 %). Es la regla `AlertThresholdUiRule` de [param-types.ts](./param-types.ts).
- 🧩 **Paso del input: `0.01`** (decidido; ver apartado 4).
- 🧩 Valor vacío, no numérico o fuera de `[0.01, 1.0]`: error en línea («Introduce un ratio entre 0,01 y 1,0»), no se recalcula y se conserva el último valor válido.
- ✅ **API** distinta de la regla de UI: `/alerts` acepta `threshold` ≥ 0 sin máximo (`minimum: 0`); `-0.1`, `abc` y `nan` dan 422, `5`, `100` e `inf` devuelven `[]`. La UI es más estricta que la API; la regla de UI no es una validación del backend.
- 🧩 El texto de ayuda explica la unidad: «0,30 = 30 % por encima de la media de los 3 meses anteriores».

### Cálculo propuesto 🧩

1. Pedir `GET /api/metrics/summary?group_by=month` con el rango, sin `business_type`. ✅ La respuesta viene ordenada por `period` ascendente y solo incluye meses con movimientos.
2. Con las filas `rows`, para cada índice `i ≥ 3`:
   - `baseline = media(rows[i-3].outcome, rows[i-2].outcome, rows[i-1].outcome)`
   - si `baseline > 0`: `increase_ratio = (rows[i].outcome - baseline) / baseline`; hay alerta si `increase_ratio > threshold` (comparación estricta, como la API).
   - si la media es cero (`baseline ≤ 0`, la misma guarda que `detect_outcome_alerts`): el período no se evalúa.
   - si hay menos de tres filas previas (`i < 3`): el período no se evalúa.
3. Redondear solo para mostrar: media a 2 decimales y ratio a 4 (como la API). La comparación usa valores sin redondear.
4. Cambiar el umbral **no** repite la petición; solo se vuelve a calcular. Cambiar el rango sí.

«Tres períodos anteriores» son las tres filas previas devueltas, no tres meses naturales. Si un mes no tiene movimientos, `/summary` lo omite y la media usa los tres meses previos *con datos*. ✅ Con los datos de 2026-12-07 no ocurre: cada mes del rango completo tiene filas.

### Menos de tres períodos previos

| Filas de `/summary` | `status` | Qué ocurre 🧩 |
|---|---|---|
| 0 a 3 filas | `insufficient-data` | No se evalúa nada y no se rellena la media con menos de tres meses previos. |
| ≥ 4 filas, ningún período con media previa > 0 | `insufficient-data` | Caso límite de diseño (ver abajo). |
| ≥ 4 filas, al menos un período evaluado, ninguno supera el umbral | `no-alerts` | Mensaje explícito (abajo). |
| Al menos un período evaluado, con alertas | `alerts` | Tabla y resumen. |

Los tres primeros meses del rango se usan solo como historia. Nunca aparecen como alerta.

**Media cero (caso límite de diseño).** Si la media de los tres períodos anteriores es `0` (o negativa), ese período no se evalúa: no se puede calcular un aumento relativo sobre cero. Si ningún período del rango es evaluable, el resultado es `insufficient-data`, igual que con pocas filas, y se muestra el mismo mensaje. No se distingue en la interfaz entre «pocos datos» y «media cero», para no exponer un detalle técnico. Con los datos del 7 de diciembre de 2026 no se ha observado ningún caso así (los importes de gasto son positivos); queda como caso de prueba unitario, no como comportamiento verificado con datos reales.

### Qué muestra y estados

| Estado | Comportamiento 🧩 |
|---|---|
| Carga | Esqueleto de la tabla. El input de umbral sigue activo. |
| Error | «No se pudieron cargar los totales mensuales para las alertas.» con botón «Reintentar». No se muestran alertas de una respuesta anterior. |
| **`insufficient-data`** | «No hay datos suficientes para evaluar alertas» |
| **`no-alerts`** | «No se detectaron alertas para este rango y umbral» |
| `alerts` | Resumen «{n} alertas en {evaluated_periods} meses evaluados» y `AlertsTable` con las columnas Mes, Gasto del mes, Media de los 3 meses anteriores y Aumento (`increase_ratio × 100` con `formatPercent`). Orden cronológico. |
| Meses parciales (en cualquier estado con datos) | Aviso encima de la tabla o del mensaje: «Hay meses incompletos en el rango seleccionado: {periodos}. Sus importes pueden no ser comparables con los meses completos.» Los meses siguen en el cálculo. |

### Verificación del cálculo con datos reales ✅

Evidencia fechada del **7 de diciembre de 2026** (rango completo, `group_by=month`). No es un valor fijo: el backend genera las fechas desde `date.today()`. Ambas lógicas coinciden en 2026-03 (tiene exactamente tres meses previos) y difieren después:

| Mes | `outcome` | Media 3 meses | Ratio 3 meses | Media acumulada (`/alerts`) | Ratio `/alerts` |
|---|---|---|---|---|---|
| 2026-03 | 88 076,90 | 59 977,58 | 0,4685 | 59 977,58 | 0,4685 |
| 2026-06 | 80 212,01 | 60 192,76 | 0,3326 | 60 085,17 | 0,3350 |
| 2026-08 | 82 189,37 | 60 515,75 | 0,3581 | 62 652,82 | 0,3118 |
| 2026-09 | 76 372,13 | 74 300,30 | 0,0279 | 64 823,55 | 0,1782 |

- Con umbral `0.3` ambos marcan 2026-03, 2026-06 y 2026-08 (con ratios distintos).
- Con umbral `0.1`, `/alerts` añade **2026-09** (0,1782) y la media de tres meses **no** (0,0279). Con `0.33`, `/alerts` marca 2026-03 y 2026-06 pero no 2026-08 (0,3118), y la media de tres meses marca los tres. Mismo dato, resultado distinto: por eso la UI no debe presentar `/alerts` como si aplicara la regla de tres períodos.
- Casos de prueba sugeridos: los de la tabla, y el rango `start_date=2026-06-01`, que deja seis meses y solo permite evaluar 2026-09, 2026-10 y 2026-11. Las cifras dependen de `date.today()` y se obtuvieron el 2026-12-07; el backend no respondía en la última comprobación de esta fase, así que hay que repetirlas antes de usarlas como fixtures.

---

## 3. Comparativa B2B vs B2C

### Qué consulta cada panel ✅

Para cada `business_type` en `["B2B", "B2C"]`, con el mismo `range`:

| Petición | Parámetros (tipo) | Respuesta | Uso |
|---|---|---|---|
| `GET /api/metrics/summary` | `SummaryParams`: `{ group_by: "month", business_type, ...range }` | `SummaryResponse` | Totales de ingresos, gastos y neto del grupo (suma de las filas). |
| `GET /api/metrics/categories/top` | `TopCategoriesParams`: `{ operation_type: "income", limit: 5, business_type, ...range }` | `TopCategoriesResponse` | Filas de la tabla de ingresos por categoría. |

- ✅ **API** `/api/metrics` **no** admite `business_type` (se ignora y devuelve 360). Por eso se usan `/summary` y `/categories/top`, que sí lo admiten.
- ✅ **API** no hay porcentajes por grupo en ninguna respuesta. El porcentaje se calcula en el cliente.
- Los endpoints `/comparison`, `/b2b` y `/b2c` existen, pero no se usan: `/comparison` compara el neto contra el período anterior, no un grupo contra otro.
- ✅ **`/facets` es el catálogo global** (no depende del rango ni del grupo). Los resultados de cada panel vienen siempre de consultas filtradas. 🧩 Los paneles son fijos (`B2B` y `B2C`) y **no** se construyen desde `FacetsResponse.business_types` ni `categories`. Un grupo sin movimientos en el rango sigue teniendo su panel, con estado vacío.

### Componentes

| Componente | Props | Responsabilidad |
|---|---|---|
| `BusinessComparison` | `range: DateRangeFilter` | Contenedor. Lanza las cuatro peticiones, calcula `SegmentTotals` y compone los paneles y el gráfico. |
| `BusinessSegmentPanel` | `businessType: BusinessType`<br>`totals: SummaryResponse \| null`<br>`incomeCategories: TopCategoriesResponse \| null`<br>`loading: boolean`<br>`error: string \| null`<br>`onRetry?: () => void` | Un panel por grupo: encabezado, tres totales (ingresos, gastos, neto) y la tabla de categorías de ingresos. |
| `IncomeCategoryTable` | `entries: CategoryEntry[]`<br>`totalIncome: number` | Tabla de hasta cinco filas: categoría, ingresos y porcentaje del grupo. |
| `BusinessTotalsChart` | `segments: SegmentTotals[]`<br>`loading: boolean`<br>`error: string \| null` | Gráfico de barras agrupadas: eje X con B2B y B2C, series de ingresos y gastos. Mismo patrón (`ResponsiveContainer`) que los gráficos actuales. |

Los dos paneles van uno junto al otro. El gráfico, bajo ambos, reutiliza los datos de `/summary`: no hace peticiones propias.

### Tabla de ingresos por categoría

- 🧩 Máximo **5 filas**, en el orden que devuelve la API (✅ mayor a menor `total_amount`).
- 🧩 Las filas salen **solo** de `TopCategoriesResponse`. No se rellenan con las categorías de `/facets` con cero.
- Columnas: Categoría, Ingresos (`formatCurrency`) y «% de los ingresos del grupo» (`formatPercent`).
- ✅ **API** hoy solo `sales` y `others` tienen ingresos, así que cada tabla muestra como mucho dos filas. «Hasta cinco» es un tope, no una expectativa de cinco filas. `suppliers`, `operational` y `administrative` solo existen como gasto.

### Cálculo del porcentaje 🧩

```text
totalIncome(grupo, rango) = Σ SummaryEntry.income   (de /summary con ese business_type y rango)
porcentaje(categoría)     = CategoryEntry.total_amount / totalIncome × 100
```

- El denominador es el total de ingresos **del mismo grupo y del mismo rango**, no el de ambos grupos ni el total global.
- ✅ **API** Con `limit=5` (hay 5 categorías posibles) la suma de `total_amount` coincide con `Σ income` de `/summary`: diferencia 0,00 en B2B y B2C, con el rango completo, con `2026-03-01..2026-05-31` y con `start_date=2026-06-15`. Por eso los porcentajes de la tabla suman 100 % (puede haber ±0,1 por el redondeo a un decimal).
- Se divide entre `Σ income` de `/summary`, **no** entre la suma de las filas de la tabla. Así, si algún día `limit` fuera menor que el número de categorías, el porcentaje seguiría siendo correcto.
- Ejemplo ✅ (rango completo): B2B ingresos 615 540,72 → `sales` 557 903,97 (90,6 %), `others` 57 636,75 (9,4 %). B2C ingresos 642 606,15 → `sales` 574 193,41 (89,4 %), `others` 68 412,74 (10,6 %).

### Qué muestra cada panel y el gráfico

| Situación | Evidencia ✅ | Panel 🧩 |
|---|---|---|
| Con ingresos | `summary` con filas y `top` con categorías | Totales y tabla con porcentajes. |
| **Sin categorías y sin movimientos** | B2B con `start_date=2030-01-01`: `summary` = `[]` y `top` = `[]` | Mensaje «Sin movimientos de B2B en el rango seleccionado.» Los totales muestran «—» (no `$0`, para no confundir «sin datos» con «cero»). Sin tabla. |
| **Total de ingresos cero con movimientos (sin categorías)** | B2B del 2025-12-03 al 2025-12-03: `summary` = `[{"period":"2025-12","income":0.0,"outcome":8996.56,"net":-8996.56}]` y `top` = `[]` | Los totales sí se muestran (ingresos `$0`, gastos 8 996,56, neto −8 996,56). En lugar de la tabla: «Sin ingresos de B2B en el rango seleccionado.» Nunca se divide entre cero: los porcentajes no se calculan. |
| `totalIncome ≤ 0` pero con categorías (inconsistencia) | No observada | Porcentaje «—», nunca `NaN` ni `Infinity`. |
| Carga | — | Esqueleto del panel. |
| Error en un grupo | — | Mensaje de error y «Reintentar» solo en ese panel. El otro panel no se ve afectado. |

Gráfico de totales por grupo:

| Situación | Comportamiento 🧩 |
|---|---|
| Carga | Esqueleto hasta que ambos grupos terminan (con datos o con error). |
| Ambos grupos con datos | Cuatro barras: ingresos y gastos de B2B y de B2C. |
| Un grupo sin movimientos | Sus barras valen 0 y la etiqueta del eje dice «B2C (sin movimientos)». |
| Ambos sin movimientos | Mensaje «Sin datos para comparar en el rango seleccionado.» en lugar del gráfico. |
| Un grupo con error | Se dibuja solo el otro grupo y el que falló se marca como «No disponible» (no se pinta como 0). |
| Ambos con error | Mensaje de error y «Reintentar». |

---

## 4. Decisiones cerradas

Ninguna decisión queda abierta en esta versión. Si el backend cambia la media de `/alerts`, hay que reabrir la decisión 1.

| # | Pregunta | Decisión | Dónde se aplica |
|---|---|---|---|
| 1 | ¿Cómo se calcula la media de tres períodos? | En el cliente, a partir de `/summary` dentro del rango seleccionado. `/alerts` no se usa en la UI porque devuelve una media acumulada. El backend no cambia en esta fase. | Apartado 2 |
| 2 | ¿Qué pasa con un período sin tres previos o con media cero? | Se omite la evaluación de ese período. Si ningún período del rango es evaluable, estado `insufficient-data` con el mensaje «No hay datos suficientes para evaluar alertas». Si hay al menos uno evaluado y ninguno supera el umbral, `no-alerts` con «No se detectaron alertas para este rango y umbral». La media cero es un caso límite de diseño. | Apartado 2 |
| 3 | ¿Se excluyen los meses parciales? | No. Se incluyen en el cálculo y se avisan. | Apartados 1 y 2 |
| 4 | ¿Alertas por grupo? | No. Se evalúan B2B y B2C juntos (sin `business_type`). No hay selector, así que `AlertsSection` no recibe `businessType`. | Apartado 2 |
| 5 | ¿En qué idioma son los mensajes? | Español, en todos los mensajes de esta funcionalidad. | Apartado 0 |
| 6 | ¿Qué pasa si el rango queda fuera de `facets`? | Se bloquea, con error en línea. | Apartado 1 |
| 7 | ¿Qué paso tiene el input de umbral? | `0.01`, dentro de `[0.01, 1.0]`. | Apartado 2 |

## 5. Evidencia

Comandos ejecutados contra `http://localhost:8000` el 2026-12-07. Todos son GET.

| Afirmación | Comando o referencia |
|---|---|
| Fecha vacía → 422 | `curl "…/api/metrics?start_date="` |
| Solo inicial, solo final, igual, invertido, fuera de rango | `curl "…/api/metrics?start_date=2026-06-01"`, `?end_date=2026-06-01`, `?start_date=D&end_date=D`, `?start_date=2026-06-30&end_date=2026-06-01`, `?start_date=2030-01-01`; filtro en `filter_movements_by_date`, `routes.py` |
| `/facets` global | `get_metrics_facets()` sin parámetros, `routes.py`; `curl …/api/metrics/facets` |
| `/summary` omite meses sin datos y viene ordenado | `summarize_movements` (`defaultdict` + `sorted`), `routes.py` |
| Meses del rango `2026-06-01` | `curl "…/api/metrics/summary?start_date=2026-06-01"` |
| Mes parcial | `curl "…/api/metrics/summary?start_date=2026-06-15"` frente al mes completo |
| Suma de `top` = `Σ income` de `/summary` | `curl "…/api/metrics/categories/top?operation_type=income&limit=5&business_type=B2B"` y `…/summary?business_type=B2B`, con tres rangos y los dos grupos |
| Grupo sin movimientos | `…/summary?business_type=B2B&start_date=2030-01-01` y `…/categories/top?operation_type=income&business_type=B2B&start_date=2030-01-01` |
| Grupo con gasto y sin ingreso | `…/summary` y `…/categories/top` con `business_type=B2B&start_date=2025-12-03&end_date=2025-12-03` |
| Media de `/alerts` acumulada y comparación con tres meses | `detect_outcome_alerts`, `routes.py`; `curl "…/api/metrics/alerts?threshold=0.3"`; media de tres meses calculada sobre `/summary?group_by=month` |
| Límites del umbral en la API | `curl "…/api/metrics/alerts?threshold=-0.1"` (422), `nan` (422), `5` y `inf` (200, `[]`) |
| `/api/metrics` ignora `business_type` | `curl "…/api/metrics?business_type=B2B"` → 360 registros |
| Zona horaria | `TZ=America/Mexico_City node -e "console.log(new Date('2026-03-01').getMonth()+1)"` → 2 |

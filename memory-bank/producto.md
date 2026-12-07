# Producto

Fuentes: [verification.md](../verification.md), [hallazgos-fase-2.md](../hallazgos-fase-2.md), [validacion-fase-3.md](../validacion-fase-3.md) y el código citado. Estado y pendientes en [estado-actual.md](./estado-actual.md); tecnologías y arranque en [stack.md](./stack.md).

## Qué hace

Dashboard ejecutivo de métricas financieras («Financial Overview», [dashboard-header.tsx](../frontend/src/components/dashboard/dashboard-header.tsx) línea 15). Es una aplicación web de una sola pantalla: React en el navegador y una API FastAPI que **genera datos simulados**. No hay base de datos ni persistencia (no hay driver ni ORM en [requirements.txt](../backend/requirements.txt) ni servicio de BD en [docker-compose.yml](../docker-compose.yml)).

## Qué muestra

Todo se calcula en el navegador sobre la lista completa de movimientos ([App.tsx](../frontend/src/App.tsx) líneas 15-21 y 29-43; [financial-utils.ts](../frontend/src/lib/financial-utils.ts) líneas 21-67).

| Elemento | Qué representa | Archivo |
|----------|----------------|---------|
| 4 tarjetas KPI: *Total Income*, *Total Outcome*, *Profit*, *Profit Margin* | Suma de ingresos, suma de egresos, ingresos − egresos y margen = ganancia / ingresos × 100 (0 si no hay ingresos) | [kpi-row.tsx](../frontend/src/components/dashboard/kpi-row.tsx) |
| Gráfico de líneas *Income vs. Outcome* | Ingresos y egresos por mes | [income-outcome-chart.tsx](../frontend/src/components/dashboard/income-outcome-chart.tsx) |
| Gráfico de líneas *Profit Margin %* | Margen por mes | [profit-percent-chart.tsx](../frontend/src/components/dashboard/profit-percent-chart.tsx) |
| Rótulo de período del encabezado | Hoy es un literal fijo, `2024 - Full Year` (ver [estado-actual.md](./estado-actual.md)) | [App.tsx](../frontend/src/App.tsx) línea 49 |

Los importes se muestran en USD, formato `en-US`, sin decimales ([financial-utils.ts](../frontend/src/lib/financial-utils.ts) líneas 69-76). La API no envía moneda (`amount: float`, [routes.py](../backend/app/routes.py) línea 24).

## Datos simulados

Generados por `generate_mock_movements` ([routes.py](../backend/app/routes.py) líneas 94-104), en cada petición y con `seed=42`:

- 360 movimientos: 12 meses × 30 (líneas 99-101).
- Campos de `FinancialMovement` (líneas 22-27): `create_date`, `amount`, `operation_type` (`income` | `outcome`), `category` y `business_type` (`B2B` | `B2C`, 55 % B2B, línea 76).
- Categorías: `suppliers`, `sales`, `operational`, `administrative`, `others`. Los ingresos usan `sales` (90 %) u `others`; los egresos, una de las cuatro categorías sin `sales` (`OUTCOME_CATEGORIES`, línea 17; líneas 78-83).
- Importes: ingresos entre 800 y 12 000; egresos entre 500 y 9 000 (líneas 80 y 83).
- Fechas: día 1-28 (línea 74). Los meses anteriores al actual usan el año en curso y el resto el año anterior (`_year_for_month`, líneas 65-68), con `date.today()` (línea 97). La fecha actual solo interviene a través del mes y el año de hoy, así que, con la misma semilla, la ventana de 12 meses **cambia al pasar de mes** y es la misma durante todo un mes natural. Los números solo son reproducibles dentro de un mismo mes.

## Frontend y API

```
Navegador ──► frontend (Vite :5173) ──proxy /api──► backend (FastAPI :8000)
```

- El navegador llama a rutas relativas (`/api/metrics`). Vite las reenvía a `http://backend:8000` ([vite.config.ts](../frontend/vite.config.ts) líneas 11-16), un nombre que solo resuelve dentro de la red de Compose.
- `VITE_API_BASE_URL` permite apuntar a otro backend ([App.tsx](../frontend/src/App.tsx) línea 13; por defecto, cadena vacía = usar el proxy).
- **El frontend solo consume `GET /api/metrics`.** Los demás endpoints existen pero ningún componente los usa (H-06 de [hallazgos-fase-2.md](../hallazgos-fase-2.md)).
- Si la petición falla, se muestra un mensaje fijo en español ([App.tsx](../frontend/src/App.tsx) líneas 35-39 y 51-55).

Endpoints ([routes.py](../backend/app/routes.py)):

| Ruta | Línea | Consumido por el dashboard |
|------|-------|----------------------------|
| `GET /health` | 243 | No (solo comprobación manual) |
| `GET /api/metrics` (filtros `start_date`, `end_date`, `category`, `operation_type`; sin `limit`) | 248 | **Sí** |
| `GET /api/metrics/facets` (opciones de filtro, `min_date`, `max_date`) | 262 | No |
| `GET /api/metrics/summary` | 268 | No |
| `GET /api/metrics/categories/top` | 287 | No |
| `GET /api/metrics/comparison` | 305 | No |
| `GET /api/metrics/alerts` | 342 | No |
| `GET /api/metrics/b2b` y `/b2c` | 362 y 378 | No |

`/api/metrics/facets` es la fuente fiable del período real de los datos; ver [../.agents/rules/periodo-del-dashboard.md](../.agents/rules/periodo-del-dashboard.md).

## Código sin uso

[mock-data.ts](../frontend/src/lib/mock-data.ts) exporta `mockMovements` con fechas de 2024 y ningún archivo de `frontend/src` lo importa (H-08).

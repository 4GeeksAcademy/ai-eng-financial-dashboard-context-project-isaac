# Regla: período del dashboard

## Alcance

Aplica al cambiar o documentar cualquier rótulo del período del dashboard: encabezado (`DashboardHeader`), textos de año o rango, capturas, informes y documentación (README, `verification.md`) que cite el período mostrado.

También aplica a cambios en cómo se generan las fechas del backend (`_year_for_month`, `generate_mock_movements`), porque modifican el período real.

## Regla

1. Ningún texto de período, año o rango se escribe a mano en el frontend. Se deriva de `min_date`/`max_date` de `GET /api/metrics/facets` o de los movimientos recibidos.
2. Antes de cambiar o documentar un rótulo de período, compara el encabezado visible en el navegador con `min_date` y `max_date` devueltos por `GET /api/metrics/facets`.
3. Si las fechas difieren, registra la discrepancia (texto visible, `min_date`, `max_date` y fecha de ejecución) en `verification.md`. No des por correcto el rótulo ni lo cites como período de los datos.
4. Si cambias la generación de fechas, revisa también el encabezado y las pruebas con fechas fijas.

## Evidencia del hallazgo (H-01 de `hallazgos-fase-2.md`, 2026-12-07)

- En Codespaces, el dashboard en `http://localhost:5173` mostró `2024 - Full Year`.
- En el mismo entorno, `GET /api/metrics/facets` devolvió `min_date=2025-12-02` y `max_date=2026-11-27`.
- El rótulo es un literal: `frontend/src/App.tsx` línea 49 y valor por defecto en `frontend/src/components/dashboard/dashboard-header.tsx` línea 7.
- Las fechas las calcula el backend desde `date.today()` (`backend/app/routes.py`, `_year_for_month` líneas 65-68 y línea 97). El rango se desplaza cada día, pero el texto no cambia.
- Riesgo: KPIs y gráficos se leen como 2024 cuando corresponden a diciembre de 2025 – noviembre de 2026.

## Cómo verificar

1. Con la aplicación en marcha, obtén el rango real:
   ```bash
   curl http://localhost:8000/api/metrics/facets
   ```
   Anota `min_date` y `max_date`.
2. Abre `http://localhost:5173` y anota el texto exacto del encabezado.
3. Compara ambos. Deben describir el mismo período.
4. Registra en `verification.md` el texto visible, `min_date`, `max_date` y la fecha de ejecución. Si no coinciden, registra la discrepancia como tal.

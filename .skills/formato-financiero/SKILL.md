---
name: formato-financiero
description: Audita el formato visible y accesible de montos, porcentajes y fechas. Úsala al revisar cambios en los indicadores, gráficos, encabezado o formateadores del dashboard financiero.
---

# Formato financiero del dashboard

## Objetivo

Mantener consistentes los valores financieros y los períodos que se presentan en React y Recharts. Las convenciones recogen el formato actual del dashboard en `en-US`.

## Entradas

- `frontend/src/components/dashboard/` y `frontend/src/App.tsx` para indicadores, gráficos y encabezado.
- [financial-utils.ts](../../frontend/src/lib/financial-utils.ts) para los formateadores y la clave mensual.
- [Regla del período](../../.agents/rules/periodo-del-dashboard.md) para comprobar el rango del encabezado.

## Salidas y ejemplos

Para una revisión, entrega una tabla con regla, archivo y línea, valor o implementación actual y valor o comportamiento esperado. Identifica las comprobaciones que requieran una aplicación o API disponibles. Señala también dos valores conformes cuando haya evidencia y distingue las comprobaciones en código de las observaciones en ejecución. Durante una auditoría, conserva los archivos tal como están.

## Criterios de aceptación

1. **Importes completos.** Los KPI, tooltips y textos accesibles muestran USD en `en-US`, con separador de miles y cero decimales. Ejemplos de `formatCurrency`: `$1,234`, `-$1,234` y `$0`.
2. **Porcentajes completos.** Los KPI, tooltips y textos accesibles muestran exactamente un decimal y el signo `%` sin espacio. Ejemplos: `39.4%`, `-29.9%` y `0.0%`. Usa `formatPercent` como referencia.
3. **Marcas de los ejes.** El eje de montos admite abreviaturas en miles como `$120k` y el eje de porcentajes admite enteros como `45%`. En tooltips y textos accesibles se aplica la precisión de los criterios 1 y 2.
4. **Etiquetas mensuales.** Los ejes, tooltips y rangos mensuales accesibles muestran mes abreviado y año en `en-US`, como `Dec 2025`. La etiqueta usa el mes de la fecha calendario de origen, incluso cuando esta es `YYYY-MM-DD` y se consulta desde otra zona horaria.
5. **Período del encabezado.** El texto del encabezado coincide con el rango real de datos. Comprueba que derive del rango de `/api/metrics/facets` o de los movimientos recibidos. Un año fijo en el componente incumple este criterio.

## Cómo verificar

1. Sigue el dato hasta su presentación en la tarjeta, el tooltip, el eje o el texto accesible. Aplica el criterio correspondiente a esa superficie.
2. Si la app está disponible, comprueba un importe y un porcentaje visibles y, para los meses, compara una etiqueta con su tooltip. Registra los valores observados.
3. Para el encabezado, aplica la regla del período y registra si la comprobación corresponde al código o a una consulta real de la API.

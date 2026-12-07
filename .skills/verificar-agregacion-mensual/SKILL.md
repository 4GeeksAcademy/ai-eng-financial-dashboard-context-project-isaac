---
name: verificar-agregacion-mensual
description: Verifica el contrato de create_date y la agrupacion mensual cronologica de computeMonthlyData y computeAll en UTC y America/Los_Angeles.
---

# Verificar agregacion mensual

## Cuando usarla

Usar al cambiar el contrato de fechas del backend, las transformaciones
financieras o el orden de los puntos mensuales del dashboard. Tambien sirve
para investigar movimientos que aparecen en el mes anterior, especialmente
en el primer dia del mes o en cambios de anio.

## Comprobar el contrato

1. Revisar `FinancialMovement` y `_build_movement` en
   [routes.py](../../backend/app/routes.py). El contrato actual declara
   `create_date: date` y construye valores con `datetime.date`, sin hora.
   Su representacion JSON es `YYYY-MM-DD`.
2. Contrastar el comentario de `create_date` en
   [financial-types.ts](../../frontend/src/lib/financial-types.ts) con el backend.
   El tipo TypeScript `string` por si solo no valida el formato.
3. Si la API esta disponible, consultar `GET /api/metrics` y comprobar que la
   respuesta contiene movimientos y que cada `create_date` es un string que
   cumple `^\d{4}-\d{2}-\d{2}$`. Validar ademas que es una fecha de calendario
   real; una expresion regular no rechaza, por ejemplo, `2025-02-31`.
   No presentar una inspeccion del modelo como una peticion HTTP ejecutada.
4. No interpretar una fecha sin hora como un instante UTC para luego extraer
   el mes local. Para el contrato actual, la clave mensual es `YYYY-MM`,
   extraida directamente del string; ordenar esas claves antes de darles
   formato. Si el contrato cambia para admitir horas u offsets, acordar la
   zona de agrupacion y cubrirla antes de cambiar su comportamiento.

## Verificacion temporal con Vitest

Usar la version instalada, sin actualizar las dependencias del repositorio.
Crear una prueba temporal junto a
   [financial-utils.test.ts](../../frontend/src/lib/financial-utils.test.ts),
con un nombre como `monthly-year-boundary.tmp.test.ts`.

1. Preparar dos movimientos en orden de entrada inverso:
   - Ingreso de 300 con `create_date: "2026-01-01"`.
   - Ingreso de 1000 con `create_date: "2025-12-31"`.
   Usar categorias y tipos de negocio validos.
2. Comprobar el formato de ambas fechas con la expresion anterior.
3. Parametrizar la misma expectativa para `computeMonthlyData(movements)` y
   `computeAll(movements).monthlyData`. Comparar el array completo con:
   ```ts
   [
     { month: "Dec 2025", income: 1000, outcome: 0, profitPercent: 100 },
     { month: "Jan 2026", income: 300, outcome: 0, profitPercent: 100 },
   ]
   ```
   No ordenar el resultado dentro de la prueba ni calcular lo esperado con
   las funciones bajo prueba. La entrada invertida comprueba el orden real.
4. Ejecutar en procesos separados desde la raiz:
   ```bash
   TZ=UTC npm --prefix frontend test -- src/lib/monthly-year-boundary.tmp.test.ts
   TZ=America/Los_Angeles npm --prefix frontend test -- src/lib/monthly-year-boundary.tmp.test.ts
   ```
   Cada comando debe terminar con codigo 0 y pasar ambas variantes. Un fallo
   de instalacion o permisos no es un fallo de agrupacion.

## Si el entorno esta bloqueado

- No usar `sudo`, recrear contenedores ni cambiar permisos sin autorizacion.
- Crear una copia temporal del frontend excluyendo `node_modules`, `dist` y
  `.env*`. No leer ni copiar archivos excluidos por la politica de contenido.
- Si se permite acceder al lockfile, ejecutar `npm ci` en la copia. Si esta
  restringido, excluirlo y restaurar desde el manifiesto con
  `npm install --package-lock=false` solamente en la copia. Fijar ahi la
  version de Vitest previamente comprobada y registrar que no es una
  restauracion exacta del lockfile.
- Crear la prueba temporal en la copia, ejecutar los dos comandos anteriores
  sustituyendo `frontend` por su ruta y conservar la salida.
- No confundir la prueba temporal con la suite completa ni con el build.

## Cierre

Registrar en [progress.md](../../memory-bank/progress.md) la fecha, el contrato
comprobado, las versiones usadas, los comandos exactos y los resultados
observados por zona. Anotar bloqueos o limitaciones sin afirmar comprobaciones
no ejecutadas. Eliminar solo la prueba temporal y la copia creadas para esta
verificacion; no borrar archivos ajenos. Dejar el diff para revision, sin commit.

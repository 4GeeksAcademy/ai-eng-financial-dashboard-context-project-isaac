# Estado actual

> **Actualización de cierre, 2026-12-07.** Los apartados originales de este archivo conservan la línea base. El registro vigente está en [progress.md](progress.md#registro-consolidado-de-skills--2026-12-07).
>
> - H-01 se corrigió en `22556b0`. [La verificación](../verification.md#corrección-del-período-del-encabezado-h-01--2026-12-07) compara el período nuevo con las fechas de la API.
> - Las tres skills comunitarias viven en `.agents/skills/` y las dos internas en `.skills/`. El [inventario](progress.md#inventario-y-estado-del-proyecto) enlaza los archivos.
> - En el Codespace de 4Geeks se volvieron a ejecutar el build de TypeScript y Vite, el lint completo y Vitest 4.1.4. Pasaron el build, el lint y las 11 pruebas del frontend. La suite de backend queda fuera de esta verificación.
> - El contraste de los ejes en tema oscuro pasó de 3,14:1 a 5,17:1 en ambos gráficos. [Medición en Chrome](progress.md#contraste-de-los-ejes-en-tema-oscuro--2026-12-07).

Evidencia a 2026-12-07 (Codespaces). Fuentes: [verification.md](../verification.md) («Resultados de ejecución»), [hallazgos-fase-2.md](../hallazgos-fase-2.md) (IDs H-xx) y [validacion-fase-3.md](../validacion-fase-3.md). Las comprobaciones de Codespaces las comunicó el responsable del informe; no se repitieron al crear este archivo.

## Comprobado en Codespaces

| Comprobación | Resultado |
|--------------|-----------|
| `docker compose ps` | `frontend` y `backend` en `Up` (solo prueba que los procesos están levantados) |
| `GET /health` | HTTP 200 y `{"status":"ok"}` ([validacion-fase-3.md](../validacion-fase-3.md), «Salud de la API») |
| Dashboard en `http://localhost:5173` | Cuatro KPIs con valores |
| Swagger en `http://localhost:8000/docs` | Carga |
| `GET /api/metrics/facets` | `min_date=2025-12-02`, `max_date=2026-11-27` |
| Encabezado del dashboard | `2024 - Full Year` (discrepancia, abajo) |

## Discrepancia: `2024 - Full Year` frente al rango real (H-01)

| Dato | Valor |
|------|-------|
| Texto visible en el encabezado | `2024 - Full Year` |
| `min_date` de `/api/metrics/facets` | `2025-12-02` |
| `max_date` de `/api/metrics/facets` | `2026-11-27` |
| Fecha de ejecución | 2026-12-07 |

- **Causa**: el rótulo es un literal en [App.tsx](../frontend/src/App.tsx) línea 49 y el valor por defecto de [dashboard-header.tsx](../frontend/src/components/dashboard/dashboard-header.tsx) línea 7. Las fechas las calcula el backend a partir de `date.today()` ([routes.py](../backend/app/routes.py) líneas 65-68 y 97).
- **Efecto**: KPIs y gráficos se leen como 2024 y corresponden a diciembre de 2025 – noviembre de 2026. El rango cambia al pasar de mes (`_year_for_month` usa el mes y el año de la fecha actual); el texto no.
- **Estado en la línea base**: el literal seguía en el código y `2024 - Full Year` no representaba el período de los datos.
- **Registro**: [verification.md](../verification.md), filas 44 y 49 y secciones «Discrepancias del producto» y «Conclusiones». Regla: [../.agents/rules/periodo-del-dashboard.md](../.agents/rules/periodo-del-dashboard.md).
- Propuesta en la línea base: derivar el período de `min_date`/`max_date` de `/api/metrics/facets` o de los movimientos, en vez de un texto escrito a mano. La regla del período ya planteaba ese cambio.

## Reglas en vigor

- [../.agents/rules/periodo-del-dashboard.md](../.agents/rules/periodo-del-dashboard.md) y [../.agents/rules/verificar-salud-api.md](../.agents/rules/verificar-salud-api.md), validadas en la fase 3. La regla del período orientó la revisión de [README.es.md](../README.es.md); la de salud llevó a añadir ahí la sección «Cómo comprobar que la aplicación está en marcha».
- En la línea base solo estaban versionados `rules` y `memory-bank` (H-19). El inventario de skills del PR figura en la actualización de cierre.
- [verification.md](../verification.md) (filas 40 y 41) todavía dice que `.agents/` y `memory-bank/` no existen; está desactualizado.

## Pruebas pendientes en la línea base

No hay resultados de ejecución. No se asume que pasen ni que fallen.

| Suite | Contenido | Estado |
|-------|-----------|--------|
| Backend `pytest` | 15 pruebas en [test_routes.py](../backend/tests/test_routes.py) | ❓ Pendiente |
| Frontend `vitest` | 5 pruebas en [financial-utils.test.ts](../frontend/src/lib/financial-utils.test.ts) | ❓ Pendiente |
| `npm run lint` | ESLint | ❓ Pendiente |
| `npx tsc -b` | Tipos | ❓ Pendiente |

Ejecutarlas y registrar los resultados en [verification.md](../verification.md) con fecha es una prioridad pendiente (H-17).

## Sin comprobar en ejecución

- Renderizado de los dos gráficos y estado de error con el backend detenido (H-18).
- Endpoints `/api/metrics` (cantidad de registros), `summary`, `categories/top`, `comparison`, `alerts`, `/b2b` y `/b2c`.
- Desfase de mes por zona horaria en [financial-utils.ts](../frontend/src/lib/financial-utils.ts) línea 42 (H-04): `new Date("YYYY-MM-DD")` se interpreta como UTC y `getMonth()` usa la hora local; solo el comportamiento de JavaScript está comprobado.
- Reproducibilidad bajo peticiones simultáneas (H-05) y cabeceras CORS (H-10).
- Conexión del debugger en 5678.
- `frontend/.env.example`: excluido por política de la organización.

## Problemas abiertos en la línea base

En la línea base seguían sin corregir. Severidad y nivel de evidencia según [hallazgos-fase-2.md](../hallazgos-fase-2.md).

| ID | Problema | Severidad | Evidencia |
|----|----------|-----------|-----------|
| H-01 | Rótulo `2024 - Full Year` frente al rango real | Alta | Ejecución |
| H-09 | `debugpy` en `0.0.0.0:5678` y servidor de desarrollo de Vite en las imágenes ([backend/Dockerfile](../backend/Dockerfile) línea 12, [docker-compose.yml](../docker-compose.yml)) | Alta | Código |
| H-14 | La prueba de `comparison` consulta marzo de 2025, fuera del rango real; solo comprueba claves ([test_routes.py](../backend/tests/test_routes.py) líneas 157-170) | Alta | Código |
| H-17 | Ninguna suite ejecutada | Alta | Ejecución |
| H-02, H-04, H-05, H-06 | API sin período ni moneda; posible desfase de mes; datos regenerados y `random.seed` global por petición; agregación duplicada con endpoints sin consumidor | Media | Código / por verificar |
| H-10, H-11, H-12, H-13 | CORS abierto con credenciales; sin `healthcheck`; dependencias del backend sin versión; proxy solo válido en Docker | Media | Código |
| H-15, H-16 | Aserciones débiles o condicionales; el frontend solo prueba funciones puras | Media | Código |
| H-19, H-20 | Estructura de agentes incompleta; informe con afirmaciones sin respaldo (corregidas en [verification.md](../verification.md)) | Media | Código |
| H-03, H-07, H-08, H-18 | Margen 0 % ambiguo; `routes.py` concentrado; `mock-data.ts` sin uso; error en español sin detalle | Baja | Código |

## Próximas prioridades

Ordenadas por evidencia y riesgo.

1. **Ejecutar y registrar las suites** (`pytest`, `npm run test`, `npm run lint`, `npx tsc -b`). Es la única forma de saber si H-14 reproduce los valores 0 y si el cambio de ventana al pasar de mes rompe alguna prueba.
2. **Propuesta inicial para H-01**: derivar el rótulo de `min_date`/`max_date` y añadir una prueba que falle con el literal. Si se aplica, comparar después el encabezado con `facets` y registrar ambos en [verification.md](../verification.md).
3. **Arreglar H-14 y H-15**: pruebas que calculen el rango desde los datos o fijen `today`, con aserciones sobre valores concretos.
4. **Separar desarrollo y producción (H-09, H-12)**: `debugpy` y `--reload` solo en un perfil de desarrollo; dependencias del backend fijadas y separadas de las de prueba.
5. **Cubrir las comprobaciones pendientes** (zona horaria, errores con el backend detenido, endpoints sin ejecutar) y decidir si el dashboard usará los endpoints del backend (H-06).
6. **Añadir `healthcheck` a Compose** (H-11) y actualizar [../.agents/rules/verificar-salud-api.md](../.agents/rules/verificar-salud-api.md) en el mismo cambio.
7. **Resolver H-19**: decidir si se crea `./.agents/skills` y actualizar las filas 40 y 41 de [verification.md](../verification.md).
8. Baja prioridad: H-03, H-07, H-08, H-18.

# Stack

Las versiones del frontend son los rangos declarados en `package.json`; la versión instalada puede ser mayor y no se comprobó. Las dependencias del backend no tienen versión fija.

## Backend

| Punto | Detalle | Respaldo |
|-------|---------|----------|
| Lenguaje | Python 3.13 (imagen `python:3.13-slim`) | [backend/Dockerfile](../backend/Dockerfile) línea 1 |
| Framework | FastAPI con modelos Pydantic y `Literal` para validar parámetros; CORS abierto (`allow_origins=["*"]`, `allow_credentials=True`) | [backend/app/main.py](../backend/app/main.py) líneas 6-13; [backend/app/routes.py](../backend/app/routes.py) líneas 11-15 |
| Servidor | `uvicorn --reload`, lanzado bajo `debugpy` (escucha en 5678) | [backend/Dockerfile](../backend/Dockerfile) línea 12 |
| Dependencias | `fastapi`, `uvicorn[standard]`, `debugpy`, `pytest`, `pytest-cov`, `httpx`; sin versiones y mezclando ejecución y desarrollo | [backend/requirements.txt](../backend/requirements.txt) |
| Datos | Mock en memoria, sin base de datos | [backend/app/routes.py](../backend/app/routes.py) líneas 94-104 |
| Pruebas | pytest; 15 pruebas con `TestClient`; `conftest.py` añade el directorio `backend` al `sys.path` | [backend/tests/test_routes.py](../backend/tests/test_routes.py); [backend/tests/conftest.py](../backend/tests/conftest.py) |

## Frontend

| Punto | Detalle | Respaldo |
|-------|---------|----------|
| Runtime | Node 24 (imagen `node:24-alpine`) | [frontend/Dockerfile](../frontend/Dockerfile) línea 1 |
| UI | React `^19.2.4`, TypeScript `~6.0.2` | [frontend/package.json](../frontend/package.json) |
| Build y servidor | Vite `^8.0.4`; en Compose se ejecuta `npm run dev` (servidor de desarrollo) en `0.0.0.0:5173` | [frontend/package.json](../frontend/package.json); [frontend/Dockerfile](../frontend/Dockerfile) línea 12; [frontend/vite.config.ts](../frontend/vite.config.ts) |
| Gráficos | Recharts `^3.8.1` (`LineChart`, no `BarChart`) | [income-outcome-chart.tsx](../frontend/src/components/dashboard/income-outcome-chart.tsx) línea 6 |
| Estilos | Tailwind CSS `^4.2.2` con `@tailwindcss/vite`; `class-variance-authority`, `clsx`, `tailwind-merge` | [frontend/package.json](../frontend/package.json); [frontend/vite.config.ts](../frontend/vite.config.ts) líneas 3 y 8 |
| Iconos | `lucide-react` `^1.8.0` | [frontend/package.json](../frontend/package.json) |
| Alias | `@` → `frontend/src` | [frontend/vite.config.ts](../frontend/vite.config.ts) líneas 18-22 |
| Proxy | `/api` → `http://backend:8000` | [frontend/vite.config.ts](../frontend/vite.config.ts) líneas 11-16 |
| Variable de entorno | `VITE_API_BASE_URL` (opcional) | [frontend/src/App.tsx](../frontend/src/App.tsx) línea 13 |
| Pruebas y calidad | Vitest `^4.1.4` (5 pruebas en [financial-utils.test.ts](../frontend/src/lib/financial-utils.test.ts)), ESLint `^9.39.4`, `tsc -b` | [frontend/package.json](../frontend/package.json) (scripts `test`, `lint`, `build`); [frontend/eslint.config.js](../frontend/eslint.config.js); [frontend/tsconfig.json](../frontend/tsconfig.json) |

`frontend/.env.example` no se pudo revisar: lo excluye la política de contenido de la organización.

## Orquestación

[docker-compose.yml](../docker-compose.yml) define dos servicios:

- `frontend`: puerto 5173, volúmenes `./frontend:/app` y `/app/node_modules`, `depends_on: backend` (solo ordena el arranque).
- `backend`: puertos 8000 y 5678 (debugger), volumen `./backend:/app`.
- No hay `healthcheck` en Compose ni en los Dockerfile, y el repositorio no separa configuración de desarrollo y de producción.

## Cómo arrancar

```bash
docker compose up --build
```

Respaldo: [README.es.md](../README.es.md), sección «Cómo ejecutar en local». Primera ejecución: 2-3 minutos según [verification.md](../verification.md).

| Servicio | URL |
|----------|-----|
| Frontend | http://localhost:5173 |
| API | http://localhost:8000 |
| Swagger | http://localhost:8000/docs |
| Debugger | `localhost:5678` (conexión no probada) |

Ejecutar sin Docker no está probado: el proxy de Vite apunta a `http://backend:8000`, así que hay que definir `VITE_API_BASE_URL` o cambiar el `target` ([verification.md](../verification.md), «Opción 2»; H-13).

## Cómo comprobar los servicios

Reglas: [../.agents/rules/verificar-salud-api.md](../.agents/rules/verificar-salud-api.md) y [../.agents/rules/periodo-del-dashboard.md](../.agents/rules/periodo-del-dashboard.md). Son comprobaciones distintas y ninguna sustituye a otra; se registran por separado, con comando, resultado y fecha.

| Qué | Comando | Resultado esperado | Qué prueba |
|-----|---------|--------------------|------------|
| Contenedores | `docker compose ps` | `frontend` y `backend` en `Up` (sin estado `healthy`: no hay `healthcheck`) | Solo que los procesos están levantados |
| API | `curl -i http://localhost:8000/health` | HTTP 200 y `{"status":"ok"}` ([routes.py](../backend/app/routes.py) líneas 243-245; ruta sin prefijo `/api`) | Que FastAPI atiende peticiones; no valida datos ni período |
| Período real | `curl http://localhost:8000/api/metrics/facets` | `min_date` y `max_date` | El rango de los datos; compararlo con el encabezado de http://localhost:5173 |
| Frontend | `curl -s http://localhost:5173 \| grep -q 'id="root"'` | coincide | Que Vite sirve el HTML; el título «Financial Overview» solo aparece tras cargar React ([frontend/index.html](../frontend/index.html) línea 7 dice `<title>frontend</title>`) |
| Swagger | abrir `/docs` | carga | Que se genera el esquema OpenAPI |

Suites (aún sin resultados; ver [estado-actual.md](./estado-actual.md)):

```bash
docker compose exec backend pytest tests/ -v
docker compose exec frontend npm run test
docker compose exec frontend npm run lint
docker compose exec frontend npx tsc -b
```

`npx tsc -b` y no `--noEmit`: [frontend/tsconfig.json](../frontend/tsconfig.json) usa `files: []` con referencias, así que `--noEmit` solo no comprobaría nada.

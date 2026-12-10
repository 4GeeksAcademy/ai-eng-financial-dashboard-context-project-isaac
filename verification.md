# Financial Metrics Dashboard - Verification Report

Fecha de inspección: 2026-12-03

---

## 📋 Instrucciones de Ejecución

### Prerequisitos
- Docker y Docker Compose instalados
- Puerto 5173 disponible (Frontend)
- Puerto 8000 disponible (Backend)
- Puerto 5678 disponible (Backend Debugger - opcional)

### Levantamiento de Servicios

#### Opción 1: Docker Compose (Recomendado)
```bash
cd /workspaces/ai-eng-financial-dashboard-context-project-isaac
docker compose up --build
```

**Tiempo esperado**: 2-3 minutos en primera ejecución.

**Verificación de servicios levantados**:

| Servicio | Puerto | URL | Verificación |
|----------|--------|-----|--------------|
| Frontend | 5173 | `http://localhost:5173` | Debe mostrar dashboard con gráficos |
| Backend API | 8000 | `http://localhost:8000` | Responde JSON |
| API Docs | 8000 | `http://localhost:8000/docs` | Interfaz Swagger de FastAPI |
| Backend Debug | 5678 | `localhost:5678` | Puerto para debugger Python (opcional) |

#### Opción 2: Ejecución Local (Desarrollo)

**Backend**:
```bash
cd backend
pip install -r requirements.txt
python -m debugpy --listen 0.0.0.0:5678 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

**Frontend** (en otra terminal):
```bash
cd frontend
npm install
npm run dev
```

Fuera de Docker, el proxy de Vite apunta a `http://backend:8000` (`frontend/vite.config.ts:13`), un nombre que solo resuelve dentro de la red de Docker Compose. Para ejecutar el frontend de forma local hay que definir `VITE_API_BASE_URL` (`frontend/src/App.tsx:13`) o cambiar el `target` del proxy. No se probó.

### Verificación de Conectividad

**1. Health Check del Backend**:
```bash
curl http://localhost:8000/health
# Respuesta esperada: {"status":"ok"}
```

**2. Obtener métricas financieras**:
```bash
curl "http://localhost:8000/api/metrics?start_date=2026-01-01&end_date=2026-01-31"
# Respuesta esperada: Array JSON con movimientos financieros del rango
```

`GET /api/metrics` no define el parámetro `limit` (`backend/app/routes.py:248-253`), así que se ignoraría y devolvería todos los movimientos. Los filtros disponibles son `start_date`, `end_date`, `category` y `operation_type`.

**3. Verificar API Docs**:
```bash
curl -s http://localhost:8000/docs | grep -q "openapi" && echo "✅ API Docs disponible"
```

**4. Acceder al Frontend**:
```bash
curl -s http://localhost:5173 | grep -q 'id="root"' && echo "✅ Frontend respondiendo"
```

`frontend/index.html:7` define `<title>frontend</title>` y la interfaz se renderiza en el cliente (`index.html:10`), por lo que el HTML servido no contiene la palabra "Financial". El título "Financial Overview" aparece solo tras cargar React (`frontend/src/components/dashboard/dashboard-header.tsx:15`).

---

## 🏗️ Resumen del Proyecto

### Descripción General
**Financial Metrics Dashboard** es una aplicación full-stack para visualizar y analizar métricas financieras (ingresos, gastos, ganancias). Implementa un patrón cliente-servidor con:
- **Frontend**: React 19 + TypeScript con Vite
- **Backend**: FastAPI en Python con datos generados mockeados

### Propósito Empresarial
La aplicación permite:
1. Visualizar KPIs financieros (ingresos totales, egresos, ganancia neta, % ganancia)
2. Analizar datos por período (mes, semana, día)
3. Segmentar por tipo de negocio (B2B, B2C)
4. Categorizar movimientos (ventas, proveedores, operacional, administrativo, otros)
5. Detectar alertas cuando egresos superan promedios históricos

### Arquitectura e Integración de Componentes

```
┌────────────────────────────────────────────────────────────────┐
│                     DOCKER COMPOSE NETWORK                      │
├────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────────┐         ┌──────────────────────┐     │
│  │   FRONTEND SERVICE   │         │   BACKEND SERVICE    │     │
│  │  (Node.js + Vite)    │◄──────► │   (Python + FastAPI) │     │
│  │                      │  :8000  │                      │     │
│  │   Port 5173          │         │   Port 8000          │     │
│  │                      │         │                      │     │
│  │  - React App         │         │  - API REST Routes   │     │
│  │  - Build: Vite       │         │  - Mock Data Gen     │     │
│  │  - Proxy to /api     │         │  - Uvicorn Server    │     │
│  │  - Tailwind CSS      │         │  - Debugger Port     │     │
│  │  - 7 Components      │         │    5678              │     │
│  │  - Type-safe (TS)    │         │  - Type-safe (Pydantic)│   │
│  │                      │         │  - CORS Enabled      │     │
│  └──────────────────────┘         └──────────────────────┘     │
│           ▲                                   ▲                 │
│           │ http://localhost:5173            │                 │
│           │                    http://backend:8000              │
└────────────────────────────────────────────────────────────────┘
     User Browser                    Container Network
```

### Flujo de Datos

1. **Frontend Request** (`frontend/src/App.tsx:15-21`):
   - Usuario accede a `http://localhost:5173`
   - `fetchFinancialData()` hace GET a `/api/metrics`
   - Vite proxy (`frontend/vite.config.ts:11-16`) redirige a `http://backend:8000/api/metrics`

2. **Backend Processing** (`backend/app/routes.py:248-259`):
   - FastAPI recibe solicitud en `GET /api/metrics`
   - Genera 360 movimientos ficticios (12 meses × 30 registros, `routes.py:99-101`) con fechas de los últimos 12 meses respecto a hoy (`routes.py:65-68`)
   - Aplica filtros: fecha, categoría, tipo de operación
   - Retorna array JSON de `FinancialMovement`

3. **Frontend Computation** (`frontend/src/lib/financial-utils.ts`):
   - `computeKPIs()`: Suma ingresos/egresos, calcula ganancia y %
   - `computeMonthlyData()`: Agrupa datos por mes

4. **Rendering** (`frontend/src/components/dashboard/`):
   - `KPIRow`: Muestra 4 tarjetas (income, outcome, profit, profit%)
   - `IncomeOutcomeChart`: Gráfico de líneas (Recharts `LineChart`)
   - `ProfitPercentChart`: Gráfico de líneas

### Archivos Críticos por Componente

#### Backend
| Archivo | Líneas | Función |
|---------|--------|---------|
| `backend/app/main.py` | 14 | FastAPI app + CORS middleware |
| `backend/app/routes.py` | 391 | 9 endpoints (`/health` + 8 de métricas) + lógica de negocio |
| `backend/requirements.txt` | 6 | Dependencias Python (sin versiones fijadas) |
| `backend/Dockerfile` | 12 | Imagen Python 3.13-slim |
| `backend/tests/test_routes.py` | 189 | 15 tests de integración (sin ejecutar) |

**Endpoints principales**:
- `GET /health` → Health check
- `GET /api/metrics` → Movimientos filtrados
- `GET /api/metrics/facets` → Opciones de filtro
- `GET /api/metrics/summary` → Resumen por período
- `GET /api/metrics/categories/top` → Top N categorías
- `GET /api/metrics/comparison` → Comparación período actual vs anterior
- `GET /api/metrics/alerts` → Alertas de egresos anómalos
- `GET /api/metrics/b2b` y `/b2c` → Segmentación por tipo negocio

#### Frontend
| Archivo | Propósito |
|---------|-----------|
| `frontend/src/App.tsx` | Contenedor principal, fetch datos |
| `frontend/src/main.tsx` | Punto de entrada React |
| `frontend/src/components/dashboard/kpi-row.tsx` | 4 KPI cards (Total Income, Total Outcome, Profit, Profit Margin) |
| `frontend/src/components/dashboard/income-outcome-chart.tsx` | Gráfico de líneas |
| `frontend/src/components/dashboard/profit-percent-chart.tsx` | Gráfico líneas |
| `frontend/src/lib/financial-utils.ts` | Lógica de cálculos |
| `frontend/src/lib/financial-types.ts` | Tipos TypeScript |
| `frontend/vite.config.ts` | Config Vite + proxy |
| `frontend/package.json` | Scripts: dev, build, test, lint |

#### Docker
| Archivo | Descripción |
|---------|-------------|
| `docker-compose.yml` | Orquestación (frontend + backend) |
| `frontend/Dockerfile` | Node 24-alpine, npm dev server |
| `backend/Dockerfile` | Python 3.13-slim, debugpy + uvicorn |

### Dependencias Clave

**Backend** (`backend/requirements.txt`):
- `fastapi`: Framework API web
- `uvicorn[standard]`: Servidor ASGI
- `debugpy`: Debugger Python remoto
- `pytest` + `pytest-cov`: Testing

**Frontend** (`frontend/package.json`):
Rangos declarados en `package.json` (la versión instalada puede ser mayor):
- `react ^19.2.4` (línea 19): UI framework
- `vite ^8.0.4` (línea 41, devDependency): Build tool
- `recharts ^3.8.1` (línea 21): Gráficos
- `tailwindcss ^4.2.2` (línea 38, devDependency): Estilos CSS
- `typescript ~6.0.2` (línea 39, devDependency): Type-safety
- `lucide-react ^1.8.0` (línea 18): Iconos
- `vitest ^4.1.4` (línea 42, devDependency): Testing

---

## 🧪 Resultados de ejecución (Codespaces, 2026-12-07)

Comprobaciones hechas en Codespaces y comunicadas por el responsable del informe; no se repitieron al editar este documento.

| Comprobación | Resultado | Estado |
|--------------|-----------|--------|
| `docker compose ps` | `frontend` y `backend` en estado `Up` | ✅ Verificado |
| Dashboard en `http://localhost:5173` | Muestra cuatro indicadores (KPIs) con valores | ✅ Verificado |
| Swagger en `http://localhost:8000/docs` | Carga correctamente | ✅ Verificado |
| `GET /api/metrics/facets` | `min_date=2025-12-02`, `max_date=2026-11-27` | ✅ Verificado |
| Encabezado del dashboard | Muestra `2024 - Full Year`, que no coincide con el rango anterior | ❌ **Discrepancia comprobada** (ver "Discrepancias del producto") |
| Suites de pruebas (backend `pytest`, frontend `vitest`, lint, `tsc`) | No ejecutadas | ❓ **Pendiente** |

**Pendiente de comprobar**: suites de pruebas, lint y `tsc -b`; gráficos renderizados; estado de error con el backend detenido; `/health` y `/api/metrics` (cantidad de registros); resto de endpoints (`summary`, `categories/top`, `comparison`, `alerts`, `/b2b`, `/b2c`); posible desfase de mes por zona horaria en `financial-utils.ts:42`; conexión del debugger en 5678.

---

## ✅/❌/❓ Tabla de Verificación

### Configuración e Infraestructura

| # | Afirmación | Estado | Evidencia | Notas |
|----|-----------|--------|-----------|-------|
| 1 | El proyecto usa Docker Compose para orquestación | ✅ **Verificado** | [`docker-compose.yml`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/docker-compose.yml) define 2 servicios: `frontend` (línea 2) y `backend` (línea 14). `docker compose ps` los mostró `Up` en Codespaces | Sin clave `version`; volúmenes de código en líneas 8-10 y 21-22; `depends_on: backend` solo en el frontend (líneas 11-12) |
| 2 | Frontend corre en puerto 5173 | ✅ **Verificado** | `docker-compose.yml` líneas 6-7: `"5173:5173"`; dashboard cargado en Codespaces | Accesible en `http://localhost:5173` |
| 3 | Backend corre en puerto 8000 | ✅ **Verificado** | `docker-compose.yml` líneas 18-19: `"8000:8000"`; Swagger cargó en `/docs` en Codespaces | API REST + Swagger en `/docs` |
| 4 | Backend expone puerto de debugger en 5678 | ✅ **Verificado (configuración)** | `docker-compose.yml` línea 20: `"5678:5678"` | Debugpy se lanza en el `CMD` de [`backend/Dockerfile`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/backend/Dockerfile) línea 12 (`EXPOSE` en línea 10). Conexión del debugger no probada |
| 5 | Frontend tiene proxy a /api configurado | ✅ **Verificado** | [`frontend/vite.config.ts`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/vite.config.ts) líneas 11-16 | Redirige `/api` a `http://backend:8000` (`changeOrigin: true`); el dashboard mostró valores desde Codespaces |
| 6 | Backend usa Python 3.13 | ✅ **Verificado** | [`backend/Dockerfile`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/backend/Dockerfile) línea 1: `FROM python:3.13-slim` | Variante slim; el tamaño de la imagen no se comprobó |
| 7 | Frontend usa Node 24 | ✅ **Verificado** | [`frontend/Dockerfile`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/Dockerfile) línea 1: `FROM node:24-alpine` | Alpine variant (reduce footprint) |

### Backend - API y Lógica

| # | Afirmación | Estado | Evidencia | Notas |
|----|-----------|--------|-----------|-------|
| 8 | Endpoint `/health` retorna status OK | ✅ **Verificado (código)** | [`backend/app/routes.py`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/backend/app/routes.py) líneas 243-245: devuelve `{"status": "ok"}` | `/health` existe en la API, pero [`docker-compose.yml`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/docker-compose.yml) **no** configura ningún `healthcheck`: nada en Docker lo consulta. Respuesta real no ejecutada |
| 9 | Endpoint `/api/metrics` retorna array de FinancialMovement | ✅ **Verificado (código)** | `routes.py` líneas 248-259 (`response_model=list[FinancialMovement]`) | Filtra por `start_date`, `end_date`, `category` y `operation_type`; no hay `limit`. El dashboard lo consume (`App.tsx:16`) y mostró valores |
| 10 | Se generan 360 movimientos ficticios (12×30) | ✅ **Verificado (código)** | `routes.py` líneas 99 (`for month in range(1, 13)`) y 101 (`for _ in range(30)`) | Seed=42 en cada endpoint (p.ej. línea 255). Conteo real del endpoint y el test (`test_routes.py:15`) pendientes de ejecutar |
| 11 | Existen 2 tipos de operación: income, outcome | ✅ **Verificado** | `routes.py` línea 11: `OperationType = Literal["income", "outcome"]` | Usado en todos los endpoints de movimientos |
| 12 | Existen 5 categorías, de las cuales 4 son de egreso | ✅ **Verificado** | `routes.py` líneas 12-13: `Category` (suppliers, sales, operational, administrative, others); línea 17: `OUTCOME_CATEGORIES` (4, sin `sales`) | Los ingresos usan `sales` (90%) u `others` (`routes.py:79`); los egresos eligen de `OUTCOME_CATEGORIES` (`routes.py:82`). Las 5 no son todas "de gasto" |
| 13 | Existen 2 tipos de negocio: B2B, B2C | ✅ **Verificado** | `routes.py` línea 14: `BusinessType = Literal["B2B", "B2C"]` | Endpoints dedicados `/api/metrics/b2b` (362) y `/api/metrics/b2c` (378) |
| 14 | Endpoint `/api/metrics/facets` retorna opciones de filtro | ✅ **Verificado** | `routes.py` líneas 262-265 y `build_metrics_facets` 150-158 | Incluye `operation_types`, `business_types`, `categories`, `min_date` y `max_date`. En Codespaces devolvió `2025-12-02` a `2026-11-27` |
| 15 | Endpoint `/api/metrics/summary` agrupa por período | ✅ **Verificado (código)** | `routes.py` líneas 268-284 y `summarize_movements` 161-187 | `group_by` acepta `day`, `week`, `month` (línea 15 `GroupBy`); acepta también `business_type`. No ejecutado |
| 16 | Endpoint `/api/metrics/categories/top` retorna top N | ✅ **Verificado (código)** | `routes.py` líneas 287-302; `limit` en línea 290 | `limit` de 1 a 20, por defecto 5; `operation_type` por defecto `outcome`. No ejecutado |
| 17 | Endpoint `/api/metrics/comparison` compara períodos | ✅ **Verificado (código)** | `routes.py` líneas 305-339 | Compara el rango dado con el rango anterior de igual duración; calcula `delta_abs` y `delta_pct` (`None` si el período previo es 0). No ejecutado |
| 18 | Endpoint `/api/metrics/alerts` detecta anomalías | ✅ **Verificado (código)** | `routes.py` líneas 342-359 y `detect_outcome_alerts` 219-240 | `threshold` por defecto 0.3 (línea 343); el baseline es el promedio acumulado de los períodos anteriores. No ejecutado |
| 19 | CORS está habilitado (allow_origins=["*"]) | ✅ **Verificado (código)** | [`backend/app/main.py`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/backend/app/main.py) líneas 7-13 | Permite cualquier origen, método y cabecera, con `allow_credentials=True` (línea 10) |
| 20 | FastAPI tiene Swagger UI en /docs | ✅ **Verificado** | Se genera con `FastAPI(...)` en `main.py:6`; `/docs` cargó en Codespaces | Accesible en `http://localhost:8000/docs` |

### Frontend - Componentes y Lógica

| # | Afirmación | Estado | Evidencia | Notas |
|----|-----------|--------|-----------|-------|
| 21 | Frontend está construido con React 19 + TypeScript | ✅ **Verificado** | [`frontend/package.json`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/package.json) línea 19: `"react": "^19.2.4"`; línea 39: `"typescript": "~6.0.2"` | Vite como bundler (línea 41). Versiones instaladas no comprobadas |
| 22 | Existe componente KPIRow para mostrar 4 KPIs | ✅ **Verificado** | [`frontend/src/components/dashboard/kpi-row.tsx`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/components/dashboard/kpi-row.tsx) | Total Income, Total Outcome, Profit y **Profit Margin** (no "Profit %"). En Codespaces se vieron cuatro indicadores con valores |
| 23 | Existe componente IncomeOutcomeChart (gráfico de líneas) | ✅ **Verificado (código)** | [`frontend/src/components/dashboard/income-outcome-chart.tsx`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/components/dashboard/income-outcome-chart.tsx) importa `LineChart` (línea 6) y lo renderiza (línea 79) | Usa Recharts `LineChart`, **no** `BarChart`. Renderizado de gráficos no comprobado en Codespaces |
| 24 | Existe componente ProfitPercentChart (gráfico líneas) | ✅ **Verificado (código)** | [`frontend/src/components/dashboard/profit-percent-chart.tsx`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/components/dashboard/profit-percent-chart.tsx) importa `LineChart` (línea 5) y lo renderiza (línea 80) | Usa Recharts `LineChart`. Renderizado no comprobado |
| 25 | Frontend usa Tailwind CSS para estilos | ✅ **Verificado** | [`frontend/package.json`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/package.json) línea 38: `"tailwindcss": "^4.2.2"` y línea 26: `@tailwindcss/vite` | Plugin importado en [`frontend/vite.config.ts`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/vite.config.ts) línea 3 y activado en la línea 8 |
| 26 | Función `computeKPIs()` calcula métricas correctamente | ✅ **Verificado (código)** | [`frontend/src/lib/financial-utils.ts`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/lib/financial-utils.ts) líneas 21-34 | Suma income y outcome; profit = income - outcome; profitPercent = 0 si no hay ingresos (línea 31). Prueba en `financial-utils.test.ts:36` sin ejecutar |
| 27 | Función `computeMonthlyData()` agrupa por mes | ✅ **Verificado (código)** | `financial-utils.ts` líneas 36-67 | profitPercent = profit / income * 100 (línea 59). Usa `new Date(m.create_date)` (línea 42) con `getMonth()` local: posible desfase de mes según zona horaria, pendiente de comprobar |
| 28 | App.tsx fetch data en `useEffect` | ✅ **Verificado** | [`frontend/src/App.tsx`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/App.tsx) líneas 29-43 | Dependencias vacías `[]` (línea 43): se ejecuta una sola vez |
| 29 | Existen tipos TypeScript FinancialMovement, KPIMetrics, MonthlyDataPoint | ✅ **Verificado** | [`frontend/src/lib/financial-types.ts`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/lib/financial-types.ts) líneas 5, 13 y 20 | Tipado estático; `tsc` no ejecutado |
| 30 | Variables de entorno: VITE_API_BASE_URL soportada | ✅ **Verificado (código)** | [`frontend/src/App.tsx`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/App.tsx) línea 13 | Fallback a cadena vacía (usa el proxy). `frontend/.env.example` no se revisó (excluido por política de la organización) |

### Testing y Quality

| # | Afirmación | Estado | Evidencia | Notas |
|----|-----------|--------|-----------|-------|
| 31 | Backend tiene suite de tests con pytest | ✅ **Existe** · ❓ **No ejecutada** | [`backend/tests/test_routes.py`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/backend/tests/test_routes.py): 15 tests (líneas 12-173) | Resultado de `pytest` pendiente |
| 32 | Tests validan endpoints básicos | ✅ **Existe** · ❓ **No ejecutada** | `test_health_endpoint_returns_ok` (línea 29), `test_metrics_endpoint_respects_date_filters` (36), B2B (52) y B2C (62) | Que pasen queda pendiente |
| 33 | Tests validan filtrado por categoría | ✅ **Existe** · ❓ **No ejecutada** | `test_metrics_endpoint_filters_by_category` (líneas 72-79) | Comprueba que todos los items tengan `category == "sales"` |
| 34 | Frontend tiene Vitest para testing | ✅ **Existe** · ❓ **No ejecutada** | [`frontend/package.json`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/package.json) línea 42 (`vitest`) y script `test` (línea 11) | 5 tests en `frontend/src/lib/financial-utils.test.ts` (líneas 36, 47, 64, 107, 111). Resultado pendiente |
| 35 | Frontend tiene ESLint configurado | ✅ **Existe** · ❓ **No ejecutada** | `package.json` línea 33 (`eslint`) y script `lint` (línea 9); config en `frontend/eslint.config.js` | `npm run lint` pendiente |
| 36 | Backend usa pytest-cov para cobertura | ✅ **Verificado (dependencia)** | [`backend/requirements.txt`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/backend/requirements.txt) línea 5 | Ni `README.md` ni `README.es.md` documentan cobertura. Medición pendiente |

### Documentación y Configuración

| # | Afirmación | Estado | Evidencia | Notas |
|----|-----------|--------|-----------|-------|
| 37 | README.md contiene instrucciones de ejecución | ✅ **Verificado** | [`README.md`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/README.md) líneas 39-50 | Incluye `docker compose up --build`, nota sobre proxy/`VITE_API_BASE_URL` y las URLs |
| 38 | Existe README.es.md en español | ✅ **Verificado** | Archivo [`README.es.md`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/README.es.md); enlazado desde `README.md` línea 10 | Versión localizada |
| 39 | AGENTS.md documenta estructura para agents | ✅ **Verificado** | [`AGENTS.md`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/AGENTS.md) líneas 5-13 | Referencia `./.agents/rules`, `./.agents/skills` y `./memory-bank` (si existe) |
| 40 | Directorio `.agents` existe (o está documentado) | ❓ **No existe** | `AGENTS.md` líneas 5-9 lo referencia; el directorio no está en el repositorio | `README.md` líneas 24-37 pide crear reglas y skills en `.agents` como paso recomendado |
| 41 | Directorio `memory-bank` existe (o está documentado) | ❓ **No existe** | `AGENTS.md` líneas 11-13 lo referencia; el directorio no está en el repositorio | `AGENTS.md` lo condiciona a "if the directory exists"; `README.md` línea 25 pide documentar un memory bank |
| 42 | .gitignore está configurado | ✅ **Verificado (parcial)** | [`.gitignore`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/.gitignore): `.env` (líneas 11-13), `frontend/node_modules/` (17), `backend/__pycache__/` y `backend/**/*.pyc` (30-31) | Python cache solo se excluye bajo `backend/` |

### Funcionalidad Avanzada

| # | Afirmación | Estado | Evidencia | Notas |
|----|-----------|--------|-----------|-------|
| 43 | Generador de datos usa seed para reproducibilidad | ✅ **Verificado (código)** | [`backend/app/routes.py`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/backend/app/routes.py) línea 96: `random.seed(seed)` | Seed=42 en cada endpoint (p.ej. línea 255). Reproducible solo para una misma fecha de hoy (ver 44); siembra el generador global de `random` |
| 44 | Datos son generados en rango 2024 (año completo) | ❌ **Incorrecto** | [`backend/app/routes.py`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/backend/app/routes.py) líneas 65-68 (`_year_for_month`) y 97 (`today = date.today()`); confirmado en ejecución con `/api/metrics/facets` | El rango depende de la fecha actual: 12 meses móviles con días 1-28 (línea 74). En ejecución: `2025-12-02` a `2026-11-27`. El `2024` fijo vive solo en el frontend: `App.tsx:49`, el valor por defecto de `dashboard-header.tsx:7` y `mock-data.ts` (que ningún archivo importa) |
| 45 | Validación de entrada con Pydantic | ✅ **Verificado (código)** | `routes.py` línea 22: `FinancialMovement(BaseModel)`; cada endpoint declara `response_model` y los parámetros usan `Literal`/`Query` (líneas 11-15, 249-253) | FastAPI valida los parámetros con esos tipos. Respuestas 422 no ejecutadas |
| 46 | Frontend maneja loading state | ✅ **Verificado (código)** | [`frontend/src/App.tsx`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/App.tsx) línea 26: `useState(true)`; se pasa como `loading` en líneas 58, 65 y 66; `kpi-card.tsx:37-46` muestra `Skeleton` | Comportamiento visual de carga no observado |
| 47 | Frontend maneja error state | ✅ **Verificado (código)** | `App.tsx` líneas 35-39 (`catch` que fija el mensaje) y 51-55 (render del mensaje) | El mensaje no incluye el código HTTP. Escenario con backend caído no probado |
| 48 | Moneda y formato de números | ✅ **Verificado (código)** | [`frontend/src/lib/financial-utils.ts`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/lib/financial-utils.ts) líneas 69-76: `Intl.NumberFormat("en-US", { currency: "USD" })` sin decimales; línea 78-81: porcentaje con 1 decimal | La moneda mostrada es USD. El backend solo envía `amount: float` sin moneda (`routes.py:24`) y el eje del gráfico usa `$` fijo (`income-outcome-chart.tsx:91`) |
| 49 | Rango de fechas es año completo 2024 | ❌ **Incorrecto** | `GET /api/metrics/facets` devolvió `min_date=2025-12-02` y `max_date=2026-11-27` (ver "Resultados de ejecución") | El encabezado del dashboard dice `2024 - Full Year` ([`frontend/src/App.tsx`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/App.tsx) línea 49) y contradice los datos que muestra. Ver "Discrepancias del producto" |

### Cambios Detectados en Repo vs Supuestos Iniciales

| # | Supuesto Inicial | Resultado Real | Cambio |
|----|-----------------|----------------|--------|
| A | Datos podrían venir de BD | Datos ficticios generados en memoria con seed=42 (`routes.py:94-104`) | ❌ **Incorrecto** - No hay persistencia, todo es mock |
| B | Podría usar environment variables | Soporta `VITE_API_BASE_URL` (`App.tsx:13`); proxy fijo a `http://backend:8000` (`vite.config.ts:13`); CORS abierto `"*"` (`main.py:9`) | ✅ **Parcialmente verificado** - Hay una variable de entorno (frontend) |
| C | Alertas podrían ser configurables | `threshold` es parámetro (`routes.py:343`); el baseline es el promedio acumulado de los períodos anteriores del resumen (`routes.py:219-240`) | ✅ **Verificado** - Soporta threshold custom |
| D | Podría haber base de datos | `requirements.txt` no incluye drivers ni ORM y `docker-compose.yml` no define servicio de BD | ✅ **Verificado** - Puro mock data (misma conclusión que A) |

---

## ⚠️ Discrepancias del producto comprobadas

### Encabezado `2024 - Full Year` frente a datos de 2025-2026

- **Observado en Codespaces**: el dashboard en `5173` muestra el encabezado `2024 - Full Year`, mientras `GET /api/metrics/facets` devuelve `min_date=2025-12-02` y `max_date=2026-11-27`.
- **Causa en el código**:
  - El frontend fija el texto: `<DashboardHeader period="2024 - Full Year" />` en [`frontend/src/App.tsx`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/App.tsx) línea 49. El valor por defecto de [`dashboard-header.tsx`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/frontend/src/components/dashboard/dashboard-header.tsx) línea 7 también es 2024.
  - El backend calcula las fechas a partir de hoy: `_year_for_month` ([`backend/app/routes.py`](/workspaces/ai-eng-financial-dashboard-context-project-isaac/backend/app/routes.py) líneas 65-68) y `date.today()` (línea 97).
- **Efecto**: el período que ve el usuario no corresponde a los movimientos que alimentan KPIs y gráficos, y el rango cambia con la fecha de ejecución.
- **Corrección sugerida (no aplicada)**: derivar el texto del encabezado de `min_date`/`max_date` (`/api/metrics/facets`) o de los propios movimientos, en vez de un literal.

---

## 🔧 Comandos de Verificación Rápida

Ninguno de estos comandos se ejecutó al preparar este informe, salvo `docker compose ps`, el dashboard, `/docs` y `/api/metrics/facets` registrados arriba.

```bash
# 1. Verificar Docker Compose sintaxis
docker compose config

# 2. Levantar servicios
docker compose up --build

# 3. Verificar health (en otra terminal)
curl http://localhost:8000/health

# 4. Verificar API Docs
open http://localhost:8000/docs

# 5. Verificar Frontend
open http://localhost:5173

# 6. Correr tests backend
docker compose exec backend pytest tests/ -v

# 7. Correr tests frontend
docker compose exec frontend npm run test

# 8. Verificar tipos TypeScript (tsconfig.json usa `files: []` + referencias, así que `--noEmit` solo no comprueba nada)
docker compose exec frontend npx tsc -b

# 9. Linter frontend
docker compose exec frontend npm run lint

# 10. Cobertura backend
docker compose exec backend pytest tests/ --cov=app --cov-report=term
```

---

## 📊 Resumen Estadístico

| Métrica | Valor |
|---------|-------|
| **Archivos Python** | 5 (`app/main.py`, `app/routes.py`, `app/__init__.py`, `tests/conftest.py`, `tests/test_routes.py`) |
| **Archivos TypeScript/React** | 14 (`.ts` y `.tsx` en `frontend/src`; no hay `.jsx`) |
| **Endpoints API** | 9 (`/health` + 8 de métricas) |
| **Tipos de Negocio** | 2 (B2B, B2C) |
| **Categorías Financieras** | 5 (suppliers, sales, operational, administrative, others); 4 de egreso |
| **Componentes React** | 7 en `components/` (5 en `dashboard/`, 2 en `ui/`), más `App` |
| **Dependencias Backend** | 6 (fastapi, uvicorn, debugpy, pytest, pytest-cov, httpx) |
| **Dependencias Frontend** | 7 de ejecución + 18 de desarrollo (`frontend/package.json` líneas 15-43) |
| **Tests Unitarios/Integración** | 15 backend (pytest) + 5 frontend (vitest); **ninguno ejecutado** |
| **Ports Expuestos** | 3 (5173 frontend, 8000 backend, 5678 debugger) |

---

## 🎯 Conclusiones

🟡 **Los servicios levantan y el dashboard muestra datos, pero la verificación está incompleta**

- ✅ Docker Compose define frontend y backend con puertos 5173, 8000 y 5678; no define `healthcheck`
- ✅ Endpoints tipados con Pydantic/`Literal` (según código; solo `/docs` y `facets` comprobados en ejecución)
- ✅ Frontend en React 19 + TypeScript (`package.json`); `tsc` sin ejecutar
- ✅ Tests presentes: 15 en backend y 5 en frontend, sin ejecutar
- ✅ `README.md`, `README.es.md` y `AGENTS.md` presentes; `README.md` no documenta cobertura
- ✅ Datos ficticios con seed=42, reproducibles solo para una misma fecha de hoy
- ✅ Servicios `Up`, KPIs con valores y Swagger comprobados en ejecución
- ❌ El encabezado `2024 - Full Year` no coincide con los datos (`2025-12-02` a `2026-11-27`): discrepancia comprobada del producto
- ❓ Suites de pruebas backend y frontend, lint y `tsc`: pendientes
- ❌ **NO** usa base de datos persistente (todo en memoria)
- ❓ Directorios `.agents/` y `memory-bank/` no existen en el repositorio (`AGENTS.md` los referencia; `README.md` pide crearlos)

**Estado de verificación inicial**: 🟡 **PARCIAL** — pendientes las suites de pruebas y la corrección del encabezado `2024 - Full Year`

## Corrección del período del encabezado (H-01) — 2026-12-07

- En el Codespace de 4Geeks, `docker compose ps` mostró `frontend` y `backend` en `Up`. Por separado, `GET /health` en el puerto 8000 respondió HTTP 200 con `{"status":"ok"}`.
- Antes del cambio, Chrome mostró `2024 - Full Year`. `GET /api/metrics/facets` en el puerto 8000 respondió HTTP 200 con `min_date=2025-12-02` y `max_date=2026-11-27`. Los extremos coincidieron con los de los 360 movimientos que devolvió `/api/metrics` a través del proxy de Vite.
- Después del cambio, Chrome mostró `Dec 2, 2025 – Nov 27, 2026`. `computeAll` obtiene las fechas mínima y máxima en la misma pasada que ya calcula los KPI y los datos mensuales. El encabezado solo presenta el rango cuando hay movimientos.
- `docker compose exec -T -e TZ=America/Los_Angeles frontend npm test` pasó 11 de 11 pruebas, incluida la regresión con movimientos desordenados de dos años. `docker compose exec -T frontend npm run build -- --outDir /tmp/dashboard-range-build` completó TypeScript y Vite. Vite avisó de la salida temporal fuera del proyecto y del chunk superior a 500 kB.

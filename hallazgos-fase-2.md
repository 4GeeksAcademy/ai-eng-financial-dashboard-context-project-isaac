# Hallazgos fase 2

Fecha: 2026-12-07

Este documento recoge hallazgos del dashboard financiero agrupados por tema. Cada uno indica lo observado, el archivo y la línea que lo respaldan, el riesgo de ignorarlo y una regla concreta para cambios futuros.

## Alcance y niveles de evidencia

Fuentes: [verification.md](verification.md) y lectura del código de `backend/` y `frontend/`. No se ejecutaron las suites de pruebas, el lint ni `tsc`.

[frontend/.env.example](frontend/.env.example) no se revisó porque lo excluye la política de contenido de la organización.

| Nivel | Significado |
|-------|-------------|
| **Ejecución** | Comprobado al ejecutar el dashboard en Codespaces (resultados en `verification.md`, sección "Resultados de ejecución"). |
| **Código** | Comprobado leyendo el código. No se reprodujo el efecto en el dashboard. |
| **Por verificar** | Hipótesis derivada del código que necesita una ejecución para confirmarse. |

## Resumen

| ID | Tema | Hallazgo | Severidad | Evidencia |
|----|------|----------|-----------|-----------|
| H-01 | Datos y producto | El encabezado `2024 - Full Year` no coincide con el rango que devuelve la API | Alta | Ejecución |
| H-02 | Datos y producto | La API no informa período ni moneda; el frontend los fija | Media | Código |
| H-03 | Datos y producto | Un margen de 0 % significa tres cosas distintas | Baja | Código |
| H-04 | Datos y producto | Posible desfase de mes por zona horaria | Media | Por verificar |
| H-05 | Arquitectura | Cada petición regenera los datos y reinicia el generador aleatorio global | Media | Código |
| H-06 | Arquitectura | La agregación está duplicada y la API de resumen no se usa | Media | Código |
| H-07 | Arquitectura | `routes.py` concentra modelos, datos, filtros y rutas con código repetido | Baja | Código |
| H-08 | Arquitectura | `mock-data.ts` es código muerto con datos de 2024 | Baja | Código |
| H-09 | Configuración | Debugger y servidores de desarrollo expuestos en las imágenes | Alta | Código |
| H-10 | Configuración | CORS abierto con credenciales permitidas | Media | Código |
| H-11 | Configuración | Compose sin `healthcheck`; `depends_on` solo ordena el arranque | Media | Código |
| H-12 | Configuración | Dependencias sin versión fija y mezcladas con las de desarrollo | Media | Código |
| H-13 | Configuración | El destino del proxy solo funciona dentro de Docker | Media | Código |
| H-14 | Pruebas | La prueba de comparación se ejecuta sobre un período sin datos | Alta | Código |
| H-15 | Pruebas | Pruebas con aserciones condicionales o débiles | Media | Código |
| H-16 | Pruebas | El frontend solo prueba funciones puras | Media | Código |
| H-17 | Pruebas | Ninguna suite se ha ejecutado en esta revisión | Alta | Ejecución |
| H-18 | Interfaz | Mensaje de error en español, sin detalle, en una interfaz en inglés | Baja | Código |
| H-19 | Documentación y proceso | `AGENTS.md` referencia directorios que no existen | Media | Código |
| H-20 | Documentación y proceso | El informe de verificación afirmaba cosas sin respaldo | Media | Código |

---

## 1. Datos y producto

### H-01 · El encabezado `2024 - Full Year` no coincide con el rango que devuelve la API

**Qué se observó**
- En Codespaces, el dashboard de `http://localhost:5173` mostró el encabezado `2024 - Full Year`.
- En el mismo entorno, `GET /api/metrics/facets` devolvió `min_date=2025-12-02` y `max_date=2026-11-27`.
- El texto es un literal del frontend. Las fechas las calcula el backend a partir de la fecha actual: los meses anteriores al actual usan el año en curso y el resto, el año anterior.

**Evidencia**
- [frontend/src/App.tsx](frontend/src/App.tsx) línea 49: `<DashboardHeader period="2024 - Full Year" />`.
- [frontend/src/components/dashboard/dashboard-header.tsx](frontend/src/components/dashboard/dashboard-header.tsx) línea 7: valor por defecto `'2024 — Full Year'`.
- [backend/app/routes.py](backend/app/routes.py) líneas 65-68 (`_year_for_month`) y línea 97 (`today = date.today()`).
- [backend/app/routes.py](backend/app/routes.py) líneas 262-265 y 150-158: `facets` calcula `min_date`/`max_date` de los movimientos.
- [verification.md](verification.md), sección "Resultados de ejecución" y filas 44 y 49.

**Riesgo de ignorarlo**
- Quien lea el dashboard interpreta los KPIs y gráficos como 2024 cuando son de diciembre de 2025 a noviembre de 2026.
- El rango se desplaza cada día: la misma pantalla mostrará períodos distintos según la fecha de ejecución, pero el texto no cambiará.
- Cualquier decisión, captura o informe que cite el encabezado quedará mal etiquetada.

**Regla para futuros cambios**
- Ningún texto de período, año o rango se escribe a mano en el frontend. Se deriva de `min_date`/`max_date` de `/api/metrics/facets` o de los propios movimientos recibidos.
- Todo cambio que modifique cómo se generan las fechas (`_year_for_month`, `generate_mock_movements`) debe revisar también el encabezado y las pruebas que usen fechas fijas.
- Al cerrar una tarea que toque datos o encabezado, comparar en el navegador el texto del encabezado con `facets` y registrar ambos valores en `verification.md`.

### H-02 · La API no informa período ni moneda; el frontend los fija

**Qué se observó**
- El backend solo envía `amount: float`, sin moneda ni descripción del período.
- El frontend formatea todo como USD con configuración regional `en-US`, y el eje del gráfico de ingresos y egresos usa `$` fijo.
- Es la misma causa de fondo que H-01: el frontend asume metadatos que la API no declara.

**Evidencia**
- [backend/app/routes.py](backend/app/routes.py) línea 24 (`amount: float`).
- [frontend/src/lib/financial-utils.ts](frontend/src/lib/financial-utils.ts) líneas 69-76 (`currency: "USD"`).
- [frontend/src/components/dashboard/income-outcome-chart.tsx](frontend/src/components/dashboard/income-outcome-chart.tsx) línea 91 (`$${...}k`).

**Riesgo de ignorarlo**
- Si el backend pasa a otra moneda o a datos reales, el dashboard seguirá mostrando `$` sin avisar.
- Hay dos lugares con formato monetario (la función y el eje del gráfico), que pueden divergir.

**Regla para futuros cambios**
- Los formatos monetarios salen de una sola función (`formatCurrency`); el eje del gráfico la reutiliza.
- Si se añade o cambia la moneda, el campo debe viajar en la respuesta de la API y actualizarse `verification.md` (afirmación 48).

### H-03 · Un margen de 0 % significa tres cosas distintas

**Qué se observó**
- `computeKPIs` y `computeMonthlyData` devuelven `profitPercent = 0` cuando no hay ingresos.
- Ese `0` es indistinguible de un margen real de 0 % (ingresos iguales a egresos).
- El gráfico de margen decide si hay datos con `data.some((d) => d.profitPercent !== 0)`. Si todos los meses valen 0, muestra "No data available to display" aunque haya movimientos.

**Evidencia**
- [frontend/src/lib/financial-utils.ts](frontend/src/lib/financial-utils.ts) línea 31 y línea 59.
- [frontend/src/components/dashboard/profit-percent-chart.tsx](frontend/src/components/dashboard/profit-percent-chart.tsx) línea 65.
- [frontend/src/lib/financial-utils.test.ts](frontend/src/lib/financial-utils.test.ts) líneas 47-60 fijan el comportamiento actual (`toBe(0)`).

**Riesgo de ignorarlo**
- Un mes sin ingresos se dibuja como "punto de equilibrio" en la línea de margen.
- Con los datos actuales (360 movimientos) es poco probable, pero se vuelve visible al filtrar por categoría o por tipo de negocio.

**Regla para futuros cambios**
- Una métrica indefinida se representa con `null` y no con `0`. Los componentes deciden "sin datos" con `length === 0` o con `null`, nunca comparando con `0`.
- Si se cambia el tipo de `profitPercent`, actualizar las pruebas de `financial-utils.test.ts` en el mismo cambio.

### H-04 · Posible desfase de mes por zona horaria

**Qué se observó**
- `computeMonthlyData` convierte `create_date` (`"YYYY-MM-DD"`) con `new Date(...)`, que JavaScript interpreta como UTC, y luego lee el mes con `getMonth()`, que usa la zona horaria local.
- En Node con `TZ=America/Los_Angeles`, `new Date("2025-12-01")` da 30 de noviembre; con `TZ=UTC` da 1 de diciembre.
- El backend genera días entre 1 y 28, así que los movimientos del día 1 pueden contarse en el mes anterior en zonas con UTC negativo.
- No se reprodujo en el dashboard: el comportamiento de JavaScript está comprobado, pero el efecto en los gráficos queda por verificar.

**Evidencia**
- [frontend/src/lib/financial-utils.ts](frontend/src/lib/financial-utils.ts) líneas 7-9 (`toYearMonthKey`) y línea 42.
- [backend/app/routes.py](backend/app/routes.py) línea 74 (`random.randint(1, 28)`).

**Riesgo de ignorarlo**
- Ingresos y egresos mensuales cambiarían según la zona horaria del navegador.
- Los usuarios en América verían totales por mes distintos de los de otros usuarios con los mismos datos.

**Regla para futuros cambios**
- Agrupar por mes usando el texto de la fecha (`create_date.slice(0, 7)`) o métodos UTC; nunca `getMonth()` sobre una fecha parseada de `"YYYY-MM-DD"`.
- Toda prueba de agrupación por fecha incluye un movimiento del día 1 y se ejecuta con `TZ=America/Los_Angeles` además de UTC.

---

## 2. Arquitectura

### H-05 · Cada petición regenera los datos y reinicia el generador aleatorio global

**Qué se observó**
- Todos los endpoints llaman a `generate_mock_movements(seed=42)`, que regenera 360 movimientos y llama a `random.seed(seed)` sobre el generador global del módulo `random`.
- FastAPI ejecuta los endpoints definidos con `def` en un pool de hilos. Dos peticiones simultáneas pueden intercalar llamadas a `random` y producir datos distintos.
- Las fechas dependen de `date.today()` dentro de la misma función (H-01).

**Evidencia**
- [backend/app/routes.py](backend/app/routes.py) líneas 94-104 y línea 96 (`random.seed(seed)`).
- Llamadas con `seed=42`, por ejemplo en líneas 255, 264 y 277.

**Riesgo de ignorarlo**
- Los números del dashboard dejan de ser reproducibles bajo concurrencia, pero la causa no se vería en los logs.
- El coste crece con cada endpoint nuevo (se regenera todo en cada llamada).
- Sin reproducirlo, es una hipótesis razonada del código, no un fallo observado.

**Regla para futuros cambios**
- Los generadores usan una instancia local `random.Random(seed)` y reciben `today` como parámetro; no se usa `random.seed()` global.
- Los datos mock se construyen una vez por proceso (por ejemplo con una dependencia de FastAPI) y los endpoints solo los filtran.

### H-06 · La agregación está duplicada y la API de resumen no se usa

**Qué se observó**
- El frontend solo llama a `GET /api/metrics` y calcula KPIs y totales mensuales en el navegador sobre los 360 movimientos.
- El backend ya tiene `summarize_movements` y los endpoints `/summary`, `/categories/top`, `/comparison` y `/alerts`, que el dashboard no consume.
- Las dos implementaciones de agregación pueden divergir (por ejemplo, la de H-04 solo existe en el frontend).

**Evidencia**
- [frontend/src/App.tsx](frontend/src/App.tsx) línea 16 (única llamada a la API; confirmado con `grep` de `api/metrics` en `frontend/src`).
- [frontend/src/lib/financial-utils.ts](frontend/src/lib/financial-utils.ts) líneas 21-67.
- [backend/app/routes.py](backend/app/routes.py) líneas 161-187 (`summarize_movements`) y endpoints en 268, 287, 305 y 342.

**Riesgo de ignorarlo**
- Un cambio de regla de negocio (por ejemplo, cómo se calcula el margen) se hace en un lado y no en el otro.
- Los endpoints sin consumidor no tienen ninguna prueba de extremo a extremo con el dashboard.

**Regla para futuros cambios**
- Cada métrica tiene una sola implementación autoritativa. Antes de añadir un cálculo en el frontend, comprobar si existe un endpoint del backend que lo resuelva y usarlo.
- Todo endpoint nuevo debe tener un consumidor o declararse explícitamente "sin consumidor" en `verification.md`.

### H-07 · `routes.py` concentra modelos, datos, filtros y rutas con código repetido

**Qué se observó**
- [backend/app/routes.py](backend/app/routes.py) tiene 391 líneas con modelos Pydantic, generación de datos mock, filtros, agregaciones y endpoints.
- El filtro por `business_type` se repite en cuatro endpoints, y `/b2b` y `/b2c` son casi idénticos.

**Evidencia**
- [backend/app/routes.py](backend/app/routes.py) líneas 278, 296, 312 y 351 (`if business_type is not None`).
- [backend/app/routes.py](backend/app/routes.py) líneas 362-376 (`/b2b`) y 378-391 (`/b2c`).

**Riesgo de ignorarlo**
- Cada filtro nuevo hay que copiarlo en varios endpoints; es fácil olvidar uno.
- Sustituir los datos mock por una fuente real exigiría tocar todo el archivo.

**Regla para futuros cambios**
- Un cambio que añada un filtro o endpoint extrae primero el comportamiento repetido a una función o dependencia común, y no añade una cuarta o quinta copia.
- Datos mock, modelos y rutas viven en módulos separados cuando el archivo supere el tamaño actual.

### H-08 · `mock-data.ts` es código muerto con datos de 2024

**Qué se observó**
- [frontend/src/lib/mock-data.ts](frontend/src/lib/mock-data.ts) exporta `mockMovements` con fechas de 2024.
- Ningún archivo de `frontend/src` lo importa.

**Evidencia**
- [frontend/src/lib/mock-data.ts](frontend/src/lib/mock-data.ts) línea 3 (`mockMovements`) y línea 5 en adelante (fechas `2024-…`).
- `grep` de `mock-data` y `mockMovements` en `frontend/src`: sin coincidencias fuera del propio archivo.

**Riesgo de ignorarlo**
- Refuerza la idea de que el producto trabaja con 2024 (H-01) y puede reutilizarse por error como datos de ejemplo.

**Regla para futuros cambios**
- Los archivos sin importadores se eliminan o se mueven a un directorio de pruebas. No se dejan datos de ejemplo en `src/` sin uso.

---

## 3. Configuración

### H-09 · Debugger y servidores de desarrollo expuestos en las imágenes

**Qué se observó**
- El `CMD` del backend arranca `debugpy` escuchando en `0.0.0.0:5678` junto con `uvicorn --reload`, y Compose publica 5678.
- El frontend se ejecuta con el servidor de desarrollo de Vite (`npm run dev`), sin una compilación de producción.
- No existe separación entre configuración de desarrollo y de producción.

**Evidencia**
- [backend/Dockerfile](backend/Dockerfile) línea 12.
- [docker-compose.yml](docker-compose.yml) líneas 18-20 (puertos 8000 y 5678).
- [frontend/Dockerfile](frontend/Dockerfile) línea 12.

**Riesgo de ignorarlo**
- Un puerto de depuración alcanzable desde fuera permite ejecutar código arbitrario en el contenedor.
- Si estas imágenes se despliegan tal cual, se despliegan el recargador y el servidor de desarrollo.
- En Codespaces, los puertos reenviados son privados por defecto, pero esa protección no forma parte del repositorio.

**Regla para futuros cambios**
- El depurador solo se activa en un archivo o perfil de Compose de desarrollo (por ejemplo `docker-compose.override.yml`), nunca en el `CMD` de la imagen base.
- Antes de cualquier despliegue, existe una imagen de frontend compilada (`npm run build`) y un backend sin `--reload` ni `debugpy`.

### H-10 · CORS abierto con credenciales permitidas

**Qué se observó**
- El backend acepta cualquier origen, método y cabecera, y declara `allow_credentials=True`.
- En la configuración por defecto el navegador llama al mismo origen mediante el proxy de Vite, así que CORS no se necesita.
- No se comprobó el comportamiento exacto de las cabeceras de respuesta.

**Evidencia**
- [backend/app/main.py](backend/app/main.py) líneas 7-13.
- [frontend/src/App.tsx](frontend/src/App.tsx) línea 13 y [frontend/vite.config.ts](frontend/vite.config.ts) líneas 11-16 (el proxy evita CORS).

**Riesgo de ignorarlo**
- Hoy no hay autenticación ni cookies, por lo que el riesgo es latente. Si se añade autenticación sin cerrar esta configuración, cualquier sitio podría consultar la API con las credenciales del usuario.

**Regla para futuros cambios**
- Los orígenes permitidos salen de una variable de entorno con una lista explícita. `allow_origins=["*"]` no se combina con `allow_credentials=True`.
- Todo cambio que introduzca autenticación, cookies o datos reales revisa `main.py` en el mismo cambio.

### H-11 · Compose sin `healthcheck`; `depends_on` solo ordena el arranque

**Qué se observó**
- `/health` existe en la API, pero Compose no define ningún `healthcheck`.
- `depends_on: backend` en el frontend solo garantiza que el contenedor del backend se inicie, no que la API responda.

**Evidencia**
- [backend/app/routes.py](backend/app/routes.py) líneas 243-245.
- [docker-compose.yml](docker-compose.yml) líneas 11-12 (`depends_on`); no hay clave `healthcheck` en el archivo.

**Riesgo de ignorarlo**
- El frontend puede arrancar antes de que la API esté lista, y el proxy devolverá errores durante ese intervalo.
- Una dependencia caída pasa desapercibida para Docker; `docker compose ps` muestra `Up` aunque la API no responda.

**Regla para futuros cambios**
- Los servicios con dependencias declaran un `healthcheck` y `depends_on` con `condition: service_healthy`.
- `verification.md` no atribuye un uso de `/health` a Docker mientras Compose no lo configure.

### H-12 · Dependencias sin versión fija y mezcladas con las de desarrollo

**Qué se observó**
- Las seis dependencias del backend están sin versión; las de prueba (`pytest`, `pytest-cov`, `httpx`) y `debugpy` van en el mismo archivo que las de ejecución.
- El frontend sí declara rangos (`^`), con `package-lock.json` presente.

**Evidencia**
- [backend/requirements.txt](backend/requirements.txt) líneas 1-6.
- [backend/Dockerfile](backend/Dockerfile) línea 6 (`pip install -r requirements.txt`).

**Riesgo de ignorarlo**
- Dos construcciones de la misma imagen en días distintos pueden instalar versiones distintas de FastAPI o Pydantic, y las pruebas pasar en una y fallar en otra.
- La imagen de ejecución incluye herramientas de prueba y depuración.

**Regla para futuros cambios**
- Las dependencias del backend se fijan con versión exacta o con un archivo de bloqueo.
- Las herramientas de prueba y depuración van en un archivo aparte (por ejemplo `requirements-dev.txt`).

### H-13 · El destino del proxy solo funciona dentro de Docker

**Qué se observó**
- El proxy de Vite apunta a `http://backend:8000`, un nombre que solo resuelve dentro de la red de Compose.
- `verification.md` documenta una "Opción 2: ejecución local" que fallaría con esta configuración.
- `README.md` menciona `VITE_API_BASE_URL` como alternativa (líneas 45-46). El archivo `.env.example` no se pudo revisar.

**Evidencia**
- [frontend/vite.config.ts](frontend/vite.config.ts) línea 13.
- [frontend/src/App.tsx](frontend/src/App.tsx) línea 13.
- [README.md](README.md) líneas 45-46.

**Riesgo de ignorarlo**
- Los desarrolladores que no usen Docker ven errores de red sin una causa clara; el frontend solo muestra el mensaje genérico (H-18).

**Regla para futuros cambios**
- Valores que dependen del entorno (host del backend, puertos) se leen de variables de entorno con un valor por defecto documentado. No se escriben nombres de servicio de Docker en archivos de aplicación sin una alternativa.

---

## 4. Pruebas

### H-14 · La prueba de comparación se ejecuta sobre un período sin datos

**Qué se observó**
- `test_metrics_comparison_returns_delta_fields` pide la comparación de `2025-03-01` a `2025-03-31`.
- Según `facets`, los datos van del `2025-12-02` al `2026-11-27`. Marzo de 2025 y el período previo quedan fuera, así que ambos valores netos serían 0 y `delta_pct` sería `None`.
- La prueba solo comprueba los nombres de las claves, por lo que pasaría sin probar ningún cálculo.
- El rango real depende del día de ejecución (H-01), así que la prueba no es determinista respecto a la fecha.

**Evidencia**
- [backend/tests/test_routes.py](backend/tests/test_routes.py) líneas 157-170 (fechas en la línea 160).
- [backend/app/routes.py](backend/app/routes.py) líneas 305-339 (`delta_pct = None` si el período previo es 0, líneas 330-332).
- [verification.md](verification.md), resultado de `facets` en "Resultados de ejecución".

**Riesgo de ignorarlo**
- La lógica de `comparison` (período anterior, deltas, porcentaje) queda sin cobertura efectiva aunque exista la prueba.
- Un error en el cálculo no hará fallar ninguna prueba.

**Regla para futuros cambios**
- Las pruebas de backend no usan fechas literales para consultar datos generados. Calculan el rango desde `generate_mock_movements` o fijan `today` (ver H-05).
- Una prueba de cálculo comprueba valores concretos (net actual, net previo, delta), no solo las claves de la respuesta.

### H-15 · Pruebas con aserciones condicionales o débiles

**Qué se observó**
- `test_metrics_alerts_returns_anomaly_candidates` solo comprueba claves si la lista no está vacía (`if payload:`); con una lista vacía pasa sin aserciones sobre el contenido.
- `test_metrics_summary_by_week_honors_business_type_filter` solo comprueba que la respuesta no esté vacía, aunque su nombre dice que verifica el filtro.
- `test_generate_mock_movements_returns_full_year_sorted_data` comprueba el conteo y el orden, no que el rango sea "un año completo" (el nombre sugiere más de lo que valida).

**Evidencia**
- [backend/tests/test_routes.py](backend/tests/test_routes.py) líneas 173-189 (condicional en la línea 182), 133-141 y 12-16.

**Riesgo de ignorarlo**
- Los nombres de las pruebas dan una cobertura que no existe; una regresión en el filtro semanal o en las alertas no las haría fallar.

**Regla para futuros cambios**
- El nombre de una prueba describe lo que aserta. Si el nombre menciona un filtro, la prueba compara contra el resultado esperado de ese filtro.
- Se evitan las aserciones dentro de `if`; si el resultado puede ser vacío, se fijan datos de entrada para que no lo sea.

### H-16 · El frontend solo prueba funciones puras

**Qué se observó**
- Hay un único archivo de pruebas de frontend, con 5 pruebas sobre `computeKPIs`, `computeMonthlyData` y los formateadores.
- No hay pruebas de `App` (estados de carga y error), de los componentes ni de la zona horaria.
- `computeMonthlyData` se prueba con días 3, 5 y 8; no hay un caso del día 1 ni de zonas horarias (H-04).

**Evidencia**
- [frontend/src/lib/financial-utils.test.ts](frontend/src/lib/financial-utils.test.ts) líneas 36, 47, 64, 107 y 111 (las únicas pruebas) y fechas en líneas 67-86.
- `find` de archivos `*.test.*` y `test_*.py`: solo este y [backend/tests/test_routes.py](backend/tests/test_routes.py).

**Riesgo de ignorarlo**
- Los comportamientos de H-01, H-03 y H-18 no tienen ninguna prueba que los proteja.

**Regla para futuros cambios**
- Cada corrección de un hallazgo de este documento añade una prueba que falle sin la corrección.
- Una prueba de agrupación por fechas incluye el día 1 del mes (ver H-04).

### H-17 · Ninguna suite se ha ejecutado en esta revisión

**Qué se observó**
- Las suites de backend (15 pruebas) y frontend (5 pruebas), el lint y `tsc -b` están registrados como pendientes en `verification.md`.
- Las conclusiones sobre pruebas de este documento (H-14 a H-16) se basan en leer el código, no en resultados de ejecución.

**Evidencia**
- [verification.md](verification.md), sección "Resultados de ejecución" (fila "Suites de pruebas") y filas 31-36.

**Riesgo de ignorarlo**
- No se sabe si las pruebas pasan hoy; el rango de fechas cambia con el día (H-01) y puede afectarlas.

**Regla para futuros cambios**
- Ninguna tarea se da por terminada sin los resultados de `pytest`, `npm run test`, `npm run lint` y `npx tsc -b` registrados en `verification.md` con la fecha de ejecución.

---

## 5. Interfaz

### H-18 · Mensaje de error en español, sin detalle, en una interfaz en inglés

**Qué se observó**
- Cuando falla la petición, la aplicación muestra un texto fijo en español; el resto de la interfaz está en inglés (títulos, tarjetas, gráficos).
- El `catch` descarta el error original; el código HTTP que lanza `fetchFinancialData` nunca llega a la interfaz ni a la consola.

**Evidencia**
- [frontend/src/App.tsx](frontend/src/App.tsx) líneas 17-19 (se lanza el error con el estado HTTP), 35-39 (se descarta) y 51-55 (se muestra).
- [frontend/src/components/dashboard/kpi-row.tsx](frontend/src/components/dashboard/kpi-row.tsx) (etiquetas en inglés) y [frontend/index.html](frontend/index.html) línea 2 (`lang="en"`).

**Riesgo de ignorarlo**
- Los fallos de red o del backend son difíciles de diagnosticar (H-13): el mensaje es el mismo para un 500, un 404 o un proxy sin destino.
- El idioma mezclado resta coherencia al producto.

**Regla para futuros cambios**
- Los errores se registran (`console.error`) con su causa antes de mostrar un mensaje al usuario.
- Los textos de la interfaz usan un solo idioma por pantalla y se definen en un único lugar.

---

## 6. Documentación y proceso

### H-19 · `AGENTS.md` referencia directorios que no existen

**Qué se observó**
- `AGENTS.md` ordena revisar `./.agents/rules`, `./.agents/skills` y `./memory-bank`. Ninguno existe en el repositorio.
- `README.md` pide crearlos como parte de los pasos recomendados.

**Evidencia**
- [AGENTS.md](AGENTS.md) líneas 5-13.
- [README.md](README.md) líneas 24-37.

**Riesgo de ignorarlo**
- Los agentes buscan reglas y memoria que no están; las convenciones del proyecto (como las reglas de este documento) no se aplican de forma consistente.

**Regla para futuros cambios**
- Las reglas de este documento se trasladan a `./.agents/rules/<tema>.md` antes de la siguiente tarea de implementación. Al empezar una tarea, se comprueba que el directorio existe y se lee.
- Si `./memory-bank` se crea, registra primero H-01, que es la decisión más importante sobre el rango de datos.

### H-20 · El informe de verificación afirmaba cosas sin respaldo

**Qué se observó**
- La primera versión de [verification.md](verification.md) marcaba ✅ afirmaciones que el código contradecía: `BarChart` en lugar de `LineChart`, un "Docker healthcheck" inexistente, 10 pruebas cuando hay 15, y un rango "2024" que el backend no produce.
- La mayoría de los números de línea de `routes.py` y `package.json` no coincidían con los archivos.
- Las correcciones se hicieron después de una segunda lectura del código y de los resultados de Codespaces.

**Evidencia**
- [verification.md](verification.md) filas 8, 23, 31, 44 y 49, y la sección "Resultados de ejecución".
- [frontend/src/components/dashboard/income-outcome-chart.tsx](frontend/src/components/dashboard/income-outcome-chart.tsx) línea 6 y [docker-compose.yml](docker-compose.yml) (sin `healthcheck`).

**Riesgo de ignorarlo**
- Un informe con ✅ falsos da una confianza que el proyecto no tiene y lleva a decisiones sobre datos incorrectos.

**Regla para futuros cambios**
- Cada ✅ cita un archivo con su línea o un resultado de ejecución con fecha. Sin ese respaldo, la afirmación es ❓.
- Al cambiar un archivo citado, se vuelven a comprobar las líneas que lo mencionan en `verification.md`.

---

## Pendiente de comprobar

| Tema | Qué comprobar | Hallazgo |
|------|---------------|----------|
| Zona horaria | Cargar el dashboard con `TZ=America/Los_Angeles` y comparar los totales mensuales con los de UTC | H-04 |
| Concurrencia | Lanzar peticiones simultáneas a `/api/metrics` y comparar las respuestas | H-05 |
| Pruebas | Ejecutar `pytest`, `npm run test`, `npm run lint` y `npx tsc -b`; confirmar si H-14 reproduce los valores 0 | H-14, H-17 |
| API | Probar `/health`, `/api/metrics` (cantidad de registros) y los endpoints `summary`, `categories/top`, `comparison`, `alerts`, `/b2b` y `/b2c` | H-06, H-11 |
| Interfaz | Detener el backend y comprobar el mensaje de error; confirmar que los dos gráficos se renderizan | H-18 |
| CORS | Enviar una petición con `Origin` distinto y revisar las cabeceras de respuesta | H-10 |
| Configuración | Revisar `frontend/.env.example` (excluido por política de la organización) | H-13 |

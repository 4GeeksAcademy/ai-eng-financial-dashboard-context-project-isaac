# Regla: verificar la salud de la API

## Alcance

Aplica al documentar o verificar el arranque del dashboard: README, `verification.md`, informes de validación y cualquier afirmación del tipo «la aplicación está en marcha» o «el backend funciona».

También aplica al cambiar `docker-compose.yml`, los `Dockerfile` o la ruta `GET /health`, porque modifican lo que significan estas comprobaciones.

## Regla

1. Comprueba el estado de los contenedores con `docker compose ps`. Esto solo indica que los procesos de los servicios `frontend` y `backend` están levantados.
2. Comprueba la respuesta del backend con una petición a `/health`:
   ```bash
   curl -i http://localhost:8000/health
   ```
   Se espera HTTP 200 y el cuerpo `{"status": "ok"}`. Esto indica que la aplicación FastAPI atiende peticiones.
3. Son dos comprobaciones distintas y ninguna sustituye a la otra. Un contenedor `Up` no prueba que la API responda, y un `/health` correcto no prueba que el frontend esté sirviendo. Documenta ambas por separado, con el comando y el resultado obtenido.
4. `docker-compose.yml` no define ningún `healthcheck`. Por eso `docker compose ps` no mostrará el estado `healthy` y no debe citarse como prueba de salud de la API. No afirmes que Compose vigila `/health`.
5. `/health` solo devuelve un estado fijo. No consulta datos ni valida el período; para eso, aplica `periodo-del-dashboard.md`.
6. Si añades un `healthcheck` a Compose, actualiza esta regla y la documentación que la cite.

## Justificación

- Compose arranca los servicios, pero sin `healthcheck` no sabe si la API responde. `depends_on` del frontend solo ordena el inicio y no espera a que el backend esté listo.
- El backend se ejecuta con `--reload` y `debugpy`, así que el proceso puede estar levantado mientras la aplicación se reinicia o falla al importar. Solo una petición real lo detecta.
- Separar las dos comprobaciones evita informes que den por sano el arranque con solo ver un contenedor `Up`.

## Referencias al código

- `docker-compose.yml`: servicios `frontend` (puerto 5173, `depends_on: backend`) y `backend` (puertos 8000 y 5678). Ninguno tiene `healthcheck`.
- `backend/app/routes.py`, líneas 243-245: `@router.get("/health")`, función `health()`, devuelve `{"status": "ok"}`.
- `backend/app/main.py`: registra el router con `app.include_router(router)`, sin prefijo, por lo que la ruta es `/health` y no `/api/health`.
- `backend/tests/test_routes.py`: `test_health_endpoint_returns_ok` comprueba el código 200 y el cuerpo.
- `backend/Dockerfile`: `CMD` con `debugpy` y `uvicorn --reload`, sin `HEALTHCHECK`.

## Cómo verificar

1. Con la aplicación en marcha:
   ```bash
   docker compose ps
   ```
   Anota qué servicios aparecen en ejecución (sin estado de salud: no hay `healthcheck`).
2. Pide la salud al backend:
   ```bash
   curl -i http://localhost:8000/health
   ```
   Anota el código HTTP y el cuerpo.
3. Registra ambos resultados por separado, con la fecha de ejecución.

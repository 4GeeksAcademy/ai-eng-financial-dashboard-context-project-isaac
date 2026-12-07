# Validación de reglas — Fase 3

## H-01 — Período del dashboard

- **Regla aplicada:** `.agents/rules/periodo-del-dashboard.md`, adjunta al chat de Copilot.
- **Tarea:** Revisar la nota sobre cómo comprobar el período real de los datos en `README.es.md`.
- **Evidencia de ejecución (2026-12-07):** Copilot ejecutó `curl -s -m 5 http://localhost:8000/api/metrics/facets`. La API devolvió `min_date=2025-12-02` y `max_date=2026-11-27`.
- **Comparación:** Copilot comprobó que `frontend/src/App.tsx:49` usa el rótulo fijo `2024 - Full Year`. Ese rótulo también se había observado en Chrome durante la fase 1.
- **Registro:** La discrepancia ya figura en `verification.md`, sección «Conclusiones», línea 396.
- **Resultado:** La regla orientó la revisión. Copilot conservó la nota de `README.es.md` porque ya explicaba cómo obtener el rango real y advertía sobre el rótulo fijo.

## Salud de la API

- **Regla:** `.agents/rules/verificar-salud-api.md`.
- **Tarea:** Revisar las instrucciones de arranque de `README.es.md` y comprobar el backend en Codespaces.
- **Evidencia:** `docker compose ps` mostró los contenedores en estado `Up`. La petición a `http://localhost:8000/health` devolvió HTTP 200 y `{"status":"ok"}`.
- **Resultado:** Copilot registró las dos comprobaciones por separado y añadió la sección «Cómo comprobar que la aplicación está en marcha» a `README.es.md`.
## Accesibilidad de los gráficos — 2026-12-07

- Skill aplicada: `accessibility`.
- Antes: cada gráfico tenía dos paradas de Tab. Las flechas solo respondían en la parada interna de Recharts.
- Cambio: cada gráfico tiene un único elemento enfocable, con un nombre accesible vinculado a su encabezado, una descripción textual y un contorno de foco visible.
- Prueba manual en Chrome: pulsé Tab sin usar el mouse y el foco se detuvo una sola vez en «Income vs. Outcome» y una sola vez en «Profit Margin %». En ambos, las flechas izquierda y derecha cambiaron el mes y los valores del tooltip.
- Compilación: Copilot reportó que `tsc -b && vite build` terminó sin errores.
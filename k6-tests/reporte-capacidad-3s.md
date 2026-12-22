# Reporte de Capacidad de Usuarios Concurrentes (Limite <= 3 segundos)

- **Backend evaluado:** `http://localhost:8080`
- **Duración por escalón:** 15s
- **Criterio de aceptación:** tiempo de respuesta `p(95) <= 3000 ms` y tasa de error `< 1%`

| Usuarios Concurrentes (VUs) | Promedio (ms) | p(95) (ms) | Máximo (ms) | Errores (%) | Estado (<= 3s) |
|---:|---:|---:|---:|---:|---|
| 50 | 8.3 | 23.2 | 84.4 | 0.00% | SOPORTA |
| 100 | 11.9 | 36.2 | 224.9 | 0.00% | SOPORTA |
| 150 | 14.8 | 55.6 | 311.4 | 0.00% | SOPORTA |

## Conclusión
- **Capacidad soportada garantizando p(95) <= 3s y < 1% error:** **150 usuarios concurrentes**
- **Capacidad soportada sin que NINGUNA petición pase de 3s (max <= 3s):** **150 usuarios concurrentes**

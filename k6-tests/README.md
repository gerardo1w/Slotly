# Pruebas de Concurrencia con k6 (`Backeng-RC`)

Scripts de carga, condición de carrera y estrés para el backend de Reserva de Canchas.

## Requisitos previos
1. Tener MySQL activo (`reserva_canchas`).
2. Tener el backend corriendo en `http://localhost:8080`.
3. Tener `k6` instalado (`k6 version`).

## Comandos de ejecución (desde la raíz del proyecto)

### 1. Carga concurrente de lectura (20 → 50 VUs)
```powershell
k6 run k6-tests/01-load-lectura.js
```

### 2. Condición de carrera: doble reserva simultánea (20 VUs al mismo turno)
```powershell
k6 run k6-tests/02-race-double-booking.js
```
Opciones útiles:
- Cambiar cantidad de usuarios simultáneos:
  ```powershell
  k6 run -e VUS=30 k6-tests/02-race-double-booking.js
  ```
- Borrar automáticamente los registros creados al terminar:
  ```powershell
  k6 run -e CLEANUP=true k6-tests/02-race-double-booking.js
  ```

### 3. Estrés con flujo mixto (leer → reservar → cancelar → eliminar)
```powershell
k6 run k6-tests/03-stress-flujo-mixto.js
```

### 4. Reporte de capacidad máxima (tiempo de respuesta <= 3 segundos)
```powershell
k6 run k6-tests/04-capacidad-3s.js
```
Genera la tabla en consola y guarda automáticamente el reporte en `k6-tests/reporte-capacidad-3s.md`.

## Probar contra otro entorno (ej. Railway)
```powershell
k6 run -e BASE_URL=https://tu-backend.up.railway.app -e AUTH_TOKEN=tu-token k6-tests/01-load-lectura.js
```

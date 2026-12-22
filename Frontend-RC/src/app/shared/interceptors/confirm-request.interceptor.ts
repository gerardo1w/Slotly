import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { EMPTY } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { ConfirmDialogOptions, ConfirmDialogService } from '../services/confirm-dialog.service';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'DELETE', 'PATCH']);

export function buildConfirmOptions(method: string, url: string): ConfirmDialogOptions {
  const upperMethod = method.toUpperCase();
  const lowerUrl = url.toLowerCase();

  if (lowerUrl.includes('/reservas/cancel')) {
    return { title: 'Cancelar reserva', message: '¿Estás seguro de que deseas cancelar esta reserva?', confirmLabel: 'Sí, cancelar', severity: 'danger' };
  }
  if (lowerUrl.includes('/reservas') && upperMethod === 'DELETE') {
    return { title: 'Eliminar reserva', message: '¿Estás seguro de eliminar este registro de reserva?', confirmLabel: 'Sí, eliminar', severity: 'danger' };
  }
  if (lowerUrl.includes('/reservas') && upperMethod === 'POST') {
    return { title: 'Confirmar reserva', message: '¿Deseas registrar esta reserva?', confirmLabel: 'Confirmar', severity: 'info' };
  }
  if (lowerUrl.includes('/canchas') && upperMethod === 'DELETE') {
    return { title: 'Eliminar cancha', message: '¿Estás seguro de eliminar esta cancha?', confirmLabel: 'Sí, eliminar', severity: 'danger' };
  }
  if (lowerUrl.includes('/canchas') && upperMethod === 'PUT') {
    return { title: 'Actualizar cancha', message: '¿Deseas guardar los cambios de esta cancha?', confirmLabel: 'Guardar', severity: 'warning' };
  }
  if (lowerUrl.includes('/canchas') && upperMethod === 'POST') {
    return { title: 'Crear cancha', message: '¿Deseas registrar esta nueva cancha?', confirmLabel: 'Registrar', severity: 'info' };
  }
  if (lowerUrl.includes('/complejos/approve')) {
    return { title: 'Aprobar complejo', message: '¿Deseas aprobar este complejo deportivo?', confirmLabel: 'Aprobar', severity: 'info' };
  }
  if (lowerUrl.includes('/complejos') && upperMethod === 'PUT') {
    return { title: 'Actualizar local', message: '¿Deseas guardar los cambios del complejo deportivo?', confirmLabel: 'Guardar', severity: 'warning' };
  }
  if (lowerUrl.includes('/transacciones')) {
    return { title: 'Registrar movimiento', message: '¿Deseas registrar esta transacción financiera?', confirmLabel: 'Registrar', severity: 'info' };
  }
  if (lowerUrl.includes('/cierres')) {
    return { title: 'Cerrar caja', message: '¿Deseas generar el cierre de caja actual?', confirmLabel: 'Cerrar caja', severity: 'warning' };
  }
  if (lowerUrl.includes('/usuarios/toggle-block')) {
    return { title: 'Estado del usuario', message: '¿Deseas cambiar el estado de bloqueo de este usuario?', confirmLabel: 'Confirmar', severity: 'danger' };
  }
  if (lowerUrl.includes('/usuarios/subscribe')) {
    return { title: 'Cambiar plan', message: '¿Deseas actualizar la suscripción del usuario?', confirmLabel: 'Confirmar', severity: 'info' };
  }
  if (lowerUrl.includes('/usuarios') && upperMethod === 'POST') {
    return { title: 'Confirmar registro', message: '¿Deseas registrar esta nueva cuenta?', confirmLabel: 'Registrarse', severity: 'info' };
  }

  return {
    title: 'Confirmar acción',
    message: '¿Deseas continuar con esta operación?',
    confirmLabel: 'Confirmar',
    severity: upperMethod === 'DELETE' ? 'danger' : 'info'
  };
}

export const confirmRequestInterceptor: HttpInterceptorFn = (req, next) => {
  const method = req.method.toUpperCase();
  if (!MUTATING_METHODS.has(method) || req.url.toLowerCase().includes('/usuarios/login')) {
    return next(req);
  }

  const confirmDialog = inject(ConfirmDialogService);
  const options = buildConfirmOptions(method, req.url);

  return confirmDialog.confirm(options).pipe(
    switchMap(confirmed => (confirmed ? next(req) : EMPTY))
  );
};

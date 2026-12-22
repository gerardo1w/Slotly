import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { EMPTY } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { ConfirmDialogOptions, ConfirmDialogService } from '../services/confirm-dialog.service';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'DELETE', 'PATCH']);

interface ConfirmRule {
  path: string;
  method?: string;
  options: ConfirmDialogOptions;
}

const CONFIRM_RULES: ConfirmRule[] = [
  { path: '/reservas/cancel', options: { title: 'Cancelar reserva', message: '¿Estás seguro de que deseas cancelar esta reserva?', confirmLabel: 'Sí, cancelar', severity: 'danger' } },
  { path: '/reservas', method: 'DELETE', options: { title: 'Eliminar reserva', message: '¿Estás seguro de eliminar este registro de reserva?', confirmLabel: 'Sí, eliminar', severity: 'danger' } },
  { path: '/reservas', method: 'POST', options: { title: 'Confirmar reserva', message: '¿Deseas registrar esta reserva?', confirmLabel: 'Confirmar', severity: 'info' } },
  { path: '/canchas', method: 'DELETE', options: { title: 'Eliminar cancha', message: '¿Estás seguro de eliminar esta cancha?', confirmLabel: 'Sí, eliminar', severity: 'danger' } },
  { path: '/canchas', method: 'PUT', options: { title: 'Actualizar cancha', message: '¿Deseas guardar los cambios de esta cancha?', confirmLabel: 'Guardar', severity: 'warning' } },
  { path: '/canchas', method: 'POST', options: { title: 'Crear cancha', message: '¿Deseas registrar esta nueva cancha?', confirmLabel: 'Registrar', severity: 'info' } },
  { path: '/complejos/approve', options: { title: 'Aprobar complejo', message: '¿Deseas aprobar este complejo deportivo?', confirmLabel: 'Aprobar', severity: 'info' } },
  { path: '/complejos', method: 'PUT', options: { title: 'Actualizar local', message: '¿Deseas guardar los cambios del complejo deportivo?', confirmLabel: 'Guardar', severity: 'warning' } },
  { path: '/transacciones', options: { title: 'Registrar movimiento', message: '¿Deseas registrar esta transacción financiera?', confirmLabel: 'Registrar', severity: 'info' } },
  { path: '/cierres', options: { title: 'Cerrar caja', message: '¿Deseas generar el cierre de caja actual?', confirmLabel: 'Cerrar caja', severity: 'warning' } },
  { path: '/usuarios/toggle-block', options: { title: 'Estado del usuario', message: '¿Deseas cambiar el estado de bloqueo de este usuario?', confirmLabel: 'Confirmar', severity: 'danger' } },
  { path: '/usuarios/subscribe', options: { title: 'Cambiar plan', message: '¿Deseas actualizar la suscripción del usuario?', confirmLabel: 'Confirmar', severity: 'info' } },
  { path: '/usuarios', method: 'POST', options: { title: 'Confirmar registro', message: '¿Deseas registrar esta nueva cuenta?', confirmLabel: 'Registrarse', severity: 'info' } }
];

export function buildConfirmOptions(method: string, url: string): ConfirmDialogOptions {
  const upperMethod = method.toUpperCase();
  const lowerUrl = url.toLowerCase();

  const matchedRule = CONFIRM_RULES.find(
    rule => lowerUrl.includes(rule.path) && (!rule.method || rule.method === upperMethod)
  );

  if (matchedRule) {
    return matchedRule.options;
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

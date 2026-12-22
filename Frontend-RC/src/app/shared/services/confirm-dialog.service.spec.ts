import { TestBed } from '@angular/core/testing';
import { ConfirmDialogService, ConfirmDialogState } from './confirm-dialog.service';

describe('ConfirmDialogService', () => {
  let service: ConfirmDialogService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ConfirmDialogService);
  });

  it('debería abrir el diálogo y emitir true al aceptar', () => {
    let state: ConfirmDialogState | null = null;
    service.state$.subscribe(s => { state = s; });

    let result: boolean | undefined;
    service.confirm({ title: 'Test', message: '¿Continuar?' }).subscribe(r => { result = r; });

    expect(state).toBeTruthy();
    service.accept();

    expect(result).toBeTrue();
    expect(state).toBeNull();
  });

  it('debería emitir false al rechazar y cerrar diálogo previo si se abre otro', () => {
    let firstResult: boolean | undefined;
    let secondResult: boolean | undefined;

    service.confirm({ title: 'Uno', message: 'M1', severity: 'danger' }).subscribe(r => { firstResult = r; });
    service.confirm({ title: 'Dos', message: 'M2', confirmLabel: 'Ok', cancelLabel: 'No' }).subscribe(r => { secondResult = r; });

    expect(firstResult).toBeFalse();

    service.reject();
    expect(secondResult).toBeFalse();
  });
});

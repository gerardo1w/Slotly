import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { buildConfirmOptions, confirmRequestInterceptor } from './confirm-request.interceptor';
import { ConfirmDialogService } from '../services/confirm-dialog.service';

describe('confirmRequestInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let confirmDialog: ConfirmDialogService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([confirmRequestInterceptor])),
        provideHttpClientTesting()
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    confirmDialog = TestBed.inject(ConfirmDialogService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('debería dejar pasar peticiones GET y login sin confirmación', () => {
    let canchasRes: unknown;
    let loginRes: unknown;
    http.get('/api/canchas').subscribe(res => { canchasRes = res; });
    httpMock.expectOne('/api/canchas').flush([]);

    http.post('/api/usuarios/login', {}).subscribe(res => { loginRes = res; });
    httpMock.expectOne('/api/usuarios/login').flush({});

    expect(canchasRes).toEqual([]);
    expect(loginRes).toEqual({});
  });

  it('debería enviar petición POST cuando el usuario confirma', () => {
    let done = false;
    http.post('/api/reservas', { pitchId: 'p1' }).subscribe(() => { done = true; });

    httpMock.expectNone('/api/reservas');
    confirmDialog.accept();

    const req = httpMock.expectOne('/api/reservas');
    req.flush({ id: 'b1' });
    expect(done).toBeTrue();
  });

  it('debería cancelar petición DELETE cuando el usuario rechaza', () => {
    let completed = false;
    http.delete('/api/canchas/p1').subscribe({ complete: () => { completed = true; } });

    confirmDialog.reject();
    httpMock.expectNone('/api/canchas/p1');
    expect(completed).toBeTrue();
  });

  it('buildConfirmOptions debería generar mensajes adecuados por endpoint', () => {
    expect(buildConfirmOptions('PUT', '/api/reservas/cancel').severity).toBe('danger');
    expect(buildConfirmOptions('DELETE', '/api/reservas/1').severity).toBe('danger');
    expect(buildConfirmOptions('POST', '/api/reservas').title).toBe('Confirmar reserva');
    expect(buildConfirmOptions('DELETE', '/api/canchas/1').severity).toBe('danger');
    expect(buildConfirmOptions('PUT', '/api/canchas').severity).toBe('warning');
    expect(buildConfirmOptions('POST', '/api/canchas').title).toBe('Crear cancha');
    expect(buildConfirmOptions('POST', '/api/complejos/approve').title).toBe('Aprobar complejo');
    expect(buildConfirmOptions('PUT', '/api/complejos').severity).toBe('warning');
    expect(buildConfirmOptions('POST', '/api/transacciones').title).toBe('Registrar movimiento');
    expect(buildConfirmOptions('POST', '/api/cierres').severity).toBe('warning');
    expect(buildConfirmOptions('POST', '/api/usuarios/toggle-block').severity).toBe('danger');
    expect(buildConfirmOptions('POST', '/api/usuarios/subscribe').title).toBe('Cambiar plan');
    expect(buildConfirmOptions('POST', '/api/usuarios').title).toBe('Confirmar registro');
    expect(buildConfirmOptions('DELETE', '/api/otro').severity).toBe('danger');
    expect(buildConfirmOptions('POST', '/api/otro').severity).toBe('info');
  });
});

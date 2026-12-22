import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpRequest, HttpHandlerFn, HttpResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { MockDataService } from '../shared/services/mock-data.service';
import { environment } from '../environments/environment';

describe('authInterceptor', () => {
  let mockServiceSpy: jasmine.SpyObj<MockDataService>;
  const base = environment.urlBase;
  const passthroughNext: HttpHandlerFn = () => of(new HttpResponse({ status: 200 }));

  beforeEach(() => {
    mockServiceSpy = jasmine.createSpyObj('MockDataService', [
      'getUsers', 'getComplexes', 'getApprovedComplexes', 'approveComplex',
      'getPitches', 'getPitchesByComplex', 'addPitch', 'updatePitch', 'deletePitch',
      'getBookings', 'getBookingsByClient', 'getBookingsByComplex', 'createBooking', 'cancelBooking',
      'subscribeToPro', 'toggleBlockUser', 'register',
      'getTransactionsByComplex', 'addTransaction',
      'getClosuresByComplex', 'doCashClosure'
    ]);

    TestBed.configureTestingModule({
      providers: [{ provide: MockDataService, useValue: mockServiceSpy }]
    });

    // Forzamos el modo mock solo durante estos tests
    environment.useMockBackend = true;
  });

  afterEach(() => {
    environment.useMockBackend = false;
    localStorage.removeItem('access_token');
  });

  // El interceptor usa delay(300)/delay(200) internamente, así que hay que
  // avanzar el reloj virtual de fakeAsync con tick() antes de leer el resultado.
  function run(req: HttpRequest<any>): any {
    let result: any;
    TestBed.runInInjectionContext(() => {
      authInterceptor(req, passthroughNext).subscribe({
        next: res => (result = res),
        error: err => (result = err)
      });
    });
    tick(300);
    return result;
  }

  it('GET /complejos devuelve la lista de complejos', fakeAsync(() => {
    mockServiceSpy.getComplexes.and.returnValue(of([{ id: 'c1' } as any]));
    const res = run(new HttpRequest('GET', `${base}/complejos`));
    expect(res.body).toHaveSize(1);
  }));

  it('GET /complejos/approved devuelve solo los aprobados', fakeAsync(() => {
    mockServiceSpy.getApprovedComplexes.and.returnValue(of([]));
    run(new HttpRequest('GET', `${base}/complejos/approved`));
    expect(mockServiceSpy.getApprovedComplexes).toHaveBeenCalled();
  }));

  it('POST /complejos/approve aprueba un complejo', fakeAsync(() => {
    const res = run(new HttpRequest('POST', `${base}/complejos/approve`, { complexId: 'c1' }));
    expect(mockServiceSpy.approveComplex).toHaveBeenCalledWith('c1');
    expect(res.body.success).toBeTrue();
  }));

  it('GET /canchas sin complexId devuelve todas las canchas', fakeAsync(() => {
    mockServiceSpy.getPitches.and.returnValue(of([]));
    run(new HttpRequest('GET', `${base}/canchas`));
    expect(mockServiceSpy.getPitches).toHaveBeenCalled();
  }));

  it('GET /canchas?complexId=c1 filtra por complejo', fakeAsync(() => {
    mockServiceSpy.getPitchesByComplex.and.returnValue(of([]));
    run(new HttpRequest('GET', `${base}/canchas?complexId=c1`));
    expect(mockServiceSpy.getPitchesByComplex).toHaveBeenCalledWith('c1');
  }));

  it('POST /canchas agrega una cancha', fakeAsync(() => {
    const body = { name: 'Cancha 1' };
    const res = run(new HttpRequest('POST', `${base}/canchas`, body));
    expect(mockServiceSpy.addPitch).toHaveBeenCalledWith(body as any);
    expect(res.status).toBe(201);
  }));

  it('PUT /canchas actualiza una cancha', fakeAsync(() => {
    const body = { id: 'p1' };
    run(new HttpRequest('PUT', `${base}/canchas`, body));
    expect(mockServiceSpy.updatePitch).toHaveBeenCalledWith(body as any);
  }));

  it('DELETE /canchas/:id elimina una cancha', fakeAsync(() => {
    run(new HttpRequest('DELETE', `${base}/canchas/p1`));
    expect(mockServiceSpy.deletePitch).toHaveBeenCalledWith('p1');
  }));

  it('GET /reservas?clientEmail filtra por cliente', fakeAsync(() => {
    mockServiceSpy.getBookingsByClient.and.returnValue(of([]));
    run(new HttpRequest('GET', `${base}/reservas?clientEmail=a@a.com`));
    expect(mockServiceSpy.getBookingsByClient).toHaveBeenCalledWith('a@a.com');
  }));

  it('GET /reservas?complexId filtra por complejo', fakeAsync(() => {
    mockServiceSpy.getBookingsByComplex.and.returnValue(of([]));
    run(new HttpRequest('GET', `${base}/reservas?complexId=c1`));
    expect(mockServiceSpy.getBookingsByComplex).toHaveBeenCalledWith('c1');
  }));

  it('GET /reservas sin filtros devuelve todas', fakeAsync(() => {
    mockServiceSpy.getBookings.and.returnValue(of([]));
    run(new HttpRequest('GET', `${base}/reservas`));
    expect(mockServiceSpy.getBookings).toHaveBeenCalled();
  }));

  it('POST /reservas crea una reserva exitosamente', fakeAsync(() => {
    mockServiceSpy.createBooking.and.returnValue(of({ id: 'b1' } as any));
    const res = run(new HttpRequest('POST', `${base}/reservas`, {}));
    expect(res.status).toBe(201);
  }));

  it('POST /reservas devuelve 400 si createBooking falla', fakeAsync(() => {
    mockServiceSpy.createBooking.and.returnValue(throwError(() => 'Cancha no disponible'));
    const res = run(new HttpRequest('POST', `${base}/reservas`, {}));
    expect(res.status).toBe(400);
    expect(res.error).toBe('Cancha no disponible');
  }));

  it('PUT /reservas/cancel cancela una reserva', fakeAsync(() => {
    run(new HttpRequest('PUT', `${base}/reservas/cancel`, { bookingId: 'b1' }));
    expect(mockServiceSpy.cancelBooking).toHaveBeenCalledWith('b1');
  }));

  it('GET /usuarios devuelve la lista de usuarios', fakeAsync(() => {
    mockServiceSpy.getUsers.and.returnValue(of([]));
    run(new HttpRequest('GET', `${base}/usuarios`));
    expect(mockServiceSpy.getUsers).toHaveBeenCalled();
  }));

  it('POST /usuarios/subscribe activa el plan pro', fakeAsync(() => {
    run(new HttpRequest('POST', `${base}/usuarios/subscribe`, { userId: 'u1' }));
    expect(mockServiceSpy.subscribeToPro).toHaveBeenCalledWith('u1');
  }));

  it('POST /usuarios/toggle-block bloquea/desbloquea un usuario', fakeAsync(() => {
    run(new HttpRequest('POST', `${base}/usuarios/toggle-block`, { userId: 'u1' }));
    expect(mockServiceSpy.toggleBlockUser).toHaveBeenCalledWith('u1');
  }));

  it('POST /usuarios registra un usuario nuevo exitosamente', fakeAsync(() => {
    mockServiceSpy.register.and.returnValue(of({ id: 'u2' } as any));
    const res = run(new HttpRequest('POST', `${base}/usuarios`, { name: 'A', email: 'a@a.com', role: 'client' }));
    expect(res.status).toBe(201);
  }));

  it('POST /usuarios devuelve 400 si el registro falla', fakeAsync(() => {
    mockServiceSpy.register.and.returnValue(throwError(() => 'Email ya registrado'));
    const res = run(new HttpRequest('POST', `${base}/usuarios`, { name: 'A', email: 'a@a.com', role: 'client' }));
    expect(res.status).toBe(400);
  }));

  it('GET /transacciones devuelve las transacciones del complejo', fakeAsync(() => {
    mockServiceSpy.getTransactionsByComplex.and.returnValue(of([]));
    run(new HttpRequest('GET', `${base}/transacciones?complexId=c1`));
    expect(mockServiceSpy.getTransactionsByComplex).toHaveBeenCalledWith('c1');
  }));

  it('POST /transacciones agrega una transacción', fakeAsync(() => {
    run(new HttpRequest('POST', `${base}/transacciones`, {}));
    expect(mockServiceSpy.addTransaction).toHaveBeenCalled();
  }));

  it('GET /cierres devuelve los cierres del complejo', fakeAsync(() => {
    mockServiceSpy.getClosuresByComplex.and.returnValue(of([]));
    run(new HttpRequest('GET', `${base}/cierres?complexId=c1`));
    expect(mockServiceSpy.getClosuresByComplex).toHaveBeenCalledWith('c1');
  }));

  it('POST /cierres hace un cierre de caja exitoso', fakeAsync(() => {
    mockServiceSpy.doCashClosure.and.returnValue(of({ id: 'cl1' } as any));
    const res = run(new HttpRequest('POST', `${base}/cierres`, { complexId: 'c1', closedBy: 'u1' }));
    expect(res.status).toBe(201);
  }));

  it('POST /cierres devuelve 400 si el cierre falla', fakeAsync(() => {
    mockServiceSpy.doCashClosure.and.returnValue(throwError(() => 'Ya existe un cierre hoy'));
    const res = run(new HttpRequest('POST', `${base}/cierres`, { complexId: 'c1', closedBy: 'u1' }));
    expect(res.status).toBe(400);
  }));

  it('agrega el header Authorization cuando hay token guardado', (done) => {
    localStorage.setItem('access_token', 'abc123');
    environment.useMockBackend = false;
    const req = new HttpRequest('GET', '/api/otra-cosa');
    const next: HttpHandlerFn = (r) => {
      expect(r.headers.get('Authorization')).toBe('Bearer abc123');
      return of(new HttpResponse({ status: 200 }));
    };
    TestBed.runInInjectionContext(() => {
      authInterceptor(req, next).subscribe(() => done());
    });
  });

  it('pasa la petición sin modificar si no hay token', (done) => {
    environment.useMockBackend = false;
    const req = new HttpRequest('GET', '/api/otra-cosa');
    const next: HttpHandlerFn = (r) => {
      expect(r.headers.has('Authorization')).toBeFalse();
      return of(new HttpResponse({ status: 200 }));
    };
    TestBed.runInInjectionContext(() => {
      authInterceptor(req, next).subscribe(() => done());
    });
  });
});
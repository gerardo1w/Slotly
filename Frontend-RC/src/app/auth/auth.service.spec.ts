import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { Component } from '@angular/core';
import { AuthService, UserProfile } from './auth.service';
import { provideHttpClient } from '@angular/common/http';

@Component({ standalone: true, template: '' })
class DummyComponent {}

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  const mockProfile: UserProfile = {
    id: 'u-1',
    email: 'juan@gmail.com',
    name: 'Juan Perez',
    role: 'client',
    subscription: 'free'
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([
          { path: 'login', component: DummyComponent },
          { path: 'home', component: DummyComponent }
        ]),
        DummyComponent
      ],
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    if (httpMock) {
      httpMock.verify();
    }
    localStorage.clear();
  });

  it('debería crearse correctamente', () => {
    expect(service).toBeTruthy();
  });

  it('isLoggedIn() debería retornar false cuando no hay token', () => {
    localStorage.removeItem('access_token');
    expect(service.isLoggedIn()).toBeFalse();
  });

  it('isLoggedIn() debería retornar true cuando hay token', () => {
    localStorage.setItem('access_token', 'test-token');
    expect(service.isLoggedIn()).toBeTrue();
  });

  it('getToken() debería retornar null si no hay token', () => {
    localStorage.removeItem('access_token');
    expect(service.getToken()).toBeNull();
  });

  it('getUserProfile() debería obtener los datos decodificados o de localStorage', () => {
    service.updateUserProfile(mockProfile);
    expect(service.getUserProfile()?.email).toBe('juan@gmail.com');
  });

  it('logout() debería limpiar el storage', () => {
    localStorage.setItem('access_token', 'test-token');
    service.logout();
    expect(localStorage.getItem('access_token')).toBeNull();
  });

  it('login() debería guardar tokens, perfil e iniciar temporizador', () => {
    let tokenResult = '';
    service.login('juan@gmail.com', 'pass123').subscribe(res => {
      tokenResult = res.access_token;
    });

    const req = httpMock.expectOne(r => r.url.includes('/usuarios/login'));
    expect(req.request.method).toBe('POST');
    req.flush(mockProfile);

    expect(tokenResult).toContain('header.');
    expect(localStorage.getItem('access_token')).toBeTruthy();
    expect(localStorage.getItem('refresh_token')).toContain('refresh-token-for-u-1');
    expect(service.getUserProfile()?.id).toBe('u-1');

    document.dispatchEvent(new Event('click'));
    service.logout();
  });

  it('login() debería propagar error cuando falla el servidor', () => {
    let status = 0;
    service.login('juan@gmail.com', 'bad').subscribe({
      error: (err) => { status = err.status; }
    });

    const req = httpMock.expectOne(r => r.url.includes('/usuarios/login'));
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(status).toBe(401);
  });

  it('refreshToken() sin refresh_token debería cerrar sesión', () => {
    let emitted = false;
    service.refreshToken().subscribe(() => { emitted = true; });
    expect(emitted).toBeTrue();
    expect(service.getToken()).toBeNull();
  });

  it('refreshToken() con perfil en storage debería renovar el token', fakeAsync(() => {
    localStorage.setItem('refresh_token', 'ref-1');
    localStorage.setItem('user_profile', JSON.stringify(mockProfile));

    let newToken = '';
    service.refreshToken().subscribe(res => { newToken = res.access_token; });
    tick(150);

    expect(newToken).toContain('header.');
    expect(localStorage.getItem('access_token')).toBe(newToken);
  }));

  it('refreshToken() sin perfil en storage debería emitir error 401', fakeAsync(() => {
    localStorage.setItem('refresh_token', 'ref-1');
    localStorage.removeItem('user_profile');

    let errStatus = 0;
    service.refreshToken().subscribe({
      error: (err) => { errStatus = err.status; }
    });
    tick(150);

    expect(errStatus).toBe(401);
  }));

  it('subscribeToPro() debería actualizar el plan solo para el usuario actual', () => {
    service.updateUserProfile({ ...mockProfile });
    service.subscribeToPro('other-id');
    expect(service.getUserProfile()?.subscription).toBe('free');

    service.subscribeToPro('u-1');
    expect(service.getUserProfile()?.subscription).toBe('pro');
  });

  it('debería restaurar sesión desde localStorage y cerrar sesión por inactividad', fakeAsync(() => {
    localStorage.setItem('access_token', 'tok-saved');
    localStorage.setItem('user_profile', JSON.stringify(mockProfile));

    (service as unknown as { restoreSession: () => void }).restoreSession();
    expect(service.getUserProfile()?.email).toBe('juan@gmail.com');

    tick(30 * 60 * 1000 + 10);
    expect(service.getToken()).toBeNull();
  }));
});

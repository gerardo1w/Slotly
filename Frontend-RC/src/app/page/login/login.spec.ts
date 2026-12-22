import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { LoginComponent } from './login';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthService } from '../../auth/auth.service';
import { of, throwError } from 'rxjs';
import { Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['isLoggedIn', 'login', 'getUserProfile']);
    authServiceSpy.isLoggedIn.and.returnValue(false);
    authServiceSpy.getUserProfile.and.returnValue(null);

    await TestBed.configureTestingModule({
      imports: [LoginComponent, RouterTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create LoginComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should toggle tab between login and register', () => {
    expect(component.isLogin).toBeTrue();
    component.toggleTab();
    expect(component.isLogin).toBeFalse();
    component.toggleTab();
    expect(component.isLogin).toBeTrue();
  });

  it('should handle login validation empty fields', () => {
    component.isLogin = true;
    component.email = '';
    component.password = '';
    component.onSubmit();
    expect(component.errorMessage).toBe('Por favor complete todos los campos.');
  });

  it('should handle successful login and redirect user', () => {
    component.isLogin = true;
    component.email = 'test@example.com';
    component.password = 'Pass1234';
    authServiceSpy.login.and.returnValue(of({ access_token: 'tok', refresh_token: 'ref', expires_in: 3600 }));
    authServiceSpy.getUserProfile.and.returnValue({ id: 'u1', name: 'Test', email: 'test@example.com', role: 'client', subscription: 'free' });

    component.onSubmit();
    expect(authServiceSpy.login).toHaveBeenCalledWith('test@example.com', 'Pass1234');
  });

  it('should handle login error response', () => {
    component.isLogin = true;
    component.email = 'test@example.com';
    component.password = 'Pass1234';
    authServiceSpy.login.and.returnValue(throwError(() => ({ error: { listMessage: ['Usuario no existe'] } })));

    component.onSubmit();
    expect(component.errorMessage).toContain('Usuario no existe');
  });

  it('should validate registration required fields', () => {
    component.isLogin = false;
    component.email = '';
    component.onSubmit();
    expect(component.errorMessage).toBe('Por favor complete los campos obligatorios.');
  });

  it('should validate passwords mismatch on register', () => {
    component.isLogin = false;
    component.email = 'test@example.com';
    component.name = 'Juan Perez';
    component.password = 'Password123';
    component.confirmPassword = 'DifferentPassword';

    component.onSubmit();
    expect(component.errorMessage).toBe('Las contraseñas no coinciden.');
  });

  it('should validate owner complex details on register', () => {
    component.isLogin = false;
    component.email = 'owner@example.com';
    component.name = 'Owner Name';
    component.password = 'Pass12345';
    component.confirmPassword = 'Pass12345';
    component.role = 'owner';
    component.complexName = '';

    component.onSubmit();
    expect(component.errorMessage).toBe('Por favor complete los datos de su complejo deportivo.');
  });

  it('should load sport stats and handle API error', () => {
    const httpMock = TestBed.inject(HttpTestingController);
    const initialReq = httpMock.expectOne(r => r.url.includes('/api/canchas'));
    initialReq.flush([
      { sport: 'Fútbol' },
      { sport: 'Vóley' },
      { sport: 'Básquet' },
      { sport: undefined }
    ]);

    expect(component.pitchCountFutbol).toBe(1);
    expect(component.pitchCountVoley).toBe(1);
    expect(component.pitchCountBasquet).toBe(1);

    component.loadSportStats();
    const errReq = httpMock.expectOne(r => r.url.includes('/api/canchas'));
    errReq.flush('err', { status: 500, statusText: 'Server Error' });
    expect(component.pitchCountFutbol).toBe(1);
  });

  it('should validate invalid name, email, password, complex name and phone on register', () => {
    component.isLogin = false;
    component.email = 'test@example.com';
    component.password = 'Pass12345';
    component.confirmPassword = 'Pass12345';

    component.name = 'A1';
    component.onSubmit();
    expect(component.errorMessage).toContain('El nombre debe tener');

    component.name = 'Juan Perez';
    component.email = 'correo-invalido';
    component.onSubmit();
    expect(component.errorMessage).toContain('correo electrónico válido');

    component.email = 'juan@example.com';
    component.password = 'weak';
    component.confirmPassword = 'weak';
    component.onSubmit();
    expect(component.errorMessage).toContain('La contraseña debe tener');

    component.password = 'Pass12345';
    component.confirmPassword = 'Pass12345';
    component.role = 'owner';
    component.complexName = 'AB';
    component.complexAddress = 'Av 1';
    component.complexDistrict = 'Abancay';
    component.complexPhone = '987654321';
    component.onSubmit();
    expect(component.errorMessage).toContain('nombre del complejo');

    component.complexName = 'Complejo Valido';
    component.complexPhone = '12345';
    component.onSubmit();
    expect(component.errorMessage).toContain('teléfono debe empezar con 9');
  });

  it('should register owner successfully and handle registration errors', fakeAsync(() => {
    const httpMock = TestBed.inject(HttpTestingController);
    httpMock.match(r => r.url.includes('/api/canchas')).forEach(r => r.flush([]));

    component.isLogin = false;
    component.name = 'Carlos Dueno';
    component.email = 'carlos@example.com';
    component.password = 'Pass12345';
    component.confirmPassword = 'Pass12345';
    component.role = 'owner';
    component.complexName = 'Complejo Norte';
    component.complexAddress = 'Av Principal 1';
    component.complexDistrict = 'Abancay';
    component.complexPhone = '987654321';

    component.onSubmit();
    const req = httpMock.expectOne(r => r.url.includes('/api/usuarios'));
    req.flush({ email: 'carlos@example.com', listMessage: ['Creado ok'] });
    expect(component.successMessage).toBe('Creado ok');

    tick(2100);
    expect(component.isLogin).toBeTrue();

    // Error branches on register
    component.isLogin = false;
    component.password = 'Pass12345';
    component.confirmPassword = 'Pass12345';
    component.onSubmit();
    httpMock.expectOne(r => r.url.includes('/api/usuarios')).flush({ listMessage: ['Duplicado'] }, { status: 400, statusText: 'Bad Request' });
    expect(component.errorMessage).toBe('Duplicado');

    component.onSubmit();
    httpMock.expectOne(r => r.url.includes('/api/usuarios')).flush('Error texto', { status: 400, statusText: 'Bad Request' });
    expect(component.errorMessage).toBe('Error texto');

    component.onSubmit();
    httpMock.expectOne(r => r.url.includes('/api/usuarios')).flush({ message: 'Error msg' }, { status: 400, statusText: 'Bad Request' });
    expect(component.errorMessage).toBe('Error msg');
  }));

  it('should redirect owner and admin roles and extract varied error formats', () => {
    const router = TestBed.inject(Router);
    const navSpy = spyOn(router, 'navigate');

    authServiceSpy.isLoggedIn.and.returnValue(true);
    authServiceSpy.getUserProfile.and.returnValue({ id: 'o1', name: 'Owner', email: 'o@e.com', role: 'owner', subscription: 'free' });
    component.ngOnInit();
    expect(navSpy).toHaveBeenCalledWith(['/owner']);

    authServiceSpy.getUserProfile.and.returnValue({ id: 'a1', name: 'Admin', email: 'a@e.com', role: 'admin', subscription: 'free' });
    component.ngOnInit();
    expect(navSpy).toHaveBeenCalledWith(['/admin']);

    // Test extractErrorMessage branches via login errors
    component.isLogin = true;
    component.email = 'a@e.com';
    component.password = 'Pass12345';

    authServiceSpy.login.and.returnValue(throwError(() => 'String error'));
    component.onSubmit();
    expect(component.errorMessage).toBe('String error');

    authServiceSpy.login.and.returnValue(throwError(() => ({ error: 'Inner string' })));
    component.onSubmit();
    expect(component.errorMessage).toBe('Inner string');

    authServiceSpy.login.and.returnValue(throwError(() => ({ error: { message: 'Inner msg' } })));
    component.onSubmit();
    expect(component.errorMessage).toBe('Inner msg');

    authServiceSpy.login.and.returnValue(throwError(() => ({ error: { code: 400 } })));
    component.onSubmit();
    expect(component.errorMessage).toContain('400');

    authServiceSpy.login.and.returnValue(throwError(() => ({ listMessage: ['Top list'] })));
    component.onSubmit();
    expect(component.errorMessage).toBe('Top list');

    authServiceSpy.login.and.returnValue(throwError(() => ({ message: 'Top msg' })));
    component.onSubmit();
    expect(component.errorMessage).toBe('Top msg');

    authServiceSpy.login.and.returnValue(throwError(() => null));
    component.onSubmit();
    expect(component.errorMessage).toBe('Credenciales incorrectas.');
  });
});

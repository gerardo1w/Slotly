import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminDashboardComponent } from './admin';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthService } from '../../auth/auth.service';
import { provideHttpClient } from '@angular/common/http';

describe('AdminDashboardComponent', () => {
  let component: AdminDashboardComponent;
  let fixture: ComponentFixture<AdminDashboardComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['getUserProfile']);
    authServiceSpy.getUserProfile.and.returnValue({ id: 'u0', name: 'Admin', email: 'admin@example.com', role: 'admin', subscription: 'pro' });

    await TestBed.configureTestingModule({
      imports: [AdminDashboardComponent, RouterTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDashboardComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create AdminDashboardComponent and load metrics', () => {
    fixture.detectChanges();

    const reqUsers = httpMock.expectOne(r => r.url.includes('/api/usuarios'));
    reqUsers.flush([{ id: 'u1', name: 'User 1', role: 'client', blocked: false }]);

    const reqComplexes = httpMock.expectOne(r => r.url.includes('/api/complejos'));
    reqComplexes.flush([
      { id: 'c1', name: 'Complex 1', status: 'approved' },
      { id: 'c2', name: 'Complex 2', status: 'pending' }
    ]);

    const reqBookings = httpMock.expectOne(r => r.url.includes('/api/reservas'));
    reqBookings.flush([{ id: 'b1', status: 'reserved', price: 100 }]);

    expect(component).toBeTruthy();
    expect(component.totalRegisteredUsers).toEqual(1);
    expect(component.totalComplexesCount).toEqual(2);
    expect(component.approvedComplexesCount).toEqual(1);
    expect(component.pendingComplexesCount).toEqual(1);
    expect(component.globalBilling).toEqual(100);
  });

  it('should approve complex', () => {
    fixture.detectChanges();

    httpMock.expectOne(r => r.url.includes('/api/usuarios')).flush([]);
    httpMock.expectOne(r => r.url.includes('/api/complejos')).flush([{ id: 'c2', name: 'Complex 2', status: 'pending' }]);
    httpMock.expectOne(r => r.url.includes('/api/reservas')).flush([]);

    component.approveComplex('c2');

    const reqApprove = httpMock.expectOne(r => r.url.includes('/complejos/approve'));
    expect(reqApprove.request.method).toBe('POST');
    reqApprove.flush({});

    httpMock.expectOne(r => r.url.includes('/api/usuarios')).flush([]);
    httpMock.expectOne(r => r.url.includes('/api/complejos')).flush([{ id: 'c2', name: 'Complex 2', status: 'approved' }]);
    httpMock.expectOne(r => r.url.includes('/api/reservas')).flush([]);

    expect(component.infoMessage).toContain('aprobado');
  });

  it('should toggle user block status', () => {
    fixture.detectChanges();

    httpMock.expectOne(r => r.url.includes('/api/usuarios')).flush([{ id: 'u1', name: 'User 1', blocked: false }]);
    httpMock.expectOne(r => r.url.includes('/api/complejos')).flush([]);
    httpMock.expectOne(r => r.url.includes('/api/reservas')).flush([]);

    component.toggleBlock('u1');

    const reqBlock = httpMock.expectOne(r => r.url.includes('/usuarios/toggle-block'));
    expect(reqBlock.request.method).toBe('POST');
    reqBlock.flush({});

    httpMock.expectOne(r => r.url.includes('/api/usuarios')).flush([{ id: 'u1', name: 'User 1', blocked: true }]);
    httpMock.expectOne(r => r.url.includes('/api/complejos')).flush([]);
    httpMock.expectOne(r => r.url.includes('/api/reservas')).flush([]);

    expect(component.infoMessage).toBeDefined();
  });
});

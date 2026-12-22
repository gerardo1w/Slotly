import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ComplexComponent } from './complex';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthService } from '../../auth/auth.service';
import { Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

describe('ComplexComponent', () => {
  let component: ComplexComponent;
  let fixture: ComponentFixture<ComplexComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let routerSpy: jasmine.SpyObj<Router>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['getUserProfile', 'logout']);
    authServiceSpy.getUserProfile.and.returnValue({ id: 'u1', name: 'Cliente Prueba', email: 'client@example.com', role: 'client', subscription: 'free' });

    await TestBed.configureTestingModule({
      imports: [ComplexComponent, RouterTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ComplexComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    routerSpy = TestBed.inject(Router) as jasmine.SpyObj<Router>;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create ComplexComponent and load data', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    const reqComplex = httpMock.expectOne(r => r.url.includes('/api/complejos'));
    expect(reqComplex.request.method).toBe('GET');
    reqComplex.flush([{ id: 'c1', name: 'Complejo 1', district: 'Abancay', address: 'Av 1' }]);

    const reqPitches = httpMock.expectOne(r => r.url.includes('/api/canchas'));
    expect(reqPitches.request.method).toBe('GET');
    reqPitches.flush([{ id: 'p1', complexId: 'c1', name: 'Cancha 1', sport: 'Fútbol', active: true }]);

    const reqBookings = httpMock.match(r => r.url.includes('/api/reservas'));
    reqBookings.forEach(req => req.flush([{ id: 'b1', status: 'active' }]));

    expect(component).toBeTruthy();
    expect(component.filteredPitches).toHaveSize(1);
  });

  it('should filter pitches by sport and search term', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    const reqComplex = httpMock.expectOne(r => r.url.includes('/api/complejos'));
    reqComplex.flush([{ id: 'c1', name: 'Complejo Abancay', district: 'Abancay', address: 'Av 1' }]);

    const reqPitches = httpMock.expectOne(r => r.url.includes('/api/canchas'));
    reqPitches.flush([
      { id: 'p1', complexId: 'c1', name: 'Cancha Futbol', sport: 'Fútbol', active: true },
      { id: 'p2', complexId: 'c1', name: 'Cancha Voley', sport: 'Vóley', active: true }
    ]);

    const reqBookings = httpMock.match(r => r.url.includes('/api/reservas'));
    reqBookings.forEach(req => req.flush([]));

    component.setSportFilter('Vóley');
    expect(component.filteredPitches).toHaveSize(1);
    expect(component.filteredPitches[0].sport).toEqual('Vóley');

    component.searchTerm = 'Abancay';
    component.applyFilters();
    expect(component.filteredPitches).toHaveSize(1);
  });

  it('should navigate on actions and logout', () => {
    const navigateSpy = spyOn(routerSpy, 'navigate');

    component.logout();
    expect(authServiceSpy.logout).toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);

    component.navigateToMyBookings();
    expect(navigateSpy).toHaveBeenCalledWith(['/booking']);

    component.navigateToNotifications();
    expect(navigateSpy).toHaveBeenCalledWith(['/booking'], { queryParams: { tab: 'notifications' } });

    component.navigateToBooking('p1');
    expect(navigateSpy).toHaveBeenCalledWith(['/booking'], { queryParams: { pitchId: 'p1' } });
  });
});

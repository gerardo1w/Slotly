import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BookingComponent } from './booking';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthService } from '../../auth/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { of } from 'rxjs';
import { provideHttpClient } from '@angular/common/http';
import { ResponseBookingGetAll } from '../../api/models';

describe('BookingComponent', () => {
  let component: BookingComponent;
  let fixture: ComponentFixture<BookingComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let httpMock: HttpTestingController;
  let routerSpy: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    authServiceSpy = jasmine.createSpyObj('AuthService', ['getUserProfile', 'logout']);
    authServiceSpy.getUserProfile.and.returnValue({ id: 'u1', name: 'Cliente', email: 'client@example.com', role: 'client', subscription: 'free' });

    await TestBed.configureTestingModule({
      imports: [BookingComponent, RouterTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy },
        {
          provide: ActivatedRoute,
          useValue: { queryParams: of({ pitchId: 'p1' }) }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BookingComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    routerSpy = TestBed.inject(Router) as jasmine.SpyObj<Router>;
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create BookingComponent and load pitch details', () => {
    fixture.detectChanges();

    const reqPitches = httpMock.expectOne(r => r.url.includes('/api/canchas'));
    reqPitches.flush([{ id: 'p1', complexId: 'c1', name: 'Cancha 1', pricePerHour: 80, sport: 'Fútbol', active: true }]);

    const reqComplexes = httpMock.expectOne(r => r.url.includes('/api/complejos'));
    reqComplexes.flush([{ id: 'c1', name: 'Complejo 1', district: 'Abancay' }]);

    const reqBookings = httpMock.expectOne(r => r.url.includes('/api/reservas'));
    reqBookings.flush([]);

    expect(component).toBeTruthy();
    expect(component.selectedPitch?.name).toEqual('Cancha 1');
  });

  it('should change week and calculate week dates', () => {
    fixture.detectChanges();

    httpMock.expectOne(r => r.url.includes('/api/canchas')).flush([{ id: 'p1', complexId: 'c1', name: 'Cancha 1' }]);
    httpMock.expectOne(r => r.url.includes('/api/complejos')).flush([{ id: 'c1', name: 'Complejo 1' }]);
    httpMock.expectOne(r => r.url.includes('/api/reservas')).flush([]);

    expect(component.currentWeekOffset).toEqual(0);
    component.nextWeek();
    expect(component.currentWeekOffset).toEqual(1);

    httpMock.expectOne(r => r.url.includes('/api/reservas')).flush([]);

    component.prevWeek();
    expect(component.currentWeekOffset).toEqual(0);

    httpMock.expectOne(r => r.url.includes('/api/reservas')).flush([]);
  });

  it('should handle cancel booking and clear history', () => {
    if (jasmine.isSpy(window.confirm)) {
      (window.confirm as jasmine.Spy).and.returnValue(true);
    } else {
      spyOn(window, 'confirm').and.returnValue(true);
    }

    const mockBooking: ResponseBookingGetAll = {
      id: 'b1',
      status: 'reserved',
      pitchId: 'p1',
      pitchName: 'Cancha 1',
      complexId: 'c1',
      complexName: 'Complejo 1',
      sport: 'Fútbol',
      price: 80,
      date: '2026-08-04',
      timeSlot: '16:00 - 17:00',
      clientName: 'Cliente',
      clientEmail: 'client@example.com',
      paymentMethod: 'Yape'
    };
    component.currentUser = authServiceSpy.getUserProfile();
    component.myBookings = [mockBooking];

    component.cancelBooking('b1');
    const reqCancel = httpMock.expectOne(r => r.url.includes('/reservas/cancel'));
    expect(reqCancel.request.method).toBe('PUT');
    reqCancel.flush({});

    const reqHistory = httpMock.expectOne(r => r.url.includes('/api/reservas') && r.method === 'GET');
    reqHistory.flush([]);

    expect(component.myBookings).toEqual([]);
  });

  it('should navigate to complex page', () => {
    const navigateSpy = spyOn(routerSpy, 'navigate');
    component.goBack();
    expect(navigateSpy).toHaveBeenCalledWith(['/complex']);
  });

  it('should handle cell click, booking confirmation, whatsapp, delete, clearHistory and logout', () => {
    fixture.detectChanges();
    httpMock.expectOne(r => r.url.includes('/api/canchas')).flush([{ id: 'p1', complexId: 'c1', name: 'Cancha 1', pricePerHour: 80, sport: 'Fútbol', active: true }]);
    httpMock.expectOne(r => r.url.includes('/api/complejos')).flush([{ id: 'c1', name: 'Complejo 1', district: 'Abancay', phone: '51999999999' }]);

    component.nextWeek();
    const futureDate = component.weekDates[0].date;
    const reqs = httpMock.match(r => r.url.includes('/api/reservas'));
    reqs.forEach(r => r.flush([
      { id: 'b-act', pitchId: 'p1', complexId: 'c1', date: futureDate, timeSlot: '08:00 - 09:00', status: 'active', clientEmail: 'other@e.com' },
      { id: 'b-res', pitchId: 'p1', complexId: 'c1', date: futureDate, timeSlot: '09:00 - 10:00', status: 'reserved', clientEmail: 'client@example.com' }
    ]));

    expect(component.isHistoryMode).toBeFalse();
    component.resetToCurrentWeek();
    httpMock.expectOne(r => r.url.includes('/api/reservas')).flush([]);

    // onCellClick: ignore non-Libre, open modal on Libre
    component.onCellClick({ dayIndex: 0, dayName: 'Lun', date: futureDate, timeSlot: '08:00 - 09:00', status: 'Ocupado' });
    expect(component.bookingModalVisible).toBeFalse();

    const freeCell = { dayIndex: 0, dayName: 'Lun', date: futureDate, timeSlot: '10:00 - 11:00', status: 'Libre' as const };
    component.onCellClick(freeCell);
    expect(component.bookingModalVisible).toBeTrue();

    // confirmBookingRequest success
    component.confirmBookingRequest();
    const reqPost = httpMock.expectOne(r => r.url.includes('/api/reservas') && r.method === 'POST');
    reqPost.flush({ id: 'b-new' });
    httpMock.expectOne(r => r.url.includes('/api/reservas') && r.method === 'GET').flush([]);
    expect(component.requestSuccessModalVisible).toBeTrue();

    // confirmBookingRequest error
    component.onCellClick(freeCell);
    component.confirmBookingRequest();
    httpMock.expectOne(r => r.url.includes('/api/reservas') && r.method === 'POST').flush('err', { status: 500, statusText: 'Err' });

    // WhatsApp
    const openSpy = spyOn(window, 'open');
    component.openGeneralWhatsApp();
    expect(openSpy).toHaveBeenCalled();

    // deleteBooking (success + error fallback) and clearAllHistory
    spyOn(window, 'confirm').and.returnValue(true);
    const sample: ResponseBookingGetAll = {
      id: 'b1', status: 'active', pitchId: 'p1', pitchName: 'C1', complexId: 'c1', complexName: 'Cpx',
      sport: 'Fútbol', price: 80, date: futureDate, timeSlot: '10:00 - 11:00',
      clientName: 'Cliente', clientEmail: 'client@example.com', paymentMethod: 'Yape'
    };
    component.myBookings = [sample, { ...sample, id: 'b2', status: 'cancelled' }, { ...sample, id: 'b3', status: 'reserved' }];
    expect(component.notifications).toHaveSize(2);

    component.deleteBooking('b1');
    httpMock.expectOne(r => r.url.includes('/api/reservas/b1') && r.method === 'DELETE').flush(null);
    expect(component.myBookings).toHaveSize(2);

    component.deleteBooking('b2');
    httpMock.expectOne(r => r.url.includes('/api/reservas/b2') && r.method === 'DELETE').flush('err', { status: 500, statusText: 'Err' });
    expect(component.myBookings).toHaveSize(1);

    component.clearAllHistory();
    httpMock.expectOne(r => r.url.includes('/api/reservas/b3') && r.method === 'DELETE').flush(null);
    expect(component.myBookings).toHaveSize(0);

    // logout
    const navSpy = spyOn(routerSpy, 'navigate');
    component.logout();
    expect(authServiceSpy.logout).toHaveBeenCalled();
    expect(navSpy).toHaveBeenCalledWith(['/login']);
  });
});

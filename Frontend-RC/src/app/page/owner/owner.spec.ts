import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OwnerDashboardComponent } from './owner';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AuthService } from '../../auth/auth.service';
import { Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';

describe('OwnerDashboardComponent', () => {
  let component: OwnerDashboardComponent;
  let fixture: ComponentFixture<OwnerDashboardComponent>;
  let authServiceSpy: jasmine.SpyObj<AuthService>;
  let httpMock: HttpTestingController;
  let routerSpy: jasmine.SpyObj<Router>;

  const complexPayload = {
    id: 'c1', ownerId: 'o1', ownerEmail: 'owner@example.com', name: 'Complejo 1',
    district: 'Abancay', phone: '987654321', address: 'Av 1', image: '',
    timeRange: '08:00 - 22:00', active: true
  };
  const pitchPayload = { id: 'p1', complexId: 'c1', name: 'Cancha 1', pricePerHour: 80, sport: 'Fútbol', active: true };

  beforeEach(async () => {
    localStorage.clear();
    authServiceSpy = jasmine.createSpyObj('AuthService', ['getUserProfile', 'logout', 'setUserProfile']);
    authServiceSpy.getUserProfile.and.returnValue({ id: 'o1', name: 'Dueño Test', email: 'owner@example.com', role: 'owner', subscription: 'free' });

    await TestBed.configureTestingModule({
      imports: [OwnerDashboardComponent, RouterTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(OwnerDashboardComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    routerSpy = TestBed.inject(Router) as jasmine.SpyObj<Router>;
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  /** Carga el dashboard completo con datos base y limpia todas las peticiones pendientes. */
  function loadBaseline(bookings: any[] = [{ id: 'b1', pitchId: 'p1', status: 'active', price: 80, date: '2026-08-04', timeSlot: '08:00 - 09:00', clientEmail: 'c@c.com', clientName: 'Cliente' }]) {
    fixture.detectChanges();
    httpMock.expectOne(r => r.url.includes('/api/complejos')).flush([complexPayload]);
    httpMock.match(r => r.url.includes('/api/canchas')).forEach(req => req.flush([pitchPayload]));
    httpMock.match(r => r.url.includes('/api/reservas')).forEach(req => req.flush(bookings));
    httpMock.match(r => r.url.includes('/api/transacciones')).forEach(req => req.flush([]));
    httpMock.match(r => r.url.includes('/api/cierres')).forEach(req => req.flush([]));
  }

  it('should create OwnerDashboardComponent and load dashboard data', () => {
    loadBaseline();
    expect(component).toBeTruthy();
    expect(component.myComplex?.id).toBe('c1');
  });

  it('should redirect to /login if user is not an owner', () => {
    authServiceSpy.getUserProfile.and.returnValue({ id: 'u1', name: 'Cliente', email: 'c@c.com', role: 'client', subscription: 'free' });
    const navigateSpy = spyOn(routerSpy, 'navigate');
    fixture.detectChanges();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  it('should show error message if no complex found for owner', () => {
    fixture.detectChanges();
    httpMock.expectOne(r => r.url.includes('/api/complejos')).flush([]);
    expect(component.errorMessage).toContain('No se encontró');
  });

  it('should show error message if loadComplexInfo fails', () => {
    fixture.detectChanges();
    httpMock.expectOne(r => r.url.includes('/api/complejos')).flush('error', { status: 500, statusText: 'Server Error' });
    expect(component.errorMessage).toContain('No se pudo conectar');
  });

  it('should toggle navigation sections', () => {
    loadBaseline();
    component.activeSection = 'scheduler';
    expect(component.activeSection).toBe('scheduler');
    component.activeSection = 'inventory';
    expect(component.activeSection).toBe('inventory');
  });

  it('should logout user', () => {
    const navigateSpy = spyOn(routerSpy, 'navigate');
    component.logout();
    expect(authServiceSpy.logout).toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });

  // --- Mi Local ---
  it('should save complex changes successfully', () => {
    loadBaseline();
    component.complexFormName = 'Nuevo nombre';
    component.saveComplexChanges();
    const req = httpMock.expectOne(r => r.url.includes('/api/complejos') && r.method === 'PUT');
    req.flush({ ...complexPayload, name: 'Nuevo nombre' });
    expect(component.myComplex?.name).toBe('Nuevo nombre');
    expect(component.infoMessage).toContain('actualizados');
  });

  it('should handle error when saving complex changes', () => {
    loadBaseline();
    component.saveComplexChanges();
    const req = httpMock.expectOne(r => r.url.includes('/api/complejos') && r.method === 'PUT');
    req.flush({ listMessage: ['Datos inválidos'] }, { status: 400, statusText: 'Bad Request' });
    expect(component.errorMessage).toBeTruthy();
  });

  // --- Mis Canchas ---
  it('should save a new pitch successfully', () => {
    loadBaseline();
    component.pitchFormName = 'Cancha Sintética';
    component.savePitch();
    const req = httpMock.expectOne(r => r.url.includes('/api/canchas') && r.method === 'POST');
    req.flush({ id: 'p2', name: 'Cancha Sintética' });
    expect(component.pitchFormName).toBe('');
    expect(component.infoMessage).toContain('publicada');
  });

  it('should not save pitch without a name', () => {
    loadBaseline();
    component.pitchFormName = '   ';
    component.savePitch();
    httpMock.expectNone(r => r.url.includes('/api/canchas') && r.method === 'POST');
    expect(component.errorMessage).toContain('Completa el nombre');
  });

  it('should edit an existing pitch and update it', () => {
    loadBaseline();
    component.editPitch(pitchPayload as any);
    expect(component.editingPitchId).toBe('p1');
    expect(component.activeSection).toBe('mis-canchas');

    component.savePitch();
    const req = httpMock.expectOne(r => r.url.includes('/api/canchas') && r.method === 'PUT');
    req.flush(pitchPayload);
    expect(component.infoMessage).toContain('actualizada');
  });

  it('should fallback locally when saving a pitch fails', () => {
    loadBaseline();
    component.pitchFormName = 'Cancha Offline';
    component.savePitch();
    const req = httpMock.expectOne(r => r.url.includes('/api/canchas') && r.method === 'POST');
    req.flush('error', { status: 500, statusText: 'Server Error' });
    expect(component.infoMessage).toContain('localmente');
  });

  it('should not delete a pitch if confirm is cancelled', () => {
    loadBaseline();
    spyOn(window, 'confirm').and.returnValue(false);
    component.deletePitch('p1');
    httpMock.expectNone(r => r.url.includes('/api/canchas') && r.method === 'DELETE');
    expect(component.myPitches.some(p => p.id === 'p1')).toBeTrue();
  });

  it('should delete a pitch successfully', () => {
    loadBaseline();
    spyOn(window, 'confirm').and.returnValue(true);
    component.deletePitch('p1');
    const req = httpMock.expectOne(r => r.url.includes('/api/canchas') && r.method === 'DELETE');
    req.flush({});
    expect(component.myPitches.find(p => p.id === 'p1')).toBeUndefined();
    expect(component.infoMessage).toContain('eliminada');
  });

  // --- Inventario ---
  it('should not add a product with invalid data', () => {
    loadBaseline();
    component.prodName = '';
    component.addProduct();
    expect(component.errorMessage).toContain('complete todos los campos');
  });

  it('should add a product marked as OK', () => {
    loadBaseline();
    component.prodName = 'Silbato';
    component.prodQuantity = 50;
    component.prodMinStock = 5;
    component.addProduct();
    expect(component.inventoryProducts.find(p => p.name === 'Silbato')?.status).toBe('OK');
  });

  it('should add a product marked as Bajo Stock', () => {
    loadBaseline();
    component.prodName = 'Conos';
    component.prodQuantity = 3;
    component.prodMinStock = 5;
    component.addProduct();
    expect(component.inventoryProducts.find(p => p.name === 'Conos')?.status).toBe('Bajo Stock');
  });

  it('should add a product marked as Agotado', () => {
    loadBaseline();
    component.prodName = 'Petos';
    component.prodQuantity = 0;
    component.prodMinStock = 5;
    component.addProduct();
    expect(component.inventoryProducts.find(p => p.name === 'Petos')?.status).toBe('Agotado');
  });

  it('should not delete a product if confirm is cancelled', () => {
    loadBaseline();
    spyOn(window, 'confirm').and.returnValue(false);
    const before = component.inventoryProducts.length;
    component.deleteProduct('p-1');
    expect(component.inventoryProducts).toHaveSize(before);
  });

  it('should delete a product when confirmed', () => {
    loadBaseline();
    spyOn(window, 'confirm').and.returnValue(true);
    component.deleteProduct('p-1');
    expect(component.inventoryProducts.find(p => p.id === 'p-1')).toBeUndefined();
  });

  // --- Gastos ---
  it('should not save an expense with invalid data', () => {
    loadBaseline();
    component.expenseDescription = '';
    component.saveExpense();
    expect(component.errorMessage).toContain('gasto');
  });

  it('should save an expense successfully', () => {
    loadBaseline();
    component.expenseDescription = 'Luz';
    component.txAmount = 100;
    component.saveExpense();
    const req = httpMock.expectOne(r => r.url.includes('/api/transacciones') && r.method === 'POST');
    req.flush({});
    expect(component.infoMessage).toContain('Gasto registrado');
    expect(component.txAmount).toBe(0);
  });

  it('should not delete an expense if confirm is cancelled', () => {
    loadBaseline();
    component.myTransactions = [{ id: 't1', complexId: 'c1', type: 'expense', description: 'Servicios: Luz', amount: 100, date: '2026-08-04' } as any];
    spyOn(window, 'confirm').and.returnValue(false);
    component.deleteExpense('t1');
    expect(component.myTransactions).toHaveSize(1);
  });

  it('should delete an expense when confirmed', () => {
    loadBaseline();
    component.myTransactions = [{ id: 't1', complexId: 'c1', type: 'expense', description: 'Servicios: Luz', amount: 100, date: '2026-08-04' } as any];
    spyOn(window, 'confirm').and.returnValue(true);
    component.deleteExpense('t1');
    expect(component.myTransactions).toHaveSize(0);
    expect(component.infoMessage).toContain('eliminado');
  });

  // --- Ingresos ---
  it('should not save an income with invalid data', () => {
    loadBaseline();
    component.incomeDescription = '';
    component.saveIncome();
    expect(component.errorMessage).toContain('ingreso');
  });

  it('should save an income successfully', () => {
    loadBaseline();
    component.incomeDescription = 'Venta de agua';
    component.incomeAmount = 15;
    component.saveIncome();
    const req = httpMock.expectOne(r => r.url.includes('/api/transacciones') && r.method === 'POST');
    req.flush({});
    expect(component.infoMessage).toContain('Ingreso registrado');
  });

  it('should delete an income when confirmed', () => {
    loadBaseline();
    component.myTransactions = [{ id: 't2', complexId: 'c1', type: 'income', description: 'Tipo: Bebidas | Cancha: — | Agua', amount: 15, date: '2026-08-04' } as any];
    spyOn(window, 'confirm').and.returnValue(true);
    component.deleteIncome('t2');
    expect(component.myTransactions).toHaveSize(0);
  });

  // --- Cierres ---
  it('should calculate closure details and save a closure', () => {
    loadBaseline();
    component.myTransactions = [
      { id: 't1', complexId: 'c1', type: 'income', description: 'Tipo: Bebidas | Cancha: — | Agua', amount: 15, date: component.closureDate } as any,
      { id: 't2', complexId: 'c1', type: 'expense', description: 'Servicios: Luz', amount: 50, date: component.closureDate } as any
    ];
    component.calculateClosureDetails();
    expect(component.closureIncomesTotal).toBe(15);
    expect(component.closureExpensesTotal).toBe(50);

    component.saveClosure();
    const req = httpMock.expectOne(r => r.url.includes('/api/cierres') && r.method === 'POST');
    req.flush({});
    expect(component.myClosures).toHaveSize(1);
    expect(component.infoMessage).toContain('Caja cerrada');
  });

  // --- Semana / Scheduler ---
  it('should navigate weeks without a selected pitch', () => {
    loadBaseline();
    component.selectedPitchForSchedule = null;
    component.nextWeek();
    expect(component.weekOffset).toBe(1);
    component.prevWeek();
    expect(component.weekOffset).toBe(0);
    component.resetWeek();
    expect(component.weekOffset).toBe(0);
  });

  it('should select a pitch and load the schedule grid', () => {
    loadBaseline();
    component.selectPitchForGrid(pitchPayload as any);
    expect(component.selectedPitchForSchedule?.id).toBe('p1');
    expect(component.scheduleRows.length).toBeGreaterThan(0);
  });

  it('should toggle a free cell into the manual booking modal', () => {
    loadBaseline();
    component.selectPitchForGrid(pitchPayload as any);
    const cell = component.scheduleRows[0].cells[0];
    cell.status = 'Libre';
    component.onCellToggle(cell);
    expect(component.showManualBookingModal).toBeTrue();
  });

  it('should toggle an occupied cell to reserved and a reserved cell to free', () => {
    loadBaseline();
    component.selectPitchForGrid(pitchPayload as any);
    const cell = component.scheduleRows[0].cells[0];
    cell.status = 'Ocupado';
    component.onCellToggle(cell);
    expect(cell.status).toBe('Reservado');
    component.onCellToggle(cell);
    expect(cell.status).toBe('Libre');
  });

  it('should close the manual booking modal', () => {
    loadBaseline();
    component.selectPitchForGrid(pitchPayload as any);
    component.openManualBookingModal(component.scheduleRows[0].cells[0]);
    component.closeManualBookingModal();
    expect(component.showManualBookingModal).toBeFalse();
    expect(component.manualBookingCell).toBeNull();
  });

  it('should show an error confirming a manual booking without client name', () => {
    loadBaseline();
    component.selectPitchForGrid(pitchPayload as any);
    component.openManualBookingModal(component.scheduleRows[0].cells[0]);
    component.manualClientName = '';
    component.confirmManualBooking();
    expect(component.errorMessage).toContain('nombre del cliente');
  });

  it('should confirm a manual booking successfully', () => {
    loadBaseline();
    component.selectPitchForGrid(pitchPayload as any);
    component.openManualBookingModal(component.scheduleRows[0].cells[0]);
    component.manualClientName = 'Nuevo Cliente';
    component.confirmManualBooking();

    const req = httpMock.expectOne(r => r.url.includes('/api/reservas') && r.method === 'POST');
    req.flush({ id: 'b-new' });
    httpMock.match(r => r.url.includes('/api/reservas') && r.method === 'GET').forEach(r => r.flush([]));

    expect(component.showManualBookingModal).toBeFalse();
    expect(component.infoMessage).toContain('Nuevo Cliente');
  });

  // --- Solicitudes de reserva (getters) ---
  it('should compute pendingRequests and pendingRequestsTotalAmount', () => {
    loadBaseline([
      { id: 'b1', status: 'reserved', price: 50, pitchId: 'p1', date: '2026-08-04', timeSlot: '08:00 - 09:00' } as any,
      { id: 'b2', status: 'active', price: 80, pitchId: 'p1', date: '2026-08-04', timeSlot: '09:00 - 10:00' } as any
    ]);
    expect(component.pendingRequests).toHaveSize(1);
    expect(component.pendingRequestsTotalAmount).toBe(50);
  });

  it('should detect a slot conflict when there is an accepted overlapping booking', () => {
    loadBaseline([
      { id: 'b1', status: 'reserved', price: 50, pitchId: 'p1', date: '2026-08-04', timeSlot: '08:00 - 09:00' } as any,
      { id: 'b2', status: 'active', price: 80, pitchId: 'p1', date: '2026-08-04', timeSlot: '08:00 - 09:00' } as any
    ]);
    const conflicted = component.isSlotConflictAccepted(component.myBookings[0]);
    expect(conflicted).toBeTrue();
  });

  it('should count client bookings excluding cancelled ones', () => {
    loadBaseline([
      { id: 'b1', status: 'active', clientEmail: 'a@a.com' } as any,
      { id: 'b2', status: 'cancelled', clientEmail: 'a@a.com' } as any
    ]);
    expect(component.getClientBookingCount('a@a.com')).toBe(1);
    expect(component.getClientBookingCount('')).toBe(0);
  });

  it('should accept a booking request successfully', () => {
    loadBaseline([{ id: 'b1', status: 'reserved', price: 50, pitchId: 'p1', complexId: 'c1', date: '2026-08-04', timeSlot: '08:00 - 09:00', clientName: 'Ana', clientEmail: 'ana@a.com' } as any]);
    component.acceptBookingRequest(component.myBookings[0]);

    const reqCancel = httpMock.expectOne(r => r.url.includes('/reservas/cancel'));
    reqCancel.flush({});

    const reqInsert = httpMock.expectOne(r => r.url.includes('/api/reservas') && r.method === 'POST');
    reqInsert.flush({ id: 'b-new' });

    httpMock.match(r => r.url.includes('/api/reservas') && r.method === 'GET').forEach(r => r.flush([]));

    expect(component.infoMessage).toContain('Ana');
  });

  it('should not reject a booking request if confirm is cancelled', () => {
    loadBaseline();
    spyOn(window, 'confirm').and.returnValue(false);
    component.rejectBookingRequest('b1');
    httpMock.expectNone(r => r.url.includes('/reservas/cancel'));
    expect(window.confirm).toHaveBeenCalled();
  });

  it('should reject a booking request when confirmed', () => {
    loadBaseline();
    spyOn(window, 'confirm').and.returnValue(true);
    component.rejectBookingRequest('b1');
    const req = httpMock.expectOne(r => r.url.includes('/reservas/cancel'));
    req.flush({});
    httpMock.match(r => r.url.includes('/api/reservas') && r.method === 'GET').forEach(r => r.flush([]));
    expect(component.infoMessage).toContain('rechazada');
  });

  // --- Historial de reservas ---
  it('should format request time for today and undefined values', () => {
    expect(component.formatRequestTime(undefined)).toBe('Hora desconocida');
    expect(component.formatRequestTime(new Date().toISOString())).toContain('hoy,');
  });

  it('should filter history bookings by status and search term', () => {
    loadBaseline([
      { id: 'b1', status: 'active', clientName: 'Ana Lopez', clientEmail: 'ana@a.com', pitchName: 'Cancha 1', date: '2026-08-04' } as any,
      { id: 'b2', status: 'cancelled', clientName: 'Beto Diaz', clientEmail: 'beto@a.com', pitchName: 'Cancha 2', date: '2026-08-05' } as any
    ]);

    component.historyStatusFilter = 'active';
    expect(component.getFilteredHistoryBookings()).toHaveSize(1);

    component.historyStatusFilter = 'all';
    component.historySearchTerm = 'beto';
    expect(component.getFilteredHistoryBookings()[0].id).toBe('b2');
  });

  it('should not delete a booking history item if confirm is cancelled', () => {
    loadBaseline();
    spyOn(window, 'confirm').and.returnValue(false);
    const before = component.myBookings.length;
    component.deleteBookingHistoryItem('b1');
    expect(component.myBookings).toHaveSize(before);
  });

  it('should delete a booking history item when confirmed', () => {
    loadBaseline();
    spyOn(window, 'confirm').and.returnValue(true);
    component.deleteBookingHistoryItem('b1');
    const req = httpMock.expectOne(r => r.url.includes('/api/reservas') && r.method === 'DELETE');
    req.flush({});
    expect(component.myBookings.find(b => b.id === 'b1')).toBeUndefined();
  });

  it('should do nothing when clearing an already empty booking history', () => {
    loadBaseline([]);
    spyOn(window, 'confirm');
    component.clearAllBookingHistory();
    expect(window.confirm).not.toHaveBeenCalled();
  });

  it('should clear all booking history when confirmed', () => {
    loadBaseline([
      { id: 'b1', status: 'active', pitchId: 'p1', date: '2026-08-04', timeSlot: '08:00 - 09:00' } as any,
      { id: 'b2', status: 'active', pitchId: 'p1', date: '2026-08-04', timeSlot: '09:00 - 10:00' } as any
    ]);
    spyOn(window, 'confirm').and.returnValue(true);
    component.clearAllBookingHistory();
    httpMock.match(r => r.url.includes('/reservas') && r.method === 'DELETE').forEach(r => r.flush({}));
    expect(component.myBookings).toHaveSize(0);
    expect(component.infoMessage).toContain('vaciado');
  });
});
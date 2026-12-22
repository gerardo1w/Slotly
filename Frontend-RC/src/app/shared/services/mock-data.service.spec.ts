import { TestBed } from '@angular/core/testing';
import { MockDataService, User, Complex, Pitch, Booking, Transaction, CashClosure } from './mock-data.service';

describe('MockDataService', () => {
  let service: MockDataService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [MockDataService]
    });
    service = TestBed.inject(MockDataService);
  });

  it('debería inicializarse con datos semilla', () => {
    let users: User[] = [];
    let complexes: Complex[] = [];
    let pitches: Pitch[] = [];
    let bookings: Booking[] = [];

    service.getUsers().subscribe(u => { users = u; });
    service.getComplexes().subscribe(c => { complexes = c; });
    service.getPitches().subscribe(p => { pitches = p; });
    service.getBookings().subscribe(b => { bookings = b; });

    expect(users.length).toBeGreaterThan(0);
    expect(complexes.length).toBeGreaterThan(0);
    expect(pitches.length).toBeGreaterThan(0);
    expect(bookings.length).toBeGreaterThan(0);
  });

  it('login() debería autenticar, rechazar bloqueados y rechazar desconocidos', () => {
    let logged: User | null = null;
    service.login('cliente@test.com', '123').subscribe(u => { logged = u; });
    expect(logged).toBeTruthy();

    let current: User | null = null;
    service.getCurrentUser().subscribe(u => { current = u; });
    expect(current).toBeTruthy();

    service.toggleBlockUser('usr-1');
    let blockedErr = '';
    service.login('cliente@test.com', '123').subscribe({ error: e => { blockedErr = e; } });
    expect(blockedErr).toContain('bloqueado');

    let notFoundErr = '';
    service.login('noexiste@test.com', '123').subscribe({ error: e => { notFoundErr = e; } });
    expect(notFoundErr).toContain('incorrectas');

    service.logout();
    expect(current).toBeNull();
  });

  it('register() debería validar duplicados y registrar clientes y dueños con complejo', () => {
    let dupErr = '';
    service.register('Dup', 'cliente@test.com', 'client').subscribe({ error: e => { dupErr = e; } });
    expect(dupErr).toContain('ya se encuentra registrado');

    let clientUser: User | undefined;
    service.register('Nuevo Cliente', 'nuevo.cli@test.com', 'client').subscribe(u => { clientUser = u; });
    expect(clientUser?.role).toBe('client');

    let ownerUser: User | undefined;
    service.register('Nuevo Dueno', 'nuevo.own@test.com', 'owner', {
      name: 'Complejo Nuevo',
      address: 'Av. 1',
      district: 'Abancay',
      phone: '987654321'
    }).subscribe(u => { ownerUser = u; });
    expect(ownerUser?.complexId).toBeTruthy();

    if (ownerUser?.complexId) {
      service.approveComplex(ownerUser.complexId);
    }
    let approved: Complex[] = [];
    service.getApprovedComplexes().subscribe(c => { approved = c; });
    expect(approved.some(c => c.id === ownerUser?.complexId)).toBeTrue();
  });

  it('debería gestionar canchas (agregar, actualizar, filtrar y eliminar)', () => {
    service.addPitch({
      complexId: 'cplx-1',
      name: 'Cancha Extra',
      sport: 'Tenis',
      pricePerHour: 90,
      image: 'img.jpg',
      active: true
    });

    let pitches: Pitch[] = [];
    service.getPitchesByComplex('cplx-1').subscribe(p => { pitches = p; });
    const created = pitches.find(p => p.name === 'Cancha Extra');
    expect(created).toBeTruthy();

    if (created) {
      service.updatePitch({ ...created, name: 'Cancha Extra Editada' });
      expect(pitches.some(p => p.name === 'Cancha Extra Editada')).toBeTrue();

      service.deletePitch(created.id);
      expect(pitches.some(p => p.id === created.id)).toBeFalse();
    }
  });

  it('debería crear, detectar duplicados y cancelar reservas', () => {
    const req = {
      pitchId: 'pch-2',
      complexId: 'cplx-2',
      complexName: 'Arena Vóley Club',
      pitchName: 'Cancha Vóley Arena',
      sport: 'Vóley',
      clientName: 'Ana',
      clientEmail: 'ana@test.com',
      date: '2099-05-05',
      timeSlot: '18:00 - 19:00',
      price: 60,
      paymentMethod: 'Yape' as const
    };

    let created: Booking | undefined;
    service.createBooking(req).subscribe(b => { created = b; });
    expect(created?.status).toBe('active');

    let dupErr = '';
    service.createBooking(req).subscribe({ error: e => { dupErr = e; } });
    expect(dupErr).toContain('ya está reservado');

    let byClient: Booking[] = [];
    service.getBookingsByClient('ana@test.com').subscribe(b => { byClient = b; });
    expect(byClient).toHaveSize(1);

    let byComplex: Booking[] = [];
    service.getBookingsByComplex('cplx-2').subscribe(b => { byComplex = b; });
    expect(byComplex.length).toBeGreaterThan(0);

    service.cancelBooking('non-existent');
    if (created) {
      service.cancelBooking(created.id);
    }
    expect(byClient[0].status).toBe('cancelled');
  });

  it('debería actualizar suscripción a PRO y realizar cierre de caja', () => {
    service.login('dueno.free@test.com', '123').subscribe();
    service.subscribeToPro('usr-2');

    let current: User | null = null;
    service.getCurrentUser().subscribe(u => { current = u; });
    expect((current as User | null)?.subscription).toBe('pro');

    let txs: Transaction[] = [];
    service.getTransactionsByComplex('cplx-2').subscribe(t => { txs = t; });
    expect(txs.length).toBeGreaterThan(0);

    let closure: CashClosure | undefined;
    service.doCashClosure('cplx-2', 'Sofía').subscribe(c => { closure = c; });
    expect(closure).toBeTruthy();

    let closures: CashClosure[] = [];
    service.getClosuresByComplex('cplx-2').subscribe(c => { closures = c; });
    expect(closures).toHaveSize(1);

    let alreadyErr = '';
    service.doCashClosure('cplx-2', 'Sofía').subscribe({ error: e => { alreadyErr = e; } });
    expect(alreadyErr).toContain('ya se ha realizado');
  });
});

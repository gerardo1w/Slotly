import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpResponse, HttpErrorResponse, HttpEvent } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import { delay } from 'rxjs/operators';
import { MockDataService, User, Pitch, Booking, Complex, Transaction } from '../shared/services/mock-data.service';
import { environment } from '../environments/environment';

function badRequest(error: string, ms: number): Observable<never> {
  return throwError(() => new HttpErrorResponse({
    status: 400,
    statusText: 'Bad Request',
    error
  })).pipe(delay(ms));
}

function handleComplejos(req: HttpRequest<any>, mockService: MockDataService): Observable<HttpEvent<any>> | null {
  if (req.method === 'GET') {
    let complexesList: Complex[] = [];
    const source$ = req.url.includes('/approved')
      ? mockService.getApprovedComplexes()
      : mockService.getComplexes();
    source$.subscribe(c => { complexesList = c; }).unsubscribe();
    return of(new HttpResponse({ status: 200, body: complexesList })).pipe(delay(300));
  }
  if (req.method === 'POST' && req.url.endsWith('/approve')) {
    mockService.approveComplex(req.body.complexId);
    return of(new HttpResponse({ status: 200, body: { success: true } })).pipe(delay(200));
  }
  return null;
}

function handleCanchas(req: HttpRequest<any>, mockService: MockDataService): Observable<HttpEvent<any>> | null {
  if (req.method === 'GET') {
    let pitchesList: Pitch[] = [];
    const complexId = new URL(req.url).searchParams.get('complexId');
    const source$ = complexId ? mockService.getPitchesByComplex(complexId) : mockService.getPitches();
    source$.subscribe(p => { pitchesList = p; }).unsubscribe();
    return of(new HttpResponse({ status: 200, body: pitchesList })).pipe(delay(300));
  }
  if (req.method === 'POST') {
    mockService.addPitch(req.body);
    return of(new HttpResponse({ status: 201, body: { success: true } })).pipe(delay(300));
  }
  if (req.method === 'PUT') {
    mockService.updatePitch(req.body);
    return of(new HttpResponse({ status: 200, body: { success: true } })).pipe(delay(300));
  }
  if (req.method === 'DELETE') {
    const pitchId = req.url.split('/').at(-1) ?? '';
    mockService.deletePitch(pitchId);
    return of(new HttpResponse({ status: 200, body: { success: true } })).pipe(delay(300));
  }
  return null;
}

function handleReservasGet(url: string, mockService: MockDataService): Observable<HttpEvent<any>> {
  let bookingsList: Booking[] = [];
  const params = new URL(url).searchParams;
  const clientEmail = params.get('clientEmail');
  const complexId = params.get('complexId');

  if (clientEmail) {
    mockService.getBookingsByClient(clientEmail).subscribe(b => { bookingsList = b; }).unsubscribe();
  } else if (complexId) {
    mockService.getBookingsByComplex(complexId).subscribe(b => { bookingsList = b; }).unsubscribe();
  } else {
    mockService.getBookings().subscribe(b => { bookingsList = b; }).unsubscribe();
  }
  return of(new HttpResponse({ status: 200, body: bookingsList })).pipe(delay(300));
}

function handleReservas(req: HttpRequest<any>, mockService: MockDataService): Observable<HttpEvent<any>> | null {
  if (req.method === 'GET') {
    return handleReservasGet(req.url, mockService);
  }
  if (req.method === 'POST') {
    let responseBooking: Booking | null = null;
    let errorMsg = '';
    mockService.createBooking(req.body).subscribe({
      next: b => { responseBooking = b; },
      error: err => { errorMsg = err; }
    }).unsubscribe();

    return errorMsg
      ? badRequest(errorMsg, 300)
      : of(new HttpResponse({ status: 201, body: responseBooking })).pipe(delay(300));
  }
  if (req.method === 'PUT' && req.url.endsWith('/cancel')) {
    mockService.cancelBooking(req.body.bookingId);
    return of(new HttpResponse({ status: 200, body: { success: true } })).pipe(delay(300));
  }
  return null;
}

function handleUsuarios(req: HttpRequest<any>, mockService: MockDataService): Observable<HttpEvent<any>> | null {
  if (req.method === 'GET') {
    let usersList: User[] = [];
    mockService.getUsers().subscribe(u => { usersList = u; }).unsubscribe();
    return of(new HttpResponse({ status: 200, body: usersList })).pipe(delay(300));
  }
  if (req.method !== 'POST') {
    return null;
  }
  const body = req.body;
  if (req.url.endsWith('/subscribe')) {
    mockService.subscribeToPro(body.userId);
    return of(new HttpResponse({ status: 200, body: { success: true } })).pipe(delay(300));
  }
  if (req.url.endsWith('/toggle-block')) {
    mockService.toggleBlockUser(body.userId);
    return of(new HttpResponse({ status: 200, body: { success: true } })).pipe(delay(300));
  }
  let registeredUser: User | null = null;
  let errorMsg = '';
  mockService.register(body.name, body.email, body.role, body.complexData).subscribe({
    next: u => { registeredUser = u; },
    error: err => { errorMsg = err; }
  }).unsubscribe();

  return errorMsg
    ? badRequest(errorMsg, 300)
    : of(new HttpResponse({ status: 201, body: registeredUser })).pipe(delay(300));
}

function handleTransacciones(req: HttpRequest<any>, mockService: MockDataService): Observable<HttpEvent<any>> | null {
  if (req.method === 'GET') {
    const complexId = new URL(req.url).searchParams.get('complexId') || '';
    let txsList: Transaction[] = [];
    mockService.getTransactionsByComplex(complexId).subscribe(txs => { txsList = txs; }).unsubscribe();
    return of(new HttpResponse({ status: 200, body: txsList })).pipe(delay(200));
  }
  if (req.method === 'POST') {
    mockService.addTransaction(req.body);
    return of(new HttpResponse({ status: 201, body: { success: true } })).pipe(delay(200));
  }
  return null;
}

function handleCierres(req: HttpRequest<any>, mockService: MockDataService): Observable<HttpEvent<any>> | null {
  if (req.method === 'GET') {
    const complexId = new URL(req.url).searchParams.get('complexId') || '';
    let closuresList: unknown[] = [];
    mockService.getClosuresByComplex(complexId).subscribe(cls => { closuresList = cls; }).unsubscribe();
    return of(new HttpResponse({ status: 200, body: closuresList })).pipe(delay(200));
  }
  if (req.method === 'POST') {
    let responseClosure: unknown = null;
    let errorMsg = '';
    mockService.doCashClosure(req.body.complexId, req.body.closedBy).subscribe({
      next: c => { responseClosure = c; },
      error: err => { errorMsg = err; }
    }).unsubscribe();

    return errorMsg
      ? badRequest(errorMsg, 200)
      : of(new HttpResponse({ status: 201, body: responseClosure })).pipe(delay(200));
  }
  return null;
}

function dispatchMockRequest(req: HttpRequest<any>, mockService: MockDataService): Observable<HttpEvent<any>> | null {
  const routes: Array<[string, (r: HttpRequest<any>, s: MockDataService) => Observable<HttpEvent<any>> | null]> = [
    ['/complejos', handleComplejos],
    ['/canchas', handleCanchas],
    ['/reservas', handleReservas],
    ['/usuarios', handleUsuarios],
    ['/transacciones', handleTransacciones],
    ['/cierres', handleCierres]
  ];

  for (const [segment, handler] of routes) {
    if (req.url.includes(segment)) {
      return handler(req, mockService);
    }
  }
  return null;
}

export const authInterceptor: HttpInterceptorFn = (req: HttpRequest<any>, next: HttpHandlerFn) => {
  const mockService = inject(MockDataService);

  if (environment.useMockBackend && req.url.startsWith(environment.urlBase)) {
    const mockResponse$ = dispatchMockRequest(req, mockService);
    if (mockResponse$) {
      return mockResponse$;
    }
  }

  const token = localStorage.getItem('access_token');
  if (token) {
    const authReq = req.clone({
      headers: req.headers.set('Authorization', `Bearer ${token}`)
    });
    return next(authReq);
  }

  return next(req);
};

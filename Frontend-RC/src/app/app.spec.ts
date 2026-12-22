import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, Subject } from 'rxjs';
import { AppComponent } from './app';
import { AuthService, UserProfile } from './auth/auth.service';

describe('AppComponent', () => {
    let authServiceSpy: jasmine.SpyObj<AuthService>;
    let routerSpy: jasmine.SpyObj<Router>;
    let userSubject: Subject<UserProfile | null>;
    let routerEvents: Subject<any>;

    beforeEach(() => {
        userSubject = new Subject<UserProfile | null>();
        routerEvents = new Subject<any>();

        authServiceSpy = jasmine.createSpyObj('AuthService', ['logout'], {
            currentUser$: userSubject.asObservable()
        });
        routerSpy = jasmine.createSpyObj('Router', ['navigate'], {
            events: routerEvents.asObservable(),
            url: '/complex'
        });

        TestBed.configureTestingModule({
            imports: [AppComponent],
            providers: [
                { provide: AuthService, useValue: authServiceSpy },
                { provide: Router, useValue: routerSpy }
            ]
        });
    });

    it('debería crearse', () => {
        const fixture = TestBed.createComponent(AppComponent);
        expect(fixture.componentInstance).toBeTruthy();
    });

    it('debería construir el menú para un cliente', () => {
        const fixture = TestBed.createComponent(AppComponent);
        const component = fixture.componentInstance;
        component.ngOnInit();

        userSubject.next({ id: '1', email: 'a@a.com', name: 'Cliente', role: 'client', subscription: 'free' });

        expect(component.menuOptions).toHaveSize(2);
        expect(component.menuOptions[0].route).toBe('/complex');
    });

    it('debería construir el menú para un owner', () => {
        const fixture = TestBed.createComponent(AppComponent);
        const component = fixture.componentInstance;
        component.ngOnInit();

        userSubject.next({ id: '2', email: 'o@o.com', name: 'Owner', role: 'owner', subscription: 'free' });

        expect(component.menuOptions).toHaveSize(1);
        expect(component.menuOptions[0].route).toBe('/owner');
    });

    it('debería construir el menú para un admin', () => {
        const fixture = TestBed.createComponent(AppComponent);
        const component = fixture.componentInstance;
        component.ngOnInit();

        userSubject.next({ id: '3', email: 'ad@a.com', name: 'Admin', role: 'admin', subscription: 'free' });

        expect(component.menuOptions).toHaveSize(1);
        expect(component.menuOptions[0].route).toBe('/admin');
    });

    it('debería vaciar el menú si no hay usuario', () => {
        const fixture = TestBed.createComponent(AppComponent);
        const component = fixture.componentInstance;
        component.ngOnInit();

        userSubject.next(null);

        expect(component.menuOptions).toHaveSize(0);
    });

    it('debería marcar la opción activa según la ruta actual', () => {
        const fixture = TestBed.createComponent(AppComponent);
        const component = fixture.componentInstance;
        component.ngOnInit();
        userSubject.next({ id: '1', email: 'a@a.com', name: 'Cliente', role: 'client', subscription: 'free' });

        routerEvents.next({ constructor: { name: 'NavigationEnd' } });
        component.updateActiveMenuOption();

        expect(component.menuOptions.find(o => o.route === '/complex')?.active).toBeTrue();
    });

    it('debería navegar al hacer navigate()', () => {
        const fixture = TestBed.createComponent(AppComponent);
        fixture.componentInstance.navigate('/booking');
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/booking']);
    });

    it('debería hacer logout y redirigir a /login', () => {
        const fixture = TestBed.createComponent(AppComponent);
        fixture.componentInstance.logout();
        expect(authServiceSpy.logout).toHaveBeenCalled();
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('debería construir el menú de perfil con el nombre del usuario', () => {
        const fixture = TestBed.createComponent(AppComponent);
        const component = fixture.componentInstance;
        component.currentUser = { id: '1', email: 'a@a.com', name: 'Pepe', role: 'client', subscription: 'free' };
        component.buildProfileMenu();

        expect(component.profileMenuItems[0].label).toBe('Pepe');
    });
});
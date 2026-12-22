import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { HomeComponent } from './home';
import { AuthService } from '../../auth/auth.service';

describe('HomeComponent', () => {
    let authServiceSpy: jasmine.SpyObj<AuthService>;
    let routerSpy: jasmine.SpyObj<Router>;

    beforeEach(() => {
        authServiceSpy = jasmine.createSpyObj('AuthService', ['getUserProfile']);
        routerSpy = jasmine.createSpyObj('Router', ['navigate']);

        TestBed.configureTestingModule({
            imports: [HomeComponent],
            providers: [
                { provide: AuthService, useValue: authServiceSpy },
                { provide: Router, useValue: routerSpy }
            ]
        });
    });

    function createComponent() {
        const fixture = TestBed.createComponent(HomeComponent);
        return fixture.componentInstance;
    }

    it('debería redirigir a /complex si el usuario es client', () => {
        authServiceSpy.getUserProfile.and.returnValue({
            id: '1', email: 'a@a.com', name: 'A', role: 'client', subscription: 'free'
        });
        createComponent().ngOnInit();
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/complex']);
    });

    it('debería redirigir a /owner si el usuario es owner', () => {
        authServiceSpy.getUserProfile.and.returnValue({
            id: '2', email: 'b@b.com', name: 'B', role: 'owner', subscription: 'free'
        });
        createComponent().ngOnInit();
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/owner']);
    });

    it('debería redirigir a /admin si el usuario es admin', () => {
        authServiceSpy.getUserProfile.and.returnValue({
            id: '3', email: 'c@c.com', name: 'C', role: 'admin', subscription: 'free'
        });
        createComponent().ngOnInit();
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/admin']);
    });

    it('debería redirigir a /login si no hay usuario', () => {
        authServiceSpy.getUserProfile.and.returnValue(null);
        createComponent().ngOnInit();
        expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    });
});
import { routes } from './app.routes';

describe('routes', () => {
    it('debería definir todas las rutas principales', () => {
        const paths = routes.map(r => r.path);
        expect(paths).toContain('login');
        expect(paths).toContain('home');
        expect(paths).toContain('complex');
        expect(paths).toContain('booking');
        expect(paths).toContain('owner');
        expect(paths).toContain('admin');
        expect(paths).toContain('**');
    });
});
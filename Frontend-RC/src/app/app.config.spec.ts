import { appConfig } from './app.config';

describe('appConfig', () => {
    it('debería estar definido y tener providers registrados', () => {
        expect(appConfig).toBeTruthy();
        expect(appConfig.providers.length).toBeGreaterThan(0);
    });
});
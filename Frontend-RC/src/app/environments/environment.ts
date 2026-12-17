export const environment = {
  production: false,
  // Backend desplegado en Railway
  urlBase: 'https://backen-production-7530089d.up.railway.app/api',
  useMockBackend: false,
  keycloak: {
    url: 'http://localhost:8081',
    realm: 'canchacraft',
    clientId: 'canchacraft-frontend'
  }
};

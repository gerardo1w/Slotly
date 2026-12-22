import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const AUTH_TOKEN = __ENV.AUTH_TOKEN || 'k6-test-token';

export const options = {
  scenarios: {
    lectura_concurrente: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 20 }, // sube a 20 usuarios simultáneos
        { duration: '20s', target: 20 }, // mantiene 20 usuarios
        { duration: '10s', target: 50 }, // pico de 50 usuarios simultáneos
        { duration: '15s', target: 50 }, // mantiene 50 usuarios
        { duration: '10s', target: 0 },  // baja a 0
      ],
      gracefulRampDown: '5s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],       // menos de 1% de errores HTTP
    http_req_duration: ['p(95)<500'],     // 95% de peticiones bajo 500ms
  },
};

export default function () {
  const authHeaders = {
    headers: {
      Authorization: `Bearer ${AUTH_TOKEN}`,
    },
  };

  // 1. Endpoints públicos
  const resComplejos = http.get(`${BASE_URL}/api/complejos`);
  check(resComplejos, {
    'GET /api/complejos -> 200': (r) => r.status === 200,
  });

  const resCanchas = http.get(`${BASE_URL}/api/canchas`);
  check(resCanchas, {
    'GET /api/canchas -> 200': (r) => r.status === 200,
  });

  // 2. Endpoint autenticado
  const resReservas = http.get(`${BASE_URL}/api/reservas`, authHeaders);
  check(resReservas, {
    'GET /api/reservas -> 200': (r) => r.status === 200,
  });

  sleep(0.5);
}

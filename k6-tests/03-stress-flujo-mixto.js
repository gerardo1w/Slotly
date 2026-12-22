import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const AUTH_TOKEN = __ENV.AUTH_TOKEN || 'k6-test-token';

export const options = {
  scenarios: {
    flujo_mixto_estres: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '10s', target: 10 },
        { duration: '20s', target: 30 },
        { duration: '15s', target: 60 },
        { duration: '10s', target: 0 },
      ],
      gracefulRampDown: '5s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<1000'],
  },
};

export function setup() {
  const res = http.get(`${BASE_URL}/api/canchas`);
  if (res.status !== 200) {
    throw new Error(`No se pudo consultar /api/canchas (HTTP ${res.status})`);
  }

  const pitches = res.json();
  if (!Array.isArray(pitches) || pitches.length === 0) {
    throw new Error('No hay canchas registradas en la BD. Crea al menos 1 complejo y 1 cancha antes de correr esta prueba.');
  }

  console.log(`[k6] Usando ${pitches.length} cancha(s) real(es) de la BD para prueba de estres.`);
  return { pitches };
}

export default function (data) {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${AUTH_TOKEN}`,
  };

  // 1. Consultar canchas disponibles
  const resCanchas = http.get(`${BASE_URL}/api/canchas`);
  check(resCanchas, {
    'GET /api/canchas -> 200': (r) => r.status === 200,
  });

  // Selecciona una cancha real de la BD repartida entre los VUs
  const pitch = data.pitches[(__VU - 1) % data.pitches.length];

  // 2. Crear una reserva en un turno único por VU + iteración (sin colisión intencional)
  const uniqueKey = `${__VU}-${__ITER}-${Date.now()}`;
  const createPayload = JSON.stringify({
    pitchId: pitch.id,
    complexId: pitch.complexId,
    complexName: 'Complejo Stress k6',
    pitchName: pitch.name || 'Cancha Stress k6',
    sport: pitch.sport || 'Futbol 7',
    clientName: `Cliente Stress ${__VU}`,
    clientEmail: `stress.${__VU}@example.com`,
    date: '2099-12-30',
    timeSlot: `slot-${uniqueKey}`,
    price: pitch.pricePerHour > 0 ? pitch.pricePerHour : 80.0,
    paymentMethod: 'Plin',
    status: 'active',
  });

  const resCreate = http.post(`${BASE_URL}/api/reservas`, createPayload, { headers });
  let bookingId = null;
  try {
    const body = resCreate.json();
    bookingId = body && body.id ? body.id : null;
  } catch (_) {
    bookingId = null;
  }

  check(resCreate, {
    'POST /api/reservas -> 200': (r) => r.status === 200,
    'reserva creada con id': () => bookingId !== null,
  });

  // 3. Cancelar y eliminar SOLO la reserva creada en esta iteración
  if (bookingId) {
    const cancelPayload = JSON.stringify({ bookingId });
    const resCancel = http.put(`${BASE_URL}/api/reservas/cancel`, cancelPayload, { headers });
    check(resCancel, {
      'PUT /api/reservas/cancel -> 200': (r) => r.status === 200,
    });

    const resDelete = http.del(`${BASE_URL}/api/reservas/${bookingId}`, null, { headers });
    check(resDelete, {
      'DELETE /api/reservas/{id} -> 204': (r) => r.status === 204,
    });
  }

  sleep(0.5);
}

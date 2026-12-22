import http from 'k6/http';
import { check } from 'k6';
import { Counter } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const AUTH_TOKEN = __ENV.AUTH_TOKEN || 'k6-test-token';
const VUS = Number(__ENV.VUS || 20);
const CLEANUP = (__ENV.CLEANUP || 'false').toLowerCase() === 'true';

const reservasExitosas = new Counter('reservas_exitosas');
const reservasRechazadas = new Counter('reservas_rechazadas');

export const options = {
  scenarios: {
    doble_reserva_simultanea: {
      executor: 'per-vu-iterations',
      vus: VUS,        // N usuarios virtuales disparan exactamente al mismo tiempo
      iterations: 1,   // 1 intento cada uno sobre el MISMO turno
      maxDuration: '30s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    // Regla de oro de concurrencia: de los N intentos simultáneos, SOLO 1 debe tener éxito
    reservas_exitosas: ['count==1'],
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

  const pitch = pitches[0];
  const runId = Date.now();
  const target = {
    pitchId: __ENV.PITCH_ID || pitch.id,
    complexId: __ENV.COMPLEX_ID || pitch.complexId,
    pitchName: pitch.name || 'Cancha Prueba k6',
    sport: pitch.sport || 'Futbol 7',
    price: pitch.pricePerHour > 0 ? pitch.pricePerHour : 100.0,
    date: '2099-12-31',
    timeSlot: `18:00-19:00#${runId}`,
  };

  console.log(
    `[k6] Probando condicion de carrera con ${VUS} VUs en cancha real "${target.pitchName}" (pitchId=${target.pitchId}, date=${target.date}, timeSlot=${target.timeSlot})`
  );
  return target;
}

export default function (data) {
  const payload = JSON.stringify({
    pitchId: data.pitchId,
    complexId: data.complexId,
    complexName: 'Complejo Prueba k6',
    pitchName: data.pitchName,
    sport: data.sport,
    clientName: `Usuario k6 #${__VU}`,
    clientEmail: `k6.user.${__VU}@example.com`,
    date: data.date,
    timeSlot: data.timeSlot,
    price: data.price,
    paymentMethod: 'Yape',
    status: 'active',
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${AUTH_TOKEN}`,
    },
  };

  const res = http.post(`${BASE_URL}/api/reservas`, payload, params);

  let body = null;
  try {
    body = res.json();
  } catch (_) {
    body = null;
  }

  check(res, {
    'HTTP 200 o 409': (r) => r.status === 200 || r.status === 409,
    'respuesta JSON valida': () => body !== null && typeof body.type === 'string',
  });

  if (body && body.type === 'success') {
    reservasExitosas.add(1);
  } else {
    reservasRechazadas.add(1);
  }
}

export function teardown(data) {
  if (!CLEANUP) {
    console.log(
      `[k6] Registros conservados en BD para inspeccion (date=${data.date}, timeSlot=${data.timeSlot}). Usa -e CLEANUP=true para borrarlos automaticamente.`
    );
    return;
  }

  const params = {
    headers: { Authorization: `Bearer ${AUTH_TOKEN}` },
  };
  const listRes = http.get(
    `${BASE_URL}/api/reservas?complexId=${encodeURIComponent(data.complexId)}`,
    params
  );

  if (listRes.status === 200) {
    const bookings = listRes.json();
    // Borra SOLO las reservas creadas por esta corrida de k6 (nunca datos reales)
    const testBookings = bookings.filter(
      (b) => b.date === data.date && b.timeSlot === data.timeSlot
    );
    for (const b of testBookings) {
      http.del(`${BASE_URL}/api/reservas/${b.id}`, null, params);
    }
    console.log(`[k6] Limpieza completada: ${testBookings.length} reserva(s) de prueba eliminada(s).`);
  }
}

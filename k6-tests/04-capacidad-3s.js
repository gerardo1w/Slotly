import http from 'k6/http';
import { sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';
const AUTH_TOKEN = __ENV.AUTH_TOKEN || 'k6-test-token';
const MAX_LATENCY_MS = 3000; // Límite de 3 segundos
const STAGE_SECONDS = Number(__ENV.STAGE_SECONDS || 15);

// Escalones de usuarios concurrentes a evaluar
const LEVELS = [50, 100, 150, 200, 300, 400, 500];

const durationByLevel = {};
const errorRateByLevel = {};
const scenarios = {};

LEVELS.forEach((vus, idx) => {
  durationByLevel[vus] = new Trend(`dur_${vus}`, true);
  errorRateByLevel[vus] = new Rate(`err_${vus}`);

  scenarios[`nivel_${vus}`] = {
    executor: 'constant-vus',
    vus: vus,
    duration: `${STAGE_SECONDS}s`,
    startTime: `${idx * (STAGE_SECONDS + 2)}s`, // 2s de pausa entre escalones
    gracefulStop: '2s',
    env: { LEVEL: String(vus) },
  };
});

export const options = {
  scenarios,
  thresholds: {
    http_req_duration: [`p(95)<${MAX_LATENCY_MS}`],
  },
};

export default function () {
  const level = Number(__ENV.LEVEL);
  const durMetric = durationByLevel[level];
  const errMetric = errorRateByLevel[level];

  const params = {
    headers: {
      Authorization: `Bearer ${AUTH_TOKEN}`,
    },
    timeout: '10s',
  };

  const requests = [
    http.get(`${BASE_URL}/api/complejos`, { timeout: '10s' }),
    http.get(`${BASE_URL}/api/canchas`, { timeout: '10s' }),
    http.get(`${BASE_URL}/api/reservas`, params),
  ];

  for (const res of requests) {
    durMetric.add(res.timings.duration);
    errMetric.add(res.status !== 200);
  }

  sleep(0.5);
}

export function handleSummary(data) {
  let maxVusSoportadosP95 = 0;
  let maxVusSoportadosMax = 0;

  const lines = [];
  lines.push('# Reporte de Capacidad de Usuarios Concurrentes (Limite <= 3 segundos)');
  lines.push('');
  lines.push(`- **Backend evaluado:** \`${BASE_URL}\``);
  lines.push(`- **Duración por escalón:** ${STAGE_SECONDS}s`);
  lines.push(`- **Criterio de aceptación:** tiempo de respuesta \`p(95) <= ${MAX_LATENCY_MS} ms\` y tasa de error \`< 1%\``);
  lines.push('');
  lines.push('| Usuarios Concurrentes (VUs) | Promedio (ms) | p(95) (ms) | Máximo (ms) | Errores (%) | Estado (<= 3s) |');
  lines.push('|---:|---:|---:|---:|---:|---|');

  for (const vus of LEVELS) {
    const dur = data.metrics[`dur_${vus}`];
    const err = data.metrics[`err_${vus}`];
    if (!dur || !dur.values) continue;

    const avg = dur.values.avg || 0;
    const p95 = dur.values['p(95)'] || 0;
    const max = dur.values.max || 0;
    const errPct = err && err.values ? (err.values.rate || 0) * 100 : 0;

    const okP95 = p95 <= MAX_LATENCY_MS && errPct < 1;
    const okMax = max <= MAX_LATENCY_MS && errPct < 1;

    if (okP95) maxVusSoportadosP95 = vus;
    if (okMax) maxVusSoportadosMax = vus;

    const estado = okP95 ? 'SOPORTA' : 'EXCEDE LIMITE';
    lines.push(
      `| ${vus} | ${avg.toFixed(1)} | ${p95.toFixed(1)} | ${max.toFixed(1)} | ${errPct.toFixed(2)}% | ${estado} |`
    );
  }

  lines.push('');
  lines.push('## Conclusión');
  lines.push(`- **Capacidad soportada garantizando p(95) <= 3s y < 1% error:** **${maxVusSoportadosP95} usuarios concurrentes**`);
  lines.push(`- **Capacidad soportada sin que NINGUNA petición pase de 3s (max <= 3s):** **${maxVusSoportadosMax} usuarios concurrentes**`);

  const reportText = lines.join('\n') + '\n';

  return {
    stdout: '\n' + reportText,
    'k6-tests/reporte-capacidad-3s.md': reportText,
  };
}

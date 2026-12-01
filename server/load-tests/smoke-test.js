import http from 'k6/http';
import { check, sleep } from 'k6';

// Quick smoke test - 2 minutes
export const options = {
  vus: 10,
  duration: '2m',
  thresholds: {
    http_req_duration: ['p(95)<300'],
    http_req_failed: ['rate<0.01'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';

export default function() {
  // Test GET categories
  const res1 = http.get(`${BASE_URL}/categories`);
  check(res1, {
    'categories endpoint working': (r) => r.status === 200,
  });
  sleep(0.3);

  // Test GET subcategories
  const res2 = http.get(`${BASE_URL}/subcategories`);
  check(res2, {
    'subcategories endpoint working': (r) => r.status === 200,
  });
  sleep(0.3);
}

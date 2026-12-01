import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 50 },   // Ramp up to 50 users
    { duration: '1m', target: 50 },    // Stay at 50 users
    { duration: '30s', target: 100 },  // Ramp up to 100 users
    { duration: '1m', target: 100 },   // Stay at 100 users
    { duration: '30s', target: 200 },  // Ramp up to 200 users (stress test)
    { duration: '1m', target: 200 },   // Stay at 200 users
    { duration: '30s', target: 0 },    // Ramp down to 0 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
    http_req_failed: ['rate<0.01'],   // Error rate should be less than 1%
    errors: ['rate<0.1'],             // Custom error rate less than 10%
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';
let authToken = '';

// Setup: Login and get auth token
export function setup() {
  const loginPayload = JSON.stringify({
    email: 'admin@example.com',
    password: 'admin123',
  });

  const loginRes = http.post(`${BASE_URL}/auth/login`, loginPayload, {
    headers: { 'Content-Type': 'application/json' },
  });

  const success = check(loginRes, {
    'login successful': (r) => r.status === 201,
  });

  if (!success) {
    console.error('Login failed. Running tests without auth token.');
    return { token: '' };
  }

  const token = loginRes.json('access_token');
  return { token: token || '' };
}

// Main load test
export default function(data) {
  const token = data.token;
  const headers = token ? {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`,
  } : {
    'Content-Type': 'application/json',
  };

  // Test 1: GET /categories (Public endpoint)
  const getCategories = http.get(`${BASE_URL}/categories?page=1&limit=10`);
  const check1 = check(getCategories, {
    'get categories status 200': (r) => r.status === 200,
    'get categories response time < 200ms': (r) => r.timings.duration < 200,
    'get categories has data': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.data && Array.isArray(body.data);
      } catch (e) {
        return false;
      }
    },
  });
  errorRate.add(!check1);

  sleep(0.5);

  // Test 2: GET /subcategories (Public endpoint)
  const getSubcategories = http.get(`${BASE_URL}/subcategories?page=1&limit=10`);
  const check2 = check(getSubcategories, {
    'get subcategories status 200': (r) => r.status === 200,
    'get subcategories response time < 200ms': (r) => r.timings.duration < 200,
  });
  errorRate.add(!check2);

  sleep(0.5);

  // Test 3: GET /categories/:id (if we have data)
  if (getCategories.status === 200) {
    try {
      const categories = JSON.parse(getCategories.body);
      if (categories.data && categories.data.length > 0) {
        const categoryId = categories.data[0].id;
        const getCategory = http.get(`${BASE_URL}/categories/${categoryId}`);
        check(getCategory, {
          'get single category status 200': (r) => r.status === 200,
          'get single category response time < 150ms': (r) => r.timings.duration < 150,
        });
      }
    } catch (e) {
      // Ignore parsing errors
    }
  }

  sleep(0.5);

  // Test 4: POST /categories (Authenticated)
  if (token) {
    const createPayload = JSON.stringify({
      name: `Load Test Category ${Date.now()}`,
      slug: `load-test-${Date.now()}`,
      description: 'Created during load test',
      status: 'draft',
    });

    const createCategory = http.post(
      `${BASE_URL}/categories`,
      createPayload,
      { headers }
    );

    const check4 = check(createCategory, {
      'create category status 201': (r) => r.status === 201,
      'create category response time < 300ms': (r) => r.timings.duration < 300,
    });
    errorRate.add(!check4);

    sleep(0.5);
  }
}

// Teardown: Show summary
export function teardown(data) {
  console.log('Load test completed!');
  console.log(`Token obtained: ${data.token ? 'Yes' : 'No'}`);
}

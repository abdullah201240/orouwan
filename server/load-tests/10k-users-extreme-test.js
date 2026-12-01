import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const responseTime = new Trend('response_time');

// EXTREME LOAD TEST: 10,000 concurrent users for 5 minutes
export const options = {
  stages: [
    { duration: '1m', target: 2000 },   // Ramp up to 2,000 users
    { duration: '1m', target: 5000 },   // Ramp up to 5,000 users
    { duration: '1m', target: 10000 },  // Ramp up to 10,000 users
    { duration: '2m', target: 10000 },  // SUSTAIN 10,000 users for 2 minutes
    { duration: '1m', target: 5000 },   // Ramp down to 5,000
    { duration: '30s', target: 0 },     // Ramp down to 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<2000'],  // 95% under 2 seconds (realistic for extreme load)
    http_req_failed: ['rate<0.1'],      // Error rate < 10%
    errors: ['rate<0.15'],              // Custom error rate < 15%
    response_time: ['p(90)<1500'],      // 90% under 1.5s
  },
  // Handle high VU count efficiently
  discardResponseBodies: false,
  noConnectionReuse: false,
  userAgent: 'k6-load-test/10k-users',
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';

// Setup: Try to login
export function setup() {
  const loginPayload = JSON.stringify({
    email: 'admin@example.com',
    password: 'admin123',
  });

  const loginRes = http.post(`${BASE_URL}/auth/login`, loginPayload, {
    headers: { 'Content-Type': 'application/json' },
  });

  if (loginRes.status === 201) {
    const token = loginRes.json('access_token');
    console.log('Login successful, token obtained');
    return { token: token || '' };
  } else {
    console.log('Login failed, running without auth token');
    return { token: '' };
  }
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

  // Test 1: GET /categories (Public endpoint - most common)
  const getCategories = http.get(`${BASE_URL}/categories?page=1&limit=20`);
  const check1 = check(getCategories, {
    'get categories: status 200': (r) => r.status === 200,
    'get categories: has data': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.data && Array.isArray(body.data);
      } catch (e) {
        return false;
      }
    },
  });
  errorRate.add(!check1);
  responseTime.add(getCategories.timings.duration);

  sleep(0.3);

  // Test 2: GET /subcategories (Public endpoint)
  const getSubcategories = http.get(`${BASE_URL}/subcategories?page=1&limit=20`);
  const check2 = check(getSubcategories, {
    'get subcategories: status 200': (r) => r.status === 200,
  });
  errorRate.add(!check2);
  responseTime.add(getSubcategories.timings.duration);

  sleep(0.3);

  // Test 3: GET /categories/:id (Single category detail)
  if (getCategories.status === 200) {
    try {
      const categories = JSON.parse(getCategories.body);
      if (categories.data && categories.data.length > 0) {
        // Randomly pick a category
        const randomIndex = Math.floor(Math.random() * categories.data.length);
        const categoryId = categories.data[randomIndex].id;
        
        const getCategory = http.get(`${BASE_URL}/categories/${categoryId}`);
        check(getCategory, {
          'get single category: status 200': (r) => r.status === 200,
        });
        responseTime.add(getCategory.timings.duration);
      }
    } catch (e) {
      // Ignore parsing errors
    }
  }

  sleep(0.2);

  // Test 4: GET /subcategories/category/:id (Subcategories by category)
  if (getCategories.status === 200) {
    try {
      const categories = JSON.parse(getCategories.body);
      if (categories.data && categories.data.length > 0) {
        const categoryId = categories.data[0].id;
        
        const getSubcatsByCategory = http.get(`${BASE_URL}/subcategories/category/${categoryId}`);
        check(getSubcatsByCategory, {
          'get subcategories by category: status 200': (r) => r.status === 200,
        });
        responseTime.add(getSubcatsByCategory.timings.duration);
      }
    } catch (e) {
      // Ignore parsing errors
    }
  }

  sleep(0.2);

  // Test 5: POST /categories (Authenticated - create new category)
  if (token && Math.random() > 0.7) { // 30% of VUs will create
    const timestamp = Date.now();
    const createPayload = JSON.stringify({
      name: `LoadTest-${timestamp}`,
      slug: `load-test-${timestamp}`,
      description: 'Created during 10k user load test',
      status: 'draft',
    });

    const createCategory = http.post(
      `${BASE_URL}/categories`,
      createPayload,
      { headers }
    );

    const check5 = check(createCategory, {
      'create category: status 201': (r) => r.status === 201,
      'create category: response time < 1s': (r) => r.timings.duration < 1000,
    });
    errorRate.add(!check5);
    responseTime.add(createCategory.timings.duration);
  }

  sleep(0.2);
}

// Teardown
export function teardown(data) {
  console.log('===========================================');
  console.log('10K USER LOAD TEST COMPLETED!');
  console.log('===========================================');
  console.log(`Token obtained: ${data.token ? 'Yes' : 'No'}`);
  console.log('===========================================');
}

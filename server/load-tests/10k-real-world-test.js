import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics for detailed monitoring
const errorRate = new Rate('errors');
const responseTime = new Trend('response_time');
const apiCalls = new Counter('api_calls_total');
const authCalls = new Counter('auth_calls');
const productCalls = new Counter('product_calls');
const categoryCalls = new Counter('category_calls');
const attributeCalls = new Counter('attribute_calls');

// REAL-WORLD 10K USER LOAD TEST
export const options = {
  stages: [
    { duration: '2m', target: 2000 },
    { duration: '2m', target: 5000 },
    { duration: '2m', target: 10000 },
    { duration: '5m', target: 10000 },
    { duration: '2m', target: 5000 },
    { duration: '1m', target: 0 },
  ],
  thresholds: {
    http_req_duration: [
      'p(50)<200',
      'p(90)<500',
      'p(95)<1000',
      'p(99)<2000',
    ],
    http_req_failed: ['rate<0.05'],
    errors: ['rate<0.1'],
    response_time: ['p(95)<1500'],
  },
  discardResponseBodies: false,
  noConnectionReuse: false,
  userAgent: 'k6-real-world-10k-test/1.0',
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)', 'count'],
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8000';

// Setup: Login and prepare test data
export function setup() {
  console.log('🚀 Starting 10K Real-World Load Test Setup...');
  
  const loginPayload = JSON.stringify({
    email: 'admin@company.com',
    password: 'employee123',
  });

  const loginRes = http.post(`${BASE_URL}/auth/login`, loginPayload, {
    headers: { 'Content-Type': 'application/json' },
  });

  let authToken = '';
  if (loginRes.status === 201 || loginRes.status === 200) {
    authToken = loginRes.json('access_token') || '';
    console.log('✅ Login successful');
  } else {
    console.log('⚠️  Login failed, some tests will be skipped');
  }

  const headers = authToken ? {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${authToken}`,
  } : { 'Content-Type': 'application/json' };

  const categoriesRes = http.get(`${BASE_URL}/categories?limit=50`);
  let categories = [];
  if (categoriesRes.status === 200) {
    const data = JSON.parse(categoriesRes.body);
    categories = data.data || [];
    console.log(`✅ Loaded ${categories.length} categories`);
  }

  const productsRes = http.get(`${BASE_URL}/products?limit=50`);
  let products = [];
  if (productsRes.status === 200) {
    const data = JSON.parse(productsRes.body);
    products = data.products || [];
    console.log(`✅ Loaded ${products.length} products`);
  }

  const colorsRes = http.get(`${BASE_URL}/colors?limit=50`);
  let colors = [];
  if (colorsRes.status === 200) {
    const data = JSON.parse(colorsRes.body);
    colors = data.data || [];
    console.log(`✅ Loaded ${colors.length} colors`);
  }

  const fabricsRes = http.get(`${BASE_URL}/fabrics?limit=50`);
  let fabrics = [];
  if (fabricsRes.status === 200) {
    const data = JSON.parse(fabricsRes.body);
    fabrics = data.data || [];
    console.log(`✅ Loaded ${fabrics.length} fabrics`);
  }

  console.log('🎯 Setup Complete - Starting Load Test...');
  
  return {
    token: authToken,
    headers: headers,
    categories: categories,
    products: products,
    colors: colors,
    fabrics: fabrics,
  };
}

// Main load test
export default function(data) {
  const { token, headers, categories, products, colors, fabrics } = data;

  // 60% Browse products
  if (Math.random() < 0.6) {
    browseProducts();
  }

  // 40% Browse categories
  if (Math.random() < 0.4) {
    browseCategories();
  }

  // 30% View product detail
  if (Math.random() < 0.3 && products.length > 0) {
    viewProductDetail(products);
  }

  // 25% Search products
  if (Math.random() < 0.25) {
    searchProducts();
  }

  // 20% View category details
  if (Math.random() < 0.2 && categories.length > 0) {
    viewCategoryDetail(categories);
  }

  // 15% Authenticated actions
  if (token && Math.random() < 0.15) {
    authenticatedActions(headers);
  }

  // 10% Browse attributes
  if (Math.random() < 0.1) {
    browseAttributes(colors, fabrics);
  }

  // 5% Health check
  if (Math.random() < 0.05) {
    healthCheck();
  }

  sleep(0.5 + Math.random() * 1.5);
}

function browseProducts() {
  group('Browse Products', function() {
    const page = Math.floor(Math.random() * 10) + 1;
    const res = http.get(`${BASE_URL}/products?page=${page}&limit=20`);
    
    const success = check(res, {
      'products: status 200': (r) => r.status === 200,
      'products: has data': (r) => {
        try {
          return JSON.parse(r.body).products;
        } catch { return false; }
      },
    });
    
    errorRate.add(!success);
    responseTime.add(res.timings.duration);
    productCalls.add(1);
    apiCalls.add(1);
  });
}

function viewProductDetail(products) {
  group('View Product Detail', function() {
    const product = products[Math.floor(Math.random() * products.length)];
    const res = http.get(`${BASE_URL}/products/${product.id}`);
    
    const success = check(res, {
      'product detail: status 200': (r) => r.status === 200,
    });
    
    errorRate.add(!success);
    responseTime.add(res.timings.duration);
    productCalls.add(1);
    apiCalls.add(1);
  });
}

function searchProducts() {
  group('Search Products', function() {
    const queries = ['cotton', 't-shirt', 'denim', 'shirt', 'pants'];
    const query = queries[Math.floor(Math.random() * queries.length)];
    const res = http.get(`${BASE_URL}/products?search=${query}&limit=20`);
    
    check(res, {
      'search: status 200': (r) => r.status === 200,
    });
    
    responseTime.add(res.timings.duration);
    productCalls.add(1);
    apiCalls.add(1);
  });
}

function browseCategories() {
  group('Browse Categories', function() {
    const res = http.get(`${BASE_URL}/categories?page=1&limit=20`);
    
    const success = check(res, {
      'categories: status 200': (r) => r.status === 200,
    });
    
    errorRate.add(!success);
    responseTime.add(res.timings.duration);
    categoryCalls.add(1);
    apiCalls.add(1);
  });
}

function viewCategoryDetail(categories) {
  group('View Category Detail', function() {
    const category = categories[Math.floor(Math.random() * categories.length)];
    const res = http.get(`${BASE_URL}/categories/${category.id}`);
    
    check(res, {
      'category detail: status 200': (r) => r.status === 200,
    });
    
    responseTime.add(res.timings.duration);
    categoryCalls.add(1);
    apiCalls.add(1);
  });
}

function authenticatedActions(headers) {
  group('Authenticated Actions', function() {
    const timestamp = Date.now();
    const payload = JSON.stringify({
      name: `LoadTest-${timestamp}`,
      slug: `load-test-${timestamp}`,
      description: 'Created during 10k load test',
      status: 'draft',
    });

    const res = http.post(`${BASE_URL}/categories`, payload, { headers });
    
    const success = check(res, {
      'create: status 201': (r) => r.status === 201,
    });
    
    errorRate.add(!success);
    responseTime.add(res.timings.duration);
    authCalls.add(1);
    apiCalls.add(1);
  });
}

function browseAttributes(colors, fabrics) {
  group('Browse Attributes', function() {
    if (colors.length > 0) {
      const res = http.get(`${BASE_URL}/colors?limit=20`);
      check(res, { 'colors: status 200': (r) => r.status === 200 });
      responseTime.add(res.timings.duration);
      attributeCalls.add(1);
      apiCalls.add(1);
    }

    if (fabrics.length > 0) {
      const res = http.get(`${BASE_URL}/fabrics?limit=20`);
      check(res, { 'fabrics: status 200': (r) => r.status === 200 });
      responseTime.add(res.timings.duration);
      attributeCalls.add(1);
      apiCalls.add(1);
    }
  });
}

function healthCheck() {
  group('Health Check', function() {
    const res = http.get(`${BASE_URL}/health`);
    check(res, { 'health: status 200': (r) => r.status === 200 });
    apiCalls.add(1);
  });
}

export function teardown(data) {
  console.log('===========================================');
  console.log('🎉 10K REAL-WORLD LOAD TEST COMPLETED!');
  console.log('===========================================');
  console.log(`Categories loaded: ${data.categories.length}`);
  console.log(`Products loaded: ${data.products.length}`);
  console.log(`Colors loaded: ${data.colors.length}`);
  console.log(`Fabrics loaded: ${data.fabrics.length}`);
  console.log('===========================================');
}

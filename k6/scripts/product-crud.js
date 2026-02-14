/**
 * K6 Load Test: Product CRUD Operations (K6-01)
 *
 * Exercises the full product lifecycle through the API gateway:
 *   1. Create a product   (POST   /products)
 *   2. Read the product    (GET    /products/:id)
 *   3. Update the product  (PATCH  /products/:id)
 *   4. Delete the product  (DELETE /products/:id)
 *
 * Usage:
 *   k6 run k6/scripts/product-crud.js
 *   k6 run -e VUS=20 -e BASE_URL=http://192.168.1.100 k6/scripts/product-crud.js
 *   k6 run -o experimental-prometheus-rw k6/scripts/product-crud.js
 */

import http from 'k6/http';
import { group, sleep } from 'k6';
import { BASE_URL, DEFAULT_VUS, THRESHOLDS } from '../lib/config.js';
import { jsonHeaders, randomProduct, checkStatus } from '../lib/helpers.js';

export const options = {
  thresholds: THRESHOLDS,
  stages: [
    { duration: '30s', target: DEFAULT_VUS },  // ramp up
    { duration: '1m', target: DEFAULT_VUS },   // sustained load
    { duration: '30s', target: 0 },            // ramp down
  ],
};

export default function () {
  let productId = null;

  group('Create Product', () => {
    const product = randomProduct();
    const res = http.post(
      `${BASE_URL}/products`,
      JSON.stringify(product),
      { headers: jsonHeaders() }
    );
    if (checkStatus(res, 201, 'create')) {
      try {
        productId = JSON.parse(res.body).id;
      } catch (_) {
        // body parse failed; productId stays null
      }
    }
  });

  if (productId) {
    group('Read Product', () => {
      const res = http.get(`${BASE_URL}/products/${productId}`);
      checkStatus(res, 200, 'read');
    });

    group('Update Product', () => {
      const payload = JSON.stringify({ price: 39.99 });
      const res = http.patch(
        `${BASE_URL}/products/${productId}`,
        payload,
        { headers: jsonHeaders() }
      );
      checkStatus(res, 200, 'update');
    });

    group('Delete Product', () => {
      const res = http.del(`${BASE_URL}/products/${productId}`);
      checkStatus(res, 200, 'delete');
    });
  }

  sleep(1);
}

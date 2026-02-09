/**
 * K6 Load Test: Order-Payment-Notification Flow (K6-02)
 *
 * Exercises the complete async order lifecycle:
 *   1. Setup    - Create a test product           (POST   /products)
 *   2. Order    - Create an order for the product  (POST   /orders)
 *   3. Payment  - Poll payment status until done   (GET    /payments?orderId=)
 *   4. Notify   - Verify notification was created  (GET    /notifications)
 *   5. Cleanup  - Delete the test product          (DELETE /products/:id)
 *
 * Usage:
 *   k6 run k6/scripts/order-flow.js
 *   k6 run -e VUS=20 -e BASE_URL=http://192.168.1.100 k6/scripts/order-flow.js
 *   k6 run -o experimental-prometheus-rw k6/scripts/order-flow.js
 */

import http from 'k6/http';
import { check, group, sleep } from 'k6';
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
  let orderId = null;

  // ---- Step 1: Create a test product ----
  group('Setup - Create Product', () => {
    const product = randomProduct();
    const res = http.post(
      `${BASE_URL}/products`,
      JSON.stringify(product),
      { headers: jsonHeaders() }
    );
    if (checkStatus(res, 201, 'setup-create')) {
      try {
        productId = JSON.parse(res.body).id;
      } catch (_) {
        // body parse failed
      }
    }
  });

  if (!productId) {
    sleep(2);
    return;
  }

  // ---- Step 2: Create an order ----
  group('Create Order', () => {
    const orderPayload = JSON.stringify({
      items: [{ productId, quantity: 1 }],
    });
    const res = http.post(
      `${BASE_URL}/orders`,
      orderPayload,
      { headers: jsonHeaders() }
    );
    if (checkStatus(res, 201, 'create-order')) {
      try {
        orderId = JSON.parse(res.body).id;
      } catch (_) {
        // body parse failed
      }
    }
  });

  if (!orderId) {
    sleep(2);
    return;
  }

  // ---- Step 3: Poll payment status ----
  group('Poll Payment Status', () => {
    let paymentCompleted = false;
    for (let attempt = 0; attempt < 10; attempt++) {
      const res = http.get(
        `${BASE_URL}/payments?orderId=${orderId}`
      );
      if (res.status === 200) {
        try {
          const payments = JSON.parse(res.body);
          if (Array.isArray(payments) && payments.length > 0) {
            const latest = payments[0];
            if (latest.status === 'COMPLETED') {
              paymentCompleted = true;
              break;
            }
          }
        } catch (_) {
          // body parse failed
        }
      }
      sleep(1);
    }
    check(null, {
      'payment completed': () => paymentCompleted,
    });
  });

  // ---- Step 4: Verify notification ----
  group('Verify Notification', () => {
    const res = http.get(`${BASE_URL}/notifications`);
    checkStatus(res, 200, 'notifications');
    if (res.status === 200) {
      try {
        const notifications = JSON.parse(res.body);
        check(null, {
          'notifications exist': () =>
            Array.isArray(notifications) && notifications.length > 0,
        });
      } catch (_) {
        // body parse failed
      }
    }
  });

  // ---- Step 5: Cleanup ----
  group('Cleanup', () => {
    http.del(`${BASE_URL}/products/${productId}`);
  });

  sleep(2);
}

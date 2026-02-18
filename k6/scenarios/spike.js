/**
 * K6 Scenario: Spike Test (K6-03)
 *
 * Simulates a sudden traffic spike to test system resilience under burst load.
 * Uses ramping-arrival-rate executor for rate-based traffic shaping.
 *
 * Pattern:
 *   - 30s:  low rate (5 requests/s)           - baseline
 *   - 10s:  spike to high rate (50 req/s)     - sudden spike
 *   - 1m:   sustained high rate (50 req/s)    - spike hold
 *   - 30s:  back to low rate (5 req/s)        - recovery
 *
 * Usage:
 *   k6 run k6/scenarios/spike.js
 *   k6 run -e VUS=30 k6/scenarios/spike.js
 *   k6 run -o experimental-prometheus-rw k6/scenarios/spike.js
 */

import { DEFAULT_VUS, THRESHOLDS } from '../lib/config.js';

// Re-export the product CRUD function as the default test function
export { default } from '../scripts/product-crud.js';

export const options = {
  thresholds: THRESHOLDS,
  scenarios: {
    spike: {
      executor: 'ramping-arrival-rate',
      startRate: 5,
      timeUnit: '1s',
      preAllocatedVUs: DEFAULT_VUS * 2,
      maxVUs: DEFAULT_VUS * 4,
      stages: [
        { duration: '30s', target: 5 },    // baseline low rate
        { duration: '10s', target: 50 },   // spike up
        { duration: '1m', target: 50 },    // sustained spike
        { duration: '30s', target: 5 },    // recover to baseline
      ],
    },
  },
};

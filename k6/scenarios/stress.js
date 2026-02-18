/**
 * K6 Scenario: Stress / Soak Test (K6-03)
 *
 * Generates a constant request rate over an extended period to identify
 * performance degradation, memory leaks, and resource exhaustion.
 * Uses constant-arrival-rate executor for fixed throughput.
 *
 * Pattern:
 *   - Constant rate of DEFAULT_VUS iterations per second
 *   - 5 minute soak duration
 *   - Pre-allocated VU pool scaled for the target rate
 *
 * Usage:
 *   k6 run k6/scenarios/stress.js
 *   k6 run -e VUS=30 k6/scenarios/stress.js
 *   k6 run -o experimental-prometheus-rw k6/scenarios/stress.js
 */

import { DEFAULT_VUS, THRESHOLDS } from '../lib/config.js';

// Re-export the product CRUD function as the default test function
export { default } from '../scripts/product-crud.js';

export const options = {
  thresholds: THRESHOLDS,
  scenarios: {
    stress: {
      executor: 'constant-arrival-rate',
      rate: DEFAULT_VUS,
      timeUnit: '1s',
      duration: '5m',
      preAllocatedVUs: DEFAULT_VUS * 2,
      maxVUs: DEFAULT_VUS * 4,
    },
  },
};

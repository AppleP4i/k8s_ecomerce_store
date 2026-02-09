/**
 * K6 Scenario: Ramp-Up / Sustained / Ramp-Down (K6-03)
 *
 * Simulates a gradual traffic increase, sustained load, and graceful decrease.
 * Re-uses the product CRUD default function with a longer stage profile.
 *
 * Pattern:
 *   - 1 min:  ramp from 0 to DEFAULT_VUS    (ramp-up)
 *   - 3 min:  hold at DEFAULT_VUS            (sustained)
 *   - 1 min:  ramp from DEFAULT_VUS to 0     (ramp-down)
 *
 * Usage:
 *   k6 run k6/scenarios/ramp-up.js
 *   k6 run -e VUS=50 k6/scenarios/ramp-up.js
 *   k6 run -o experimental-prometheus-rw k6/scenarios/ramp-up.js
 */

import { DEFAULT_VUS, THRESHOLDS } from '../lib/config.js';

// Re-export the product CRUD function as the default test function
export { default } from '../scripts/product-crud.js';

export const options = {
  thresholds: THRESHOLDS,
  stages: [
    { duration: '1m', target: DEFAULT_VUS },   // ramp-up
    { duration: '3m', target: DEFAULT_VUS },   // sustained
    { duration: '1m', target: 0 },             // ramp-down
  ],
};

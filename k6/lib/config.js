/**
 * Shared k6 configuration
 *
 * Centralizes base URL, VU defaults, thresholds, and Prometheus remote write
 * settings so all scripts and scenarios use consistent values.
 *
 * Environment variables:
 *   BASE_URL                       - Target endpoint (default: http://localhost)
 *   VUS                            - Virtual user count (default: 10)
 *   K6_PROMETHEUS_RW_SERVER_URL    - Prometheus remote write endpoint
 */

/** Base URL for the API gateway / Ingress endpoint. */
export const BASE_URL = __ENV.BASE_URL || 'http://localhost';

/** Default number of virtual users. */
export const DEFAULT_VUS = parseInt(__ENV.VUS) || 10;

/**
 * Standard pass/fail thresholds (CI-friendly).
 * - p95 response time under 500 ms
 * - Error rate under 1%
 *
 * k6 exits non-zero when any threshold is breached.
 */
export const THRESHOLDS = {
  http_req_duration: ['p(95)<500'],
  http_req_failed: ['rate<0.01'],
};

/**
 * Prometheus remote write URL (for documentation / reference).
 * Usage: k6 run -o experimental-prometheus-rw <script>
 * The URL is read by k6 from K6_PROMETHEUS_RW_SERVER_URL env var automatically.
 */
export const PROMETHEUS_RW_URL =
  __ENV.K6_PROMETHEUS_RW_SERVER_URL ||
  'http://kube-prom-stack-prometheus.monitoring:9090/api/v1/write';

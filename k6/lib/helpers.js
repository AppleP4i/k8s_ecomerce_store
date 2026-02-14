/**
 * Shared k6 helper utilities
 *
 * Provides reusable functions for HTTP headers, random test data generation,
 * and response status validation across all load test scripts.
 */

import { check } from 'k6';

/** Categories used for random product generation. */
const CATEGORIES = ['electronics', 'clothing', 'books', 'food', 'sports'];

/**
 * Returns standard JSON request headers.
 * @returns {{ 'Content-Type': string }}
 */
export function jsonHeaders() {
  return { 'Content-Type': 'application/json' };
}

/**
 * Generates a random product payload suitable for POST /products.
 * @returns {{ name: string, description: string, price: number, stock: number, category: string }}
 */
export function randomProduct() {
  const id = `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
  const price = parseFloat((Math.random() * 90 + 10).toFixed(2)); // 10.00 - 100.00
  const stock = Math.floor(Math.random() * 491) + 10; // 10 - 500

  return {
    name: `Product-${id}`,
    description: `Load test product ${id}`,
    price,
    stock,
    category,
  };
}

/**
 * Wrapper around k6 check() for validating HTTP response status codes.
 * @param {object} res - k6 HTTP response object
 * @param {number} expectedStatus - Expected HTTP status code
 * @param {string} label - Human-readable label for the check
 * @returns {boolean} Whether the check passed
 */
export function checkStatus(res, expectedStatus, label) {
  return check(res, {
    [`${label} status ${expectedStatus}`]: (r) => r.status === expectedStatus,
  });
}

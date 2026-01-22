---
phase: 01-service-foundation
plan: 05
subsystem: api
tags: [nestjs, api-gateway, swagger, proxy, axios, prometheus, winston, correlation-id]

# Dependency graph
requires:
  - phase: none
    provides: standalone HTTP-only gateway
provides:
  - HTTP proxy routing to all four backend services
  - Unified Swagger documentation at /api
  - Gateway health check at /health (no DB)
  - Prometheus metrics at /metrics
  - Correlation ID forwarding via x-correlation-id header
affects: [01-06, docker-compose]

# Tech tracking
tech-stack:
  added: ["@nestjs/axios", "@nestjs/swagger", "@willsoto/nestjs-prometheus", "prom-client", "nest-winston", "winston", "nestjs-cls@6", "uuid"]
  patterns: [controller-based-proxy, swagger-aggregation, correlation-id-forwarding, error-propagation]

key-files:
  created:
    - services/api-gateway/package.json
    - services/api-gateway/tsconfig.json
    - services/api-gateway/tsconfig.build.json
    - services/api-gateway/nest-cli.json
    - services/api-gateway/.env.example
    - services/api-gateway/.dockerignore
    - services/api-gateway/Dockerfile
    - services/api-gateway/src/main.ts
    - services/api-gateway/src/app.module.ts
    - services/api-gateway/src/gateway/gateway.module.ts
    - services/api-gateway/src/gateway/product.controller.ts
    - services/api-gateway/src/gateway/order.controller.ts
    - services/api-gateway/src/gateway/payment.controller.ts
    - services/api-gateway/src/gateway/notification.controller.ts
    - services/api-gateway/src/common/health/health.module.ts
    - services/api-gateway/src/common/health/health.controller.ts
    - services/api-gateway/src/common/metrics/metrics.module.ts
    - services/api-gateway/src/common/logging/logging.module.ts
    - services/api-gateway/src/common/config/env.validation.ts
  modified: []

key-decisions:
  - "Used nestjs-cls@6 instead of @4 for NestJS 11 compatibility (peer dep conflict)"
  - "Controller-based proxying with @nestjs/axios instead of http-proxy-middleware for Swagger aggregation"
  - "Inline Swagger DTOs in controller files for documentation-only (no validation at gateway level)"
  - "Simple health controller without @nestjs/terminus since gateway has no DB to check"
  - "XCUT-05 exempt: no TypeORM, no migrations, no synchronize setting in gateway"

patterns-established:
  - "Gateway proxy pattern: HttpService.get/post/patch/delete with firstValueFrom, AxiosError catch, HttpException throw"
  - "Correlation ID forwarding: extract x-correlation-id from request, pass to downstream service headers"
  - "Error propagation: downstream HTTP status codes forwarded to client via AxiosError.response"

requirements-completed: [GATE-01, GATE-02, GATE-03, GATE-04, GATE-05, XCUT-01, XCUT-02, XCUT-03, XCUT-04, XCUT-06, XCUT-07, XCUT-09, DOCK-01]

# Metrics
duration: 5min
completed: 2026-03-05
---

# Phase 1 Plan 5: API Gateway Summary

**NestJS HTTP-only API gateway with controller-based proxying to four backend services, unified Swagger docs at /api, Prometheus metrics, and correlation ID forwarding**

## Performance

- **Duration:** 5 min
- **Started:** 2026-03-05T12:24:23Z
- **Completed:** 2026-03-05T12:29:36Z
- **Tasks:** 2
- **Files modified:** 19

## Accomplishments
- HTTP-only NestJS gateway scaffolded with Winston logging, Prometheus metrics, and health endpoint
- Four proxy controllers (Product, Order, Payment, Notification) with full Swagger documentation
- Correlation ID forwarding via x-correlation-id header on all downstream requests
- Error propagation preserving downstream HTTP status codes
- Multi-stage Dockerfile without migration runner (XCUT-05 exempt -- no database)

## Task Commits

Each task was committed atomically:

1. **Task 1: Scaffold API Gateway with cross-cutting modules** - `4715c74` (feat)
2. **Task 2: Implement proxy controllers, Swagger docs, and Dockerfile** - `fb8bf19` (feat)

## Files Created/Modified
- `services/api-gateway/package.json` - Dependencies: @nestjs/axios, swagger, prometheus, winston, cls
- `services/api-gateway/tsconfig.json` - TypeScript config with strict checks
- `services/api-gateway/tsconfig.build.json` - Build-specific TS config
- `services/api-gateway/nest-cli.json` - NestJS CLI with SWC builder and swagger plugin
- `services/api-gateway/.env.example` - Service URL configuration template
- `services/api-gateway/.dockerignore` - Docker build exclusions
- `services/api-gateway/Dockerfile` - Multi-stage build, EXPOSE 3000, exec-form CMD
- `services/api-gateway/src/main.ts` - Bootstrap with Swagger setup and Winston logger
- `services/api-gateway/src/app.module.ts` - Root module with ConfigModule, ClsModule, HttpModule
- `services/api-gateway/src/gateway/gateway.module.ts` - Gateway module registering all four controllers
- `services/api-gateway/src/gateway/product.controller.ts` - CRUD + stock proxy to product-service
- `services/api-gateway/src/gateway/order.controller.ts` - Create/list/get proxy to order-service
- `services/api-gateway/src/gateway/payment.controller.ts` - List with orderId filter proxy to payment-service
- `services/api-gateway/src/gateway/notification.controller.ts` - List proxy to notification-service
- `services/api-gateway/src/common/health/health.module.ts` - Simple health module (no Terminus)
- `services/api-gateway/src/common/health/health.controller.ts` - Returns status, service name, uptime
- `services/api-gateway/src/common/metrics/metrics.module.ts` - Prometheus with gateway_requests_total counter
- `services/api-gateway/src/common/logging/logging.module.ts` - Winston JSON structured logging
- `services/api-gateway/src/common/config/env.validation.ts` - Env validation for service URLs and PORT

## Decisions Made
- **nestjs-cls@6 over @4:** Version 4.x had peer dependency `@nestjs/common < 11`. Upgraded to 6.x which supports `>= 10 < 12`.
- **Controller-based proxy over http-proxy-middleware:** Enables Swagger aggregation (GATE-05) where all routes are documented with @ApiOperation decorators in one unified /api page.
- **Inline DTOs for Swagger:** Documentation-only DTO classes defined in controller files. Gateway does not validate -- it passes through raw to downstream services.
- **No @nestjs/terminus:** Gateway has no database, so a simple custom health controller returning `{ status: 'ok', service: 'api-gateway', uptime, timestamp }` is sufficient.
- **XCUT-05 exempt:** API gateway has no database. No TypeORM, no migrations, no synchronize setting. Dockerfile uses simple `CMD ["node", "dist/main.js"]` without migration runner.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Upgraded nestjs-cls from ^4 to ^6**
- **Found during:** Task 1 (npm install)
- **Issue:** nestjs-cls@4.5.0 has peer dependency `@nestjs/common > 7.0.0 < 11` which conflicts with NestJS 11
- **Fix:** Changed package.json to `nestjs-cls: "^6.0.0"` which supports `@nestjs/common >= 10 < 12`
- **Files modified:** services/api-gateway/package.json
- **Verification:** npm install succeeded, tsc --noEmit passed
- **Committed in:** 4715c74 (Task 1 commit)

**2. [Rule 3 - Blocking] Added @types/express dev dependency**
- **Found during:** Task 2 (tsc --noEmit after adding controllers)
- **Issue:** `import { Request } from 'express'` produced TS7016 "Could not find a declaration file for module 'express'"
- **Fix:** Ran `npm install -D @types/express`
- **Files modified:** services/api-gateway/package.json, services/api-gateway/package-lock.json
- **Verification:** tsc --noEmit passed, npm run build succeeded
- **Committed in:** fb8bf19 (Task 2 commit)

---

**Total deviations:** 2 auto-fixed (2 blocking issues)
**Impact on plan:** Both auto-fixes necessary for compilation. No scope creep.

## Issues Encountered
None beyond the auto-fixed blocking issues above.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- API Gateway is ready for Docker Compose integration (Plan 01-06)
- All four proxy controllers are in place, awaiting running downstream services
- Swagger UI at /api will display all routes when gateway starts
- Gateway can be started standalone with `npm start` but proxy routes will return 503 until downstream services are running

## Self-Check: PASSED

- All 19 created files verified present on disk
- Commit 4715c74 (Task 1) verified in git log
- Commit fb8bf19 (Task 2) verified in git log
- tsc --noEmit passes with zero errors
- npm run build produces dist/ with all compiled files

---
*Phase: 01-service-foundation*
*Completed: 2026-03-05*

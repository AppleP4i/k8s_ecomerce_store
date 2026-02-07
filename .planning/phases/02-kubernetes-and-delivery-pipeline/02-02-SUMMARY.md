---
phase: 02-kubernetes-and-delivery-pipeline
plan: 02
subsystem: infra
tags: [helm, kubernetes, ingress, nginx, api-gateway, notification-service, hpa]

# Dependency graph
requires:
  - phase: 02-kubernetes-and-delivery-pipeline
    plan: 01
    provides: "Helm chart pattern for DB-backed services (product, order, payment)"
provides:
  - "Helm chart for notification-service with Deployment, Service, ConfigMap, Secret, HPA"
  - "Helm chart for api-gateway with Deployment, Service, ConfigMap, HPA, and Ingress"
  - "NGINX Ingress routing /products, /orders, /payments, /notifications to api-gateway without rewrite-target"
  - "All 5 service Helm charts complete (HELM-03)"
affects: [02-03-PLAN, 02-04-PLAN]

# Tech tracking
tech-stack:
  added: []
  patterns: [no-secret-for-stateless-services, ingress-without-rewrite-target, service-url-env-vars]

key-files:
  created:
    - helm/notification-service/Chart.yaml
    - helm/notification-service/values.yaml
    - helm/notification-service/templates/_helpers.tpl
    - helm/notification-service/templates/deployment.yaml
    - helm/notification-service/templates/service.yaml
    - helm/notification-service/templates/configmap.yaml
    - helm/notification-service/templates/secret.yaml
    - helm/notification-service/templates/hpa.yaml
    - helm/notification-service/templates/NOTES.txt
    - helm/api-gateway/Chart.yaml
    - helm/api-gateway/values.yaml
    - helm/api-gateway/templates/_helpers.tpl
    - helm/api-gateway/templates/deployment.yaml
    - helm/api-gateway/templates/service.yaml
    - helm/api-gateway/templates/configmap.yaml
    - helm/api-gateway/templates/hpa.yaml
    - helm/api-gateway/templates/ingress.yaml
    - helm/api-gateway/templates/NOTES.txt
  modified: []

key-decisions:
  - "api-gateway has no Secret template (no database connection)"
  - "Ingress without rewrite-target annotation (fixes k8s/ingress.yaml bug per RESEARCH anti-pattern)"
  - "Service URL env vars use K8s DNS names (e.g., http://product-service:3001)"
  - "Ingress uses range loop over configurable paths list for flexibility"

patterns-established:
  - "Stateless gateway pattern: configMapRef only in envFrom (no secretRef)"
  - "Ingress template with range over .Values.ingress.paths for dynamic path routing"
  - "Service discovery via ConfigMap env vars pointing to K8s service DNS names"

requirements-completed: [K8S-04, K8S-05, HELM-03]

# Metrics
duration: 2min
completed: 2026-03-08
---

# Phase 2 Plan 2: Helm Charts for Notification Service and API Gateway Summary

**notification-service and api-gateway Helm charts with NGINX Ingress routing 4 path prefixes to the gateway without rewrite-target**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-07T22:41:19Z
- **Completed:** 2026-03-07T22:43:38Z
- **Tasks:** 2
- **Files created:** 18

## Accomplishments
- Created notification-service Helm chart following the DB-backed service pattern (port 3004, notification-db-postgresql, notification_db)
- Created api-gateway Helm chart with Ingress template routing /products, /orders, /payments, /notifications
- Fixed the rewrite-target bug from k8s/ingress.yaml by omitting the annotation entirely
- api-gateway Deployment uses only configMapRef (no secretRef) since it has no database
- All 5 service Helm charts now complete and verified via `helm template`

## Task Commits

Each task was committed atomically:

1. **Task 1: Create notification-service Helm chart** - `7c686c4` (feat)
2. **Task 2: Create api-gateway Helm chart with Ingress template** - `f5a9638` (feat)

## Files Created/Modified
- `helm/notification-service/Chart.yaml` - Chart metadata (name, version, appVersion)
- `helm/notification-service/values.yaml` - Port 3004, notification-db-postgresql, notification_db, KAFKA_BROKER
- `helm/notification-service/templates/_helpers.tpl` - Template functions with notification-service prefix
- `helm/notification-service/templates/deployment.yaml` - Deployment with envFrom configMapRef + secretRef
- `helm/notification-service/templates/service.yaml` - ClusterIP Service on port 3004
- `helm/notification-service/templates/configmap.yaml` - ConfigMap from env values
- `helm/notification-service/templates/secret.yaml` - Secret with b64enc DB_PASSWORD
- `helm/notification-service/templates/hpa.yaml` - HPA autoscaling/v2 with CPU 70%
- `helm/notification-service/templates/NOTES.txt` - Post-install notes
- `helm/api-gateway/Chart.yaml` - Chart metadata
- `helm/api-gateway/values.yaml` - Port 3000, 4 SERVICE_URL env vars, ingress config
- `helm/api-gateway/templates/_helpers.tpl` - Template functions with api-gateway prefix
- `helm/api-gateway/templates/deployment.yaml` - Deployment with configMapRef only (no secretRef)
- `helm/api-gateway/templates/service.yaml` - ClusterIP Service on port 3000
- `helm/api-gateway/templates/configmap.yaml` - ConfigMap with PORT and 4 SERVICE_URL vars
- `helm/api-gateway/templates/hpa.yaml` - HPA autoscaling/v2 with CPU 70%
- `helm/api-gateway/templates/ingress.yaml` - NGINX Ingress with 4 path prefixes, NO rewrite-target
- `helm/api-gateway/templates/NOTES.txt` - Post-install notes with Ingress access info

## Decisions Made
- api-gateway has no Secret template since it has no database -- only configMapRef in envFrom
- Ingress template omits rewrite-target annotation entirely (fixes the bug in k8s/ingress.yaml where rewrite-target: / stripped path prefixes from api-gateway controllers)
- Service URL env vars use K8s service DNS names (http://product-service:3001, etc.)
- Ingress paths are configurable via values.yaml list with range loop for flexibility

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- All 5 service Helm charts are complete and render valid YAML
- NGINX Ingress routing configured for api-gateway
- Ready for CI/CD pipeline (Plan 02-03) and ArgoCD configuration (Plan 02-04)
- Charts are ready for `helm install` once cluster, image registry, and infrastructure (Bitnami PostgreSQL/Kafka) are configured

## Self-Check: PASSED

- All 18 chart files exist across 2 services
- All 2 task commits verified (7c686c4, f5a9638)
- `helm template` renders valid YAML for both charts
- Zero rewrite-target annotations confirmed

---
*Phase: 02-kubernetes-and-delivery-pipeline*
*Completed: 2026-03-08*

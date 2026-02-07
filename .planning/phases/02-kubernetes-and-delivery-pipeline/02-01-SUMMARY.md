---
phase: 02-kubernetes-and-delivery-pipeline
plan: 01
subsystem: infra
tags: [helm, kubernetes, deployment, hpa, configmap, secret, autoscaling]

# Dependency graph
requires:
  - phase: 01-service-foundation
    provides: "Docker-ready microservices with /health endpoints, env-based config"
provides:
  - "Helm chart for product-service with parameterized Deployment, Service, ConfigMap, Secret, HPA"
  - "Helm chart for order-service with PRODUCT_SERVICE_URL inter-service dependency"
  - "Helm chart for payment-service with identical structure"
  - "Reusable Helm chart pattern for DB-backed + Kafka services"
affects: [02-02-PLAN, 02-03-PLAN, 02-04-PLAN]

# Tech tracking
tech-stack:
  added: [helm-v3]
  patterns: [helm-chart-per-service, parameterized-values, bitnami-db-naming, envFrom-configmap-secret]

key-files:
  created:
    - helm/product-service/Chart.yaml
    - helm/product-service/values.yaml
    - helm/product-service/templates/_helpers.tpl
    - helm/product-service/templates/deployment.yaml
    - helm/product-service/templates/service.yaml
    - helm/product-service/templates/configmap.yaml
    - helm/product-service/templates/secret.yaml
    - helm/product-service/templates/hpa.yaml
    - helm/product-service/templates/NOTES.txt
    - helm/order-service/Chart.yaml
    - helm/order-service/values.yaml
    - helm/order-service/templates/_helpers.tpl
    - helm/order-service/templates/deployment.yaml
    - helm/order-service/templates/service.yaml
    - helm/order-service/templates/configmap.yaml
    - helm/order-service/templates/secret.yaml
    - helm/order-service/templates/hpa.yaml
    - helm/order-service/templates/NOTES.txt
    - helm/payment-service/Chart.yaml
    - helm/payment-service/values.yaml
    - helm/payment-service/templates/_helpers.tpl
    - helm/payment-service/templates/deployment.yaml
    - helm/payment-service/templates/service.yaml
    - helm/payment-service/templates/configmap.yaml
    - helm/payment-service/templates/secret.yaml
    - helm/payment-service/templates/hpa.yaml
    - helm/payment-service/templates/NOTES.txt
  modified: []

key-decisions:
  - "Bitnami-style DB_HOST naming (<release>-postgresql) for Helm sub-chart compatibility"
  - "envFrom with configMapRef + secretRef pattern for clean env injection"
  - "Conditional replicas only when autoscaling disabled to avoid HPA conflicts"
  - "imagePullSecrets: gitlab-registry-secret for private registry access"

patterns-established:
  - "Helm chart structure: Chart.yaml, values.yaml, _helpers.tpl, templates/{deployment,service,configmap,secret,hpa,NOTES.txt}"
  - "Standard Kubernetes labels: app.kubernetes.io/name, instance, managed-by, helm.sh/chart"
  - "HPA with autoscaling/v2 API and CPU utilization target"
  - "Liveness probe (initialDelay 30s) and readiness probe (initialDelay 5s) on /health"

requirements-completed: [K8S-01, K8S-02, K8S-03, K8S-05, K8S-06, HELM-01, HELM-02]

# Metrics
duration: 3min
completed: 2026-03-08
---

# Phase 2 Plan 1: Helm Charts for DB-backed Services Summary

**3 Helm charts (product, order, payment) with parameterized Deployment, Service, ConfigMap, Secret, and HPA using Bitnami DB naming and autoscaling/v2**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-07T22:33:36Z
- **Completed:** 2026-03-07T22:36:22Z
- **Tasks:** 3
- **Files created:** 27

## Accomplishments
- Created product-service Helm chart as the reference pattern with all 6 template files
- Stamped order-service chart with PRODUCT_SERVICE_URL env var for inter-service communication
- Stamped payment-service chart with service-specific port (3003) and DB config
- All 3 charts verified via `helm template` with zero errors
- HPA uses autoscaling/v2 with CPU target 70%, liveness/readiness probes on /health

## Task Commits

Each task was committed atomically:

1. **Task 1: Create product-service Helm chart as reference pattern** - `9c2e5e6` (feat)
2. **Task 2a: Stamp out order-service Helm chart** - `08e5871` (feat)
3. **Task 2b: Stamp out payment-service Helm chart** - `504780a` (feat)

## Files Created/Modified
- `helm/product-service/Chart.yaml` - Chart metadata (name, version, appVersion)
- `helm/product-service/values.yaml` - Parameterized values: image, resources, probes, env, secrets
- `helm/product-service/templates/_helpers.tpl` - Template functions: fullname, labels, selectorLabels
- `helm/product-service/templates/deployment.yaml` - Deployment with probes, resources, envFrom
- `helm/product-service/templates/service.yaml` - ClusterIP Service on port 3001
- `helm/product-service/templates/configmap.yaml` - ConfigMap from env values map
- `helm/product-service/templates/secret.yaml` - Secret with b64enc encoded values
- `helm/product-service/templates/hpa.yaml` - HPA with autoscaling/v2, CPU at 70%
- `helm/product-service/templates/NOTES.txt` - Post-install notes with port-forward command
- `helm/order-service/*` - Same structure, port 3002, order-db-postgresql, +PRODUCT_SERVICE_URL
- `helm/payment-service/*` - Same structure, port 3003, payment-db-postgresql

## Decisions Made
- Bitnami-style DB_HOST naming (`<release>-postgresql`) for compatibility with Bitnami PostgreSQL sub-charts
- envFrom with configMapRef + secretRef for clean environment variable injection (no inline env blocks)
- Conditional replicas (`if not .Values.autoscaling.enabled`) to avoid HPA conflicts
- imagePullSecrets configured for `gitlab-registry-secret` (private GitLab registry)

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

Helm CLI was not installed on the machine. Downloaded and installed helm v3.14.0 for Windows to enable `helm template` verification. This is an environment setup issue, not a plan deviation.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- 3 of 5 services have complete Helm charts ready for K8s deployment
- Plan 02-02 can build api-gateway and notification-service charts using the same pattern
- Ingress configuration (K8S-04) deferred to Plan 02-02 as designed
- Charts are ready for `helm install` once cluster and image registry are configured

## Self-Check: PASSED

- All 27 chart files exist across 3 services
- All 3 task commits verified (9c2e5e6, 08e5871, 504780a)
- `helm template` renders valid YAML for all 3 charts

---
*Phase: 02-kubernetes-and-delivery-pipeline*
*Completed: 2026-03-08*

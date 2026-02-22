---
phase: 03-observability-automation-and-validation
plan: 01
subsystem: monitoring
tags: [prometheus, grafana, alertmanager, servicemonitor, kube-prometheus-stack, dashboards-as-code]

# Dependency graph
requires:
  - phase: 02-kubernetes-delivery-pipeline
    provides: "Helm charts for all 5 services with _helpers.tpl templates and service definitions"
provides:
  - "kube-prometheus-stack custom values.yaml for Prometheus+Grafana+Alertmanager deployment"
  - "ServiceMonitor CRDs in all 5 service Helm charts for Prometheus scraping"
  - "6 Grafana dashboards (overview + 5 per-service) as ConfigMap-provisioned JSON"
  - "PrometheusRule CRD with ServiceDown, HighErrorRate, HighLatencyP95 alerts"
affects: [ansible-provisioning, k6-load-testing]

# Tech tracking
tech-stack:
  added: [kube-prometheus-stack, ServiceMonitor CRD, PrometheusRule CRD, Grafana sidecar provisioning]
  patterns: [ConfigMap-based dashboard provisioning, ServiceMonitor per Helm chart, cross-namespace Prometheus discovery]

key-files:
  created:
    - monitoring/kube-prometheus-stack/values.yaml
    - monitoring/alerting/prometheusrules.yaml
    - monitoring/dashboards/overview.json
    - monitoring/dashboards/product-service.json
    - monitoring/dashboards/order-service.json
    - monitoring/dashboards/payment-service.json
    - monitoring/dashboards/notification-service.json
    - monitoring/dashboards/api-gateway.json
    - monitoring/dashboards/configmaps/dashboard-overview.yaml
    - monitoring/dashboards/configmaps/dashboard-product-service.yaml
    - monitoring/dashboards/configmaps/dashboard-order-service.yaml
    - monitoring/dashboards/configmaps/dashboard-payment-service.yaml
    - monitoring/dashboards/configmaps/dashboard-notification-service.yaml
    - monitoring/dashboards/configmaps/dashboard-api-gateway.yaml
    - helm/product-service/templates/servicemonitor.yaml
    - helm/order-service/templates/servicemonitor.yaml
    - helm/payment-service/templates/servicemonitor.yaml
    - helm/notification-service/templates/servicemonitor.yaml
    - helm/api-gateway/templates/servicemonitor.yaml
  modified:
    - helm/product-service/values.yaml
    - helm/order-service/values.yaml
    - helm/payment-service/values.yaml
    - helm/notification-service/values.yaml
    - helm/api-gateway/values.yaml

key-decisions:
  - "serviceMonitorSelectorNilUsesHelmValues: false for cross-namespace ServiceMonitor discovery"
  - "Dashboard JSON embedded inline in ConfigMaps via block scalar for sidecar provisioning"
  - "PrometheusRule as raw CRD manifest (not Helm template) in monitoring namespace"

patterns-established:
  - "ServiceMonitor CRD template pattern: conditional on serviceMonitor.enabled, uses service-specific _helpers.tpl functions"
  - "Dashboard ConfigMap pattern: grafana_dashboard label + grafana_folder annotation for folder organization"
  - "Alert rule pattern: PrometheusRule CRD with namespace-scoped PromQL expressions"

requirements-completed: [MON-01, MON-02, MON-03]

# Metrics
duration: 3min
completed: 2026-03-08
---

# Phase 3 Plan 1: Monitoring Stack Configuration Summary

**kube-prometheus-stack values with cross-namespace ServiceMonitor discovery, 6 Grafana dashboards as ConfigMap-provisioned JSON, and PrometheusRule CRD with 3 alert definitions**

## Performance

- **Duration:** 3 min
- **Started:** 2026-03-07T23:40:55Z
- **Completed:** 2026-03-07T23:44:22Z
- **Tasks:** 2
- **Files modified:** 24

## Accomplishments
- kube-prometheus-stack custom values.yaml ready for deployment with cross-namespace discovery, remote write receiver for k6, and resource limits
- ServiceMonitor CRD templates added to all 5 service Helm charts, controlled by `serviceMonitor.enabled` flag, verified with `helm template`
- 6 Grafana dashboards (1 overview + 5 per-service) with PromQL queries targeting custom business metrics and process metrics
- PrometheusRule CRD with ServiceDown (critical), HighErrorRate (warning), and HighLatencyP95 (warning) alerts
- All 6 dashboards provisioned as ConfigMaps with `grafana_dashboard: "1"` label and `grafana_folder: "K8s Ecommerce"` annotation

## Task Commits

Each task was committed atomically:

1. **Task 1: Create kube-prometheus-stack values, ServiceMonitor templates, and PrometheusRule** - `e6e6e79` (feat)
2. **Task 2: Create 6 Grafana dashboard JSON files and their ConfigMap manifests** - `2de1dff` (feat)

## Files Created/Modified
- `monitoring/kube-prometheus-stack/values.yaml` - Custom Helm values with cross-namespace discovery, remote write, resource limits
- `monitoring/alerting/prometheusrules.yaml` - PrometheusRule CRD with 3 alert rules (ServiceDown, HighErrorRate, HighLatencyP95)
- `monitoring/dashboards/overview.json` - Unified overview dashboard with health, request rates, business metrics
- `monitoring/dashboards/product-service.json` - Product service dashboard with product_stock_gauge
- `monitoring/dashboards/order-service.json` - Order service dashboard with orders_created_total
- `monitoring/dashboards/payment-service.json` - Payment service dashboard with payment_success/failure_total
- `monitoring/dashboards/notification-service.json` - Notification service dashboard with notifications_created_total
- `monitoring/dashboards/api-gateway.json` - API Gateway dashboard with gateway_requests_total
- `monitoring/dashboards/configmaps/dashboard-*.yaml` - 6 ConfigMap manifests embedding dashboard JSON for Grafana sidecar
- `helm/*/templates/servicemonitor.yaml` - ServiceMonitor CRD templates for all 5 services
- `helm/*/values.yaml` - Added serviceMonitor.enabled: true to all 5 services

## Decisions Made
- Used `serviceMonitorSelectorNilUsesHelmValues: false` (and namespace equivalent) to enable cross-namespace ServiceMonitor discovery instead of requiring helm release labels
- Dashboard JSON embedded inline in ConfigMaps using YAML block scalar (`|-`) for sidecar auto-provisioning
- PrometheusRule deployed as raw CRD manifest (not a Helm template) since it belongs to the monitoring stack, not individual services
- Event loop lag panel included in per-service dashboards (nodejs_eventloop_lag_seconds) since all services run on Node.js

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Monitoring configuration files are complete and ready for deployment via `helm install` or Ansible provisioning
- Ansible monitoring-stack role (Plan 03-03) can reference these values and ConfigMap files directly
- k6 load testing (Plan 03-04) can push metrics to Prometheus via the enabled remote write receiver

## Self-Check: PASSED

All 19 created files verified on disk. Both task commits (e6e6e79, 2de1dff) verified in git log.

---
*Phase: 03-observability-automation-and-validation*
*Completed: 2026-03-08*

---
phase: 03-observability-automation-and-validation
plan: 02
subsystem: logging
tags: [elasticsearch, kibana, filebeat, elk, helm, logging, ndjson]

# Dependency graph
requires:
  - phase: 01-service-foundation
    provides: "Winston structured JSON logging with requestId correlation in all 5 services"
provides:
  - "Elasticsearch single-node Helm values for log storage"
  - "Kibana Helm values for log visualization"
  - "Filebeat DaemonSet Helm values with kubernetes autodiscover and per-service index routing"
  - "Kibana saved objects (5 index patterns + 2 saved searches) as NDJSON"
affects: [03-04-PLAN (Ansible logging-stack role uses these values)]

# Tech tracking
tech-stack:
  added: [elasticsearch 8.5.1, kibana 8.5.1, filebeat 8.5.1]
  patterns: [elastic-helm-charts-values, filebeat-autodiscover-json-decode, kibana-saved-objects-ndjson, per-service-index-routing]

key-files:
  created:
    - logging/elasticsearch/values.yaml
    - logging/kibana/values.yaml
    - logging/filebeat/values.yaml
    - logging/kibana-objects/saved-objects.ndjson
  modified: []

key-decisions:
  - "Single-node Elasticsearch with 512m JVM heap and xpack security disabled for k3s resource efficiency"
  - "Filebeat setup.template and ILM disabled to allow per-service custom index naming"

patterns-established:
  - "Per-service index routing: Filebeat routes logs to logs-<service>-YYYY.MM.dd indices based on kubernetes.labels.app_kubernetes_io/name"
  - "Kibana saved objects as NDJSON: reproducible import of index patterns and saved searches"

requirements-completed: [LOG-01, LOG-02, LOG-03]

# Metrics
duration: 2min
completed: 2026-03-08
---

# Phase 3 Plan 2: ELK Logging Stack Summary

**Complete ELK stack configuration with single-node Elasticsearch, Filebeat autodiscover with per-service index routing, and Kibana saved objects for demo-ready log exploration**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-07T23:40:51Z
- **Completed:** 2026-03-07T23:42:23Z
- **Tasks:** 2
- **Files created:** 4

## Accomplishments
- Elasticsearch configured for single-node operation with conservative 512m JVM heap and xpack security disabled for k3s
- Filebeat DaemonSet configured with kubernetes autodiscover, decode_json_fields for winston JSON logs, and 5 per-service index routing rules plus fallback
- Kibana configured with pre-loaded index patterns (5) and saved searches (2) for immediate log exploration after deployment
- All files follow elastic/helm-charts v8.5.1 values schema

## Task Commits

Each task was committed atomically:

1. **Task 1: Create Elasticsearch and Kibana Helm values** - `567c9c7` (feat)
2. **Task 2: Create Filebeat Helm values and Kibana saved objects** - `b266fa0` (feat)

## Files Created/Modified
- `logging/elasticsearch/values.yaml` - Single-node ES Helm values (replicas: 1, discovery.type: single-node, 512m JVM heap, xpack security disabled)
- `logging/kibana/values.yaml` - Kibana Helm values pointing to elasticsearch-master:9200 with ClusterIP service on port 5601
- `logging/filebeat/values.yaml` - Filebeat DaemonSet with kubernetes autodiscover, decode_json_fields, and per-service index routing to elasticsearch-master:9200
- `logging/kibana-objects/saved-objects.ndjson` - 5 index patterns (one per service) + 2 saved searches (Errors by Service, Search by RequestId)

## Decisions Made
- Disabled Filebeat default index template and ILM (`setup.template.enabled: false`, `setup.ilm.enabled: false`) to prevent conflicts with per-service custom index naming
- Used single-node Elasticsearch with 512m JVM heap (-Xms512m -Xmx512m) as conservative setting for k3s local deployment

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- ELK configuration files ready for `helm install` or Ansible provisioning (Plan 04 logging-stack role)
- Filebeat output correctly targets elasticsearch-master:9200 (default service name from elastic/elasticsearch chart)
- Kibana saved objects ready for import via `POST /api/saved_objects/_import` after Kibana is running

## Self-Check: PASSED

All 4 created files verified on disk. Both task commits (567c9c7, b266fa0) verified in git log.

---
*Phase: 03-observability-automation-and-validation*
*Completed: 2026-03-08*

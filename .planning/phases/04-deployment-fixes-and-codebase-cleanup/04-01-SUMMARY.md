---
phase: 04-deployment-fixes-and-codebase-cleanup
plan: 01
subsystem: infra
tags: [helm, ansible, elasticsearch, kube-prometheus-stack, deployment-fix]

# Dependency graph
requires:
  - phase: 03-observability-automation-validation
    provides: monitoring-stack and logging-stack Ansible roles, Elasticsearch values, Helm charts
provides:
  - Valid kube-prometheus-stack chart version (69.8.0) in Ansible defaults
  - Elasticsearch esConfig with xpack.security.enabled disabled correctly
  - Clean product-service Helm values with no unused env vars
affects: [deployment, monitoring, logging, helm-charts]

# Tech tracking
tech-stack:
  added: []
  patterns: [esConfig YAML block for Elasticsearch settings instead of extraEnvs]

key-files:
  created: []
  modified:
    - ansible/roles/monitoring-stack/defaults/main.yml
    - logging/elasticsearch/values.yaml
    - helm/product-service/values.yaml

key-decisions:
  - "kube-prometheus-stack chart version 69.8.0 chosen as known stable release (82.6.1 does not exist)"
  - "Elasticsearch xpack.security.enabled moved to esConfig YAML block (dots in extraEnvs env var names cause startup failures)"

patterns-established:
  - "esConfig block for Elasticsearch configuration: use esConfig.elasticsearch.yml YAML block scalar, never extraEnvs with dotted names"

requirements-completed: [MON-01, LOG-01, HELM-02]

# Metrics
duration: 2min
completed: 2026-03-08
---

# Phase 4 Plan 1: Deployment Fixes Summary

**Fixed three deployment-blocking config issues: kube-prometheus-stack chart version 82.6.1 to 69.8.0, Elasticsearch xpack.security via esConfig instead of broken extraEnvs, and removed unused KAFKA_BROKER from product-service**

## Performance

- **Duration:** 2 min
- **Started:** 2026-03-08T16:01:48Z
- **Completed:** 2026-03-08T16:03:23Z
- **Tasks:** 2
- **Files modified:** 3

## Accomplishments
- Changed kube-prometheus-stack chart version from nonexistent 82.6.1 to known stable 69.8.0
- Moved xpack.security.enabled from broken extraEnvs format (dots in env var name) into esConfig YAML block where Elasticsearch correctly reads it
- Removed unused KAFKA_BROKER env var from product-service Helm values (product-service is pure HTTP CRUD, no Kafka)

## Task Commits

Each task was committed atomically:

1. **Task 1: Fix kube-prometheus-stack chart version and Elasticsearch security config** - `6120104` (fix)
2. **Task 2: Remove unused KAFKA_BROKER env var from product-service Helm values** - `fe3fc07` (fix)

## Files Created/Modified
- `ansible/roles/monitoring-stack/defaults/main.yml` - Changed chart version from 82.6.1 to 69.8.0
- `logging/elasticsearch/values.yaml` - Moved xpack.security.enabled into esConfig block, removed broken extraEnvs section
- `helm/product-service/values.yaml` - Removed KAFKA_BROKER env var, env section now has 5 entries

## Decisions Made
- Used chart version 69.8.0 (known stable release from prometheus-community repo) instead of 82.6.1 (nonexistent)
- Elasticsearch security config uses esConfig YAML block scalar format, which is the correct approach for the elastic/elasticsearch Helm chart

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered
None

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- All three deployment-blocking config issues are resolved
- Ready for plan 04-02 (remove superseded k8s/ raw manifest directory)

## Self-Check: PASSED

All files exist, all commits verified.

---
*Phase: 04-deployment-fixes-and-codebase-cleanup*
*Completed: 2026-03-08*

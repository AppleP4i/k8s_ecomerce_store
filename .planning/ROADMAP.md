# Roadmap: K8s E-Commerce Platform

## Overview

Build a complete, demo-ready microservice e-commerce platform with end-to-end DevOps pipeline. Phase 1 delivers five working NestJS services running locally via Docker Compose with Kafka event flow, PostgreSQL, and full operational endpoints. Phase 2 deploys those services to Kubernetes and wraps them in Helm charts with a GitOps delivery pipeline. Phase 3 adds the observability stack, infrastructure automation, and load testing that validate the full system and close the portfolio story.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [x] **Phase 1: Service Foundation** - Five NestJS services running end-to-end via Docker Compose with Kafka, PostgreSQL, and full operational endpoints
- [x] **Phase 2: Kubernetes and Delivery Pipeline** - All services deployed on minikube/k3s with Helm charts, GitLab CI, and ArgoCD GitOps
- [x] **Phase 3: Observability, Automation, and Validation** - Prometheus/Grafana monitoring, ELK logging, Ansible provisioning, and k6 load testing
- [x] **Phase 4: Deployment Fixes and Codebase Cleanup** - Fix config issues blocking actual deployment, clean up superseded raw K8s manifests
- [ ] **Phase 5: Retroactive Verification and Config Cleanup** - Generate Phase 1 VERIFICATION.md, fix docker-compose config, update stale documentation

## Phase Details

### Phase 1: Service Foundation
**Goal**: Five NestJS services are running locally and can be demonstrated end-to-end via Docker Compose — product CRUD works, an order triggers mock payment via Kafka, and notifications are logged
**Depends on**: Nothing (first phase)
**Requirements**: PROD-01, PROD-02, PROD-03, PROD-04, PROD-05, PROD-06, PROD-07, ORDR-01, ORDR-02, ORDR-03, ORDR-04, ORDR-05, ORDR-06, ORDR-07, PYMT-01, PYMT-02, PYMT-03, PYMT-04, PYMT-05, NOTF-01, NOTF-02, NOTF-03, NOTF-04, GATE-01, GATE-02, GATE-03, GATE-04, GATE-05, XCUT-01, XCUT-02, XCUT-03, XCUT-04, XCUT-05, XCUT-06, XCUT-07, XCUT-08, XCUT-09, DOCK-01, DOCK-02, DOCK-03, DOCK-04
**Success Criteria** (what must be TRUE):
  1. `docker compose up` brings up all 5 services, 4 PostgreSQL instances, and Kafka with no errors; all containers pass health checks
  2. A POST to /products creates a product; a POST to /orders creates an order, triggers payment processing, and the order status updates to PAID — all verifiable via the API Gateway on port 3000
  3. Every service responds at /health (with DB status), /metrics (Prometheus-format counters visible), and /api (Swagger UI loads)
  4. Notification records appear in notification_db and are listable via GET /notifications after an order+payment cycle completes
  5. `tsc --noEmit` passes across all five services with zero TypeScript errors
**Plans**: 6 plans

Plans:
- [x] 01-01-PLAN.md — Product Service (CRUD, cross-cutting patterns, Dockerfile)
- [x] 01-02-PLAN.md — Order Service (hybrid HTTP+Kafka, product validation, event emission)
- [x] 01-03-PLAN.md — Payment Service (Kafka consumer/producer, mock processing)
- [x] 01-04-PLAN.md — Notification Service (multi-event consumer, persistence)
- [x] 01-05-PLAN.md — API Gateway (proxy routing, Swagger aggregation)
- [x] 01-06-PLAN.md — Docker Compose integration, seed data, end-to-end verification

### Phase 2: Kubernetes and Delivery Pipeline
**Goal**: All services are deployed and reachable on a local k3s cluster via NGINX Ingress, HPA is configured and shows numeric CPU targets, and a git push triggers CI that builds+tags images and ArgoCD syncs the cluster automatically
**Depends on**: Phase 1
**Requirements**: K8S-01, K8S-02, K8S-03, K8S-04, K8S-05, K8S-06, HELM-01, HELM-02, HELM-03, CICD-01, CICD-02, CICD-03, CICD-04, CICD-05
**Success Criteria** (what must be TRUE):
  1. All 5 services are Running in the cluster; `curl` through the Nginx Ingress to /products, /orders, /payments, /notifications returns valid JSON responses
  2. `kubectl describe hpa` for any service shows a numeric CPU utilization value, not `<unknown>`
  3. A GitLab CI pipeline run completes all stages (lint, test, build, push) and produces a Docker image tagged with the commit SHA
  4. An ArgoCD Application for each service is Synced and Healthy in the ArgoCD UI after a Helm chart change is pushed to Git
**Plans**: 4 plans

Plans:
- [x] 02-01-PLAN.md — Helm charts for product-service, order-service, payment-service (Deployment, Service, ConfigMap, Secret, HPA)
- [x] 02-02-PLAN.md — Helm charts for notification-service and api-gateway (including NGINX Ingress)
- [x] 02-03-PLAN.md — GitLab CI monorepo pipeline (4 stages: lint, test, build, push)
- [x] 02-04-PLAN.md — ArgoCD Application CRDs and infrastructure setup documentation

### Phase 3: Observability, Automation, and Validation
**Goal**: All services are visible in Prometheus and Grafana with meaningful dashboards, structured logs from every pod are queryable in Kibana, Ansible can provision a fresh cluster from zero, and k6 load tests demonstrate the system holds up under concurrent traffic
**Depends on**: Phase 2
**Requirements**: MON-01, MON-02, MON-03, LOG-01, LOG-02, LOG-03, ANSI-01, ANSI-02, ANSI-03, K6-01, K6-02, K6-03
**Success Criteria** (what must be TRUE):
  1. All 5 service /metrics endpoints appear as UP targets in Prometheus; Grafana dashboards display orders_created_total and payment_success_total business metrics updating in real time
  2. A structured JSON log entry from any service pod is findable in Kibana by service name and correlation ID (requestId)
  3. Running `ansible-playbook` on a clean machine results in a fully provisioned minikube/k3s cluster with required namespaces and addons — idempotent on re-run
  4. A k6 run against the order creation -> payment -> notification flow completes without connection errors; HPA for at least one service triggers additional replicas under sustained load
**Plans**: 4 plans

Plans:
- [x] 03-01-PLAN.md — Prometheus/Grafana monitoring stack (kube-prometheus-stack values, ServiceMonitors, dashboards, alerts)
- [x] 03-02-PLAN.md — ELK logging stack (Elasticsearch, Kibana, Filebeat values, saved objects)
- [x] 03-03-PLAN.md — k6 load test scripts (product CRUD, order flow, ramp-up/spike/stress scenarios)
- [x] 03-04-PLAN.md — Ansible provisioning playbooks (k3s, namespaces, ingress, monitoring, logging roles)

### Phase 4: Deployment Fixes and Codebase Cleanup
**Goal**: Fix configuration issues that would prevent actual cluster deployment and clean up superseded raw Kubernetes manifests — kube-prometheus-stack chart version is valid, Elasticsearch starts with security disabled, Helm values have no unused env vars, and k8s/ directory is either removed or documented as reference-only
**Depends on**: Phase 3
**Requirements**: MON-01, LOG-01, HELM-02, K8S-01, K8S-02, K8S-03, K8S-04, GATE-01
**Gap Closure**: Closes gaps from v1.0 milestone audit
**Success Criteria** (what must be TRUE):
  1. `helm search repo prometheus-community/kube-prometheus-stack --version <configured-version>` returns a valid result (chart version exists)
  2. Elasticsearch values.yaml uses `esConfig` format for xpack.security.enabled (not extraEnvs with dots)
  3. `helm/product-service/values.yaml` contains no KAFKA_BROKER env var
  4. k8s/ directory is either removed or contains a README noting it is superseded by Helm charts
  5. k8s/ingress.yaml no longer has `rewrite-target: /` annotation (or is removed with the directory)
**Plans**: 2 plans

Plans:
- [x] 04-01-PLAN.md — Fix monitoring chart version, Elasticsearch security config, and unused Helm env var
- [x] 04-02-PLAN.md — Remove superseded k8s/ raw manifest directory

### Phase 5: Retroactive Verification and Config Cleanup
**Goal**: Close audit gaps — generate Phase 1 VERIFICATION.md to formally verify 40 requirements, remove extraneous KAFKA_BROKER config from docker-compose product-service, and fix stale documentation entries
**Depends on**: Phase 4
**Requirements**: PROD-01, PROD-02, PROD-03, PROD-04, PROD-05, PROD-06, PROD-07, ORDR-01, ORDR-02, ORDR-03, ORDR-04, ORDR-05, ORDR-06, ORDR-07, PYMT-01, PYMT-02, PYMT-03, PYMT-04, PYMT-05, NOTF-01, NOTF-02, NOTF-03, NOTF-04, GATE-01, GATE-02, GATE-03, GATE-04, GATE-05, XCUT-01, XCUT-02, XCUT-03, XCUT-04, XCUT-05, XCUT-06, XCUT-07, XCUT-08, XCUT-09, DOCK-01, DOCK-02, DOCK-03, DOCK-04
**Gap Closure**: Closes verification gap from v1.0 milestone audit
**Success Criteria** (what must be TRUE):
  1. Phase 1 VERIFICATION.md exists and reports all 40 requirements as verified against actual codebase
  2. docker-compose.yml product-service has no KAFKA_BROKER env var and no kafka/kafka-init in depends_on
  3. REQUIREMENTS.md traceability rows for Phase 5 show Complete instead of Pending
**Plans**: 2 plans

Plans:
- [ ] 05-01-PLAN.md — Phase 1 VERIFICATION.md generation (40 requirements verified against codebase)
- [ ] 05-02-PLAN.md — Docker-compose config cleanup and REQUIREMENTS.md traceability update

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4 -> 5

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Service Foundation | 6/6 | Complete | 2026-03-06 |
| 2. Kubernetes and Delivery Pipeline | 4/4 | Complete | 2026-03-08 |
| 3. Observability, Automation, and Validation | 4/4 | Complete | 2026-03-08 |
| 4. Deployment Fixes and Codebase Cleanup | 2/2 | Complete | 2026-03-08 |
| 5. Retroactive Verification and Config Cleanup | 0/2 | Pending | — |

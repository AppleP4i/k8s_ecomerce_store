# Project Research Summary

**Project:** k8s-ecommerce — NestJS Microservice E-Commerce Platform on Kubernetes
**Domain:** Microservice backend + Kubernetes DevOps (learning/portfolio)
**Researched:** 2026-03-05
**Confidence:** HIGH

## Executive Summary

This project is a portfolio-grade demonstration of production microservice architecture built with NestJS, Kafka, PostgreSQL, and Kubernetes. The application layer is intentionally simple — five NestJS services implementing a product catalog, order lifecycle, mock payment processing, and event-driven notifications — because the real demonstration goal is the DevOps toolchain: containerization, Kubernetes orchestration, GitOps delivery, observability, and infrastructure automation. Research confirms this is a well-documented domain with established patterns; the stack choices (NestJS 11, Kafka KRaft, TypeORM 0.3, kube-prometheus-stack, ELK) are all current industry standard as of 2026 and have HIGH-confidence documentation coverage.

The recommended approach is to build in strict dependency order: services first (with /health and /metrics from day one), then Kubernetes manifests and Helm charts, then CI/CD and GitOps, then the observability stack, then Ansible automation, and finally load testing as end-to-end validation. This order is non-negotiable — Prometheus cannot scrape endpoints that do not exist, ArgoCD cannot sync Helm charts that are not written, and CI/CD cannot tag images that have not been built. Skipping steps or building phases out of order creates blockers that require significant rework.

The highest-risk areas are infrastructure correctness rather than application logic. The top risks — TypeORM `synchronize: true` corrupting schemas in multi-pod environments, Kafka consumer group ID collisions splitting events across wrong services, missing graceful shutdown causing message loss during rolling updates, and hardcoded credentials leaking through Git — are all silent failures that work locally but break in Kubernetes. Every risk has a concrete prevention strategy that must be applied in the phase where it is introduced, not retrofitted later.

---

## Key Findings

### Recommended Stack

The core application stack is NestJS 11 (Node.js 20 LTS) with TypeScript 5 in strict mode. All five services share the same framework foundations: `@nestjs/microservices` for Kafka transport via KafkaJS 2.x, TypeORM 0.3 with the `pg` driver for per-service PostgreSQL databases, `@nestjs/swagger` for auto-generated OpenAPI docs, `@nestjs/terminus` for health checks, and `@willsoto/nestjs-prometheus` + `prom-client` for Prometheus metrics. Structured logging uses `winston` + `nest-winston` to produce JSON output compatible with ELK ingestion.

The infrastructure stack is equally opinionated. Kafka runs in KRaft mode (no ZooKeeper — ZooKeeper is fully removed in Kafka 4.0). Local Kubernetes runs on minikube or k3s (k3s via `k3s-io/k3s-ansible` is the more production-representative choice). Helm 3 packages each service independently. ArgoCD 2.12+ provides GitOps delivery via the App-of-Apps pattern. The monitoring stack is deployed as a single `kube-prometheus-stack` Helm chart (chart version 82.9.0, includes Prometheus, Grafana, and Alertmanager). ELK uses Elasticsearch 8.x + Logstash + Kibana 8.x + Filebeat DaemonSet. GitLab CI/CD handles build-test-push with commit-SHA image tagging.

**Core technologies:**
- NestJS 11 (`@nestjs/core` 11.1.15): Framework for all five services — IoC container, guards, interceptors, pipes
- TypeORM 0.3.28 + `pg` 8.20.0: Database ORM; pin exact version (TypeORM does not follow semver)
- `@nestjs/microservices` 11.1.15 + KafkaJS 2.2.4: Kafka transport layer; use `@EventPattern` for async fan-out
- Apache Kafka 3.7+ KRaft mode: Message broker; no ZooKeeper required or desired
- `kube-prometheus-stack` Helm chart 82.9.0: Full monitoring stack in one chart
- Elasticsearch/Logstash/Kibana/Filebeat 8.x: ELK stack; always match major versions
- ArgoCD 2.12+: GitOps delivery via App-of-Apps pattern
- Helm 3.16+: One chart per service; `values-dev.yaml` / `values-prod.yaml` for environment overrides
- k6 1.0+: Load testing with Grafana remote-write integration

### Expected Features

This project has two parallel feature dimensions — application features and DevOps/infrastructure features — and both are P1 requirements for the portfolio.

**Must have — Application (table stakes):**
- Product CRUD with stock tracking (foundation; all other services depend on it)
- Order creation with line items and status lifecycle (PENDING → PAID → CANCELLED)
- Payment mock with configurable success/failure ratio and event emission
- Notification service consuming Kafka events and logging structured records
- API Gateway routing HTTP requests to downstream services (no business logic in gateway)
- `/health` (readiness + liveness separated) and `/metrics` on every service
- Swagger/OpenAPI at `/api` on every HTTP service
- Per-service PostgreSQL with TypeORM migrations and seed data

**Must have — DevOps (table stakes):**
- Multi-stage Dockerfiles producing images under 200MB per service
- Docker Compose bringing up entire stack with one command
- Kubernetes Deployment, Service, ConfigMap, Ingress, HPA per service
- Helm charts with `values.yaml` parameterization and environment overrides
- kube-prometheus-stack with ServiceMonitor scraping all `/metrics` endpoints
- ELK stack with Filebeat DaemonSet and structured JSON log ingestion
- GitLab CI pipeline: lint → test → build → push (commit-SHA image tags)
- ArgoCD App-of-Apps syncing Helm charts to cluster
- Ansible playbooks for cluster provisioning (minikube or k3s)
- k6 load test scripts covering product, order, and payment flows

**Should have (differentiators that elevate the portfolio):**
- Structured JSON logging with correlation IDs across all services
- Custom Prometheus business metrics (orders_created_total, payment_success_total)
- Kafka idempotent consumer pattern (deduplicate using event IDs)
- Seed data for immediate demo-readiness
- TypeScript strict mode + `tsc --noEmit` as a CI gate
- Per-service resource requests and limits in all Deployment manifests

**Defer to v1.x (after initial demo is complete):**
- Kafka Dead-Letter Queue (DLQ) pattern
- Distributed tracing with Jaeger and correlation IDs
- Argo Rollouts for canary/blue-green deployments

**Defer to v2+ (out of scope for this project's learning goals):**
- JWT authentication (defensible omission — auth complexity obscures microservice patterns)
- Service mesh (Istio/Linkerd) — documented as "next evolution"
- Real payment gateway (Stripe/PayPal) — external dependency breaks offline demo
- Frontend/UI — Swagger UI is sufficient for demo interaction
- Cloud deployment (EKS/GKE) — local K8s is reproducible; cloud adds cost and credentials

### Architecture Approach

The architecture is a five-service microservice system with strict boundaries enforced at three levels: HTTP (synchronous), Kafka (asynchronous), and database (per-service isolation). The API Gateway is a pure HTTP proxy with no business logic and no Kafka connection. Product and notification services are leaf nodes (no upstream dependencies). Order service produces Kafka events; payment and notification services consume them. Order service also consumes `payment.completed` events to update order status. No service queries another service's database; cross-service state propagates exclusively through Kafka events or HTTP API calls. The observability stack (Prometheus/Grafana + ELK) is deployed in a dedicated namespace and does not interact with the application layer beyond scraping endpoints and reading pod logs.

**Major components and responsibilities:**
1. **api-gateway** (:3000): Single external entry point; HTTP proxy to product/order/payment services via `@nestjs/axios`; no DB, no Kafka
2. **product-service** (:3001): Product CRUD + stock tracking; pure HTTP REST; TypeORM + PostgreSQL (`product_db`)
3. **order-service** (:3002): Order lifecycle state machine; Kafka producer (`order.created`) and consumer (`payment.completed`); TypeORM + PostgreSQL (`order_db`)
4. **payment-service** (:3003): Mock payment processing; Kafka consumer (`order.created`) and producer (`payment.completed`); TypeORM + PostgreSQL (`payment_db`)
5. **notification-service** (:3004): Kafka consumer only (`order.created`, `payment.completed`); logs structured notification records; TypeORM + PostgreSQL (`notification_db`)
6. **Apache Kafka (KRaft)**: Async event bus; topics: `order.created`, `payment.completed`; each consuming service uses a unique consumer group ID
7. **PostgreSQL x4**: One instance per business service; accessed only by its owning service
8. **Prometheus + Grafana**: Pull-based metrics via ServiceMonitor CRDs; dashboards for Node.js app metrics and K8s cluster state
9. **ELK + Filebeat**: Filebeat DaemonSet reads pod stdout → Logstash enriches → Elasticsearch indexes → Kibana queries
10. **Helm + ArgoCD**: App-of-Apps GitOps; every service has an independent Helm release managed by an ArgoCD child Application

**Key patterns to follow:**
- API Gateway uses HTTP proxy pattern (not Kafka) — keeps services independently testable with curl
- Kafka fan-out via per-service consumer groups — unique `groupId` per consuming service is mandatory
- Database-per-service with TypeORM migrations — no `synchronize: true` in any containerized environment
- ArgoCD App-of-Apps — single root Application points to child Application manifests per service
- Exec-form Docker CMD (`CMD ["node", "dist/main.js"]`) — ensures SIGTERM reaches Node, not a shell

### Critical Pitfalls

1. **TypeORM `synchronize: true` in multi-pod environments** — Set `synchronize: false` from day one in all DataSource configs; use explicit TypeORM migrations run as a K8s init container before pods start. Silent schema corruption occurs when multiple pods start simultaneously and race to alter the same table.

2. **Kafka consumer group ID collision** — Every consuming service must have a unique, descriptive `groupId` (e.g., `payment-service-consumer`, `notification-service-consumer`). Sharing a `groupId` across services means Kafka routes each message to only one service in the group, silently dropping ~50% of events for the other service.

3. **Missing graceful shutdown** — Call `app.enableShutdownHooks()` in every service's `main.ts` and use exec-form `CMD` in Dockerfiles. Without this, SIGTERM from Kubernetes rolling updates is swallowed by the shell wrapper and the Node process exits abruptly, dropping in-flight Kafka messages and leaving open DB transactions.

4. **Helm values files containing plaintext secrets** — Never put real credentials in `values.yaml` or any Git-tracked file. Use Kubernetes Secrets created via `kubectl create secret generic` scripts (documented in README) and reference them via `secretKeyRef` in pod specs. Git history is permanent; exposed credentials must be rotated immediately.

5. **Missing resource requests/limits blocking HPA** — Define both `requests` and `limits` for every container from the first Deployment manifest. Without `requests`, HPA computes `<unknown>` for CPU utilization and never triggers scaling. Starting values: `requests: {cpu: "100m", memory: "128Mi"}`, `limits: {cpu: "500m", memory: "512Mi"}` for NestJS services.

6. **Aggressive liveness probes causing CrashLoopBackOff** — Separate liveness (process alive, no DB check) from readiness (DB + Kafka connected). Use a `startupProbe` with generous failure threshold (30 × 5s = 150s) before liveness kicks in. NestJS + Kafka init takes 3–10+ seconds; probes that fire immediately kill healthy pods.

7. **GitLab CI using `latest` image tag** — Tag images with `$CI_COMMIT_SHORT_SHA`. The `latest` tag makes ArgoCD unable to detect new deployments (tag never changes), makes rollbacks impossible, and allows concurrent pipeline runs to overwrite each other's images.

---

## Implications for Roadmap

Based on combined research findings, the following 6-phase structure is recommended. The ordering reflects hard dependency chains identified in FEATURES.md and ARCHITECTURE.md: services must exist before they can be containerized; containers must exist before K8s manifests; manifests must be Helm-templated before ArgoCD can sync them; all endpoints must be live before observability can scrape them.

### Phase 1: Service Foundation

**Rationale:** All downstream phases depend on working NestJS services with correct operational endpoints. Health checks and metrics must be built first (not retrofit), because Kubernetes probes and Prometheus scraping require them before any other K8s work begins. This is also where the most critical pitfalls (TypeORM `synchronize`, graceful shutdown) must be addressed — fixing them later requires rework across all services.

**Delivers:** Five NestJS services (product, order, payment, notification, api-gateway) running locally via Docker Compose; Kafka event flow (order.created → payment.completed) working end-to-end; PostgreSQL per-service with TypeORM migrations and seed data; `/health`, `/metrics`, and Swagger on every service; TypeScript strict mode CI gate.

**Features addressed:** All P1 application features (Product CRUD, Order lifecycle, Payment mock, Notification consumer, API Gateway routing, health/metrics/swagger on all services, seed data, per-service DB with migrations).

**Pitfalls to avoid in this phase:**
- Set `synchronize: false` from the first DataSource config
- Call `app.enableShutdownHooks()` in every `main.ts`
- Use unique Kafka `groupId` per consuming service
- Implement idempotent Kafka `@EventPattern` handlers
- Use exec-form `CMD ["node", "dist/main.js"]` in all Dockerfiles
- Multi-stage Dockerfiles only (no dev dependencies in final image)

### Phase 2: Kubernetes Deployment

**Rationale:** Once Docker images are verified locally, the project moves to K8s. Raw manifests come before Helm charts because understanding the raw YAML first makes Helm templating meaningful. HPA, resource limits, and probe configuration must all be correct here — retrofitting them after Helm wrapping is more complex.

**Delivers:** All 5 services deployed to minikube/k3s; Deployment, Service, ConfigMap, Ingress (NGINX), and HPA per service; PostgreSQL and Kafka running as in-cluster workloads; all services reachable via Ingress; HPA showing numeric CPU targets (not `<unknown>`).

**Features addressed:** K8s manifests (Deployment, Service, ConfigMap), Ingress controller configuration, HPA, resource requests/limits, environment-based configuration via ConfigMap.

**Pitfalls to avoid in this phase:**
- Define `resources.requests` and `resources.limits` on every container (enables HPA)
- Configure `startupProbe` + separate liveness/readiness probes (prevents CrashLoopBackOff)
- Use K8s DNS names for service URLs (`http://product-service:3001`), never `localhost`
- Set `terminationGracePeriodSeconds: 60` for Kafka consumer services

### Phase 3: Helm Charts and GitOps (CI/CD + ArgoCD)

**Rationale:** Helm wraps the K8s manifests for parameterization and release management. CI/CD and ArgoCD are grouped with Helm because they form a single delivery pipeline: CI builds and tags images, pushes to registry, updates Helm values, and ArgoCD detects the change and syncs. These three components have no value in isolation from each other.

**Delivers:** Helm chart per service (`Chart.yaml`, `values.yaml`, `values-dev.yaml`, `templates/`); GitLab CI pipeline (lint → test → build → push with commit-SHA tags); ArgoCD App-of-Apps syncing all Helm releases; end-to-end GitOps flow (git push → CI → registry → ArgoCD sync → cluster update).

**Features addressed:** Helm charts per service, GitLab CI/CD pipeline (commit-SHA image tagging), ArgoCD GitOps application manifest, ArgoCD sync health checks.

**Pitfalls to avoid in this phase:**
- Never put real credentials in `values.yaml` — use Kubernetes Secrets via `secretKeyRef`
- Never commit `kind: Secret` manifests to Git
- Tag images with `$CI_COMMIT_SHORT_SHA`, not `latest`
- Use `$CI_COMMIT_REF_SLUG` (not `$CI_COMMIT_REF_NAME`) for branch-based tags to avoid slash characters

### Phase 4: Observability Stack

**Rationale:** Observability is deployed after services are stable in K8s because there is nothing to observe until services are running and producing metrics/logs. The Prometheus and ELK stacks are significant infrastructure deployments that should not compete for minikube/k3s resources during the service bringup phase.

**Delivers:** kube-prometheus-stack deployed in `monitoring` namespace; ServiceMonitor CRDs scraping all 5 service `/metrics` endpoints; Grafana dashboards (Node.js app metrics, K8s cluster overview); Filebeat DaemonSet shipping structured JSON logs from all pods to Elasticsearch; Kibana index patterns per service; all 5 services visible in Prometheus `/targets`.

**Features addressed:** Prometheus + Grafana monitoring stack, ELK stack centralized logging, custom Prometheus business metrics (orders_created_total, payment_success_total), correlation IDs in structured logs.

**Pitfalls to avoid in this phase:**
- Match Elasticsearch, Logstash, Kibana, and Filebeat to the same major version (8.x)
- Add Prometheus scrape annotations to pod specs or use ServiceMonitor CRDs — not both
- Configure Elasticsearch ILM policy to delete indices older than 7 days (prevents disk exhaustion)
- Ensure pods are labeled with `app` and `environment` labels for Filebeat metadata enrichment
- Do not route `/metrics` through the API Gateway Ingress (security exposure)

### Phase 5: Infrastructure Automation (Ansible)

**Rationale:** Ansible playbooks are placed after the full stack is working because they automate what is already understood. Writing automation before understanding the manual steps produces fragile playbooks. The playbooks must be idempotent and demonstrate that a fresh machine can reach a fully operational cluster from zero.

**Delivers:** Ansible playbooks for minikube or k3s cluster provisioning; playbooks for kubectl, Helm, and ArgoCD installation; namespace setup; idempotent design (safe to re-run); documented inventory and variable files.

**Features addressed:** Ansible playbooks for cluster setup (the "IaC for cluster provisioning" portfolio requirement).

**Pitfalls to avoid in this phase:**
- Use `k3s-io/k3s-ansible` as the base for k3s provisioning rather than writing from scratch
- Ensure playbooks do not hardcode IP addresses — use inventory variables
- Ansible manages cluster bootstrap only; ArgoCD manages application deployment (separation of concerns)

### Phase 6: Load Testing and Validation

**Rationale:** k6 load testing is the final phase because it validates the complete assembled system under realistic load. It exercises HPA autoscaling, Kafka consumer throughput, PostgreSQL connection pool behavior, and exposes any latency or connection exhaustion issues that only surface under concurrent traffic. It also produces visible data in Grafana (when remote-write is configured), closing the observability loop.

**Delivers:** k6 load test scripts for product listing, order creation, and payment status flows; scenarios covering Kafka-triggered async flows (create order → poll until PAID); VU ramp-up patterns; results visible in Grafana dashboards; HPA confirmed to trigger under load.

**Features addressed:** k6 load test scripts, k6 scenarios covering Kafka-triggered flows (differentiator), HPA validation under load.

**Pitfalls to validate in this phase:**
- PostgreSQL connection pool exhaustion (`error: remaining connection slots are reserved`)
- Kafka consumer lag accumulation under high order creation rate
- HPA scaling correctly (numeric CPU targets in `kubectl describe hpa`)
- All pods remain healthy (no OOMKilled, no CrashLoopBackOff) under 50-concurrent-user baseline load

### Phase Ordering Rationale

- **Services before infrastructure** — You cannot write K8s manifests for services that do not have Docker images; you cannot write Helm charts before understanding the raw manifests.
- **K8s manifests before Helm** — Raw manifests force understanding of every field before templating abstracts it. Helm mistakes are harder to debug without this foundation.
- **Helm before CI/CD + ArgoCD** — ArgoCD requires complete Helm charts to sync. CI must push to a registry that ArgoCD can reference. All three components form a single delivery pipeline.
- **Services stable before observability** — Prometheus needs live `/metrics` endpoints to scrape. ELK needs running pods producing logs. Deploying observability stack first wastes time and resources.
- **Everything working before Ansible** — Ansible automates known steps. Writing automation for unknown steps creates unreliable playbooks.
- **Load testing last** — Validates the entire system. Any findings (connection exhaustion, missing resource limits) require fixes in earlier phases.

### Research Flags

Phases likely needing deeper research during planning:

- **Phase 1 (Service Foundation):** Kafka `@EventPattern` vs `@MessagePattern` usage in NestJS 11 — the official NestJS docs show patterns but the distinction between hybrid app setup (HTTP + microservice transport simultaneously) needs validation with NestJS 11 specifically. Also, the notification-service DB schema (what to persist) may need design discussion.
- **Phase 3 (Helm + CI/CD + ArgoCD):** GitLab CI image-tag-to-Helm-values update loop — the mechanism for CI to update `values.yaml` image tags and trigger ArgoCD sync has multiple valid implementations (commit back to repo, use ArgoCD image updater, use environment variables). The chosen approach should be researched before implementation.
- **Phase 4 (Observability):** Elasticsearch resource requirements on minikube — ES 8.x requires 2Gi+ RAM minimum; running the full ELK stack alongside 5 services + Kafka + PostgreSQL on a single minikube node may require resource tuning or selective stack deployment.

Phases with standard, well-documented patterns (skip research-phase):

- **Phase 2 (Kubernetes):** Deployment, Service, ConfigMap, Ingress, HPA patterns are universally documented. NestJS app-specific probe configuration is covered in PITFALLS.md.
- **Phase 5 (Ansible):** `k3s-io/k3s-ansible` playbook is the established standard. Customization is straightforward.
- **Phase 6 (Load Testing):** k6 JavaScript API is well-documented. Grafana remote-write integration follows standard k6 docs.

---

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | All package versions verified against npm registry 2026-03-05. NestJS 11 + KafkaJS 2.x + TypeORM 0.3 compatibility matrix confirmed against official docs. kube-prometheus-stack chart version verified on ArtifactHub. |
| Features | HIGH | Application features are standard e-commerce domain patterns. DevOps features validated against 2025 portfolio project expectations from multiple sources. Anti-feature decisions (no auth, no frontend) are well-reasoned and defensible. |
| Architecture | HIGH | Core patterns (API Gateway HTTP proxy, Kafka fan-out via consumer groups, DB-per-service, ArgoCD App-of-Apps) are established industry patterns with HIGH-confidence official documentation. Observability architecture is MEDIUM (tool combinations vary across teams). |
| Pitfalls | HIGH | Critical pitfalls verified across multiple sources including official NestJS/TypeORM/Kafka docs, GitHub issues, and community post-mortems. Prevention strategies are concrete and actionable. |

**Overall confidence:** HIGH

### Gaps to Address

- **Hybrid NestJS app setup (HTTP + Kafka on same service):** order-service and payment-service need to serve HTTP (for health/metrics/swagger) AND connect as Kafka microservice transports simultaneously. NestJS supports this via `connectMicroservice()` in `main.ts`, but the exact initialization order matters for Kafka connection timing. Validate this pattern during Phase 1 implementation.
- **Kafka topic partition count:** Research assumes single-partition topics for simplicity. If HPA scales any consuming service to 2+ replicas, Kafka consumer group rebalancing requires that topic partition count >= replica count. Create topics with at least 3 partitions to avoid idle consumers. This should be addressed in Phase 1 when topic configuration is established.
- **minikube resource constraints:** The full stack (5 NestJS services + 4 PostgreSQL + Kafka + Prometheus + Grafana + ELK) realistically requires 16GB+ RAM on a single node. Phase 4 (Observability) may need to run ELK and Prometheus separately or with reduced resource allocations for typical developer machines with 8-16GB. Plan for selective component deployment during observability phase.
- **GitLab CI to ArgoCD image update mechanism:** The exact workflow for CI updating Helm `values.yaml` with new image tags and triggering ArgoCD sync has multiple valid approaches. This is a design decision that affects the Phase 3 implementation; resolve before starting that phase.

---

## Sources

### Primary (HIGH confidence)
- NestJS 11 official docs (docs.nestjs.com) — microservices, Kafka, Terminus, Swagger, config, mapped-types
- npm registry (2026-03-05 live) — all package versions verified
- ArgoCD official docs (argo-cd.readthedocs.io) — App-of-Apps pattern, secret management, best practices
- ArtifactHub (kube-prometheus-stack) — chart version 82.9.0 verified
- Trilon Consulting — NestJS 11 announcement, breaking changes
- TypeORM official docs (typeorm.io) — migrations, DataSource API
- microservices.io — idempotent consumer pattern

### Secondary (MEDIUM confidence)
- k3s-io/k3s-ansible GitHub — Ansible k3s provisioning standard
- SayBackend (Jan 2025) — Kafka KRaft Docker Compose setup
- Medium (2025) — Kafka 4 KRaft, NestJS TypeORM enterprise stack
- NestJS GitHub issues — Kafka consumer group collision (#3029, #11290)
- Grafana k6.io — k6 1.0 release (May 2025), Prometheus remote-write
- Chronosphere — Filebeat vs Fluent Bit comparison
- dev.to/francotel — NestJS production K8s configuration pitfalls
- Multiple community sources — Helm secrets pitfalls, ArgoCD secret management, HPA configuration

### Tertiary (LOW confidence — needs validation during implementation)
- Kafka partition count recommendations under HPA scaling — inferred from Kafka consumer group semantics; needs validation with specific NestJS Kafka transport behavior
- minikube resource requirements for full stack — estimated from individual component requirements; actual performance on target developer hardware needs validation

---

*Research completed: 2026-03-05*
*Ready for roadmap: yes*

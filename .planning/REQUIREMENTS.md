# Requirements: K8s E-Commerce Platform

**Defined:** 2026-03-05
**Core Value:** Demonstrate a complete, working microservice architecture with end-to-end DevOps pipeline — from code to deployment to monitoring

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Product Service

- [x] **PROD-01**: User can create a product with name, description, price, stock, and category
- [x] **PROD-02**: User can retrieve a single product by ID
- [x] **PROD-03**: User can list all products with optional category filter
- [x] **PROD-04**: User can update a product's details
- [x] **PROD-05**: User can delete a product
- [x] **PROD-06**: Stock quantity is tracked and decremented when orders reference the product
- [x] **PROD-07**: Seed data includes 10-20 sample products across 3-5 categories

### Order Service

- [x] **ORDR-01**: User can create an order with line items referencing product IDs and quantities
- [x] **ORDR-02**: Order creation validates product existence and available stock
- [x] **ORDR-03**: Order status follows lifecycle: PENDING → PAID → CANCELLED
- [x] **ORDR-04**: Order creation emits `order.created` Kafka event
- [x] **ORDR-05**: Order status updates to PAID upon receiving `payment.completed` event
- [x] **ORDR-06**: User can retrieve a single order by ID
- [x] **ORDR-07**: User can list all orders

### Payment Service

- [x] **PYMT-01**: Payment is created automatically upon receiving `order.created` event
- [x] **PYMT-02**: Payment processing is mock (simulates SUCCESS/FAILURE outcome)
- [x] **PYMT-03**: Payment completion emits `payment.completed` Kafka event
- [x] **PYMT-04**: Payment status tracked: PENDING → COMPLETED or FAILED
- [x] **PYMT-05**: User can retrieve payment status by order ID

### Notification Service

- [x] **NOTF-01**: Notification service consumes `order.created` Kafka events and logs structured notification
- [x] **NOTF-02**: Notification service consumes `payment.completed` Kafka events and logs structured notification
- [x] **NOTF-03**: Notification records are persisted in notification_db
- [x] **NOTF-04**: User can list notification history

### API Gateway

- [x] **GATE-01**: Gateway routes /products/* requests to product-service (port 3001)
- [x] **GATE-02**: Gateway routes /orders/* requests to order-service (port 3002)
- [x] **GATE-03**: Gateway routes /payments/* requests to payment-service (port 3003)
- [x] **GATE-04**: Gateway routes /notifications/* requests to notification-service (port 3004)
- [x] **GATE-05**: Gateway exposes Swagger docs aggregating all service endpoints

### Cross-Cutting Service Requirements

- [x] **XCUT-01**: Every service exposes /health endpoint (NestJS Terminus) returning service name + DB status
- [x] **XCUT-02**: Every service exposes /metrics endpoint (prom-client via @willsoto/nestjs-prometheus)
- [x] **XCUT-03**: Every HTTP service exposes Swagger/OpenAPI docs at /api
- [x] **XCUT-04**: Every service uses @nestjs/config with .env files; .env.example committed, no real secrets
- [x] **XCUT-05**: Every service uses TypeORM with migrations (synchronize: false), never auto-sync
- [x] **XCUT-06**: Every service has graceful shutdown enabled (app.enableShutdownHooks())
- [x] **XCUT-07**: Every service outputs structured JSON logs (winston + nest-winston)
- [x] **XCUT-08**: Custom Prometheus business metrics per service (orders_created_total, payment_success_total, product_stock_gauge)
- [x] **XCUT-09**: Correlation ID (requestId) propagated across services in all log entries

### Docker & Compose

- [x] **DOCK-01**: Multi-stage Dockerfile per service (build + runtime, target <200MB image)
- [x] **DOCK-02**: Docker Compose brings up all 5 services + 4 PostgreSQL instances + Kafka (KRaft, no ZooKeeper)
- [x] **DOCK-03**: Docker Compose includes health checks for all containers
- [x] **DOCK-04**: All TypeScript compiles without errors (tsc --noEmit passes)

### Kubernetes

- [x] **K8S-01**: Deployment manifest per service with resource requests/limits
- [x] **K8S-02**: Service (ClusterIP) manifest per service
- [x] **K8S-03**: ConfigMap per service for environment variables
- [x] **K8S-04**: NGINX Ingress routing by path prefix to all services
- [x] **K8S-05**: HPA per service with CPU-based autoscaling thresholds
- [x] **K8S-06**: Separate liveness and readiness probes on each Deployment

### Helm

- [x] **HELM-01**: Helm chart per service with parameterized values.yaml
- [x] **HELM-02**: Values include: image tag, replicas, resource limits, env vars
- [x] **HELM-03**: Helm charts deployable to minikube/k3s

### CI/CD

- [x] **CICD-01**: GitLab CI pipeline with stages: lint → test → build → push
- [x] **CICD-02**: Docker images tagged with commit SHA (${CI_COMMIT_SHORT_SHA}) for traceability
- [x] **CICD-03**: Pipeline fails if TypeScript strict mode compilation has errors (tsc --noEmit gate)
- [x] **CICD-04**: ArgoCD Application CRD per service pointing at Helm chart
- [x] **CICD-05**: ArgoCD sync policy: automated with self-heal

### Monitoring

- [x] **MON-01**: kube-prometheus-stack deployed via Helm (Prometheus + Grafana + Alertmanager)
- [x] **MON-02**: ServiceMonitor CRDs for scraping /metrics from all services
- [x] **MON-03**: Grafana dashboard per service showing key metrics

### Logging

- [x] **LOG-01**: ELK stack deployed (Elasticsearch + Kibana + Filebeat as DaemonSet)
- [x] **LOG-02**: Filebeat collects structured JSON logs from all service pods
- [x] **LOG-03**: Kibana index patterns configured per service

### Ansible

- [x] **ANSI-01**: Ansible playbook provisions minikube or k3s cluster
- [x] **ANSI-02**: Ansible playbook enables required addons (ingress, metrics-server)
- [x] **ANSI-03**: Ansible playbook sets up namespaces

### Load Testing

- [x] **K6-01**: k6 script for product CRUD operations
- [x] **K6-02**: k6 script for order creation → payment → notification flow
- [x] **K6-03**: k6 scripts with VU ramp-up patterns

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Authentication

- **AUTH-01**: JWT-based authentication in API Gateway
- **AUTH-02**: User registration and login endpoints
- **AUTH-03**: Role-based access control

### Advanced Kafka

- **KAFK-01**: Dead-Letter Queue (DLQ) for failed consumer processing
- **KAFK-02**: Idempotent consumers with event ID deduplication

### Advanced Deployment

- **ADEP-01**: Argo Rollouts for canary/blue-green deployments
- **ADEP-02**: Distributed tracing with Jaeger

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Real email/SMS notifications | Adds external API dependencies; breaks local-only demo |
| Real payment gateway (Stripe/PayPal) | External dependency with billing; breaks offline demo |
| Frontend / UI | Doubles scope; Swagger UI serves as interactive demo |
| Service mesh (Istio/Linkerd) | Complexity exceeds portfolio value; document as future evolution |
| Cloud deployment (EKS/GKE/AKS) | Adds cost and cloud credentials; local K8s is reproducible |
| Event sourcing / CQRS | Correct implementation complexity exceeds portfolio scope |
| Shared library / monorepo packages | Violates microservice independence; small duplication is intentional |
| Database auto-sync (TypeORM synchronize) | Race conditions in K8s multi-pod; use migrations only |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| PROD-01 through PROD-07 | Phase 1 | Complete |
| ORDR-01 through ORDR-07 | Phase 1 | Complete |
| PYMT-01 through PYMT-05 | Phase 1 | Complete |
| NOTF-01 through NOTF-04 | Phase 1 | Complete |
| GATE-01 through GATE-05 | Phase 1 | Complete |
| XCUT-01 through XCUT-09 | Phase 1 | Complete |
| DOCK-01 through DOCK-04 | Phase 1 | Complete |
| K8S-01 through K8S-06 | Phase 2 | Complete |
| HELM-01 through HELM-03 | Phase 2 | Complete |
| CICD-01 through CICD-05 | Phase 2 | Complete |
| MON-01 through MON-03 | Phase 3 | Complete |
| LOG-01 through LOG-03 | Phase 3 | Complete |
| ANSI-01 through ANSI-03 | Phase 3 | Complete |
| K6-01 through K6-03 | Phase 3 | Complete |
| MON-01, LOG-01, HELM-02 | Phase 4 Plan 1 (gap closure) | Complete |
| K8S-01-04, GATE-01 | Phase 4 Plan 2 (gap closure) | Complete |
| PROD-01 through DOCK-04 (40 reqs) | Phase 5 (retroactive verification) | Complete |
| DOCK-02 | Phase 5 (config cleanup) | Complete |

**Coverage:**
- v1 requirements: 67 total
- Mapped to phases: 67
- Unmapped: 0 ✓
- Gap closure (Phase 4): 8 requirements — deployment config fixes (Complete)
- Gap closure (Phase 5): 40 requirements — retroactive verification + config cleanup (Complete)

---
*Requirements defined: 2026-03-05*
*Last updated: 2026-03-08 after milestone audit gap closure planning*

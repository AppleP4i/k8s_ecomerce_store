# Feature Research

**Domain:** Microservice e-commerce platform on Kubernetes (learning/portfolio)
**Researched:** 2026-03-05
**Confidence:** HIGH (application features) / HIGH (DevOps features)

---

## Scope Note

This project has two distinct feature dimensions: **Application features** (what the e-commerce API does) and **DevOps/Infrastructure features** (how the platform is built, deployed, and operated). Both are first-class citizens of this portfolio project. The goal is not a production e-commerce store — it is a demonstration of production-grade microservice architecture and Kubernetes operations.

---

## Feature Landscape

### Table Stakes — Application Layer

Features any microservice e-commerce backend is expected to demonstrate. Missing these breaks the architecture story.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Product CRUD (create, read, update, delete) | A product catalog is the foundation of any e-commerce system; without it nothing else exists | LOW | Simple entity: name, price, stock, category. TypeORM + PostgreSQL per service. Seed data makes demo-ready. |
| Product list with filtering by category | Consumers need to browse a catalog; no filter means no usability | LOW | Query params: `?category=electronics`. No pagination required for portfolio scope. |
| Stock quantity tracking per product | Overselling is a critical e-commerce failure mode; stock is part of product state | LOW | Integer field on product. Decrement on order creation. No reservation pattern needed for v1. |
| Order creation with line items | The core business transaction that ties catalog to payment | MEDIUM | References product IDs and quantities. Validates stock. Emits `order.created` Kafka event. |
| Order status lifecycle (PENDING → PAID → CANCELLED) | Demonstrates state machine logic, a standard backend pattern | MEDIUM | Status transitions driven by Kafka events from payment-service. Persisted in order_db. |
| Order history (list orders) | Consumers need to query past orders; no history means no auditability | LOW | Simple SELECT by order ID or list all. No user scoping since auth is out of scope for v1. |
| Payment processing (mock) | Every order flow needs a payment step; real gateway adds external dependency | MEDIUM | Simulates SUCCESS/FAILURE outcome. Emits `payment.completed` event. Records payment record in payment_db. |
| Payment status tracking | Payment status is a distinct lifecycle from order status | LOW | Statuses: PENDING, COMPLETED, FAILED. Driven by internal mock logic. |
| Event-driven notifications (log-based) | Notifications are the output of async event processing; demonstrates Kafka consumer | LOW | Consumes `order.created` and `payment.completed` events. Logs structured notification records. No real email/SMS. |
| API Gateway routing | Single entry point is table stakes for any microservice architecture | MEDIUM | Routes /products/* → product-service, /orders/* → order-service, /payments/* → payment-service. HTTP proxy via NestJS HttpModule. |
| Health endpoints (/health) on every service | Standard Kubernetes liveness/readiness probes require this | LOW | NestJS Terminus module. Returns 200 with service name and DB connection status. Required for K8s HPA and readiness gates. |
| Metrics endpoints (/metrics) on every service | Prometheus scrape target; without it monitoring is impossible | LOW | prom-client via @willsoto/nestjs-prometheus. Exposes default Node.js metrics + custom business metrics. |
| Swagger/OpenAPI docs on every HTTP service | Standard for any API portfolio project; demonstrates professionalism | LOW | @nestjs/swagger. Auto-generated from decorators. Accessible at /api on each service port. |
| Database per service (PostgreSQL) | Core microservice principle; shared DB violates service isolation | MEDIUM | Five separate Postgres databases. TypeORM entities, migrations, and seed scripts per service. |
| Environment-based configuration | No hardcoded secrets; required for any production-like deployment | LOW | `.env` files via @nestjs/config. `.env.example` committed. Actual secrets never committed. |

### Table Stakes — DevOps / Infrastructure Layer

Features any K8s portfolio project is expected to demonstrate. Missing these undermines the DevOps story.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Docker containerization of all services | Containers are prerequisite for Kubernetes; no Docker = no K8s demo | LOW | Multi-stage Dockerfile per service: build stage (tsc compile) + runtime stage (node:alpine). |
| Docker Compose for local development | Standard local dev workflow for multi-service projects | LOW | Single `docker-compose.yml` brings up all 5 services + Postgres + Kafka. Essential for onboarding. |
| Kubernetes manifests (Deployment, Service, ConfigMap) | Core K8s objects every interviewer expects to see | MEDIUM | Per-service: Deployment with resource limits, Service (ClusterIP), ConfigMap for env vars. |
| Ingress controller configuration | External access to services is required to demo the platform | MEDIUM | NGINX Ingress. Routes by path prefix. Works with minikube ingress addon. |
| Horizontal Pod Autoscaler (HPA) | Demonstrates K8s autoscaling capability, a key selling point | MEDIUM | Configured per service with CPU-based thresholds. Requires metrics-server addon in minikube. |
| Helm charts per service | Industry standard for K8s packaging; raw manifests alone are insufficient | MEDIUM | Parameterized `values.yaml` for image tag, replicas, resource limits, env vars. Enables environment overrides. |
| Prometheus + Grafana monitoring stack | Standard observability baseline; without metrics monitoring is impossible | HIGH | kube-prometheus-stack via Helm. Custom dashboards per service. Scrapes /metrics endpoints. |
| ELK stack (Elasticsearch + Logstash + Kibana) | Centralized logging is expected in any multi-service architecture | HIGH | Log aggregation from all services. Structured JSON logs from NestJS. Kibana index patterns per service. |
| GitLab CI/CD pipeline | Automated build-test-push pipeline demonstrates modern delivery practices | MEDIUM | Stages: lint → test → build Docker image → push to registry. Triggered on branch push. |
| ArgoCD GitOps application manifest | GitOps is the current industry standard for K8s deployments | MEDIUM | ArgoCD Application CRD pointing at Helm chart repo. Sync policy: automated with self-heal. |
| Ansible playbooks for cluster setup | Infrastructure-as-Code for cluster provisioning demonstrates IaC maturity | MEDIUM | Playbooks for minikube/k3s install, addon enabling, namespace setup. Idempotent. |
| k6 load test scripts | Performance validation closes the loop on the entire architecture | LOW | Scripts for product list, order creation, payment flows. VU ramp-up patterns. Output to Grafana. |

### Differentiators (Competitive Advantage for Portfolio)

Features that elevate this beyond a tutorial project and demonstrate production-grade thinking.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Kafka Dead-Letter Queue (DLQ) pattern | Shows understanding of real-world async failure handling, not just happy path | MEDIUM | Retry + DLQ topic for failed consumer processing. Demonstrates operational maturity. |
| Kafka idempotent consumers | Prevents duplicate order/payment processing — a real production concern | MEDIUM | Consumer-side deduplication using event IDs. Protects against at-least-once delivery semantics. |
| Structured JSON logging with correlation IDs | Enables distributed tracing across services in the ELK stack | LOW | Add requestId/correlationId to every log entry. NestJS LoggerService override. Dramatically improves log searchability. |
| Custom Prometheus business metrics | Shows ability to instrument beyond default Node.js metrics | LOW | Examples: orders_created_total, payment_success_total, product_stock_gauge. Demonstrates metrics design skill. |
| Seed data with realistic demo scenarios | Makes the project instantly demo-ready without manual data setup | LOW | SQL seed scripts run on migration. Sample products (10-20), categories (3-5). Enables immediate API testing. |
| Per-service resource limits and requests | Shows production-grade K8s configuration, not just "make it run" | LOW | CPU/memory requests and limits in Deployment manifests. Enables HPA to function correctly. |
| GitLab CI image tagging with commit SHA | Enables traceability from running pod back to exact commit | LOW | Image tags: `registry/service:${CI_COMMIT_SHORT_SHA}`. Also tag `latest` for convenience. |
| ArgoCD sync health checks | Demonstrates understanding of GitOps beyond basic sync | LOW | Health status checks on ArgoCD application. Automated rollback on degraded health. |
| k6 scenarios covering Kafka-triggered flows | Tests async flows end-to-end, not just synchronous API endpoints | MEDIUM | k6 script: create order → poll order status until PAID → verify notification logged. Tests the full Kafka event chain. |
| TypeScript strict mode + tsc --noEmit gate | Demonstrates code quality discipline; many portfolios skip this | LOW | tsconfig with strict: true. CI pipeline fails if TypeScript compiles with errors. |

### Anti-Features (Deliberately Not Building)

Features that seem reasonable but would undermine the project's learning goals or add unacceptable complexity.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| JWT Authentication / Authorization | Every real API has auth; seems like table stakes | Auth is a deep domain (refresh tokens, roles, guards, middleware) that consumes more implementation time than all 5 business services combined. For a portfolio demo, it obscures the microservice architecture story and adds no K8s learning value. | Document explicitly as "auth deliberately deferred to focus on microservice and K8s patterns." Add a comment in PROJECT.md. This is a recognized and defensible decision. |
| Real email/SMS via SendGrid or Twilio | Notifications "should" actually notify someone | Adds external API dependencies and billing accounts. Breaks local-only demo (requires live credentials). Notification delivery is not the interesting part — the Kafka consumer pattern is. | notification-service logs structured records: `{type: "ORDER_CONFIRMED", orderId, timestamp}`. Demonstrably shows event consumption. |
| Real payment gateway (Stripe, PayPal) | Payments "should" process real money | External dependency with sandbox credentials, webhook endpoints, and network requirements. Breaks offline demo. Payment processing logic is not the interesting part — the event flow between order/payment/notification is. | Mock payment service with configurable success/failure ratio. More demonstrable for load testing than a real gateway call. |
| Frontend / UI | Visible product makes a better demo | Frontend doubles the project scope and moves focus to React/Vue instead of microservices and K8s. API-only backend is sufficient and standard for this architecture pattern. | Swagger UI serves as the interactive demo interface. `curl` examples in README. |
| Service mesh (Istio, Linkerd) | Shows advanced K8s knowledge | Adds 2-3 weeks of complexity for mTLS, traffic policies, and observability that overlaps with existing Prometheus/ELK stack. Istio alone has a steeper learning curve than all other tools combined. | Document as "next evolution" in README. The current stack (Ingress + Prometheus + Kafka) demonstrates the same principles at lower operational cost. |
| Database migrations auto-run on startup | Convenient for development | Race conditions when multiple pods start simultaneously. TypeORM synchronize:true in production has caused data loss. | Explicit migration step in CI pipeline or Kubernetes init container. Run migrations before pods accept traffic. |
| Monorepo with shared library packages | DRY principle applies here | Shared types/DTOs between services violates microservice independence. If the shared package changes, all services redeploy. | Each service owns its own types. Small duplication is intentional — it enforces service boundaries. |
| Event sourcing + CQRS | Advanced pattern; shows architectural maturity | Correct implementation requires significant infrastructure (event store, projection rebuilding, read model maintenance). Incorrect implementation is worse than not having it. Portfolio scope does not justify the complexity. | Simple state machine on order/payment tables is sufficient. Document as future consideration. |
| Cloud deployment (AWS EKS, GCP GKE) | Real production environment looks better | Adds AWS/GCP costs, cloud-specific configuration, and makes the project non-reproducible without credentials. Local K8s (minikube/k3s) is reproducible by any interviewer. | minikube or k3s. Document exact steps to reproduce the full stack locally. Reproducibility is the portfolio value. |

---

## Feature Dependencies

```
[Product Service CRUD]
    └──required-by──> [Order Service line items]
                          └──required-by──> [Payment Service processing]
                                                └──required-by──> [Notification Service events]

[Kafka broker running]
    └──required-by──> [order.created event]
    └──required-by──> [payment.completed event]
    └──required-by──> [notification consumption]

[Docker images built]
    └──required-by──> [Docker Compose local dev]
    └──required-by──> [Kubernetes Deployment manifests]
                          └──required-by──> [Helm charts]
                                                └──required-by──> [ArgoCD GitOps]

[/metrics endpoint on each service]
    └──required-by──> [Prometheus scrape targets]
                          └──required-by──> [Grafana dashboards]

[Structured JSON logs from each service]
    └──required-by──> [ELK stack ingestion]
                          └──required-by──> [Kibana index patterns]

[Kubernetes manifests]
    └──required-by──> [Helm charts]
    └──required-by──> [HPA configuration]
    └──required-by──> [Ingress routing]

[GitLab CI pipeline: build + push image]
    └──required-by──> [ArgoCD detects new image tag]
                          └──required-by──> [GitOps sync to cluster]

[Ansible cluster setup]
    └──required-by──> [Kubernetes cluster operational]
                          └──required-by──> [Helm installs]
                          └──required-by──> [ArgoCD installs]

[k6 load scripts]
    └──enhances──> [Prometheus metrics (load data)]
    └──enhances──> [Grafana dashboards (visible traffic)]
    └──enhances──> [HPA (triggers autoscaling under load)]
```

### Dependency Notes

- **Order Service requires Product Service**: Order creation must validate product IDs and check/decrement stock. Product Service must be running before Order Service tests work.
- **Payment + Notification require Kafka**: Both consume events. Kafka broker must be running before these services can demonstrate their purpose.
- **Prometheus requires /metrics endpoints**: Every service must expose Prometheus-format metrics before the monitoring stack has anything to scrape. Implement /metrics in Phase 1 (services), not Phase 2 (monitoring).
- **ArgoCD requires Helm charts**: ArgoCD deploys via Helm. Raw manifests alone do not satisfy the GitOps requirement. Helm charts must be complete before ArgoCD setup.
- **GitLab CI requires Docker images in a registry**: ArgoCD reads image tags that CI pushes. The CI pipeline stage must be complete before GitOps can function end-to-end.
- **k6 enhances but does not block anything**: Load testing is validation infrastructure. It should be the final phase since it tests the completed system.

---

## MVP Definition

### Launch With (v1) — The Complete Portfolio Demo

This is not a startup MVP — it is a portfolio project. All listed requirements are the "MVP" because the goal is to demonstrate the complete system.

- [ ] All 5 NestJS services compiling and running with TypeScript strict mode
- [ ] PostgreSQL per service with TypeORM migrations and seed data
- [ ] Kafka event flow: order.created → payment-service, payment.completed → order-service + notification-service
- [ ] Docker Compose brings up entire stack locally with one command
- [ ] Kubernetes manifests deploy all services to minikube/k3s
- [ ] Helm charts parameterize all service deployments
- [ ] Prometheus scrapes all /metrics endpoints; Grafana has service dashboards
- [ ] ELK stack ingests structured logs from all services
- [ ] GitLab CI builds and pushes Docker images on commit
- [ ] ArgoCD syncs Helm charts to cluster on image tag change
- [ ] Ansible playbooks provision minikube/k3s cluster
- [ ] k6 load test scripts exercise all critical API paths

### Phase Build Order (Recommended)

Based on feature dependencies, phases should build in this order:

1. **Foundation** — Core services (product, order, payment, notification) + API gateway, all with /health, /metrics, Swagger. Docker Compose. TypeScript quality gate.
2. **Kubernetes** — Manifests, Helm charts, Ingress, HPA, ConfigMaps, Secrets. Deploy to minikube/k3s.
3. **CI/CD** — GitLab pipeline (lint → test → build → push). ArgoCD GitOps application.
4. **Observability** — Prometheus + Grafana stack. ELK stack. Dashboard creation.
5. **Automation** — Ansible playbooks for cluster provisioning and app deployment.
6. **Validation** — k6 load tests. End-to-end smoke test scenarios.

### Add After Validation (v1.x)

- [ ] JWT authentication — when the project needs to demonstrate a more complete API
- [ ] Kafka DLQ pattern — when demonstrating failure handling
- [ ] Correlation IDs / distributed tracing with Jaeger — when demonstrating advanced observability
- [ ] Canary deployments via Argo Rollouts — when demonstrating advanced K8s deployment strategies

### Future Consideration (v2+)

- [ ] Service mesh (Istio) — significant complexity increase; only if service mesh is a specific learning goal
- [ ] Cloud deployment (EKS/GKE) — only if cloud provider experience is specifically needed
- [ ] Real payment gateway integration — only if payment domain is the focus
- [ ] Frontend application — only if full-stack demonstration is the goal

---

## Feature Prioritization Matrix

### Application Features

| Feature | Portfolio Value | Implementation Cost | Priority |
|---------|----------------|---------------------|----------|
| Product CRUD + stock tracking | HIGH | LOW | P1 |
| Order creation + status lifecycle | HIGH | MEDIUM | P1 |
| Payment mock + event emission | HIGH | MEDIUM | P1 |
| Notification event consumer | HIGH | LOW | P1 |
| API Gateway routing | HIGH | MEDIUM | P1 |
| /health + /metrics on all services | HIGH | LOW | P1 |
| Swagger on all services | MEDIUM | LOW | P1 |
| Seed data | MEDIUM | LOW | P1 |
| Idempotent Kafka consumers | MEDIUM | MEDIUM | P2 |
| Kafka DLQ pattern | MEDIUM | MEDIUM | P2 |
| Correlation IDs in logs | MEDIUM | LOW | P2 |

### DevOps / Infrastructure Features

| Feature | Portfolio Value | Implementation Cost | Priority |
|---------|----------------|---------------------|----------|
| Docker + Docker Compose | HIGH | LOW | P1 |
| Kubernetes manifests (Deployment, Service, ConfigMap) | HIGH | MEDIUM | P1 |
| Helm charts per service | HIGH | MEDIUM | P1 |
| Prometheus + Grafana | HIGH | HIGH | P1 |
| ELK stack | HIGH | HIGH | P1 |
| GitLab CI/CD pipeline | HIGH | MEDIUM | P1 |
| ArgoCD GitOps | HIGH | MEDIUM | P1 |
| Ansible playbooks | HIGH | MEDIUM | P1 |
| k6 load tests | HIGH | LOW | P1 |
| HPA configuration | MEDIUM | LOW | P1 |
| Ingress controller | MEDIUM | MEDIUM | P1 |
| TypeScript strict mode gate | MEDIUM | LOW | P1 |
| Argo Rollouts (canary/blue-green) | LOW | HIGH | P3 |
| Service mesh (Istio) | LOW | HIGH | P3 |

**Priority key:**
- P1: Core portfolio demo requirement
- P2: Adds depth; implement when P1 is stable
- P3: Advanced; only if scope allows

---

## Domain-Specific Notes

### E-commerce Application Layer

The application features in this project are intentionally simple — a generic store with products, orders, and mock payments. The e-commerce domain is not the demonstration goal; it is the vehicle for demonstrating microservice patterns. This means:

- No cart/checkout flow (order creation is direct — bypasses cart)
- No user accounts (no authentication scope)
- No search/recommendation (product list with category filter is sufficient)
- No inventory reservation patterns (simple stock decrement on order)
- No return/refund workflows

These are all valid anti-features for this project's stated purpose.

### DevOps / Infrastructure Layer

The DevOps toolchain is where this project differentiates itself. The expected sophistication level for a Kubernetes portfolio project in 2025 includes: GitOps (ArgoCD), IaC for cluster setup (Ansible), metrics + logging observability (Prometheus/Grafana + ELK), CI automation (GitLab CI), and load testing (k6). Any portfolio project missing more than 2 of these signals incomplete DevOps coverage.

Key insight from research: Prometheus + Grafana is the dominant monitoring combination (75%+ usage in Kubernetes environments). ELK remains the standard for centralized logging despite Grafana Loki gaining traction. For a portfolio project demonstrating 2025 production readiness, ELK is the safer choice over Loki because it is more widely recognized by interviewers.

---

## Sources

- [How to Build Ecommerce Microservices Without the Headaches - Strapi](https://strapi.io/blog/ecommerce-microservices-architecture-benefits-guide)
- [Microservices Architecture in E-commerce: A CTO's Guide - Daffodil](https://insights.daffodilsw.com/blog/microservices-architecture-in-e-commerce-a-ctos-guide)
- [Integrate Kafka with NestJS for Event-Driven Microservices - Telerik](https://www.telerik.com/blogs/how-to-integrate-kafka-nestjs-event-driven-microservices)
- [Kafka Event-Driven Architecture Done Right - Estuary](https://estuary.dev/blog/kafka-event-driven-architecture/)
- [Scaling E-commerce With Kafka Event-Driven Microservices - DZone](https://dzone.com/articles/kafka-event-driven-ecommerce-migration)
- [Mastering API Gateways with NestJS - Medium](https://medium.com/@ugurcan.aytar/mastering-api-gateways-with-nestjs-the-ultimate-developer-blueprint-ed0821758ae4)
- [Full-Stack Observability on AWS EKS with Prometheus, Grafana and ELK - Medium](https://medium.com/@vvardhan1211/full-stack-observability-on-aws-eks-prometheus-grafana-elk-with-helm-6cd4a45cfd45)
- [Building a CI/CD Pipeline for Kubernetes Microservices (2025) - Atmosly](https://atmosly.com/blog/building-a-complete-cicd-pipeline-for-microservices-on-kubernetes-2025)
- [How We Escaped Microservice Deployment Hell with ArgoCD and GitOps - Medium](https://medium.com/@steffankharmaaiarvi/how-we-escaped-microservice-deployment-hell-with-argocd-and-gitops-74e68a18454f)
- [k6 Complete Guide: The Modern Load Testing Tool - Gardenee](https://agmazon.com/blog/articles/technology/202602/k6-load-testing-complete-guide-en.html)
- [Kubernetes for CI/CD: A Complete Guide for 2025 - CloudOptimo](https://www.cloudoptimo.com/blog/kubernetes-for-ci-cd-a-complete-guide-for-2025/)
- [GitHub: mmdhossein/microservices-ecommerce (NestJS + Kafka reference)](https://github.com/mmdhossein/microservices-ecommerce)
- [Initialisation of a home Kubernetes cluster: k3s with Ansible](https://blog.andi95.de/en/2025/02/initialisation-of-my-home-kubernetes-cluster-k3s-with-ansible/)
- [Order Management Systems and Microservices - SayOne](https://www.sayonetech.com/blog/order-management-systems-and-microservices/)

---
*Feature research for: microservice e-commerce platform on Kubernetes*
*Researched: 2026-03-05*

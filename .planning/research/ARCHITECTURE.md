# Architecture Research

**Domain:** NestJS microservice e-commerce platform on Kubernetes
**Researched:** 2026-03-05
**Confidence:** HIGH (core patterns well-documented; observability layer MEDIUM — tool combinations vary)

---

## Standard Architecture

### System Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│                         CLIENT LAYER                                  │
│                  HTTP clients, Postman, k6 load tests                 │
└────────────────────────────┬─────────────────────────────────────────┘
                             │ HTTP
┌────────────────────────────▼─────────────────────────────────────────┐
│                     INGRESS / LOAD BALANCER                           │
│          nginx-ingress or Kubernetes Ingress (minikube)               │
└────────────────────────────┬─────────────────────────────────────────┘
                             │ HTTP :3000
┌────────────────────────────▼─────────────────────────────────────────┐
│                        API GATEWAY                                    │
│   NestJS :3000  |  Swagger /api  |  /health  |  /metrics             │
│   Routes HTTP → downstream services via ClientProxy (HTTP/TCP)        │
└───────┬──────────────────┬──────────────────────────────┬────────────┘
        │ HTTP :3001        │ HTTP :3002                   │ (no direct call)
┌───────▼──────┐   ┌───────▼──────┐                       │
│product-service│   │order-service │                       │
│  NestJS :3001 │   │  NestJS :3002│                       │
│  /health      │   │  /health     │                       │
│  /metrics     │   │  /metrics    │                       │
│  product_db   │   │  order_db    │                       │
└───────────────┘   └──────┬───────┘                       │
                           │ Kafka publish                  │
                           │  "order.created"               │
        ┌──────────────────┴──────────────────┐             │
        │       APACHE KAFKA (broker)          │             │
        │  KRaft mode or ZooKeeper (3.x)       │             │
        │  Topics: order.created               │             │
        │          payment.completed           │             │
        └─────┬──────────────────────┬─────────┘             │
              │ consume              │ consume                │
    ┌─────────▼──────┐     ┌────────▼────────┐               │
    │payment-service │     │notification-svc │◄──────────────┘
    │  NestJS :3003  │     │  NestJS :3004   │  (also consumes
    │  /health       │     │  /health        │   payment.completed)
    │  /metrics      │     │  /metrics       │
    │  payment_db    │     │  notification_db│
    └──────┬─────────┘     └─────────────────┘
           │ Kafka publish
           │  "payment.completed"
           └──────► APACHE KAFKA (same broker)

┌─────────────────────────────────────────────────────────────────────┐
│                    DATA LAYER (per-service isolation)                 │
│  product_db  │  order_db  │  payment_db  │  notification_db          │
│  PostgreSQL  │  PostgreSQL│  PostgreSQL  │  PostgreSQL               │
│  TypeORM     │  TypeORM   │  TypeORM     │  TypeORM                  │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                    OBSERVABILITY LAYER                                │
│                                                                       │
│  Prometheus (scrapes /metrics from all services + Kafka + PG)        │
│  Grafana (dashboards over Prometheus data)                           │
│  Elasticsearch + Logstash + Kibana (ELK: structured log search)      │
│  Filebeat / Fluentd (log shipper from pods → Logstash)               │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                    DEPLOYMENT LAYER                                   │
│                                                                       │
│  Kubernetes (minikube / k3s)                                         │
│    Deployments, Services, ConfigMaps, Secrets, Ingress, HPA          │
│  Helm charts (one chart per service + infra charts)                  │
│  ArgoCD (GitOps: watches Git → applies Helm charts to cluster)       │
│  Ansible (provisions minikube/k3s, installs prerequisites)           │
│  GitLab CI/CD (build → test → push image → update chart values)      │
└─────────────────────────────────────────────────────────────────────┘
```

---

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| api-gateway | Single entry point; routes HTTP to downstream services; no business logic; no DB | NestJS + `@nestjs/axios` or `ClientsModule` HTTP proxy |
| product-service | Product catalog CRUD; stock tracking | NestJS + TypeORM + PostgreSQL |
| order-service | Order lifecycle (created → confirmed → cancelled); publishes Kafka events | NestJS + TypeORM + KafkaProducer + KafkaConsumer |
| payment-service | Mock payment processing; consumes order.created; publishes payment.completed | NestJS + TypeORM + KafkaConsumer + KafkaProducer |
| notification-service | Consumes all events; logs notifications; no external calls | NestJS + TypeORM + KafkaConsumer |
| Apache Kafka | Async event bus; decouples order/payment/notification | Kafka broker + Zookeeper or KRaft mode |
| PostgreSQL (x4) | Per-service persistent storage; enforces service data isolation | One PG instance per service, separate databases |
| Prometheus | Pull-based metrics collection from all `/metrics` endpoints | Prometheus scrape config + ServiceMonitor CRDs |
| Grafana | Metrics visualization and alerting | Dashboards over Prometheus datasource |
| ELK Stack | Centralized log aggregation and search | Elasticsearch + Logstash + Kibana + Filebeat sidecar |
| Helm | Kubernetes manifest templating and release management | One chart per microservice + infra charts |
| ArgoCD | GitOps continuous delivery; Git → cluster sync | App-of-Apps pattern |
| Ansible | Infrastructure automation (install minikube, kubectl, helm, argocd) | Playbooks for local cluster bootstrap |
| GitLab CI/CD | Build Docker images; run tests; push to registry; update Helm values | Pipeline: build → test → push → deploy trigger |

---

## Recommended Project Structure

```
k8s-ecommerce/
├── services/
│   ├── api-gateway/            # NestJS HTTP gateway (port 3000)
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   └── proxy/          # Route handlers that forward to services
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── product-service/        # NestJS CRUD service (port 3001)
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   └── product/        # product.controller, product.service, product.entity
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── order-service/          # NestJS + Kafka producer (port 3002)
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   └── order/          # order.controller, order.service, kafka.producer
│   │   ├── Dockerfile
│   │   └── package.json
│   ├── payment-service/        # NestJS + Kafka consumer+producer (port 3003)
│   │   └── src/ ...
│   └── notification-service/   # NestJS + Kafka consumer only (port 3004)
│       └── src/ ...
│
├── helm/
│   ├── api-gateway/            # Helm chart for api-gateway
│   ├── product-service/        # Helm chart for product-service
│   ├── order-service/
│   ├── payment-service/
│   ├── notification-service/
│   ├── kafka/                  # Kafka infra chart (bitnami/kafka wrapper)
│   ├── postgresql/             # PostgreSQL infra charts
│   ├── monitoring/             # Prometheus + Grafana (kube-prometheus-stack)
│   └── logging/                # ELK stack charts
│
├── k8s/                        # Raw Kubernetes manifests (non-Helm)
│   ├── argocd/
│   │   ├── app-of-apps.yaml    # Root ArgoCD Application
│   │   └── apps/               # One Application manifest per service
│   └── namespaces.yaml
│
├── ansible/
│   ├── playbooks/
│   │   ├── install-minikube.yml
│   │   ├── install-kubectl.yml
│   │   └── bootstrap-cluster.yml
│   └── inventory/
│
├── .gitlab-ci.yml              # GitLab CI/CD pipeline
├── docker-compose.yml          # Local dev (all services + deps)
├── docker-compose.override.yml # Dev overrides (volume mounts, hot reload)
└── .env.example                # All env vars documented, no real secrets
```

### Structure Rationale

- **services/**: Each service is an independent NestJS app with its own `package.json`. This allows independent builds, Docker images, and deployments. No shared `node_modules` at root — explicit isolation.
- **helm/**: One chart per service enables independent Helm release management. Infra charts (kafka, postgresql, monitoring) are separate from app charts so they can be versioned independently.
- **k8s/argocd/**: ArgoCD App-of-Apps pattern: a single root Application points to all child Application manifests. Each child Application manages one Helm release.
- **ansible/**: Playbooks focus on one-time cluster bootstrapping, not continuous deployment (that is ArgoCD's job).
- **.env.example**: Commit this; never commit `.env`. Each service reads from environment variables injected via Kubernetes ConfigMaps and Secrets.

---

## Architectural Patterns

### Pattern 1: API Gateway as HTTP Proxy (not a message broker client)

**What:** The api-gateway is a pure HTTP server that forwards requests to downstream services over HTTP. It does NOT connect to Kafka. It uses NestJS `HttpModule` (wrapping Axios) to forward requests.

**When to use:** When the client interface is REST/HTTP and downstream services also expose REST. Simpler than having the gateway speak Kafka to services.

**Trade-offs:** Simple to implement and debug; no Kafka dependency in the gateway. Synchronous — gateway waits for service response. Adds one network hop.

**Example:**
```typescript
// api-gateway/src/product/product.proxy.controller.ts
@Controller('products')
export class ProductProxyController {
  constructor(private readonly httpService: HttpService) {}

  @Get()
  findAll(): Observable<Product[]> {
    return this.httpService
      .get('http://product-service:3001/products')
      .pipe(map((res) => res.data));
  }
}
```

### Pattern 2: Per-Service Consumer Group (Kafka fan-out)

**What:** When order-service publishes to `order.created`, both payment-service and notification-service consume it independently — each in their own consumer group. Kafka delivers the event to every consumer group subscribed to the topic.

**When to use:** Any time multiple services need to react to the same event without coupling. This is the standard pattern for e-commerce order flows.

**Trade-offs:** Each service processes events at its own pace; events are buffered if a service is down. Risk of event duplication on restart — services must handle idempotency.

**Example:**
```typescript
// payment-service/src/payment/payment.consumer.ts
@Controller()
export class PaymentConsumer {
  @MessagePattern('order.created')  // NestJS Kafka transport
  async handleOrderCreated(@Payload() data: OrderCreatedEvent) {
    // process payment, then emit payment.completed
  }
}

// notification-service/src/notification/notification.consumer.ts
@Controller()
export class NotificationConsumer {
  @MessagePattern('order.created')
  async handleOrderCreated(@Payload() data: OrderCreatedEvent) {
    // log notification — separate consumer group
  }
}
```

### Pattern 3: Database-per-Service (enforced isolation)

**What:** Each service owns its own PostgreSQL database and schema. No service queries another service's database. Cross-service data needs go through API calls or Kafka events.

**When to use:** Always, in a microservice architecture. This is non-negotiable if services need independent deployability.

**Trade-offs:** Joins across service boundaries become API calls or event-driven denormalization. More databases to manage. Eliminates cross-service coupling at the data layer.

### Pattern 4: ArgoCD App-of-Apps for GitOps

**What:** A single root ArgoCD `Application` resource manages N child `Application` resources (one per service). The root application syncs the child manifests from Git. Each child application syncs its Helm chart.

**When to use:** Any multi-service Kubernetes deployment where each service should be independently deployable but managed from a single Git repo.

**Trade-offs:** Requires ArgoCD installed in the cluster first (bootstrapping problem). Slightly more ArgoCD manifest overhead. Pays off immediately for anything beyond 2 services.

**Example manifest layout:**
```
k8s/argocd/app-of-apps.yaml          # Root Application → watches k8s/argocd/apps/
k8s/argocd/apps/product-service.yaml # Child Application → watches helm/product-service/
k8s/argocd/apps/order-service.yaml
...
```

### Pattern 5: NestJS Module Anatomy (per service)

**What:** Each service follows a consistent NestJS module structure: root AppModule imports one domain module. Domain module contains controller, service, entity, and optionally a Kafka consumer/producer.

**When to use:** Always. Consistency across services reduces cognitive overhead.

**Example (order-service):**
```typescript
// order.module.ts
@Module({
  imports: [
    TypeOrmModule.forFeature([Order]),
    ClientsModule.register([{
      name: 'KAFKA_SERVICE',
      transport: Transport.KAFKA,
      options: { client: { brokers: ['kafka:9092'] }, consumer: { groupId: 'order-consumer' } },
    }]),
  ],
  controllers: [OrderController, OrderConsumer],
  providers: [OrderService],
})
export class OrderModule {}
```

---

## Data Flow

### Synchronous Request Flow (HTTP)

```
Client (HTTP GET /products)
    |
    v
Ingress (nginx) :80
    |
    v
api-gateway :3000
    | HTTP GET http://product-service:3001/products
    v
product-service :3001
    | TypeORM query
    v
product_db (PostgreSQL)
    |
    v (rows)
product-service
    |
    v (JSON response)
api-gateway
    |
    v (JSON response)
Client
```

### Asynchronous Event Flow (Kafka)

```
Client (HTTP POST /orders)
    |
    v
api-gateway  →  order-service :3002
                    |
                    | 1. INSERT order to order_db (status=PENDING)
                    v
                order_db
                    |
                    | 2. KafkaProducer.emit("order.created", { orderId, items, amount })
                    v
           KAFKA BROKER (topic: order.created)
               /        \
              /          \
             v            v
    payment-service    notification-service
    (group: payment)   (group: notification)
         |                    |
         | process payment    | log notification
         v                    v
    payment_db           notification_db
         |
         | KafkaProducer.emit("payment.completed", { orderId, status })
         v
    KAFKA BROKER (topic: payment.completed)
         /        \
        /          \
       v            v
order-service    notification-service
(group: order)   (group: notification-2)
      |
      | UPDATE order status → CONFIRMED
      v
order_db
```

### Observability Data Flow

```
All pods expose GET /metrics (Prometheus text format)
    |
    v (scrape every 15s)
Prometheus (in-cluster)
    |
    v (PromQL queries)
Grafana (dashboards)

All pods write logs to stdout (JSON structured)
    |
    v (Filebeat DaemonSet reads from /var/log/containers/)
Logstash (parse, enrich)
    |
    v
Elasticsearch (index)
    |
    v (KQL queries)
Kibana (log search / dashboards)
```

### Key Data Flows Summary

1. **Browse + order flow:** Client → Gateway → product-service (read catalog) | order-service (place order) → Kafka fan-out → payment + notification
2. **Payment confirmation:** payment-service → Kafka → order-service (status update) + notification-service (log)
3. **CI/CD flow:** Git push → GitLab CI builds image → pushes to registry → updates Helm values.yaml in Git → ArgoCD detects change → syncs Helm release to cluster
4. **Cluster bootstrap flow:** Ansible runs once → provisions minikube/k3s → installs ArgoCD → applies root App-of-Apps → ArgoCD deploys everything else

---

## Component Boundaries (What Talks to What)

| Caller | Callee | Protocol | Direction | Notes |
|--------|--------|----------|-----------|-------|
| Client | api-gateway | HTTP | sync | Only external entry point |
| api-gateway | product-service | HTTP | sync | GET/POST/PUT/DELETE products |
| api-gateway | order-service | HTTP | sync | POST /orders, GET /orders/:id |
| api-gateway | payment-service | HTTP | sync | GET /payments/:id (status check only) |
| api-gateway | notification-service | — | none | Gateway never calls notification directly |
| order-service | Kafka `order.created` | Kafka publish | async | Triggers payment + notification |
| payment-service | Kafka `order.created` | Kafka consume | async | Reacts to new orders |
| notification-service | Kafka `order.created` | Kafka consume | async | Logs order notification |
| payment-service | Kafka `payment.completed` | Kafka publish | async | Signals payment outcome |
| order-service | Kafka `payment.completed` | Kafka consume | async | Updates order status |
| notification-service | Kafka `payment.completed` | Kafka consume | async | Logs payment notification |
| Prometheus | All services `/metrics` | HTTP scrape | pull | Every 15s |
| Filebeat | Pod stdout logs | file read | push | DaemonSet per node |
| ArgoCD | Helm charts in Git | Git poll/webhook | pull | Continuous sync |
| GitLab CI | Container registry | Docker push | push | On main branch merge |

---

## Suggested Build Order (Phase Dependencies)

Build order is dictated by: (a) what has no dependencies, (b) what unlocks other components.

```
1. FOUNDATION
   docker-compose.yml (all services + deps in one command)
   ├── Kafka + Zookeeper container
   └── 4x PostgreSQL containers (one per service)

2. LEAF SERVICES (no Kafka dependency, no downstream callers)
   product-service  ← start here: pure CRUD, no events
   notification-service ← Kafka consumer only, no producer

3. EVENT-PRODUCING SERVICES (depend on Kafka being up)
   order-service ← publishes to Kafka, needs Kafka + order_db
   payment-service ← consumes + publishes, needs Kafka + payment_db

4. API GATEWAY (depends on all 4 services being up)
   api-gateway ← routes to all 4; final piece of the application

5. KUBERNETES MANIFESTS (depends on working Docker images)
   Raw K8s YAML (Deployment, Service, ConfigMap, Ingress, HPA)
   per service + Kafka + PostgreSQL

6. HELM CHARTS (depends on working K8s manifests)
   Templatize manifests into Helm charts per service

7. CI/CD PIPELINE (depends on working Helm charts + Docker builds)
   GitLab CI: build → test → push image → update Helm values

8. GITOPS (depends on Helm charts + CI pipeline)
   ArgoCD + App-of-Apps: auto-sync from Git to cluster

9. INFRASTRUCTURE AUTOMATION (independent, can be done any time after step 5)
   Ansible: playbooks to provision clean cluster, install ArgoCD

10. OBSERVABILITY (best done after services are stable)
    Prometheus + Grafana: scrape /metrics, build dashboards
    ELK Stack: ship logs from pods to Elasticsearch

11. LOAD TESTING (last — validates the complete stack)
    k6 scripts: test order flow end-to-end under load
```

---

## Scaling Considerations

| Scale | Architecture Adjustments |
|-------|--------------------------|
| Local demo (1 user) | Single replica per service, docker-compose for dev, minikube for K8s demo |
| 100 concurrent users | HPA on api-gateway and order-service (CPU-based); Kafka handles burst buffering |
| 1000 concurrent users | Scale payment-service replicas (Kafka partitions enable parallel consumers); add PG connection pooling (PgBouncer) |
| 10k+ concurrent users | This is a portfolio project — do not over-engineer. Note HPA config exists; real scaling would need cloud PG and managed Kafka. |

### Scaling Priorities

1. **First bottleneck:** api-gateway CPU — HPA scales replicas horizontally (stateless, no DB)
2. **Second bottleneck:** order-service DB writes — PG connection pool saturation, add PgBouncer sidecar
3. **Third bottleneck:** Kafka consumer lag — add partitions + increase payment-service replicas (Kafka consumer group auto-rebalances)

---

## Anti-Patterns

### Anti-Pattern 1: Shared Database

**What people do:** Have order-service and payment-service share a single PostgreSQL instance and directly JOIN across tables.
**Why it's wrong:** Eliminates independent deployability; schema migrations in one service break another; tight coupling.
**Do this instead:** One database per service. Use Kafka events to propagate state changes. Accept eventual consistency.

### Anti-Pattern 2: Synchronous Chaining Through the Gateway

**What people do:** API gateway calls order-service, which synchronously calls payment-service, which synchronously calls notification-service — all in one request.
**Why it's wrong:** One slow service blocks the entire chain; failure anywhere fails the whole request; O(n) latency.
**Do this instead:** Gateway calls order-service synchronously (creates order with PENDING status). Order-service emits Kafka event. Payment and notification react asynchronously. Client polls or uses webhooks for status.

### Anti-Pattern 3: Fat Gateway with Business Logic

**What people do:** Put authentication, product availability checks, pricing rules, discount logic into the API gateway.
**Why it's wrong:** Gateway becomes a monolith in disguise; defeats the purpose of microservices; hard to test in isolation.
**Do this instead:** Gateway only routes and (optionally) authenticates. All business logic stays in domain services.

### Anti-Pattern 4: Hardcoded Service URLs in Code

**What people do:** `const url = 'http://localhost:3001'` in api-gateway source code.
**Why it's wrong:** Cannot run in Kubernetes (wrong hostname), cannot change environments without rebuilding.
**Do this instead:** Read service URLs from environment variables. In Kubernetes, use Kubernetes DNS names (e.g., `http://product-service:3001`) injected via ConfigMap.

### Anti-Pattern 5: No Health Endpoints Before K8s Deployment

**What people do:** Skip `/health` endpoint implementation, try to deploy to Kubernetes, wonder why readiness probes fail and pods loop.
**Why it's wrong:** Kubernetes readiness and liveness probes require health endpoints. Without them, K8s cannot manage pod lifecycle.
**Do this instead:** Implement `/health` (readiness + liveness) and `/metrics` as the first thing in each service, before writing any domain logic.

---

## Integration Points

### Internal Service Communication

| Boundary | Protocol | Pattern | Notes |
|----------|----------|---------|-------|
| Client ↔ api-gateway | HTTP/REST | Synchronous request/response | Nginx Ingress terminates TLS (if configured) |
| api-gateway ↔ product-service | HTTP | Proxy forward (HttpService) | Kubernetes DNS resolution |
| api-gateway ↔ order-service | HTTP | Proxy forward | Returns 202 Accepted for async order flow |
| order-service ↔ Kafka | Kafka | Producer: emit event | NestJS `@nestjs/microservices` Kafka transport |
| payment-service ↔ Kafka | Kafka | Consumer + Producer | One consumer group per service |
| notification-service ↔ Kafka | Kafka | Consumer only | Separate consumer group from payment |
| All services ↔ PostgreSQL | TCP | TypeORM connection pool | `pg` driver; one DB per service |

### External / Infrastructure Integration

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Kafka (Bitnami Helm chart) | Internal cluster DNS: `kafka:9092` | Use KRaft mode (Kafka 3.3+) to avoid Zookeeper |
| PostgreSQL (Bitnami Helm chart) | Internal cluster DNS: `postgresql:5432` | Separate Helm release per service or one PG with multiple databases |
| Prometheus | ServiceMonitor CRD scrapes `/metrics` | Install via `kube-prometheus-stack` Helm chart |
| Grafana | Datasource: Prometheus (internal DNS) | Pre-built dashboards: NestJS app metrics, Kafka consumer lag |
| Elasticsearch | Filebeat DaemonSet → Logstash → ES | ELK via `elastic/elasticsearch` + `elastic/kibana` Helm charts |
| ArgoCD | Watches Git repo; applies Helm charts | Install ArgoCD first via Ansible playbook |
| GitLab CI/CD | `.gitlab-ci.yml` → build/push/deploy | Uses GitLab Container Registry for Docker images |

---

## Sources

- [NestJS Microservices Documentation](https://docs.nestjs.com/microservices/basics) — transport layer, ClientsModule, MessagePattern (HIGH confidence)
- [NestJS Kafka Transport](https://docs.nestjs.com/microservices/kafka) — Kafka consumer groups, producer configuration (HIGH confidence)
- [Harness: Microservices with NestJS, Kafka, and TypeScript](https://www.harness.io/blog/microservices-with-nestjs-kafka-and-typescript) — producer/consumer patterns (MEDIUM confidence)
- [Build an API Gateway with NestJS](https://dev.to/thisdotmedia/build-an-api-gateway-with-nestjs-in-10-minutes-16db) — ClientsModule, ClientProxy, send() pattern (MEDIUM confidence)
- [ArgoCD App-of-Apps Pattern — CNCF](https://www.cncf.io/blog/2025/10/07/managing-kubernetes-workloads-using-the-app-of-apps-pattern-in-argocd-2/) — GitOps pattern for multi-service deployments (HIGH confidence)
- [ArgoCD Best Practices](https://argo-cd.readthedocs.io/en/stable/user-guide/best_practices/) — official ArgoCD documentation (HIGH confidence)
- [NestJS Monorepo — CLI Docs](https://docs.nestjs.com/cli/monorepo) — apps/libs project structure (HIGH confidence)
- [Kafka and Microservices — consumer groups explained](https://medium.com/@nemagan/kafka-and-microservices-implementing-an-event-driven-microservices-architecture-e3c5bba0513f) — fan-out pattern via consumer groups (MEDIUM confidence)
- [Full-Stack Observability: Prometheus + Grafana + ELK](https://devops-by-bhavya.hashnode.dev/full-stack-observability-on-aws-eks-prometheus-grafana-and-elk-with-helm) — observability stack architecture (MEDIUM confidence)
- [Building Scalable E-Commerce with Microservices, Kafka, Kubernetes](https://www.opensourceforu.com/2025/08/building-scalable-ecommerce-platform-microservices-kafka-kubernetes/) — domain-specific architecture reference (MEDIUM confidence)

---

*Architecture research for: NestJS microservice e-commerce platform on Kubernetes*
*Researched: 2026-03-05*

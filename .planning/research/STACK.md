# Stack Research

**Domain:** NestJS microservice e-commerce platform on Kubernetes
**Researched:** 2026-03-05
**Confidence:** HIGH (all versions verified against npm registry; ecosystem choices cross-referenced with official docs and 2025 community sources)

---

## Recommended Stack

### Core Framework — NestJS Services

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| @nestjs/core | 11.1.15 | NestJS IoC container and runtime | v11 is the current stable major. Introduced Express v5 compatibility, faster module-key generation, improved Kafka transporter in @nestjs/microservices. All five services build on this. |
| @nestjs/common | 11.1.15 | Decorators, pipes, guards, interceptors | Core building block — same version as @nestjs/core. Always pin to identical version. |
| @nestjs/platform-express | 11.1.15 | HTTP adapter (Express under NestJS) | Default adapter; Express v5 is now bundled in NestJS 11. Fastify is an alternative but Express has broader middleware ecosystem (http-proxy-middleware). |
| typescript | 5.9.3 | Language | NestJS requires TypeScript. v5 gives `const` type parameters, improved inference. Do NOT use 4.x; NestJS 11 decorators require 5+. |
| reflect-metadata | 0.2.2 | Decorator metadata (required by NestJS) | Mandatory polyfill for TypeScript decorators used by NestJS DI system. |
| rxjs | 7.8.2 | Observable streams, used internally by NestJS microservices | NestJS 11 uses RxJS 7. Do NOT mix RxJS 6 (breaking API). |
| Node.js | 20 LTS | Runtime | NestJS 11 requires Node.js 16+ minimum but 20 LTS is recommended for production. Node 22 LTS also supported. Node 18 is EOL in April 2025 — use 20 or 22. |

### Microservices Transport — Kafka

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| @nestjs/microservices | 11.1.15 | NestJS Kafka/TCP/Redis transport layer | The official NestJS microservices abstraction. Uses KafkaJS under the hood. In NestJS 11 the Kafka transporter received significant reliability improvements and can now accept options from the DI container. |
| kafkajs | 2.2.4 | Underlying Kafka client (pulled in by @nestjs/microservices) | You interact with it indirectly through NestJS decorators (@MessagePattern, @EventPattern, ClientKafka). Pin to 2.x — kafkajs 2 is the stable release that @nestjs/microservices v11 requires. |
| Apache Kafka | 3.7+ (KRaft) | Message broker | As of Kafka 4.0, ZooKeeper support is fully removed. Use KRaft mode (no ZooKeeper). For local Docker Compose, use `confluentinc/cp-kafka` or `apache/kafka` image with KRaft env vars — no ZooKeeper container needed. |

### Database — Per-Service PostgreSQL with TypeORM

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| @nestjs/typeorm | 11.0.0 | NestJS module wrapping TypeORM | First-class NestJS integration. Provides `TypeOrmModule.forRoot()` / `forFeature()` for repository injection. Matches NestJS 11 peer dependency. |
| typeorm | 0.3.28 | ORM — entities, migrations, repository pattern | 0.3.x is the current stable line. The project uses DataSource API (not the deprecated ormconfig.json from 0.2). Works with NestJS decorator-style entities. WARNING: TypeORM does not follow semver — even patch releases can contain breaking changes. Pin to exact version. |
| pg | 8.20.0 | PostgreSQL driver (required by TypeORM) | The only supported PostgreSQL driver for TypeORM. Must be installed alongside typeorm. |

### API Documentation

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| @nestjs/swagger | 11.2.6 | OpenAPI (Swagger) spec generation | Auto-generates Swagger UI from NestJS decorators. Satisfies the project requirement that every HTTP service exposes Swagger docs at `/api`. The Swagger CLI plugin reduces decorator boilerplate via `@ApiProperty()` inference. |
| swagger-ui-express | (bundled) | Swagger UI renderer | Included transitively by @nestjs/swagger — no separate install needed when using platform-express. |

### Health Checks

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| @nestjs/terminus | 11.1.1 | Liveness and readiness health checks at `/health` | Official NestJS health check module. Provides `TypeOrmHealthIndicator`, `HttpHealthIndicator`, `MemoryHealthIndicator`. Kubernetes readiness/liveness probes consume this endpoint. Do NOT write custom health endpoints by hand. |

### Metrics — Prometheus

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| @willsoto/nestjs-prometheus | 6.0.2 | NestJS Prometheus metrics module | Registers a `/metrics` endpoint and exposes Node.js default metrics automatically. Supports Counter, Gauge, Histogram, Summary. The most widely used NestJS-specific Prometheus wrapper. |
| prom-client | 15.1.3 | Underlying Prometheus client library | Used directly when custom metrics are needed. @willsoto/nestjs-prometheus wraps this — install both. |

### Configuration & Validation

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| @nestjs/config | 4.0.3 | .env loading via ConfigService | Official NestJS config module. Wraps dotenv. Provides typed `ConfigService` with validation. Enables `forRoot({ isGlobal: true })` so all modules share config without re-importing. |
| class-validator | 0.15.1 | DTO validation via decorators | Standard in the NestJS ecosystem. Integrated with the `ValidationPipe`. Use `@IsString()`, `@IsNumber()`, `@IsNotEmpty()` etc. on DTOs. |
| class-transformer | 0.5.1 | Object transformation (plain object ↔ class instance) | Required alongside class-validator for `plainToInstance` in pipes. Always install together. |
| @nestjs/mapped-types | 2.1.0 | `PartialType`, `PickType`, `OmitType` for DTO inheritance | Reduces DTO boilerplate — `UpdateProductDto extends PartialType(CreateProductDto)`. Required for `@nestjs/swagger` mapped type helpers. |

### API Gateway — HTTP Proxying

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| http-proxy-middleware | 3.0.5 | HTTP request forwarding in the API Gateway service | The API Gateway service proxies requests to downstream services over HTTP. http-proxy-middleware integrates with NestJS/Express middleware. Use the dedicated controller pattern (not the main.ts approach) to stay within NestJS's DI model. `fixRequestBody` option is required to avoid request body corruption. |
| @nestjs/axios | 4.0.1 | HTTP client for service-to-service calls | Use when the gateway needs to aggregate/transform responses before returning them (not raw proxy). Wraps axios with RxJS Observables and NestJS DI. |

### Logging — Structured Logs for ELK Ingestion

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| winston | 3.19.0 | Structured JSON logger | Outputs JSON format required by Filebeat/Logstash ingestion. Supports log levels, transports, and metadata enrichment (service name, correlationId). |
| nest-winston | 1.10.2 | Winston integration as NestJS Logger | Replaces NestJS's default logger with Winston so all NestJS-internal logs (bootstrap, request lifecycle) also go through Winston in JSON format. |

---

## Infrastructure Stack

### Containerization

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Docker | 27+ | Container runtime | Multi-stage Dockerfiles recommended: `builder` stage runs `tsc` / `nest build`; `runner` stage uses `node:20-alpine` for a minimal image. Keeps final images under 200MB. |
| Docker Compose | v2 (2.x) | Local development orchestration | Compose v2 (the `docker compose` plugin, not standalone `docker-compose` v1) is the current standard. Defines all 5 NestJS services + PostgreSQL instances + Kafka (KRaft, no ZooKeeper) + Kafdrop/Kafka UI. |

### Kubernetes

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Kubernetes | 1.30+ | Container orchestration | Target local K8s (minikube or k3s). K8s 1.30 is the current stable. Use Deployment + Service + ConfigMap + Ingress + HPA per service as specified in the project requirements. |
| minikube | 1.33+ | Local single-node Kubernetes | Easiest for development. `minikube start --cpus=4 --memory=8g`. Supports LoadBalancer via `minikube tunnel`. Preferred for developers new to K8s. |
| k3s | 1.30+ | Lightweight production-like K8s | Better choice when automating cluster setup with Ansible or running on actual VM/server. k3s-ansible (official k3s-io/k3s-ansible) is the standard Ansible approach. Use for multi-node local cluster scenarios. |
| kubectl | 1.30+ | Kubernetes CLI | Match kubectl version to cluster version (within 1 minor version). |
| NGINX Ingress Controller | 1.11+ | Ingress routing | Standard ingress for both minikube (`minikube addons enable ingress`) and k3s (via Helm). Routes external traffic to api-gateway service. |

### Helm

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Helm | 3.16+ | Kubernetes package manager | Helm 3 (no Tiller). Each service gets its own chart in `helm/[service-name]/`. Standard structure: `Chart.yaml`, `values.yaml`, `templates/deployment.yaml`, `templates/service.yaml`, `templates/ingress.yaml`, `templates/hpa.yaml`. Store per-environment overrides in `values-dev.yaml`, `values-prod.yaml`. |

### GitOps — ArgoCD

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| ArgoCD | 2.12+ | GitOps continuous delivery | Watches a Git repo for Helm chart changes and syncs to the cluster. Use the Application CRD manifest pattern (`argocd/application.yaml`). Separate the config repo from the app source repo is best practice, but for a portfolio project a single repo with `helm/` subdirectory is acceptable. Deploy ArgoCD itself via the official install manifest or Helm chart. |

### CI/CD — GitLab

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| GitLab CI/CD | — | Build, test, containerize pipeline | `.gitlab-ci.yml` at repo root. Standard stages: `lint` → `test` → `build` → `push` → `deploy`. Use Docker-in-Docker (dind) or Kaniko for image builds. Tag images with `$CI_COMMIT_SHORT_SHA` for traceability. Push to GitLab Container Registry (`$CI_REGISTRY`). Use `needs:` (DAG) to parallelize service builds. Cache `node_modules` and Docker layers. |

### Ansible

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Ansible | 2.17+ | K8s cluster provisioning automation | Playbooks to install k3s or configure minikube, install Helm, deploy ArgoCD, configure ingress. For k3s, the official `k3s-io/k3s-ansible` playbook is the community standard — clone and customize rather than writing from scratch. Requires Ansible 2.11+ and `netaddr` Python package. |

### Monitoring Stack

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| kube-prometheus-stack | 82.9.0 (Helm chart) | Prometheus + Grafana + Alertmanager bundled | Single Helm chart deploys the full monitoring stack. Includes Prometheus Operator, node-exporter, kube-state-metrics, Grafana with pre-built K8s dashboards, and Alertmanager. Install in `monitoring` namespace. The `/metrics` endpoints on all NestJS services are scraped by Prometheus via ServiceMonitor CRDs. |
| Prometheus | 2.x (bundled in kube-prometheus-stack) | Metrics collection and storage | Scrapes all NestJS `/metrics` endpoints. Configure ServiceMonitor or PodMonitor resources to target each service. |
| Grafana | 11.x (bundled in kube-prometheus-stack) | Metrics visualization and dashboards | Import the official "Node.js Application" dashboard (Grafana ID: 11159) and "Kubernetes Cluster" dashboard (Grafana ID: 315) for immediate value. |

### Centralized Logging — ELK

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Elasticsearch | 8.x | Log storage, indexing, and search | The storage backend for all service logs. Deploy via the official Elastic Helm charts (`elastic/elasticsearch`). Use `8.x` for compatibility with Kibana 8. |
| Logstash | 8.x | Log pipeline, transformation, enrichment | Receives logs from Filebeat, parses and enriches them (adds K8s metadata), routes to Elasticsearch. Alternative: use Elasticsearch ingest pipelines directly to skip Logstash for simpler setups. |
| Kibana | 8.x | Log visualization and search UI | The Discover UI for querying JSON logs from Elasticsearch. Pin to same major version as Elasticsearch (always 8.x ↔ 8.x). |
| Filebeat | 8.x | Log shipper — DaemonSet on each K8s node | Collects container logs from `/var/log/containers/*.log` and ships to Logstash or Elasticsearch. Deploy as DaemonSet. Filebeat is preferred over Fluent Bit here because the stack is ELK-native and Filebeat has tight Kibana/Elasticsearch integration. |

### Load Testing

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| k6 | 1.0+ | Load and performance testing | k6 1.0 was released May 2025. JavaScript-based test scripts (`k6/scripts/`). Supports ramping VUs, thresholds, scenario composition. Has a Grafana-native dashboard (k6-to-Prometheus via `K6_PROMETHEUS_RW_SERVER_URL` remote write) for real-time monitoring during tests. Lightweight — low resource footprint per VU. |

---

## Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @nestjs/testing | 11.1.15 | Unit test utilities (Test.createTestingModule) | All services — unit tests for controllers and services |
| jest | 30.2.0 | Test runner | NestJS default test runner. All services come pre-configured with jest |
| @types/jest | 30.0.0 | Jest TypeScript types | Dev dependency in every service |
| supertest | 7.2.2 | HTTP integration test utility | E2E tests (`*.e2e-spec.ts`) in each service |
| ts-node | 10.9.2 | TypeScript execution (for TypeORM migrations CLI) | Run TypeORM migrations: `ts-node -r tsconfig-paths/register node_modules/.bin/typeorm migration:run` |
| tsconfig-paths | (included with @nestjs/cli) | Path alias resolution for ts-node | Required to run TypeORM migration CLI with `@/` path aliases |
| @swc/core | 1.15.18 | Fast TypeScript transpiler for tests | Optional but recommended: replaces `ts-jest` with SWC for 10–20x faster test runs. Configure in `nest-cli.json` with `"builder": "swc"`. |
| @nestjs/cli | 11.x | NestJS project scaffolding and build | Global dev tool. `nest generate`, `nest build`. Use `nest build --webpack` for production builds. |

---

## Development Tools

| Tool | Purpose | Notes |
|------|---------|-------|
| ESLint | TypeScript linting | NestJS projects ship with `@nestjs/eslint-config`. Run `eslint --ext .ts src/` in CI. |
| Prettier | Code formatting | NestJS default config uses 2-space indent, single quotes. Add `.prettierrc` at root. |
| Docker Desktop / Rancher Desktop | Container runtime for local dev | Required for Docker Compose local dev. Rancher Desktop is a free alternative to Docker Desktop on Windows. |
| Kafdrop or kafka-ui | Kafka topic browser | Add as a service in Docker Compose for local debugging. Kafdrop: `obsidiandynamics/kafdrop:latest`. No production use needed. |
| pgAdmin or TablePlus | PostgreSQL GUI | Connect to individual service databases during local development. |
| Lens / k9s | Kubernetes dashboard CLI | k9s is the faster terminal-based K8s dashboard. Use for inspecting pods, logs, and resource states. |

---

## Installation (Per NestJS Service)

```bash
# Core NestJS
npm install @nestjs/common @nestjs/core @nestjs/platform-express reflect-metadata rxjs

# Microservices + Kafka
npm install @nestjs/microservices kafkajs

# Database
npm install @nestjs/typeorm typeorm pg

# API docs
npm install @nestjs/swagger

# Health + Metrics
npm install @nestjs/terminus @willsoto/nestjs-prometheus prom-client

# Config + Validation
npm install @nestjs/config class-validator class-transformer @nestjs/mapped-types

# Logging (structured JSON)
npm install winston nest-winston

# API Gateway only — HTTP proxying
npm install http-proxy-middleware @nestjs/axios

# Dev dependencies
npm install -D typescript @nestjs/cli @nestjs/testing jest @types/jest supertest ts-node
```

---

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| TypeORM | Prisma | Prisma is better DX for greenfield projects without complex relationships. TypeORM is chosen here because it is the NestJS default, matches the project requirement explicitly, and decorator-based entities fit the Angular-style NestJS architecture. |
| TypeORM | Drizzle ORM | Drizzle is the fastest-growing 2025 ORM with excellent type-safety. Use it for new projects not already committed to TypeORM. Not appropriate here — project specifies TypeORM. |
| @willsoto/nestjs-prometheus | Manual prom-client setup | Use manual setup if you need advanced custom metric pipelines. The wrapper is sufficient for standard /metrics endpoint + custom counters/histograms. |
| http-proxy-middleware | @nestjs/microservices TCP transport | Use TCP transport if the gateway needs to talk to services over NestJS's internal binary protocol. HTTP proxying is chosen here because it's transparent, debuggable, and compatible with Swagger/REST clients. |
| Filebeat | Fluent Bit | Use Fluent Bit if you need a multi-destination log shipper (non-ELK) or need very low memory footprint. Filebeat is chosen because it has first-class Kibana/Elasticsearch integration and the stack is fully ELK. |
| kube-prometheus-stack (Helm) | Raw Prometheus manifests | Use raw manifests only if you need very granular control and have the ops experience. The Helm chart bundles everything correctly with sensible defaults. |
| ArgoCD | Flux | Both are solid GitOps tools. ArgoCD has a better UI and simpler Application CRD model for portfolio demos. Flux is more operator-native. |
| KRaft Kafka (no ZooKeeper) | Kafka + ZooKeeper | ZooKeeper mode is deprecated as of Kafka 3.5 and fully removed in Kafka 4.0. Never start new projects with ZooKeeper mode. |
| Docker Compose v2 | docker-compose v1 (standalone) | docker-compose v1 is EOL. Use `docker compose` (v2 plugin) for all commands. |

---

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| ZooKeeper with Kafka | Removed in Kafka 4.0, adds complexity, requires extra container | KRaft mode (Kafka 3.6+ or 4.0+) — single broker handles both metadata and client requests |
| TypeORM ormconfig.json / ormconfig.ts | Deprecated since TypeORM 0.3. Does not work with TypeORM 0.3.x DataSource API | `DataSource` object in `data-source.ts`, injected via `TypeOrmModule.forRoot({ ...dataSource.options })` |
| @nestjs/mongoose | This project uses PostgreSQL, not MongoDB | TypeORM + pg |
| Sequelize / @nestjs/sequelize | Less TypeScript-native than TypeORM, worse decorator integration with NestJS | TypeORM 0.3 |
| Helmet v4 (if adding auth later) | Incompatible with Express v5 (used in NestJS 11) | Helmet v8+ (Express v5 compatible) |
| RxJS 6 | NestJS 11 requires RxJS 7. Version mismatch causes Observable type errors | rxjs@7.8.2 |
| @types/express v4 | NestJS 11 + Express v5 requires @types/express v5 | @types/express@5.x |
| docker-compose (v1) CLI | EOL, not maintained. `docker-compose` v1 syntax differs from v2 | `docker compose` (v2 plugin built into Docker Desktop/Engine) |
| NestJS without `ValidationPipe` globally | Incoming DTOs are not validated unless ValidationPipe is bound globally in main.ts | `app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }))` |
| Logstash for log forwarding only | Logstash is heavy (JVM). If all you need is log shipping, Logstash adds 512MB+ RAM overhead | Use Filebeat → Elasticsearch ingest pipeline to skip Logstash; only add Logstash when complex transformations are needed |

---

## Stack Patterns by Variant

**If running on minikube (single developer machine):**
- Enable NGINX ingress addon: `minikube addons enable ingress`
- Use `minikube tunnel` to expose LoadBalancer services
- Allocate at least 4 CPUs and 8GB RAM: `minikube start --cpus=4 --memory=8192`
- The full stack (5 NestJS services + PostgreSQL x5 + Kafka + Prometheus + Grafana + ELK) requires 12GB+ RAM on K8s — run monitoring and ELK stacks optionally

**If running on k3s (VM or local server via Ansible):**
- Use k3s-io/k3s-ansible for automated provisioning
- k3s includes Traefik ingress by default — either keep Traefik or disable it and install NGINX ingress
- k3s is more production-representative than minikube, preferred for the portfolio demo

**If building the API Gateway service:**
- Use `http-proxy-middleware` with the dedicated controller pattern (not main.ts middleware injection)
- Set `fixRequestBody: true` in proxy options to avoid body parsing issues
- Route pattern: `GET /products/*` → `http://product-service:3001/*`
- Do NOT use NestJS TCP transport for gateway→service calls — HTTP keeps each service independently testable with curl/Postman

**If structuring Kafka topics:**
- Use KRaft single-broker for local dev (simpler, no ZooKeeper)
- Topic naming: `order.created`, `payment.completed` (dot-separated domain.event)
- Use `@EventPattern()` (fire-and-forget) not `@MessagePattern()` (request-reply) for the event flows in this project
- Enable `allowAutoTopicCreation: true` only in development; create topics explicitly in production Helm/K8s init containers

---

## Version Compatibility Matrix

| Package | Compatible With | Notes |
|---------|-----------------|-------|
| @nestjs/core@11.x | Node.js 20 LTS or 22 LTS | Node 18 is EOL April 2025; avoid. Node 16/17 not supported by NestJS 11. |
| @nestjs/core@11.x | rxjs@7.x | NestJS 11 is incompatible with rxjs@6.x |
| @nestjs/core@11.x | @types/express@5.x | NestJS 11 ships Express v5 internally; @types/express v4 causes type conflicts |
| @nestjs/typeorm@11.x | typeorm@0.3.x | @nestjs/typeorm v11 requires typeorm 0.3.x. typeorm 0.2.x is incompatible. |
| typeorm@0.3.x | pg@8.x | pg v7 not supported. Use pg@8.x. |
| @nestjs/microservices@11.x | kafkajs@2.x | NestJS 11 microservices peer-requires kafkajs 2.x. kafkajs 1.x is incompatible. |
| @nestjs/swagger@11.x | @nestjs/core@11.x | Always match @nestjs/swagger major to @nestjs/core major |
| @nestjs/terminus@11.x | @nestjs/core@11.x | Always match terminus major to NestJS major |
| kube-prometheus-stack Helm chart | Kubernetes 1.25+ | Chart 82.x requires K8s 1.25+. Compatible with K8s 1.30 target. |
| Elasticsearch 8.x | Kibana 8.x | Never mix major versions in ELK stack (e.g., ES 8 + Kibana 7 = broken). |
| Elasticsearch 8.x | Filebeat 8.x | Always match Filebeat major to Elasticsearch major. |

---

## Sources

- npm registry (live, 2026-03-05) — version numbers for all packages verified via `npm view`
- [NestJS 11 announcement — Trilon Consulting](https://trilon.io/blog/announcing-nestjs-11-whats-new) — NestJS 11 breaking changes, Express v5, Kafka transporter improvements (HIGH confidence)
- [NestJS docs: Microservices/Kafka](https://docs.nestjs.com/microservices/kafka) — @nestjs/microservices + KafkaJS integration (HIGH confidence)
- [NestJS docs: OpenAPI](https://docs.nestjs.com/openapi/introduction) — @nestjs/swagger usage (HIGH confidence)
- [NestJS docs: Terminus health checks](https://docs.nestjs.com/recipes/terminus) — @nestjs/terminus usage (HIGH confidence)
- [kube-prometheus-stack on ArtifactHub](https://artifacthub.io/packages/helm/prometheus-community/kube-prometheus-stack) — chart version 82.9.0 confirmed (HIGH confidence)
- [k3s-io/k3s-ansible GitHub](https://github.com/k3s-io/k3s-ansible) — Ansible k3s provisioning standard (MEDIUM confidence)
- [Running Kafka KRaft mode on Docker — SayBackend, Jan 2025](https://www.saybackend.com/blog/2025-jan-kafka-docker-kraft-mode/) — KRaft no-ZooKeeper setup (MEDIUM confidence)
- [Kafka 4.0 KRaft Docker Compose — Medium, 2025](https://medium.com/@kinneko-de/kafka-4-kraft-docker-compose-874d8f1ffd9b) — Kafka 4 removes ZooKeeper entirely (MEDIUM confidence)
- [Fluent Bit vs Filebeat comparison — Chronosphere](https://chronosphere.io/learn/fluent-bit-vs-beats/) — Filebeat vs Fluent Bit analysis (MEDIUM confidence)
- [NestJS TypeORM + PostgreSQL enterprise stack 2025 — Medium](https://medium.com/@lucaswade0595/typenestjs-typeorm-postgresql-the-enterprise-node-js-stack-in-2025-cba739f350a8) — TypeORM 0.3 recommendation (MEDIUM confidence)
- [k6 1.0 release and 2025 best practices — Grafana k6](https://k6.io/) — k6 1.0 released May 2025 (MEDIUM confidence)
- [ArgoCD best practices — official docs](https://argo-cd.readthedocs.io/en/stable/user-guide/best_practices/) — separate config/app repo pattern (HIGH confidence)

---

*Stack research for: NestJS microservice e-commerce platform on Kubernetes*
*Researched: 2026-03-05*

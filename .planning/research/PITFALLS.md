# Pitfalls Research

**Domain:** NestJS microservice e-commerce platform on Kubernetes (local dev / portfolio)
**Researched:** 2026-03-05
**Confidence:** HIGH (critical pitfalls verified across multiple sources including official docs, GitHub issues, and community post-mortems)

---

## Critical Pitfalls

### Pitfall 1: TypeORM `synchronize: true` in Containerized Environments

**What goes wrong:**
Setting `synchronize: true` in TypeORM's DataSource config causes the ORM to auto-alter the database schema on every application startup. When five services each boot in parallel inside Kubernetes (common on pod restarts, rollouts, or startup), concurrent schema mutations on the same database can corrupt tables, cause race conditions, or silently drop columns when entity definitions diverge from migrations.

**Why it happens:**
`synchronize: true` is the default recommendation in TypeORM quickstart guides. Developers carry it from development into Docker/K8s environments without realizing that multiple pod replicas all run the migration simultaneously.

**How to avoid:**
- Set `synchronize: false` in all environments from day one
- Use explicit TypeORM migrations (`typeorm migration:generate`, `typeorm migration:run`)
- Run migrations as a Kubernetes Job or init-container that completes before the main Deployment pods start
- Use `migrationsRun: true` in DataSource config only with a proper migration lock strategy, or handle migrations outside application startup entirely

**Warning signs:**
- Schema changes disappear after a pod restart
- TypeScript entity changes cause "column already exists" or "column does not exist" errors
- Works locally, breaks on first K8s deploy when two pods start simultaneously

**Phase to address:** Service foundation phase (when first NestJS service + PostgreSQL are wired up). Must be correct before any migrations are written.

---

### Pitfall 2: Kafka Consumer Group ID Collision Across Services

**What goes wrong:**
If multiple services subscribe to the same Kafka topic using the same `groupId`, only one consumer in the group receives each message (Kafka's normal partition behavior). In NestJS microservices, if the `groupId` is not set explicitly or defaults to a shared name, two services intended to each receive every `order.created` event will instead split messages between them — each processing only half the events.

**Why it happens:**
NestJS's `@nestjs/microservices` Kafka transport uses `groupId` from the config. Developers copy-paste config blocks between services and forget to change `groupId`. The official NestJS Kafka docs show a single-service example and don't prominently warn about this.

**How to avoid:**
- Give each service a unique, descriptive `groupId` (e.g., `payment-service-consumer`, `notification-service-consumer`)
- Add `groupId` validation as a startup check or env variable assertion
- For the fan-out pattern (order.created → payment AND notification), each consuming service MUST have a different `groupId`

**Warning signs:**
- Notification service misses ~50% of events intermittently
- Payment service processes events that should go to notification service (or vice versa)
- Kafka topic shows correct message count but consumer group lag is split unexpectedly

**Phase to address:** Kafka integration phase, when wiring the first inter-service event flow.

---

### Pitfall 3: Kafka Message Duplication — No Idempotent Consumers

**What goes wrong:**
Kafka guarantees at-least-once delivery by default. If a consumer processes a message and then crashes before committing the offset, it reprocesses the message after restart. For an e-commerce system, this means duplicate payment records, duplicate order status updates, or duplicate notification log entries.

**Why it happens:**
Developers assume Kafka delivers exactly-once. The default `kafkajs` configuration commits offsets after processing, but if the application crashes mid-processing, the offset is not committed and the message replays.

**How to avoid:**
- Design all Kafka message handlers to be idempotent (same input → same result, no matter how many times run)
- For payment events: check if `payment_id` already exists before inserting
- For order status updates: use `UPDATE ... WHERE status != 'completed'` rather than unconditional updates
- Use a `processed_events` table keyed by Kafka offset or a business-level idempotency key
- Do not use NestJS's request-response Kafka pattern (it creates a secondary reply topic and is not suitable for this use case; use event-based `@EventPattern` instead)

**Warning signs:**
- Duplicate rows appearing in payment or notification tables after pod restarts
- Order status flipping between states unexpectedly
- Consumer group rebalancing logs followed by record count discrepancies

**Phase to address:** Kafka integration phase. Must be addressed when writing the first `@EventPattern` handler.

---

### Pitfall 4: Missing Graceful Shutdown — Kafka Consumers Drop In-Flight Messages

**What goes wrong:**
When Kubernetes terminates a pod (rolling update, scale-down, node eviction), it sends SIGTERM and waits `terminationGracePeriodSeconds` (default: 30s). If NestJS does not handle SIGTERM correctly, the process exits immediately: in-flight Kafka messages are lost, uncommitted offsets are not written, and open database transactions are rolled back.

**Why it happens:**
NestJS does not enable shutdown hooks by default. `app.enableShutdownHooks()` must be called explicitly. In Node.js, if the process runs inside a shell script (e.g., `CMD ["sh", "-c", "node dist/main.js"]`), SIGTERM is sent to the shell, not the Node process, and the application never receives it.

**How to avoid:**
- Call `app.enableShutdownHooks()` in `main.ts` for every service
- Use `CMD ["node", "dist/main.js"]` in Dockerfile (exec form, not shell form) to ensure SIGTERM reaches Node directly
- Implement `onModuleDestroy()` in the Kafka consumer module to stop consuming before shutdown
- Set `terminationGracePeriodSeconds: 60` in K8s deployment specs for services with long-running Kafka handlers
- Add a `preStop` lifecycle hook with a sleep to let readiness probe fail before SIGTERM arrives, draining traffic

**Warning signs:**
- `ECONNRESET` or `UnhandledPromiseRejection` in logs during deployments
- Consumer group rebalance storms during rolling updates
- Messages appearing to be processed twice after a deployment

**Phase to address:** Docker/Kubernetes setup phase when writing the first Deployment manifest. Apply to all services uniformly.

---

### Pitfall 5: Docker Multi-Stage Build Ships Dev Dependencies

**What goes wrong:**
A naive NestJS Dockerfile (`npm install` → `npm run build` → copy everything) produces 1–2 GB images containing TypeScript, NestJS CLI, Jest, and all dev dependencies. In Kubernetes, large images slow pull times, consume node disk, and increase attack surface.

**Why it happens:**
`npm install` without `--omit=dev` installs everything. Developers forget that `devDependencies` are not needed at runtime since TypeScript compiles to JavaScript.

**How to avoid:**
Use a proper three-stage Dockerfile:
```dockerfile
# Stage 1: install all deps + compile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: prune to production only
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# Stage 3: minimal production image
FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY package.json ./
CMD ["node", "dist/main.js"]
```
- Target image size should be under 200MB for a NestJS service
- Add `.dockerignore` excluding `node_modules`, `dist`, `.git`, `*.test.ts`, `coverage`

**Warning signs:**
- Docker image over 500MB
- `npm run start:dev` or `ts-node` commands present in production Dockerfile
- `node_modules` from the build stage being copied directly to final stage

**Phase to address:** Docker/Compose setup phase — first Dockerfile written for any service.

---

### Pitfall 6: Helm Values Files Contain Plaintext Secrets

**What goes wrong:**
Database passwords, Kafka credentials, and other secrets appear in `values.yaml` or committed `.env` files. Git history is permanent — even if the secret is removed in a later commit, it is recoverable from `git log`. For a portfolio project, this means credentials are publicly visible if the repo is pushed to GitHub/GitLab.

**Why it happens:**
`values.yaml` is the natural place to configure services, and adding a password there "just works." The problem is invisible until credentials are exposed.

**How to avoid:**
- Never put real secrets in `values.yaml` — use placeholder values like `CHANGE_ME` or empty strings
- Use Kubernetes Secrets created outside of Helm (via `kubectl create secret` or sealed-secrets)
- Reference secrets in Helm templates via `secretKeyRef` environment variables, not hardcoded values
- Add `.env` files and `*-secrets.yaml` to `.gitignore`
- Provide `.env.example` files with placeholder values (as the project already specifies)
- For this portfolio project: use `kubectl create secret generic` scripts documented in README rather than checked-in secrets

**Warning signs:**
- Any password, token, or credential literal in `values.yaml`, `.gitlab-ci.yml`, or K8s manifest files
- `DATABASE_URL=postgres://user:realpassword@host/db` anywhere in version-controlled files

**Phase to address:** Helm charts phase and CI/CD phase. Establish secret hygiene before any chart is committed.

---

### Pitfall 7: No Resource Requests/Limits — HPA Cannot Function

**What goes wrong:**
Without `resources.requests` defined in pod specs, the Kubernetes HPA cannot compute CPU utilization as a percentage (it divides current usage by requested amount). HPA never triggers scaling. Additionally, pods without limits can consume all node resources and cause Out-Of-Memory kills on neighbor pods.

**Why it happens:**
Kubernetes does not require resource definitions — pods start fine without them. Developers add them "later" and later never comes.

**How to avoid:**
- Define both `requests` and `limits` for every container in every Deployment/Helm chart
- Reasonable starting values for a NestJS service: `requests: {cpu: "100m", memory: "128Mi"}`, `limits: {cpu: "500m", memory: "512Mi"}`
- For local minikube/k3s: keep requests low to fit all 5 services on a single node
- Set limits conservatively — Elasticsearch and Kafka need significantly more (1–2Gi memory each)
- Verify HPA configuration with `kubectl describe hpa` and confirm `TARGETS` shows a percentage, not `<unknown>`

**Warning signs:**
- `kubectl describe hpa` shows `cpu: <unknown>/50%`
- Pods consuming 100% node CPU while no scaling triggers
- OOMKilled pod events in `kubectl get events`

**Phase to address:** Kubernetes manifests phase and Helm charts phase.

---

### Pitfall 8: Liveness Probe Kills Healthy Pods During Startup

**What goes wrong:**
A liveness probe that fires immediately and checks a database connection will fail during service startup (NestJS initialization takes 3–10 seconds, Kafka connection takes longer). Kubernetes repeatedly kills the pod before it has finished starting, creating a crash loop.

**Why it happens:**
Developers configure liveness and readiness probes identically, or set `initialDelaySeconds` too low. The `/health` endpoint from `@nestjs/terminus` includes database and Kafka checks — if those are not ready, the endpoint returns 503 and Kubernetes kills the pod.

**How to avoid:**
- Separate liveness (is the process alive?) from readiness (is it ready to serve traffic?)
- Liveness probe: simple HTTP check on a `/health/live` endpoint that always returns 200 if the process is running — no DB check
- Readiness probe: check on `/health/ready` that verifies DB connection and Kafka connectivity
- Use `startupProbe` with generous `failureThreshold * periodSeconds` to give NestJS time to boot before liveness kicks in
- Minimum recommended config: `startupProbe.initialDelaySeconds: 10`, `startupProbe.failureThreshold: 30`, `startupProbe.periodSeconds: 5` (= 160 seconds to start)

**Warning signs:**
- Pod in `CrashLoopBackOff` immediately after deployment
- `kubectl logs` shows NestJS boot messages followed by kill signal
- `kubectl describe pod` shows liveness probe failure reason

**Phase to address:** Kubernetes manifests phase.

---

### Pitfall 9: PostgreSQL Connection Pool Exhaustion at Scale

**What goes wrong:**
PostgreSQL defaults to `max_connections=100`. With 5 microservices, each running 3 pods, each with a TypeORM pool of 10 connections, the platform tries to open 150 connections — exceeding the limit. PostgreSQL starts refusing connections with `too many clients already`. This is especially dangerous when HPA scales pods during load.

**Why it happens:**
Each TypeORM DataSource maintains its own connection pool. Developers set pool sizes for single-pod assumptions and forget that horizontal pod scaling multiplies the connection count.

**How to avoid:**
- Set TypeORM pool size conservatively: `extra: { max: 5 }` per service for local dev
- Calculate: `(pods per service) × (pool size) × (number of services) < max_connections`
- For local minikube: 5 services × 2 pods max × 5 connections = 50 connections (safe under 100)
- In production-like scenarios, place PgBouncer in transaction pooling mode between services and databases
- Set `max_connections` in PostgreSQL ConfigMap to match expected load

**Warning signs:**
- `error: remaining connection slots are reserved` in service logs
- Connection timeouts that increase under load
- Queries that succeed individually but fail during load tests

**Phase to address:** Service foundation phase (TypeORM setup), revisit during load testing phase.

---

### Pitfall 10: GitLab CI Pipeline Uses `latest` Image Tag

**What goes wrong:**
When the pipeline tags built images as `latest`, two concurrent pipeline runs overwrite each other's image. ArgoCD cannot detect that a new version was deployed (it compares image tag, and `latest` never changes). Rollbacks become impossible because there's only one tag. The deployed cluster diverges from what is in Git.

**Why it happens:**
`latest` is Docker's default. Developers push to `latest` because it's simple and "always points to the newest build."

**How to avoid:**
- Tag images with `$CI_COMMIT_SHA` (always unique) or `$CI_COMMIT_REF_SLUG-$CI_PIPELINE_IID`
- Never use `$CI_COMMIT_REF_NAME` directly in image tags — branch names with slashes cause invalid tag errors; use `$CI_COMMIT_REF_SLUG`
- Have the CI pipeline update the image tag in the Helm `values.yaml` or K8s manifest, commit the change, and push — ArgoCD then detects the drift and deploys
- Keep `latest` only as an alias built additionally, never as the primary deployment tag

**Warning signs:**
- ArgoCD shows application as `Synced` but the running pods use an old image
- `kubectl describe pod` shows `image: registry/service:latest` regardless of pipeline runs
- No way to identify which commit is running in production

**Phase to address:** CI/CD pipeline phase.

---

### Pitfall 11: ArgoCD Manages Secrets Directly From Git (Secret Sprawl)

**What goes wrong:**
ArgoCD syncs everything in the Git repository to the cluster. If Kubernetes Secret manifests (base64-encoded values) are committed, they appear in Git history forever. Base64 is encoding, not encryption — anyone with repo access can decode credentials in seconds.

**Why it happens:**
`kubectl create secret --dry-run=client -o yaml > secret.yaml` produces a valid YAML file that developers commit alongside other manifests, not realizing it is trivially decodable.

**How to avoid:**
- Never commit Secret manifests to Git
- For this portfolio project: document a `scripts/create-secrets.sh` that uses `kubectl create secret generic` — run it once, manually, after cluster setup
- Add `*-secret.yaml` and `secrets/` to `.gitignore`
- In the Helm charts, reference secrets by name but do not create them from chart values
- Advanced option (if wanted for portfolio demonstration): use Bitnami Sealed Secrets — the SealedSecret CRD is safe to commit, only the in-cluster controller can decrypt it

**Warning signs:**
- Any `kind: Secret` file in the Git repository
- Base64 strings visible in committed YAML
- ArgoCD sync includes Secrets from Git with sensitive data

**Phase to address:** ArgoCD/GitOps phase and Helm charts phase.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| `synchronize: true` in TypeORM | No migration files to manage | Silent schema corruption in multi-pod environments | Development only, never containerized |
| Hardcoded service URLs (`http://localhost:3001`) | Works locally | Fails entirely in Kubernetes where services communicate via DNS names (`http://product-service:3001`) | Never — use env vars from day one |
| Single `values.yaml` for all environments | Less files | Cannot tune resources/replicas per environment | Never for multi-env; acceptable for single-env portfolio |
| `imagePullPolicy: Always` in K8s manifests | Always pulls latest | Slow pod startup, registry dependency at runtime | Only in dev; use `IfNotPresent` with versioned tags in prod |
| Running `npm run start:dev` in Docker | No build step needed | 2GB+ image, ts-node overhead, hot-reload breaks in K8s | Never in any containerized environment |
| Shared Kafka `groupId` across services | Simpler config | Each service only gets a fraction of messages | Never for fan-out patterns |
| No `resources` limits in pod specs | No config overhead | HPA broken, OOM kills possible, node instability | Never — always define even if rough estimates |
| Console.log for logging | Zero setup | Unstructured logs break ELK parsing, no correlation IDs | Development only; use structured JSON logging in containers |

---

## Integration Gotchas

Common mistakes when connecting to external services.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Kafka (NestJS microservices) | Using request-response (`@MessagePattern` with reply) for async events | Use `@EventPattern` for one-way events; `@MessagePattern` only if truly need response |
| Kafka + NestJS | One consumer per service across all topics (serial processing) | Create separate consumer instances per topic group for independent concurrency |
| PostgreSQL + TypeORM | Not providing a `schema` or relying on public schema for all services | Each service DB user owns its own database — use `DATABASE_URL` env var per service pointing to separate DBs |
| Prometheus scraping | Service exposes `/metrics` but no ServiceMonitor or scrape annotation exists | Add `prometheus.io/scrape: "true"`, `prometheus.io/port`, `prometheus.io/path` annotations to pod spec or use ServiceMonitor CRD |
| Kafka broker in K8s | Referencing Kafka by `localhost` or Docker Compose service name | Use the K8s Service DNS name (e.g., `kafka.default.svc.cluster.local:9092`) in K8s manifests |
| API Gateway → services | Using `localhost` or `127.0.0.1` for upstream service addresses | Use K8s service names: `http://product-service:3001` — this resolves via CoreDNS |
| ELK / Filebeat | Not labeling pods with app/environment labels | Filebeat uses pod labels to enrich log metadata — missing labels make log attribution impossible |
| minikube Ingress | Accessing services via `http://my-app.local` without DNS setup | Either add hosts file entries, use `minikube tunnel`, or enable the `ingress-dns` addon |

---

## Performance Traps

Patterns that work at small scale but fail as usage grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| TypeORM N+1 queries (loading order items in a loop) | Response time grows linearly with record count | Use `relations` in `findOne`, or explicit `JOIN` queries | ~100 records per response |
| Unbounded Elasticsearch log retention | Disk fills up, Elasticsearch stops accepting writes (85% disk threshold) | Configure ILM policy — delete indices older than 7 days for dev/portfolio | ~1 week of active testing |
| Kafka topic with 1 partition and 3 consumers | 2 consumers idle, throughput capped at single-partition rate | Create topics with at least as many partitions as max expected consumers | When HPA scales consumer service to 2+ pods |
| prom-client metric re-registration | E2E tests crash with "metric already registered" error | Register metrics as module-level singletons, use `register.clear()` in test teardown | First run of integration tests |
| Synchronous HTTP calls between microservices without timeouts | A slow downstream service causes full request chain timeout | Set explicit `timeout` on all `HttpService` calls (Axios has no default timeout) | When any downstream service is slow |
| Fluentd/Logstash memory buffer (not file buffer) | Pod eviction when node memory pressure; log loss on pod crash | Use file-based buffer with overflow strategy | Under sustained high log volume |

---

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Committing `.env` files with real credentials | Credentials permanently in Git history even after deletion | Add `.env` to `.gitignore` from project init; only commit `.env.example` |
| Prometheus `/metrics` endpoint exposed publicly via Ingress | Internal performance/topology data visible to attackers | Do not route `/metrics` through the API Gateway; restrict via NetworkPolicy or separate monitoring namespace |
| Kafka with no authentication (PLAINTEXT) in a shared cluster | Any pod can produce/consume any topic | Acceptable for local single-node dev; document that production would require SASL/TLS |
| Docker running as root | Container escape escalates to host root | Add `USER node` to Dockerfile after app setup; use `runAsNonRoot: true` in pod security context |
| PostgreSQL with `POSTGRES_HOST_AUTH_METHOD=trust` | Any client can connect without password | Use password auth; set `POSTGRES_PASSWORD` env var; only use trust mode for local ephemeral dev DBs |
| Grafana exposed without authentication | Dashboard data visible without login | Grafana defaults to admin/admin — change immediately or use `GF_AUTH_ANONYMOUS_ENABLED=false` |

---

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Kafka integration:** Consumer group IDs are unique per service — verify each service has a distinct `groupId` in its microservice config
- [ ] **Health checks:** `/health` endpoint returns 200 during startup — verify it does NOT check downstream dependencies for the liveness check (only readiness)
- [ ] **Graceful shutdown:** `app.enableShutdownHooks()` is in `main.ts` — verify with `kubectl delete pod <pod>` and check logs for clean shutdown message, not abrupt exit
- [ ] **Migrations:** `synchronize: false` in all DataSource configs — verify by looking for the string in all `*.module.ts` and `data-source.ts` files
- [ ] **Docker image:** Production image does not contain `devDependencies` — verify with `docker run --rm <image> ls node_modules | wc -l` and compare with dev install
- [ ] **Secrets:** No literal passwords in any checked-in file — verify with `git grep -i password` and `git grep -i secret` across all committed files
- [ ] **Resource limits:** Every Deployment has `resources.requests` and `resources.limits` — verify `kubectl describe nodes` shows requests/limits for all pods
- [ ] **Image tags:** CI pipeline uses commit SHA tags, not `latest` — verify by checking running pod image tags with `kubectl get pods -o jsonpath='{.items[*].spec.containers[*].image}'`
- [ ] **ArgoCD sync:** ArgoCD Application sync does not include `kind: Secret` resources from Git — verify with `kubectl get application -o yaml` and check source paths
- [ ] **Prometheus scraping:** All 5 service pods are visible in Prometheus targets page — verify at `http://prometheus:9090/targets` after deployment

---

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| TypeORM `synchronize: true` corrupted schema | HIGH | Stop all pods; take DB snapshot; manually inspect schema; write migration to match entity state; set `synchronize: false`; restart |
| Wrong Kafka `groupId` — messages processed by wrong service | MEDIUM | Stop affected consumers; reset consumer group offsets to earliest (`kafka-consumer-groups --reset-offsets`); fix groupId; redeploy |
| Docker image with dev dependencies in production | LOW | Rebuild with correct multi-stage Dockerfile; repush image; rolling restart |
| Secret committed to Git | HIGH | Rotate the credential immediately (treat as compromised); use `git filter-repo` to purge history; force-push (coordinate with team) |
| HPA stuck at `<unknown>` | LOW | Check `metrics-server` is installed (`kubectl top pods`); add resource requests to pod spec; recreate HPA |
| PostgreSQL connection exhaustion | MEDIUM | Reduce TypeORM pool size; restart pods in rolling fashion; consider adding PgBouncer sidecar |
| Pod crash loop from aggressive liveness probe | LOW | `kubectl edit deployment` to increase `initialDelaySeconds` or add `startupProbe`; rolling update takes effect |
| ArgoCD out-of-sync from manual `kubectl apply` | LOW | `argocd app sync` with `--prune` to let GitOps take back control; remove manually applied resources |

---

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| TypeORM `synchronize: true` | Service foundation — first DB setup | `grep -r "synchronize: true" src/` returns nothing |
| Kafka consumer group collision | Kafka integration — first event wired | Each service's `groupId` is unique and documented |
| Kafka idempotent consumers | Kafka integration — event handlers written | Message handler tested with duplicate delivery |
| Missing graceful shutdown | Docker/K8s setup — first Deployment manifest | `kubectl delete pod` shows clean shutdown in logs |
| Docker ships dev dependencies | Docker/Compose setup — first Dockerfile | `docker images` shows service image under 250MB |
| Helm values contain secrets | Helm charts phase | `git grep -i password helm/` returns nothing |
| Missing resource requests/limits | Kubernetes manifests phase | `kubectl describe hpa` shows numeric targets, not `<unknown>` |
| Aggressive liveness probe | Kubernetes manifests phase | No `CrashLoopBackOff` after clean deployment |
| PostgreSQL connection exhaustion | Load testing phase (k6) | All pods healthy under 50-concurrent-user load |
| CI uses `latest` tag | CI/CD pipeline phase | `kubectl get pods -o wide` shows commit-SHA tags |
| ArgoCD syncs plaintext secrets | ArgoCD/GitOps phase | `git log --all --full-history -- '**/*secret*'` returns nothing |
| No Prometheus scrape annotations | Monitoring phase | All 5 services visible in Prometheus `/targets` |

---

## Sources

- [NestJS Kafka official documentation](https://docs.nestjs.com/microservices/kafka)
- [NestJS GitHub: Kafka consumer group issue #3029](https://github.com/nestjs/nest/issues/3029)
- [NestJS GitHub: Multiple Kafka consumers issue #11290](https://github.com/nestjs/nest/issues/11290)
- [NestJS GitHub: Terminus Kafka health check issue #1690](https://github.com/nestjs/terminus/issues/1690)
- [TypeORM migrations documentation](https://typeorm.io/docs/migrations/why/)
- [TypeORM: migrations not running in container — issue #6105](https://github.com/typeorm/typeorm/issues/6105)
- [NestJS in Production: 20 Default Configurations That Break Kubernetes](https://dev.to/francotel/nestjs-in-production-20-default-configurations-that-can-break-your-kubernetes-cluster-a-devops-3d2g)
- [Kubernetes liveness probes common pitfalls](https://www.vcluster.com/blog/kubernetes-liveness-probes-examples-and-common-pitfalls)
- [12 Helm Chart Mistakes & How to Fix Them](https://www.devopstraininginstitute.com/blog/12-helm-chart-mistakes-how-to-fix-them)
- [ArgoCD Secret Management documentation](https://argo-cd.readthedocs.io/en/stable/operator-manual/secret-management/)
- [12 GitOps Deployment Mistakes to Avoid](https://www.devopstraininginstitute.com/blog/12-gitops-deployment-mistakes-to-avoid)
- [Kafka at-least-once delivery and idempotent consumer pattern](https://microservices.io/patterns/communication-style/idempotent-consumer.html)
- [Kafka consume/produce at-least-once delivery](https://www.lydtechconsulting.com/blog/kafka-consume-produce-at-least-once-delivery)
- [Graceful shutdown in NestJS](https://dev.to/hienngm/graceful-shutdown-in-nestjs-ensuring-smooth-application-termination-4e5n)
- [Graceful shutdown with Node.js and Kubernetes](https://blog.risingstack.com/graceful-shutdown-node-js-kubernetes/)
- [Connection pooling in Kubernetes](https://overcast.blog/connection-pooling-in-kubernetes-a-guide-625af713b0e4)
- [NestJS + TypeORM scaling databases](https://medium.com/@kaushalsinh73/nestjs-typeorm-scaling-databases-the-easy-way-8fe44fafbe06)
- [Kubernetes HPA best practices](https://scaleops.com/blog/kubernetes-hpa/)
- [3 Common Mistakes with PromQL and Kubernetes Metrics](https://home.robusta.dev/blog/3-common-mistakes-with-promql-and-kubernetes-metrics)
- [ELK Stack common issues](https://coralogix.com/blog/elk-stack-5-common-elk-issues-and-how-to-fix-them/)
- [GitLab CI/CD with Kubernetes integration](https://docs.gitlab.com/ee/user/clusters/agent/ci_cd_workflow.html)
- [Minikube ingress-dns addon](https://minikube.sigs.k8s.io/docs/handbook/addons/ingress-dns/)
- [Optimizing Docker image size for NestJS](https://oneuptime.com/blog/post/2026-02-17-how-to-optimize-docker-image-size-for-a-nestjs-application-using-multi-stage-builds-and-alpine-base-images-for-gke/view)

---
*Pitfalls research for: NestJS microservice e-commerce platform on Kubernetes*
*Researched: 2026-03-05*

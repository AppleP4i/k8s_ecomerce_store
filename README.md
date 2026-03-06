# k8s-ecommerce — Cloud-Native Microservices E-Commerce Platform on Kubernetes

A production-grade e-commerce platform built with NestJS microservices, React storefront, event-driven architecture with Apache Kafka, deployed on Kubernetes (k3s) with full CI/CD, observability, and infrastructure automation.

<!-- Microservices & Backend -->
[![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?style=for-the-badge&logo=nestjs&logoColor=white)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-20-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Apache Kafka](https://img.shields.io/badge/Kafka-3.9_KRaft-231F20?style=for-the-badge&logo=apachekafka&logoColor=white)](https://kafka.apache.org/)

<!-- Infrastructure & Orchestration -->
[![Kubernetes](https://img.shields.io/badge/Kubernetes-k3s-326CE5?style=for-the-badge&logo=kubernetes&logoColor=white)](https://k3s.io/)
[![Helm](https://img.shields.io/badge/Helm-v3-0F1689?style=for-the-badge&logo=helm&logoColor=white)](https://helm.sh/)
[![Docker](https://img.shields.io/badge/Docker-25-2496ED?style=for-the-badge&logo=docker&logoColor=white)](https://www.docker.com/)
[![GitLab CI](https://img.shields.io/badge/GitLab_CI-CD-FC6D26?style=for-the-badge&logo=gitlab&logoColor=white)](https://docs.gitlab.com/ee/ci/)
[![ArgoCD](https://img.shields.io/badge/ArgoCD-GitOps-EF7B4D?style=for-the-badge&logo=argo&logoColor=white)](https://argoproj.github.io/cd/)
[![Ansible](https://img.shields.io/badge/Ansible-Automation-EE0000?style=for-the-badge&logo=ansible&logoColor=white)](https://www.ansible.com/)

<!-- Observability & Testing -->
[![Prometheus](https://img.shields.io/badge/Prometheus-Metrics-E6522C?style=for-the-badge&logo=prometheus&logoColor=white)](https://prometheus.io/)
[![Grafana](https://img.shields.io/badge/Grafana-Dashboards-F46800?style=for-the-badge&logo=grafana&logoColor=white)](https://grafana.com/)
[![Elasticsearch](https://img.shields.io/badge/Elasticsearch-8.5-005571?style=for-the-badge&logo=elasticsearch&logoColor=white)](https://www.elastic.co/)
[![k6](https://img.shields.io/badge/k6-Load_Testing-7D64FF?style=for-the-badge&logo=k6&logoColor=white)](https://k6.io/)

---

## Architecture

```
                                 +---------------------+
                                 |     Frontend        |
                                 |   React + Vite      |
                                 |     (Port 8080)     |
                                 +---------+-----------+
                                           |
                                           | HTTP
                                           v
                                 +---------------------+
                                 |    API Gateway      |
                                 |      NestJS         |
                                 |    (Port 3000)      |
                                 +---------+-----------+
                                           |
                    +----------+-----------+-----------+----------+
                    |          |                       |          |
                    v          v                       v          v
            +-------+--+ +----+------+         +------+---+ +----+--------+
            | Product  | |  Order    |         | Payment  | |Notification |
            | Service  | | Service   |         | Service  | |  Service    |
            |  :3001   | |  :3002    |         |  :3003   | |   :3004     |
            +----+-----+ +----+------+         +----+-----+ +------+------+
                 |             |                     |              |
                 |             |   +-------------+   |              |
                 |             +-->|    Kafka    |<--+              |
                 |                 |  (KRaft)   |------------------+
                 |                 +-------------+
                 |                  Event Topics:
                 |                  - order.created
                 v                  - payment.completed
            +----+-----+           - payment.failed
            |PostgreSQL |
            |  x4 DBs   |
            +------------+

  +-----------------------------------------------------------+
  |                    Kubernetes (k3s)                        |
  |  Helm Charts | ArgoCD GitOps | NGINX Ingress | HPA        |
  +-----------------------------------------------------------+
  |  Prometheus + Grafana  |  Elasticsearch + Kibana + Filebeat|
  +-----------------------------------------------------------+
  |          Ansible Automation  |  k6 Load Testing           |
  +-----------------------------------------------------------+
```

---

## Features

### Microservices

- 5 NestJS microservices with TypeORM and PostgreSQL (database-per-service)
- React 18 storefront with Tailwind CSS, React Query, and admin dashboard
- API Gateway with reverse proxy, correlation ID propagation, and error handling
- Event-driven communication via Apache Kafka 3.9 (KRaft mode, no Zookeeper)
- Standardized event envelope with `eventId`, `correlationId`, `timestamp`, and `source`
- Multi-stage Docker builds (Node 20-Alpine) for minimal image size

### Cross-Cutting Concerns

- Structured JSON logging with nest-winston across all services
- Correlation ID tracking through HTTP headers and Kafka event metadata
- Health check endpoints (`/health`) on every service
- Prometheus metrics endpoint (`/metrics`) via `@willsoto/nestjs-prometheus`
- Input validation with class-validator and class-transformer
- TypeORM entity auto-synchronization in development

### Kubernetes and Deployment

- 6 Helm charts (one per service) with consistent structure
- Horizontal Pod Autoscaler (1-10 replicas, 70% CPU threshold)
- Resource requests (128Mi / 100m) and limits (256Mi / 200m) per pod
- Liveness and readiness probes on `/health`
- NGINX Ingress Controller with path-based routing
- ServiceMonitor CRDs for Prometheus auto-discovery
- GitLab Container Registry integration with image pull secrets

### CI/CD Pipeline

- 4-stage GitLab CI pipeline: Lint, Test, Build, Push
- Per-service change detection (only rebuild what changed)
- ESLint with zero-warnings policy
- TypeScript compilation checks (`tsc --noEmit`)
- Docker-in-Docker image builds with GitLab registry push
- GitOps: pipeline auto-updates Helm `values.yaml` image tags
- ArgoCD syncs from Git to cluster automatically

### Observability

- Prometheus with 7-day retention and 10Gi persistent storage
- 6 Grafana dashboards (system overview + per-service)
- AlertManager rules: ServiceDown (critical), HighErrorRate, HighLatencyP95
- ELK stack: Elasticsearch 8.5 + Filebeat + Kibana for centralized logging
- k6 load test metrics exportable to Prometheus via remote write

### Infrastructure Automation

- Ansible playbook with 5 roles: k3s-install, namespaces, ingress-controller, monitoring-stack, logging-stack
- ArgoCD Application CRDs for all 6 services
- Full infrastructure-as-code from bare metal to running cluster

### Load Testing

- k6 test scripts: product CRUD lifecycle and end-to-end order flow
- 3 scenario types: ramp-up, spike, and stress/soak
- Configurable thresholds: p95 < 500ms, error rate < 1%
- Prometheus remote write integration for real-time test metrics

---

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Node.js 20+ (for local development)

### Run with Docker Compose

```bash
git clone https://github.com/AppleP4i/k8s-ecommerce.git
cd k8s-ecommerce
docker compose up --build
```

Wait for all health checks to pass (~60 seconds), then access:

| Service              | URL                      |
| -------------------- | ------------------------ |
| Frontend (React)     | http://localhost:8080     |
| API Gateway          | http://localhost:3000     |
| Product Service      | http://localhost:3001     |
| Order Service        | http://localhost:3002     |
| Payment Service      | http://localhost:3003     |
| Notification Service | http://localhost:3004     |

### Verify the Stack

```bash
# Check all services are healthy
curl http://localhost:3000/health

# Create a product
curl -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d '{"productName":"Test Item","price":29.99,"stock":100,"category":"electronics"}'

# Create an order (triggers Kafka event flow)
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{"items":[{"productId":"<product-id>","quantity":1}]}'

# Check payment was auto-processed via Kafka
curl http://localhost:3000/payments

# Check notifications were created
curl http://localhost:3000/notifications
```

---

## Project Structure

```
k8s-ecommerce/
├── services/
│   ├── product-service/           # Product catalog CRUD         (NestJS, :3001)
│   ├── order-service/             # Order management + events    (NestJS, :3002)
│   ├── payment-service/           # Payment processing + events  (NestJS, :3003)
│   ├── notification-service/      # Event-driven notifications   (NestJS, :3004)
│   ├── api-gateway/               # Reverse proxy + routing      (NestJS, :3000)
│   └── frontend/                  # Storefront + admin UI        (React,  :8080)
│
├── helm/
│   ├── product-service/           # Helm chart per service
│   ├── order-service/
│   ├── payment-service/
│   ├── notification-service/
│   ├── api-gateway/
│   ├── frontend/
│   └── infrastructure/            # k3s setup, ArgoCD apps, instructions
│
├── monitoring/
│   ├── kube-prometheus-stack/     # Prometheus + Grafana values
│   ├── dashboards/                # 6 Grafana dashboard JSONs
│   └── alerting/                  # PrometheusRule alert definitions
│
├── logging/
│   ├── elasticsearch/             # Elasticsearch 8.5 values
│   ├── filebeat/                  # Log shipper configuration
│   ├── kibana/                    # Kibana values
│   └── kibana-objects/            # Pre-built Kibana dashboards
│
├── ansible/
│   ├── playbook.yml               # Main playbook (5 roles)
│   ├── inventory/                 # Host definitions
│   └── roles/                     # k3s, namespaces, ingress, monitoring, logging
│
├── k6/
│   ├── lib/                       # Shared config + helpers
│   ├── scripts/                   # product-crud.js, order-flow.js
│   └── scenarios/                 # ramp-up.js, spike.js, stress.js
│
├── docker-compose.yml             # Local dev orchestration (11 containers)
└── .gitlab-ci.yml                 # CI/CD pipeline (4 stages x 6 services)
```

---

## API Endpoints

All endpoints are accessible through the API Gateway at `http://localhost:3000`.

### Products

| Method   | Path                    | Description              |
| -------- | ----------------------- | ------------------------ |
| `POST`   | `/products`             | Create a product         |
| `GET`    | `/products`             | List products            |
| `GET`    | `/products?category=`   | Filter by category       |
| `GET`    | `/products/:id`         | Get product by ID        |
| `PATCH`  | `/products/:id`         | Update product           |
| `DELETE` | `/products/:id`         | Delete product           |
| `PATCH`  | `/products/:id/stock`   | Decrement stock          |

### Orders

| Method | Path           | Description        |
| ------ | -------------- | ------------------ |
| `POST` | `/orders`      | Create order       |
| `GET`  | `/orders`      | List all orders    |
| `GET`  | `/orders/:id`  | Get order by ID    |

### Payments

| Method | Path                     | Description              |
| ------ | ------------------------ | ------------------------ |
| `GET`  | `/payments`              | List all payments        |
| `GET`  | `/payments?orderId=`     | Get payment by order ID  |

### Notifications

| Method | Path              | Description                  |
| ------ | ----------------- | ---------------------------- |
| `GET`  | `/notifications`  | List all (newest first)      |

### System

| Method | Path      | Description                    |
| ------ | --------- | ------------------------------ |
| `GET`  | `/health` | API Gateway health check       |

Each backend service also exposes `/health` and `/metrics` on its own port.

---

## Kafka Event Flow

```
  +---------------+         order.created          +------------------+
  | Order Service |------------------------------->| Payment Service  |
  |    :3002      |                                |     :3003        |
  +-------+-------+                                +--------+---------+
          ^                                                  |
          |              payment.completed                   |
          +--------------------------------------------------+
          |              payment.failed                      |
          +--------------------------------------------------+
                                                             |
                                                             v
  +--------------------+    order.created         +---------+---------+
  |                    |<-------------------------+                   |
  |  Notification      |    payment.completed     |      Kafka       |
  |  Service :3004     |<-------------------------+    (KRaft)       |
  |                    |    payment.failed         |                   |
  +--------------------+<-------------------------+-------------------+
```

### Topics

| Topic                | Partitions | Producer        | Consumers                       |
| -------------------- | ---------- | --------------- | ------------------------------- |
| `order.created`      | 3          | Order Service   | Payment Service, Notification   |
| `payment.completed`  | 3          | Payment Service | Order Service, Notification     |
| `payment.failed`     | 3          | Payment Service | Order Service, Notification     |

### Event Envelope

All Kafka events follow a standardized envelope structure:

```json
{
  "eventId": "uuid-v4",
  "eventType": "order.created",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "correlationId": "uuid-v4",
  "source": "order-service",
  "data": {
    "orderId": "uuid",
    "items": [{ "productId": "uuid", "productName": "...", "price": 29.99, "quantity": 1 }],
    "totalAmount": 29.99
  }
}
```

### Event-Driven Order Flow

1. Customer creates an order via `POST /orders`
2. Order Service publishes `order.created` to Kafka
3. Payment Service consumes the event and processes payment
4. Payment Service publishes `payment.completed` or `payment.failed`
5. Order Service updates order status to `PAID` or `CANCELLED`
6. Notification Service records all events with full metadata

---

## Kubernetes Deployment

The platform deploys on a k3s cluster with Helm charts and ArgoCD for GitOps.

### Components

- **6 Helm charts** with HPA, resource limits, health probes, and ServiceMonitors
- **NGINX Ingress** with path-based routing (`/products`, `/orders`, `/payments`, `/notifications`)
- **Frontend Ingress** at `shop.local` serving the React app
- **4 PostgreSQL** instances (Bitnami Helm chart)
- **Kafka** in KRaft mode (Bitnami Helm chart)
- **ArgoCD** watching Git repository for automatic sync

### Setup

See [`helm/infrastructure/README.md`](helm/infrastructure/README.md) for step-by-step cluster setup instructions covering k3s installation, namespace creation, database provisioning, Kafka deployment, and ArgoCD configuration.

---

## CI/CD Pipeline

```
  +----------+     +---------+     +---------+     +------------------+
  |   Lint   |---->|  Test   |---->|  Build  |---->|  Push + GitOps   |
  |  ESLint  |     |tsc check|     | Docker  |     | Registry + Helm  |
  +----------+     +---------+     +---------+     +------------------+
                                                           |
                                                           | Updates image tag
                                                           | in values.yaml
                                                           v
                                                   +------------------+
                                                   |     ArgoCD       |
                                                   |  Detects change  |
                                                   |  Syncs to k3s    |
                                                   +------------------+
```

### Stages

| Stage    | Tool             | Purpose                                   |
| -------- | ---------------- | ----------------------------------------- |
| **Lint** | ESLint           | Zero-warnings code quality check           |
| **Test** | `tsc --noEmit`   | TypeScript compilation verification        |
| **Build**| Docker 25 + DinD | Multi-stage image build                    |
| **Push** | GitLab Registry  | Push image, update Helm tag, trigger GitOps|

- Each service has independent pipeline jobs triggered only by changes in its directory
- Push stage commits updated image tags with `[ci skip]` to prevent CI loops
- ArgoCD detects the Helm values change and automatically syncs the deployment

---

## Monitoring and Logging

### Prometheus and Grafana

- **Prometheus**: Scrapes `/metrics` from all services via ServiceMonitor CRDs
- **Retention**: 7 days, 10Gi persistent volume
- **Remote write**: Enabled for k6 load test metric ingestion

**Grafana Dashboards:**

| Dashboard              | Metrics                                           |
| ---------------------- | ------------------------------------------------- |
| System Overview        | Cluster health, service uptime, request rates     |
| Product Service        | HTTP duration, status codes, error rates           |
| Order Service          | Request throughput, p95 latency, error rates       |
| Payment Service        | Payment processing times, success/failure rates    |
| Notification Service   | Event processing rates, queue lag                  |
| API Gateway            | Gateway latency, upstream response times           |

### Alert Rules

| Alert            | Condition                          | Severity | Duration |
| ---------------- | ---------------------------------- | -------- | -------- |
| ServiceDown      | `up{namespace="ecommerce"} == 0`   | Critical | 1 min    |
| HighErrorRate    | 5xx rate > 5% of total requests    | Warning  | 2 min    |
| HighLatencyP95   | p95 response time > 1 second       | Warning  | 5 min    |

### ELK Stack (Centralized Logging)

```
  Services (nest-winston JSON logs)
      |
      v
  Filebeat (log collector)
      |
      v
  Elasticsearch 8.5 (indexing + search)
      |
      v
  Kibana (visualization + analysis)
```

- Structured JSON logs with service name, correlation ID, and timestamps
- Filebeat ships container logs from all pods to Elasticsearch
- Pre-built Kibana dashboards for log analysis

---

## Infrastructure Automation

Ansible provisions the entire platform from a bare k3s node to a fully operational cluster.

### Roles

| Role                 | Description                                          |
| -------------------- | ---------------------------------------------------- |
| `k3s-install`        | Install k3s with Traefik disabled                    |
| `namespaces`         | Create `ecommerce` and `monitoring` namespaces       |
| `ingress-controller` | Deploy NGINX Ingress Controller                      |
| `monitoring-stack`   | Install Prometheus, Grafana, AlertManager, dashboards |
| `logging-stack`      | Install Elasticsearch, Kibana, Filebeat              |

### Usage

```bash
cd ansible

# Run full provisioning
ansible-playbook playbook.yml

# Run specific roles
ansible-playbook playbook.yml --tags k3s,namespaces,ingress
```

---

## Load Testing

k6 scripts validate performance under various traffic patterns.

### Scripts

| Script             | Description                                    |
| ------------------ | ---------------------------------------------- |
| `product-crud.js`  | Full product lifecycle (create, read, update, delete) |
| `order-flow.js`    | End-to-end order, payment, and notification flow      |

### Scenarios

| Scenario      | Pattern                      | Duration | Purpose                           |
| ------------- | ---------------------------- | -------- | --------------------------------- |
| `ramp-up.js`  | Gradual increase to peak     | 5 min    | Baseline performance profiling    |
| `spike.js`    | Sudden burst (5 to 50 rps)   | ~2 min   | Burst resilience and recovery     |
| `stress.js`   | Constant high load           | 5 min    | Memory leaks, resource exhaustion |

### Thresholds

| Metric              | Threshold    |
| ------------------- | ------------ |
| p95 response time   | < 500ms      |
| Error rate          | < 1%         |

### Usage

```bash
# Run product CRUD test
k6 run k6/scripts/product-crud.js

# Run with custom virtual users
k6 run -e VUS=20 k6/scripts/product-crud.js

# Run spike scenario
k6 run k6/scenarios/spike.js

# Export metrics to Prometheus
k6 run -o experimental-prometheus-rw k6/scripts/product-crud.js
```

---

## License

This project is licensed under the [MIT License](LICENSE).

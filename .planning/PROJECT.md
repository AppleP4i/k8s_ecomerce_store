# K8s E-Commerce Platform

## What This Is

A microservice-based e-commerce platform built with NestJS and TypeScript, orchestrated on Kubernetes. Five services (API Gateway, Product, Order, Payment, Notification) communicate via HTTP and Apache Kafka, backed by PostgreSQL databases. Includes full DevOps tooling: Docker Compose for local dev, Helm charts, GitLab CI/CD, ArgoCD GitOps, Ansible automation, Prometheus/Grafana monitoring, ELK logging, and k6 load testing. Built as a learning/portfolio project to demonstrate production-grade microservice architecture and Kubernetes operations.

## Core Value

Demonstrate a complete, working microservice architecture with end-to-end DevOps pipeline — from code to deployment to monitoring — that compiles, runs, and can be demoed locally on minikube/k3s.

## Requirements

### Validated

- ✓ 5 NestJS services with health, metrics, and Swagger endpoints — v1.0
- ✓ PostgreSQL per service with TypeORM migrations and seed data — v1.0
- ✓ Apache Kafka for async eventing (order→payment, order→notification, payment→notification) — v1.0
- ✓ Docker + Docker Compose for local development — v1.0
- ✓ Helm charts for each service — v1.0
- ✓ GitLab CI/CD pipeline — v1.0
- ✓ ArgoCD GitOps application manifest — v1.0
- ✓ Ansible playbooks for K8s cluster setup (k3s) — v1.0
- ✓ Prometheus + Grafana monitoring stack — v1.0
- ✓ ELK Stack for centralized logging — v1.0
- ✓ k6 load test scripts — v1.0

### Active

(None — next milestone not yet defined)

### Out of Scope

- Authentication/authorization — skip for now, add later
- Real email/SMS sending — notification service logs only
- Cloud provider specifics — local K8s (minikube/k3s) only
- Frontend/UI — API-only backend services
- Payment gateway integration — mock/simulated payments only

## Context

- **Purpose:** Learning/portfolio project demonstrating microservices + K8s + DevOps
- **Current state:** Shipped v1.0 with 3,307 LOC TypeScript across 252 files. All 67 requirements verified.
- **Tech stack:** NestJS, TypeORM, PostgreSQL, Apache Kafka, Docker, Helm, GitLab CI, ArgoCD, Ansible, Prometheus, Grafana, ELK, k6
- **E-commerce model:** Generic store — simple products (name, price, stock, category) with basic order flow
- **Target environment:** Local Kubernetes (k3s via Ansible)
- **Service communication:** API Gateway proxies HTTP to services; Kafka for async events between order↔payment↔notification
- **Notification approach:** Console/log-based only — no real email provider
- **Data:** Seed data included — sample products and categories ready for demo
- **Project root:** `k8s-ecommerce/`
- **Known tech debt:** Unused k6 PROMETHEUS_RW_URL constant, missing SUMMARY frontmatter in Phases 2-4, Nyquist validation partial

### Service Map

| Service | Port | Database | Role |
|---------|------|----------|------|
| api-gateway | 3000 | — | Routes requests, aggregates responses |
| product-service | 3001 | product_db | Product catalog CRUD |
| order-service | 3002 | order_db | Order lifecycle management |
| payment-service | 3003 | payment_db | Payment processing (mock) |
| notification-service | 3004 | notification_db | Event-driven logging of notifications |

### Kafka Event Flow

```
order-service → "order.created" → payment-service
order-service → "order.created" → notification-service
payment-service → "payment.completed" → order-service
payment-service → "payment.completed" → notification-service
```

## Constraints

- **No hardcoded secrets**: Use `.env.example` files only — never commit real secrets
- **TypeScript quality**: All services must compile without errors (`tsc --noEmit` passes)
- **Swagger docs**: Every HTTP service must expose Swagger API documentation
- **Health + Metrics**: Every service must have `/health` and `/metrics` endpoints
- **Phased approach**: Ask user before moving to next service/phase
- **Tech stack**: NestJS (TypeScript), PostgreSQL (TypeORM), Apache Kafka, Docker, Kubernetes, Helm, GitLab CI, ArgoCD, Ansible, Prometheus, Grafana, ELK, k6

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Skip auth for v1 | Focus on infrastructure and service architecture first | ✓ Good — kept scope manageable |
| Broader Kafka eventing | Demonstrate realistic async patterns beyond just order→notification | ✓ Good — 4 event types across 3 services |
| Console-only notifications | No external email dependency; simpler for portfolio demo | ✓ Good — works for demo |
| Local K8s (minikube/k3s) | Portfolio project doesn't need cloud; keeps it reproducible | ✓ Good — Ansible automates k3s setup |
| Seed data included | Makes the project demo-ready without manual setup | ✓ Good — demo-ready on first compose up |
| TypeORM synchronize: false | Production-grade migrations from day one | ✓ Good — no accidental schema drift |
| nestjs-cls v6 for NestJS 11 | v4 peer dep conflict; v6 resolves compatibility | ✓ Good — correlation ID works across all services |
| apache/kafka:3.9.0 over bitnami | Official KRaft support, no Zookeeper needed | ✓ Good — simpler compose, fewer containers |
| Controller-based proxy in gateway | Enables Swagger aggregation (GATE-05) | ✓ Good — all service APIs visible in gateway Swagger |
| YAML anchors in CI | DRY change detection across 20 CI jobs | ✓ Good — maintainable pipeline |
| esConfig over extraEnvs for ES | Dots in env var names cause ES startup failures | ✓ Good — resolved Phase 4 deployment fix |

---
*Last updated: 2026-03-09 after v1.0 milestone*

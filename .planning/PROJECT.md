# K8s E-Commerce Platform

## What This Is

A microservice-based e-commerce platform built with NestJS and TypeScript, orchestrated on Kubernetes. Five services (API Gateway, Product, Order, Payment, Notification) communicate via HTTP and Apache Kafka, backed by PostgreSQL databases. Includes full DevOps tooling: Docker Compose for local dev, Helm charts, GitLab CI/CD, ArgoCD GitOps, Ansible automation, Prometheus/Grafana monitoring, ELK logging, and k6 load testing. Built as a learning/portfolio project to demonstrate production-grade microservice architecture and Kubernetes operations.

## Core Value

Demonstrate a complete, working microservice architecture with end-to-end DevOps pipeline — from code to deployment to monitoring — that compiles, runs, and can be demoed locally on minikube/k3s.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] 5 NestJS services with health, metrics, and Swagger endpoints
- [ ] PostgreSQL per service with TypeORM migrations and seed data
- [ ] Apache Kafka for async eventing (order→payment, order→notification, payment→notification)
- [ ] Docker + Docker Compose for local development
- [ ] Kubernetes manifests (Deployment, Service, ConfigMap, Ingress, HPA)
- [ ] Helm charts for each service
- [ ] GitLab CI/CD pipeline
- [ ] ArgoCD GitOps application manifest
- [ ] Ansible playbooks for K8s cluster setup (minikube/k3s)
- [ ] Prometheus + Grafana monitoring stack
- [ ] ELK Stack for centralized logging
- [ ] k6 load test scripts

### Out of Scope

- Authentication/authorization — skip for now, add later
- Real email/SMS sending — notification service logs only
- Cloud provider specifics — local K8s (minikube/k3s) only
- Frontend/UI — API-only backend services
- Payment gateway integration — mock/simulated payments only

## Context

- **Purpose:** Learning/portfolio project demonstrating microservices + K8s + DevOps
- **E-commerce model:** Generic store — simple products (name, price, stock, category) with basic order flow
- **Target environment:** Local Kubernetes (minikube or k3s)
- **Service communication:** API Gateway proxies HTTP to services; Kafka for async events between order↔payment↔notification
- **Notification approach:** Console/log-based only — no real email provider
- **Data:** Seed data included — sample products and categories ready for demo
- **Project root:** `k8s-ecommerce/`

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
| Skip auth for v1 | Focus on infrastructure and service architecture first | — Pending |
| Broader Kafka eventing | Demonstrate realistic async patterns beyond just order→notification | — Pending |
| Console-only notifications | No external email dependency; simpler for portfolio demo | — Pending |
| Local K8s (minikube/k3s) | Portfolio project doesn't need cloud; keeps it reproducible | — Pending |
| Seed data included | Makes the project demo-ready without manual setup | — Pending |

---
*Last updated: 2026-03-05 after initialization*

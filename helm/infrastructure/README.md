# Infrastructure Setup Guide

Complete setup instructions for deploying the k8s-ecommerce platform on a local k3s cluster with NGINX Ingress, Bitnami PostgreSQL and Kafka, and ArgoCD GitOps.

## Prerequisites

- **k3s** installed with `--disable=traefik` (NGINX Ingress replaces Traefik)
- **kubectl** configured to talk to your k3s cluster
- **Helm v3** installed
- **ArgoCD CLI** (optional, for repo configuration)

### Install k3s

```bash
curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="--disable=traefik" sh -
```

Configure kubectl to use k3s:

```bash
export KUBECONFIG=/etc/rancher/k3s/k3s.yaml
# Or copy to default location:
mkdir -p ~/.kube
sudo cp /etc/rancher/k3s/k3s.yaml ~/.kube/config
sudo chown $(id -u):$(id -g) ~/.kube/config
```

Verify the cluster is running:

```bash
kubectl get nodes
```

## Setup Steps

Follow these steps in order. Each step depends on the previous ones.

### Step 1: Create the ecommerce namespace

```bash
kubectl apply -f helm/infrastructure/namespace.yaml
```

Verify:

```bash
kubectl get namespace ecommerce
```

### Step 2: Create ImagePullSecret for GitLab Container Registry

Create a deploy token in your GitLab project (Settings > Repository > Deploy tokens) with `read_registry` scope, then create the secret:

```bash
kubectl create secret docker-registry gitlab-registry-secret \
  --docker-server=registry.gitlab.com \
  --docker-username=<deploy-token-username> \
  --docker-password=<deploy-token-password> \
  --namespace=ecommerce
```

> **Note:** Replace `<deploy-token-username>` and `<deploy-token-password>` with your actual GitLab deploy token credentials.

Verify:

```bash
kubectl get secret gitlab-registry-secret -n ecommerce
```

### Step 3: Install NGINX Ingress Controller

```bash
helm upgrade --install ingress-nginx ingress-nginx \
  --repo https://kubernetes.github.io/ingress-nginx \
  --namespace ingress-nginx --create-namespace
```

Wait for the controller to be ready:

```bash
kubectl wait --namespace ingress-nginx \
  --for=condition=ready pod \
  --selector=app.kubernetes.io/component=controller \
  --timeout=120s
```

### Step 4: Install Bitnami PostgreSQL (4 releases)

Each service gets its own PostgreSQL instance for true microservice isolation:

```bash
for svc in product order payment notification; do
  helm install ${svc}-db oci://registry-1.docker.io/bitnamicharts/postgresql \
    --namespace ecommerce \
    --set auth.database=${svc}_db \
    --set auth.username=postgres \
    --set auth.password=postgres \
    --set primary.resources.requests.memory=128Mi \
    --set primary.resources.requests.cpu=100m \
    --set primary.resources.limits.memory=256Mi \
    --set primary.resources.limits.cpu=200m
done
```

This creates the following services (these match `DB_HOST` values in the Helm chart values):

| Service | Kubernetes Service Name | Database |
|---------|------------------------|----------|
| product-service | `product-db-postgresql` | `product_db` |
| order-service | `order-db-postgresql` | `order_db` |
| payment-service | `payment-db-postgresql` | `payment_db` |
| notification-service | `notification-db-postgresql` | `notification_db` |

Wait for all PostgreSQL pods to be ready:

```bash
kubectl wait --namespace ecommerce \
  --for=condition=ready pod \
  --selector=app.kubernetes.io/name=postgresql \
  --timeout=180s
```

### Step 5: Install Bitnami Kafka (KRaft mode)

```bash
helm install kafka oci://registry-1.docker.io/bitnamicharts/kafka \
  --namespace ecommerce \
  --set controller.replicaCount=1 \
  --set listeners.client.protocol=PLAINTEXT \
  --set listeners.controller.protocol=PLAINTEXT
```

> **Note:** The resulting Kafka service name is `kafka`, which matches `KAFKA_BROKER=kafka:9092` configured in the Helm chart values.

Wait for Kafka to be ready:

```bash
kubectl wait --namespace ecommerce \
  --for=condition=ready pod \
  --selector=app.kubernetes.io/name=kafka \
  --timeout=180s
```

### Step 6: Install ArgoCD

```bash
kubectl create namespace argocd
kubectl apply -n argocd \
  -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml \
  --server-side --force-conflicts
```

Wait for ArgoCD to be ready:

```bash
kubectl wait --namespace argocd \
  --for=condition=ready pod \
  --selector=app.kubernetes.io/name=argocd-server \
  --timeout=180s
```

### Step 7: Configure ArgoCD repository access

Get the initial admin password:

```bash
kubectl -n argocd get secret argocd-initial-admin-secret \
  -o jsonpath="{.data.password}" | base64 -d && echo
```

Port-forward the ArgoCD server to access the UI:

```bash
kubectl port-forward svc/argocd-server -n argocd 8080:443
```

Then open `https://localhost:8080` in your browser (accept the self-signed certificate). Log in with username `admin` and the password from above.

Add the Git repository using the ArgoCD CLI (use a deploy token with `read_repository` scope):

```bash
argocd login localhost:8080 --insecure
argocd repo add https://gitlab.com/group/k8s-ecommerce.git \
  --username <deploy-token-username> \
  --password <deploy-token-password>
```

> **Note:** Replace `https://gitlab.com/group/k8s-ecommerce.git` with your actual GitLab project URL. Update the same URL in all ArgoCD Application CRD files under `helm/infrastructure/argocd-apps/`.

### Step 8: Apply ArgoCD Application CRDs

```bash
kubectl apply -f helm/infrastructure/argocd-apps/
```

This registers all 5 services with ArgoCD. Each Application is configured with:

- **Automated sync** with self-healing and pruning
- **Retry policy** (5 retries with exponential backoff)
- **CreateNamespace** sync option

### Step 9: Verify the deployment

Check all pods are running:

```bash
kubectl get pods -n ecommerce
```

Check HPA is configured and showing CPU metrics:

```bash
kubectl get hpa -n ecommerce
```

Check ArgoCD Applications are synced and healthy:

```bash
kubectl get applications -n argocd
```

Test service endpoints through the Ingress:

```bash
# Get the Ingress external IP/hostname
kubectl get ingress -n ecommerce

# Test API endpoints (replace <INGRESS_IP> with actual IP)
curl http://<INGRESS_IP>/api/products
curl http://<INGRESS_IP>/api/orders
curl http://<INGRESS_IP>/api/payments
curl http://<INGRESS_IP>/api/notifications
```

## Verification Checklist

- [ ] All pods are `Running` in the `ecommerce` namespace
- [ ] HPA shows numeric CPU utilization values (not `<unknown>`)
- [ ] All ArgoCD Applications are `Synced` and `Healthy`
- [ ] `curl` through the NGINX Ingress reaches api-gateway endpoints and returns valid JSON
- [ ] metrics-server is running (`kubectl get pods -n kube-system | grep metrics-server`)

## GitOps Workflow

After initial setup, the GitOps delivery pipeline works automatically:

1. **Developer pushes code** to GitLab
2. **GitLab CI** runs lint, test, build, push stages
3. **CI push stage** commits the new image tag to `helm/<service>/values.yaml`
4. **ArgoCD detects** the Git change (automated sync policy)
5. **ArgoCD syncs** the cluster to match the desired state in Git
6. **Self-heal** ensures any manual cluster changes are reverted to match Git

## Placeholder Values

The following values must be updated for your specific environment:

| Placeholder | Location | Replace With |
|-------------|----------|-------------|
| `https://gitlab.com/group/k8s-ecommerce.git` | `helm/infrastructure/argocd-apps/*.yaml` | Your actual GitLab project URL |
| `<deploy-token-username>` | Step 2, Step 7 | Your GitLab deploy token username |
| `<deploy-token-password>` | Step 2, Step 7 | Your GitLab deploy token password |
| `<INGRESS_IP>` | Step 9 | Your NGINX Ingress external IP |

## Troubleshooting

### Pods stuck in ImagePullBackOff

The `gitlab-registry-secret` may be misconfigured. Verify:

```bash
kubectl get secret gitlab-registry-secret -n ecommerce -o jsonpath='{.data.\.dockerconfigjson}' | base64 -d
```

### ArgoCD Application stuck in OutOfSync

Check the ArgoCD UI or CLI for sync errors:

```bash
argocd app get <app-name>
argocd app sync <app-name>
```

### HPA shows `<unknown>` CPU

Ensure metrics-server is running:

```bash
kubectl get pods -n kube-system | grep metrics-server
```

If not present, install it:

```bash
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/latest/download/components.yaml
```

### Database connection errors

Verify PostgreSQL pods are running and services are accessible:

```bash
kubectl get pods -n ecommerce -l app.kubernetes.io/name=postgresql
kubectl get svc -n ecommerce | grep postgresql
```

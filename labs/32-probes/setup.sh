set -euo pipefail
. "$(dirname "$0")/../lib.sh"

cat <<'YAML' | k apply -f - >/dev/null
apiVersion: apps/v1
kind: Deployment
metadata:
  name: slow
spec:
  replicas: 2
  selector:
    matchLabels:
      app: slow
  template:
    metadata:
      labels:
        app: slow
    spec:
      terminationGracePeriodSeconds: 2
      containers:
      - name: slow
        image: busybox:1.37
        command: ["sh", "-c", "echo loading data, this takes 40 seconds; sleep 40; echo ok > /tmp/healthz; echo slow app ready > /tmp/index.html; echo ready; exec httpd -f -p 8080 -h /tmp"]
        livenessProbe:
          httpGet:
            path: /healthz
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 5
          failureThreshold: 3
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
spec:
  replicas: 3
  selector:
    matchLabels:
      app: shop
  template:
    metadata:
      labels:
        app: shop
    spec:
      terminationGracePeriodSeconds: 2
      containers:
      - name: shop
        image: busybox:1.37
        command: ["sh", "-c", "echo ok > /tmp/healthz; (sleep 20; echo shop is open > /tmp/index.html) & exec httpd -f -p 8080 -h /tmp"]
---
apiVersion: v1
kind: Service
metadata:
  name: shop
spec:
  selector:
    app: shop
  ports:
  - port: 80
    targetPort: 8080
YAML
echo "Two apps are running. The slow app keeps restarting, and shop customers sometimes get 404 Not Found."

set -euo pipefail
. "$(dirname "$0")/../lib.sh"

release() {
  local version=$1 image=$2 cause=$3
  cat <<YAML | k apply -f - >/dev/null
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
  annotations:
    kubernetes.io/change-cause: "$cause"
spec:
  replicas: 4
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
        image: $image
        env:
        - name: VERSION
          value: "$version"
        command: ["sh", "-c", "echo shop version \$VERSION > /tmp/index.html && exec httpd -f -p 8080 -h /tmp"]
YAML
}

release 1 busybox:1.37 "version 1: first release"
k rollout status deployment/shop --timeout=180s >/dev/null
release 2 busybox:1.37 "version 2: new checkout page"
k rollout status deployment/shop --timeout=180s >/dev/null
k expose deployment shop --port=80 --target-port=8080 >/dev/null
release 3 busybox:1.73 "version 3: faster search"
echo "The shop team just released version 3. Customers say something is wrong."

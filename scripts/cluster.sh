#!/usr/bin/env bash
# Runs inside the toolbox. The kubeconfig kind writes points at 127.0.0.1, which inside the
# toolbox container is the toolbox itself, so after creating the cluster we switch to the
# internal address (the control-plane container's name on the kubernetes-course network).
set -euo pipefail

NAME="kubernetes-course"
CONFIG="/course/cluster/kind.yaml"

exists() { kind get clusters 2>/dev/null | grep -qx "$NAME"; }

use_internal_address() {
  mkdir -p "$(dirname "${KUBECONFIG:?KUBECONFIG is not set, run this inside the toolbox}")"
  kind export kubeconfig --internal --name "$NAME"
}

case "${1:-}" in
  up)
    if exists; then
      echo "The $NAME cluster already exists."
    else
      kind create cluster --config "$CONFIG"
    fi
    use_internal_address
    kubectl wait --for=condition=Ready nodes --all --timeout=180s
    kubectl get nodes
    ;;
  status)
    if ! exists; then echo "No $NAME cluster. Create it with: /course/scripts/cluster.sh up"; exit 1; fi
    use_internal_address >/dev/null 2>&1
    kubectl get nodes
    ;;
  down)
    if exists; then kind delete cluster --name "$NAME"; else echo "No $NAME cluster to delete."; fi
    ;;
  *)
    echo "Usage: /course/scripts/cluster.sh up|status|down" >&2
    exit 2
    ;;
esac

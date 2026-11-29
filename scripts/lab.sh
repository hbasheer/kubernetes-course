#!/usr/bin/env bash
set -euo pipefail

CONTEXT=kind-kubernetes-course
LABS="$(cd "$(dirname "$0")/../labs" && pwd)"

usage() {
  echo "usage: lab.sh start|check|reset|stop <lesson number, for example 31>" >&2
  exit 2
}

[ $# -eq 2 ] || usage
action=$1
want=$2

dir=""
for candidate in "$LABS"/"$want" "$LABS"/"$want"-*; do
  if [ -f "$candidate/setup.sh" ]; then
    dir=$candidate
    break
  fi
done
if [ -z "$dir" ]; then
  echo "No lab called '$want'. Labs: $(cd "$LABS" && ls -d [0-9]* | tr '\n' ' ')" >&2
  exit 1
fi

LAB_ID=$(basename "$dir")
NS="lab-${LAB_ID%%-*}"
FLAGS="$dir/flags.json"
export LAB_ID NS FLAGS CONTEXT

k() { kubectl --context "$CONTEXT" "$@"; }
export -f k

if ! k get --raw=/readyz >/dev/null 2>&1; then
  echo "Cannot reach the course cluster (context $CONTEXT)." >&2
  echo "Run this inside the toolbox, after /course/scripts/cluster.sh up." >&2
  exit 1
fi

ours() {
  [ "$(k get namespace "$NS" -o jsonpath='{.metadata.labels.lab}' 2>/dev/null)" = "$LAB_ID" ]
}

exists() {
  k get namespace "$NS" >/dev/null 2>&1
}

start() {
  if exists; then
    echo "Namespace $NS already exists. Use 'reset' to start the lab again, or 'stop' to remove it." >&2
    exit 1
  fi
  k create namespace "$NS" >/dev/null
  k label namespace "$NS" course=kubernetes-course lab="$LAB_ID" >/dev/null
  echo "Setting up lab $LAB_ID in namespace $NS..."
  bash "$dir/setup.sh"
  echo "Lab ready. Work in namespace $NS, for example: kubectl -n $NS get all"
  echo "When you think it is fixed: /course/scripts/lab.sh check ${LAB_ID%%-*}"
}

stop() {
  if ! exists; then
    echo "Namespace $NS does not exist, nothing to remove."
    return
  fi
  if ! ours; then
    echo "Namespace $NS was not created by lab $LAB_ID, so it is left alone." >&2
    exit 1
  fi
  echo "Deleting namespace $NS and everything in it..."
  k delete namespace "$NS" --wait=true >/dev/null
  echo "Lab $LAB_ID removed."
}

case "$action" in
  start) start ;;
  check)
    if ! exists || ! ours; then
      echo "Lab $LAB_ID is not running. Start it with: /course/scripts/lab.sh start ${LAB_ID%%-*}" >&2
      exit 1
    fi
    bash "$dir/check.sh"
    ;;
  stop) stop ;;
  reset) stop; start ;;
  *) usage ;;
esac

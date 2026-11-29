set -uo pipefail
. "$(dirname "$0")/../lib.sh"

complete() {
  jq -e '.status.observedGeneration == .metadata.generation and (.status.updatedReplicas // 0) == .spec.replicas and (.status.readyReplicas // 0) == .spec.replicas and (.status.replicas // 0) == .spec.replicas and .spec.replicas > 0' >/dev/null
}

slow=$(k get deployment slow -o json 2>/dev/null) || slow=""
if [ -z "$slow" ]; then
  flag_no 1 startup "The Deployment slow is missing. Reset the lab: /course/scripts/lab.sh reset 32"
else
  c='.spec.template.spec.containers[0]'
  restarts=$(k get pods -l app=slow -o json | jq '[.items[] | select(.metadata.deletionTimestamp == null) | .status.containerStatuses[]?.restartCount] | add // 0')
  if ! jq -e "$c.livenessProbe" <<<"$slow" >/dev/null; then
    flag_no 1 startup "Keep the liveness probe: without it, a slow app that hangs later would never be restarted."
  elif ! jq -e "$c.startupProbe" <<<"$slow" >/dev/null; then
    flag_no 1 startup "There is no startup probe. The liveness probe starts checking before the app has finished loading."
  elif ! complete <<<"$slow"; then
    flag_no 1 startup "The slow pods are not all ready yet. Watch them with kubectl -n $NS get pods -w."
  elif [ "$restarts" -gt 0 ]; then
    flag_no 1 startup "The current slow pods have restarted $restarts time(s). If the startup probe allows less than 40 seconds, give it more; changing it replaces the pods with fresh ones."
  else
    flag_ok 1 startup
  fi
fi

shop=$(k get deployment shop -o json 2>/dev/null) || shop=""
if [ -z "$shop" ]; then
  flag_no 2 ready "The Deployment shop is missing. Reset the lab: /course/scripts/lab.sh reset 32"
else
  probe=$(jq -c '.spec.template.spec.containers[0].readinessProbe // empty' <<<"$shop")
  path=$(jq -r '.httpGet.path // "/"' <<<"${probe:-{\}}")
  port=$(jq -r '.httpGet.port // empty' <<<"${probe:-{\}}")
  exec_cmd=$(jq -r '.exec.command // [] | join(" ")' <<<"${probe:-{\}}")
  if [ -z "$probe" ]; then
    flag_no 2 ready "There is no readiness probe, so new shop pods get customers before they can serve the page."
  elif jq -e '.httpGet' <<<"$probe" >/dev/null; then
    if [ "$port" != "8080" ]; then
      flag_no 2 ready "The readiness probe asks port $port. The shop listens on 8080."
    elif [ "$path" = "/healthz" ]; then
      flag_no 2 ready "The readiness probe asks for /healthz, which answers from the first second, before the shop is open. Ask for the page customers get."
    elif [ "$path" != "/" ] && [ "$path" != "/index.html" ]; then
      flag_no 2 ready "The readiness probe asks for $path. Ask for the page customers get: / (or /index.html)."
    elif ! complete <<<"$shop"; then
      flag_no 2 ready "The shop pods are not all ready yet. Watch them with kubectl -n $NS get pods -w."
    else
      flag_ok 2 ready
    fi
  elif [[ "$exec_cmd" =~ ^(sh\ -c\ )?(cat|ls|test\ -[ef]|\[\ -[ef])\ /tmp/index\.html ]]; then
    if ! complete <<<"$shop"; then
      flag_no 2 ready "The shop pods are not all ready yet. Watch them with kubectl -n $NS get pods -w."
    else
      flag_ok 2 ready
    fi
  else
    flag_no 2 ready "This readiness probe does not test the shop page. Use an httpGet probe on the page customers get."
  fi
fi

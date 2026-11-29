set -uo pipefail
. "$(dirname "$0")/../lib.sh"

deploy=$(k get deployment shop -o json 2>/dev/null) || { echo "The Deployment shop is missing. Reset the lab: /course/scripts/lab.sh reset 31"; exit 1; }
sets=$(k get rs -l app=shop -o json)

rev_of() {
  jq -r --arg v "$1" --arg img "$2" '[.items[] | select(.spec.template.spec.containers[0].image == $img and (.spec.template.spec.containers[0].env[]? | select(.name == "VERSION") | .value) == $v) | .metadata.annotations["deployment.kubernetes.io/revision"] | tonumber] | max // 0' <<<"$sets"
}
broken_replicas=$(jq '[.items[] | select(.spec.template.spec.containers[0].image == "busybox:1.73") | .status.replicas] | add // 0' <<<"$sets")
broken_rev=$(rev_of 3 busybox:1.73)
good2_rev=$(rev_of 2 busybox:1.37)

if [ "$good2_rev" -gt "$broken_rev" ] && [ "$broken_rev" -gt 0 ] && [ "$broken_replicas" -eq 0 ]; then
  flag_ok 1 rollback
elif [ "$broken_replicas" -gt 0 ]; then
  flag_no 1 rollback "$broken_replicas pod(s) still use the broken version. Look at kubectl rollout history."
else
  flag_no 1 rollback "Roll back to the last version that worked, the one with the new checkout page."
fi

image=$(jq -r '.spec.template.spec.containers[0].image' <<<"$deploy")
version=$(jq -r '.spec.template.spec.containers[0].env[]? | select(.name == "VERSION") | .value' <<<"$deploy")
surge=$(jq -r '.spec.strategy.rollingUpdate.maxSurge // "25%"' <<<"$deploy")
unavail=$(jq -r '.spec.strategy.rollingUpdate.maxUnavailable // "25%"' <<<"$deploy")
done_ok=$(jq '.status.observedGeneration == .metadata.generation and (.status.updatedReplicas // 0) == .spec.replicas and (.status.availableReplicas // 0) == .spec.replicas and (.status.replicas // 0) == .spec.replicas and .spec.replicas == 4' <<<"$deploy")

if [ "$unavail" != "0" ] && [ "$unavail" != "0%" ]; then
  flag_no 2 safe "maxUnavailable is $unavail. An update should never take a working pod away first."
elif [ "$surge" = "0" ] || [ "$surge" = "0%" ]; then
  flag_no 2 safe "maxSurge is $surge. With maxUnavailable 0 too, the update could never start."
elif [ "$version" != "3" ] || [ "$image" != "busybox:1.37" ]; then
  flag_no 2 safe "The shop runs version $version with image $image. Release version 3 with the image busybox:1.37."
elif [ "$done_ok" != "true" ]; then
  flag_no 2 safe "The rollout is not finished, or the shop does not have 4 ready pods. Check kubectl rollout status."
else
  flag_ok 2 safe
fi

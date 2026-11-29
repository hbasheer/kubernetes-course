#!/usr/bin/env bash
# Removes only Docker objects this course created. Every match is by an exact name or a
# "kubernetes-course" prefix, never by a prune or an "all containers" query, because other
# projects on this machine run in the same Docker.
set -euo pipefail

PREFIX="kubernetes-course"
KIND_CONFIG="$(dirname "$0")/../cluster/kind.yaml"
PULLED_RECORD="$(dirname "$0")/../.state/pulled-images"
NODE_IMAGE="$(sed -n 's/^ *image: *\(kindest\/node:[^@]*\)@\(sha256:[0-9a-f]*\).*/kindest\/node@\2/p' "$KIND_CONFIG" | head -1)"

usage() {
  cat <<EOF
Usage: scripts/cleanup.sh [--dry-run] [--yes] [--with-node-image]

  --dry-run          list what would be removed, remove nothing
  --yes              remove without asking
  --with-node-image  also remove the kind node image ($NODE_IMAGE) the course pulled
EOF
}

dry_run=false
assume_yes=false
with_node_image=false
for arg in "$@"; do
  case "$arg" in
    --dry-run) dry_run=true ;;
    --yes) assume_yes=true ;;
    --with-node-image) with_node_image=true ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unknown option: $arg" >&2; usage >&2; exit 2 ;;
  esac
done

starts_with_prefix() { [[ "$1" == "$PREFIX" || "$1" == "$PREFIX"-* || "$1" == "$PREFIX"/* ]]; }

containers=()
while read -r name; do
  [[ -n "$name" ]] && starts_with_prefix "$name" && containers+=("$name")
done < <(docker ps -a --filter "name=$PREFIX" --format '{{.Names}}')

clusters=()
while read -r cluster; do
  [[ -n "$cluster" ]] && starts_with_prefix "$cluster" && clusters+=("$cluster")
done < <(docker ps -a --filter "label=io.x-k8s.kind.cluster" --format '{{.Label "io.x-k8s.kind.cluster"}}' | sort -u)

images=()
while read -r image; do
  [[ -n "$image" ]] && starts_with_prefix "$image" && images+=("$image")
done < <(docker images --format '{{.Repository}}:{{.Tag}}' | grep -v '<none>' || true)
while read -r id; do
  [[ -n "$id" ]] && images+=("$id")
done < <({ docker images --filter dangling=true --filter "label=com.docker.compose.project=$PREFIX" --format '{{.ID}}'; docker images --filter dangling=true --filter "label=course=$PREFIX" --format '{{.ID}}'; } | sort -u)
if $with_node_image && [[ -n "$NODE_IMAGE" ]] && docker image inspect "$NODE_IMAGE" >/dev/null 2>&1; then
  images+=("$NODE_IMAGE")
fi

pulled=()
in_use=()
if [[ -f "$PULLED_RECORD" ]]; then
  while read -r image; do
    [[ -z "$image" ]] && continue
    docker image inspect "$image" >/dev/null 2>&1 || continue
    users=$(docker ps -a --filter "ancestor=$image" --format '{{.Names}}' | grep -v "^$PREFIX" || true)
    if [[ -n "$users" ]]; then in_use+=("$image (used by: $(echo "$users" | tr '\n' ' '))"); else pulled+=("$image"); fi
  done < <(sort -u "$PULLED_RECORD")
fi

networks=()
if docker network inspect "$PREFIX" >/dev/null 2>&1; then networks+=("$PREFIX"); fi

volumes=()
while read -r volume; do
  [[ -n "$volume" ]] && starts_with_prefix "$volume" && volumes+=("$volume")
done < <(docker volume ls --filter "name=$PREFIX" --format '{{.Name}}')

foreign=()
for network in "${networks[@]}"; do
  while read -r attached; do
    [[ -n "$attached" ]] && ! starts_with_prefix "$attached" && foreign+=("$attached")
  done < <(docker network inspect "$network" --format '{{range .Containers}}{{.Name}}{{"\n"}}{{end}}')
done

list() {
  local title="$1"; shift
  echo "$title"
  if [[ $# -eq 0 ]]; then echo "  (none)"; else printf '  %s\n' "$@"; fi
}

list "kind clusters (their node containers and anonymous volumes):" "${clusters[@]}"
list "containers:" "${containers[@]}"
list "images:" "${images[@]}"
list "public images the course pulled (from .state/pulled-images):" "${pulled[@]}"
if [[ ${#in_use[@]} -gt 0 ]]; then list "pulled images kept because another container uses them:" "${in_use[@]}"; fi
list "networks:" "${networks[@]}"
list "volumes:" "${volumes[@]}"

if [[ ${#foreign[@]} -gt 0 ]]; then
  echo
  echo "Refusing to continue: the $PREFIX network has containers the course did not create:" >&2
  printf '  %s\n' "${foreign[@]}" >&2
  echo "Disconnect them first (docker network disconnect $PREFIX <name>), then run this again." >&2
  exit 1
fi

total=$(( ${#containers[@]} + ${#images[@]} + ${#pulled[@]} + ${#networks[@]} + ${#volumes[@]} ))
if [[ $total -eq 0 ]]; then echo; echo "Nothing to remove."; exit 0; fi
if $dry_run; then echo; echo "Dry run: nothing was removed."; exit 0; fi

if ! $assume_yes; then
  echo
  read -r -p "Remove everything listed above? [y/N] " answer
  [[ "$answer" == "y" || "$answer" == "Y" ]] || { echo "Nothing was removed."; exit 0; }
fi

if [[ ${#containers[@]} -gt 0 ]]; then docker rm -f -v "${containers[@]}"; fi
if [[ ${#networks[@]} -gt 0 ]]; then docker network rm "${networks[@]}"; fi
if [[ ${#volumes[@]} -gt 0 ]]; then docker volume rm "${volumes[@]}"; fi
if [[ ${#images[@]} -gt 0 ]]; then docker rmi "${images[@]}"; fi
if [[ ${#pulled[@]} -gt 0 ]]; then docker rmi "${pulled[@]}"; fi
if [[ -f "$PULLED_RECORD" && ${#in_use[@]} -eq 0 ]]; then rm -f "$PULLED_RECORD"; fi
echo "Done."

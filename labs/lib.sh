k() { kubectl --context "$CONTEXT" -n "$NS" "$@"; }

flag_ok() {
  printf 'Flag %s (%s): %s\n' "$1" "$2" "$(jq -r --arg id "$2" '.[$id]' "$FLAGS")"
}

flag_no() {
  printf 'Flag %s (%s): not yet. %s\n' "$1" "$2" "$3"
}

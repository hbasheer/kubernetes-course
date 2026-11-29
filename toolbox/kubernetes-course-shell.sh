export PS1='\[\e[36m\]toolbox\[\e[0m\]:\w\$ '

if [ -z "$KUBECONFIG_READY" ] && kind get clusters 2>/dev/null | grep -qx kubernetes-course; then
  mkdir -p "$(dirname "$KUBECONFIG")"
  kind export kubeconfig --internal --name kubernetes-course >/dev/null 2>&1
  export KUBECONFIG_READY=1
fi

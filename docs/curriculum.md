# Curriculum map

Status: **approved by the user on 2026-11-29.** Decisions are recorded under "Decisions" at the end.

## What this is

An interactive Kubernetes course built the same way as `~/Projects/web-pentest-course` and
`~/Projects/ccna-course`: the same Vite site engine, isometric step-through diagrams, lesson data
format, Arabic and English text, hands-on exercises and per-batch reviews.

It walks the whole of [roadmap.sh/kubernetes](https://roadmap.sh/kubernetes), topic by topic, and
covers every domain and competency of the CKA exam. Lessons that cover the CKAD exam are marked too.

## Who it is for

**People who are not technical.** The learner may never have opened a terminal. So:

- Track 1 teaches everything Kubernetes takes for granted before Kubernetes appears: what a server
  is, the terminal, files and editors, processes, networking, certificates, YAML, JSON and
  containers.
- Nothing is too small to explain. Every term is defined the first time it is used, with an
  everyday comparison first and the precise meaning second.
- Each lesson says what you will type, where you type it (your machine, the toolbox, or a container),
  and what you should see.
- Exam depth comes later and builds on that. By the end a learner can sit the CKA and the CKAD.

## Sources

| Source | Version | Saved copy |
|---|---|---|
| roadmap.sh/kubernetes | read 2026-11-29 from the live page's embedded roadmap data (87 nodes: 14 topics, 53 subtopics, 1 group label) | `docs/sources/roadmap-kubernetes-topics.tsv` |
| CKA curriculum | v1.37, last change 2026-11-12 | `CKA_Curriculum_v1.37.pdf` in https://github.com/cncf/curriculum |
| CKAD curriculum | v1.37 | `CKAD_Curriculum_v1.37.pdf` in the same repo |

Notes on the roadmap data:

- The `kamranahmedse/developer-roadmap` repo no longer holds the roadmap layout, only one content
  file per topic. The topic list was taken from the live page and checked against those files.
- "Gateway API" is on the roadmap but has no content file upstream. Its slug is taken as
  `gateway-api`.
- "Container and Pod Security" has two content files upstream; one is not linked to any node. It is
  one topic here.
- "Cluster Operations" is a group label over four subtopics, not a topic. It is still given a
  lesson (77).

## How it maps to the roadmap and the exams

- 16 tracks. Tracks 2 to 14 follow the roadmap's sections in its order: Introduction, Setting up,
  Running Applications, Services and Networking, Configuration Management, Resource Management,
  Security, Monitoring and Logging, Storage, Scheduling, Autoscaling, Deployment Patterns, Advanced
  Topics (which holds Cluster Operations and extending Kubernetes).
- Track 1 (foundations) comes first because of the audience. Track 15 (troubleshooting, 30% of the
  CKA) and track 16 (exam preparation) come last, because they draw on everything before them.
- Two roadmap subtopics are taught earlier than the roadmap shows them, because later lessons need
  them: Helm charts (roadmap: Deployment Patterns, taught in track 5 because the ingress, metrics
  and observability lessons install software with it) and rolling updates (roadmap: Deployment
  Patterns, taught straight after Deployments).
- The roadmap is lighter than the exams. About 30 lessons exist only because the CKA or CKAD needs
  them (kubeadm, etcd, CoreDNS, Ingress, DaemonSets, probes, ServiceAccounts, admission, Kustomize
  and others). They are marked "none (exam)" in the roadmap column.
- 100 lessons: lesson 0 plus 99 numbered lessons.

Column key in the lesson tables:

- **CKA / CKAD**: `yes` means the lesson teaches a competency from that exam's curriculum.
  `skill` means the exam does not list it, but you cannot pass without it (vim, YAML, JSONPath,
  kubectl speed). Blank means it is not on that exam.

## Lesson kinds

The same three kinds as the other courses, with "lab" adapted to Kubernetes.

| Kind | What the learner does |
|---|---|
| walkthrough | Steps through the animated diagram and reads. No hands-on part. Used where a local cluster cannot show the real thing (cloud providers, cluster autoscaling) or the topic is a concept. |
| exercise | Diagram, then a checklist done in the course toolbox against the course cluster. |
| lab | Diagram, then a scenario: a setup script breaks or prepares something in the cluster, the learner fixes or builds it, and a checker script prints a flag when the cluster is in the right state. The flag is pasted into the lesson page, like the pentest labs. Each lab has its own namespace (or its own throwaway cluster) and a cleanup script that deletes only that. |

## Hands-on setup

### The cluster

- **kind**, cluster name **`kubernetes-course`**: one control-plane node and two worker nodes, each a
  Docker container (`kubernetes-course-control-plane`, `kubernetes-course-worker`,
  `kubernetes-course-worker2`).
- Why kind and not k3d: kind builds its nodes with kubeadm and runs the upstream components
  (etcd, kube-apiserver, scheduler and controller manager as static pods, containerd, kubelet).
  That is what the CKA tests. k3d runs k3s, which replaces etcd by default, bundles its own
  ingress and load balancer, and hides the static pods, so the exam's cluster lessons would not
  match.
- The cluster gets **its own Docker network, `kubernetes-course`**, not kind's shared default
  network `kind`, so nothing about it overlaps with other projects.
- The Kubernetes version matches the exam (v1.37) if a kind node image for it exists. This is
  checked at setup.
- A few lessons use a second throwaway cluster, also named after the course, and delete it at the
  end of the lesson:
  - `kubernetes-course-kubeadm`: bare node containers where the learner runs `kubeadm init`,
    `join`, `upgrade` and etcd backups by hand (lessons 79 to 85).
  - `kubernetes-course-ha`: three control-plane nodes (lesson 82).
  - `kubernetes-course-east`: a second cluster for multi-cluster (lesson 86).

### The toolbox

- No extra installs on the host. `kubectl`, `kind`, `helm`, `etcdctl`, `jq`, `yq`, `vim`, `nano`,
  `curl` and `openssl` live in a **`kubernetes-course-toolbox`** image, built in lesson 0.
- The toolbox joins the `kubernetes-course` network and uses kind's internal kubeconfig, so
  `kubectl` talks to the API server directly on the cluster network. This also keeps working where
  host traffic to ports published from Docker's bridge network is blocked, as some VPN clients do.
- To create and delete kind clusters the toolbox needs the Docker socket. Every course script only
  acts on names that start with `kubernetes-course`.
- Images built in lessons are tagged `kubernetes-course/<name>` and loaded into the cluster with
  `kind load`. No registry is pushed to.

### Cleanup rules

- `scripts/cleanup.sh` removes only what the course created, and lists it before removing it:
  - kind clusters whose name starts with `kubernetes-course`
  - containers named `kubernetes-course-*`
  - images named `kubernetes-course-*` or `kubernetes-course/*`
  - the Docker network `kubernetes-course` and volumes named `kubernetes-course-*`
- Never `docker system prune`, `docker container prune`, `docker image prune`, `docker volume prune`,
  `docker network prune`, or any command over all containers (`docker ps -aq`). Other projects may
  run on the same machine, and those commands would hit them.
- Each lab's cleanup deletes its own namespace or throwaway cluster, nothing more.
- Resource budget: the three-node cluster needs roughly 2 to 3 GB of memory. The HA and kubeadm clusters run only during their lessons.

### Verified (2026-11-29)

Tested with kind v0.33.0, Kubernetes v1.37.0 node image, kubectl v1.37.3, helm v4.3.2.

1. **Works.** kind reuses the `kubernetes-course` network that compose creates
   (`KIND_EXPERIMENTAL_DOCKER_NETWORK`). kind prints "Here be dragons! This is not supported
   currently." because the setting is experimental; lesson 0 explains the warning.
2. **Works.** The toolbox reaches the API server at `https://kubernetes-course-control-plane:6443`
   through the internal kubeconfig. `scripts/cluster.sh up` creates the cluster and switches to it.
3. **Works.** kindnet enforces NetworkPolicies: a deny-all policy turned a working request into a
   timeout. Calico is not needed.
4. **Works.** `scripts/cleanup.sh` removed exactly the three node containers, their three
   anonymous volumes, the toolbox image, the network and the work volume. Every other container,
   network and volume on the machine was untouched (checked against Docker's event log, because
   another session was creating and removing its own containers at the same time).
5. Cluster from nothing to three Ready nodes: about 75 seconds after the node image is cached.

### Still to verify, in the batch that needs it

- MetalLB hands out LoadBalancer addresses from the `kubernetes-course` network (lesson 39,
  batch 4).
- kubeadm can be run by hand inside bare kind node containers (lessons 79 to 85, batch 7). If not,
  those lessons become walkthroughs with real kubeadm output, and the user is told first.

## Lesson 0

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 0 | `00-course-setup` | Course setup: your toolbox, your cluster and the cleanup rule | exercise | none directly; previews `installing-a-local-cluster` (21) | | | Your laptop runs Docker, which runs the toolbox and three node containers that together form the `kubernetes-course` cluster; a fence marks what the course owns. | Build `kubernetes-course-toolbox`, create the `kubernetes-course` cluster, run `kubectl get nodes`, then run `scripts/cleanup.sh --dry-run` and read what it would delete. |


## Track 1. Foundations: everything Kubernetes takes for granted

16 lessons, 1 to 16. For people who have never used a terminal.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 1 | `01-computers-servers-apps` | Computers, servers and apps: what is actually running | walkthrough | none (foundation) | | | A phone asks a server for a web page; the server opens up into CPU, memory, disk and the program answering. | n/a |
| 2 | `02-terminal` | The terminal: typing your first commands | exercise | none (foundation) | skill | skill | A person types into a terminal window; the shell finds the program, runs it and prints the answer back. | In the toolbox: `pwd`, `ls`, `cd`, `echo`, `man`, tab completion, history and Ctrl+C. |
| 3 | `03-files-editors` | Files, folders and editing text with nano and vim | exercise | none (foundation) | skill | skill | A folder tree with a file being created, edited, copied and deleted; vim's modes shown as three rooms. | Create, edit, copy and delete files with `nano` and `vim` (the exam's editor), including vim's insert, save and quit. |
| 4 | `04-users-permissions` | Users, permissions and sudo | exercise | none (foundation) | skill | | Two users ask for the same file; permission bits decide who gets it. | Create two users in the toolbox, `chmod` a file and read it as each user; see what `sudo` changes. |
| 5 | `05-processes-services` | Processes, services and system logs | exercise | none (foundation) | skill | | A machine running many programs; one is a service started by systemd, which restarts it when it dies and writes its logs. | List processes with `ps` and `top`, read a service's logs with `journalctl` inside a kind node container (the kubelet, which comes back in track 15). |
| 6 | `06-ip-ports` | IP addresses, ports and localhost | exercise | none (foundation) | skill | skill | A building (IP address) with numbered doors (ports); a letter addressed to one door. | `ip addr`, `ss -tlnp`, and `curl` against a small web server started in a container. |
| 7 | `07-dns-http` | DNS and HTTP: how a request finds its way | exercise | none (foundation) | skill | skill | A browser asks DNS for a name, gets an address, then sends an HTTP request and gets a status code back. | `dig` and `curl -v` from the toolbox; label the DNS answer, request line, headers and status code. |
| 8 | `08-subnets-routing` | Subnets, CIDR, routing and NAT | exercise | none (foundation) | skill | | A /16 split into smaller ranges; a packet hops through a router and has its source rewritten by NAT. | Work out ranges by hand, check them with `ipcalc`, and read the subnet of the `kubernetes-course` Docker network. |
| 9 | `09-tls-certificates` | Encryption, TLS and certificates | exercise | none (foundation) | skill | | A certificate authority signs a server's certificate; a client checks it before trusting the server. | Make a small CA with `openssl`, sign a certificate and read it with `openssl x509 -text`. The cluster's own certificates come back in lessons 51 and 85. |
| 10 | `10-yaml` | YAML from zero | exercise | none (foundation) | skill | skill | A YAML file drawn as nested boxes: maps, lists and indentation; a wrong indent breaks the shape. | Fix five broken YAML files and check each with `yq`. |
| 11 | `11-json-jsonpath` | JSON, jq and JSONPath | exercise | none (foundation) | skill | skill | The same data as YAML and JSON side by side, with a JSONPath query walking down to one value. | Query sample JSON with `jq`, then the same queries as JSONPath, the syntax `kubectl -o jsonpath` uses. |
| 12 | `12-containers` | What a container is, and how it differs from a virtual machine | exercise | `containers` | | | One machine running three virtual machines (each with its own OS), then the same apps as containers sharing one kernel. | Run a container, look at its processes and file system from inside, and compare `uname -r` inside and outside. |
| 13 | `13-images-registries` | Images, layers, tags and registries | exercise | `containers` | | yes | An image pulled from a registry, layer by layer, then started as two containers. | Pull an image, read its layers with `docker image history`, tag it as `kubernetes-course/...`. |
| 14 | `14-dockerfile` | Building your own image with a Dockerfile | exercise | `containers` | | yes | A Dockerfile's lines turning into layers, then a change rebuilding only the layers after it. | Write a Dockerfile for a tiny web app, build it, change it, rebuild, and run it. |
| 15 | `15-running-containers` | Running containers: ports, environment, volumes and logs | exercise | `containers` | | | A container with a port, environment variables, a mounted folder and a log stream flowing out. | `docker run` with `-e`, `-v` and a name, read `docker logs`, then remove only that container. |
| 16 | `16-why-orchestration` | From one container to hundreds: why orchestration exists | walkthrough | none (foundation) | | | One server running a few containers by hand, then many servers where containers die, move and scale; a conductor takes over. | n/a |


## Track 2. Introduction and setting up

9 lessons, 17 to 25.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 17 | `17-what-is-kubernetes` | What Kubernetes is | walkthrough | `introduction`, `overview-of-kubernetes` | | | You tell the cluster "three copies of my app"; the cluster places them on nodes and keeps them running. | n/a |
| 18 | `18-why-kubernetes` | Why use Kubernetes, and when not to | walkthrough | `why-use-kubernetes`, `kubernetes-alternatives` | | | The same app on a single VM, Docker Compose, Nomad, ECS and serverless, compared to Kubernetes. | n/a |
| 19 | `19-key-concepts` | Key concepts: objects, desired state and control loops | walkthrough | `key-concepts-and-terminologies` | yes | | A thermostat-style loop: observe, compare with desired state, act, repeat. | n/a |
| 20 | `20-architecture` | Cluster architecture: the control plane and the nodes | exercise | none (exam) | yes | | The API server at the centre, etcd, scheduler and controller manager around it, kubelet and kube-proxy on each node. | Find every control-plane component in `kube-system` and as static pod manifests inside the control-plane node container. |
| 21 | `21-getting-a-cluster` | Ways to get a cluster: local, managed and self-built | exercise | `setting-up-kubernetes`, `installing-a-local-cluster`, `choosing-a-managed-provider` | | | Three paths to a cluster: kind on a laptop, EKS, GKE or AKS in the cloud, kubeadm on your own machines. | Read the kind config that built `kubernetes-course`, inspect the node containers, and compare kind, k3d and minikube. Managed providers are explained, not used. |
| 22 | `22-kubectl` | kubectl from zero: kubeconfig, contexts and the everyday commands | exercise | none (exam) | yes | yes | kubectl reads kubeconfig, picks a context, and sends a request to the API server. | `get`, `describe`, `explain`, `-o yaml`, `--dry-run=client -o yaml`, contexts, an alias and autocompletion. |
| 23 | `23-api-objects` | The Kubernetes API: objects, spec, status, versions and deprecations | exercise | none (exam) | yes | yes | An object's YAML split into apiVersion, kind, metadata, spec and status, with the status filled in by a controller. | `kubectl api-resources`, `api-versions`, `explain --recursive`, and spotting a deprecated apiVersion. |
| 24 | `24-namespaces-labels` | Namespaces, labels, selectors and annotations | exercise | none (exam) | yes | yes | The cluster split into namespace rooms; labels as stickers and a selector picking every object with a sticker. | Create namespaces, label pods, select with `-l`, set the default namespace for a context. |
| 25 | `25-first-app` | Deploying your first application | exercise | `deploying-your-first-application` | yes | yes | A command creates a Deployment, which creates pods; a Service puts one name in front of them. | Deploy a small web app imperatively, then declaratively from YAML with `kubectl apply`, and reach it with `curl` from the toolbox. |


## Track 3. Running applications

11 lessons, 26 to 36.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 26 | `26-pods` | Pods: the smallest thing Kubernetes runs | exercise | `running-applications`, `pods` | yes | yes | A pod as a shared box holding containers, one IP and shared volumes, placed on a node by the scheduler. | Create a pod from YAML, exec into it, read its IP, delete it and watch it not come back. |
| 27 | `27-pod-lifecycle` | Pod lifecycle, restart policies, commands, arguments and environment | exercise | `pods` | yes | yes | A pod moving through Pending, Running, Succeeded and Failed, with container states and restarts counted. | Override `command` and `args`, set env vars, use the downward API, and watch restart policies with a failing container. |
| 28 | `28-multi-container-pods` | Multi-container pods: init containers, sidecars and adapters | exercise | `pods` | | yes | An init container prepares a volume, then the app and a sidecar run side by side sharing it. | Build a pod with an init container and a native sidecar that ships the app's log file. |
| 29 | `29-replicasets` | ReplicaSets and self-healing | exercise | `replicasets` | yes | yes | A ReplicaSet counts pods with its label; one pod dies and a new one appears. | Delete pods and watch them return, change a pod's label and watch the ReplicaSet create a replacement. |
| 30 | `30-deployments` | Deployments | exercise | `deployments` | yes | yes | A Deployment owning ReplicaSets, which own pods; scaling changes the count. | Create, scale and edit a Deployment, and read the ReplicaSets it owns. |
| 31 | `31-rolling-updates` | Rolling updates and rollbacks | lab | `rolling-updates--rollbacks` | yes | yes | Old pods replaced a few at a time by new ones, `maxSurge` and `maxUnavailable` shown as gates; a bad version is rolled back. | A broken image is rolled out by the setup script; find it with `rollout status` and `history`, roll back, and get the flag. |
| 32 | `32-probes` | Health checks: liveness, readiness and startup probes | lab | none (exam); review: `resource-health` | yes | yes | A kubelet knocking on each pod: a failed readiness check removes it from the Service, a failed liveness check restarts it. | A slow-starting app keeps getting killed; add the right probes until it stays up. |
| 33 | `33-daemonsets` | DaemonSets: one pod on every node | exercise | none (exam) | yes | yes | A new node joins and a DaemonSet pod appears on it automatically. | Run a DaemonSet, see one pod per node, and see why the control-plane node is skipped (a taint, explained in lesson 66). |
| 34 | `34-statefulsets` | StatefulSets: pods with names and memory | exercise | `statefulsets` | yes | yes | Pods `db-0`, `db-1` and `db-2` created in order, each with its own disk and stable name. | Run a StatefulSet with a headless Service, delete `db-1` and watch it come back with the same name. |
| 35 | `35-jobs-cronjobs` | Jobs and CronJobs | exercise | `jobs` | yes | yes | A Job runs pods until the work succeeds; a CronJob starts a Job on a schedule. | Run a Job with `completions` and `backoffLimit`, then a CronJob every minute, and clean up history. |
| 36 | `36-choosing-workloads` | Choosing the right workload | walkthrough | review: `running-applications` | yes | yes | Five apps (a website, a database, a log shipper, a nightly report, a one-off migration) each matched to its workload. | n/a |


## Track 4. Services and networking

7 lessons, 37 to 43.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 37 | `37-networking-model` | The Kubernetes network model and pod-to-pod traffic | exercise | `services-and-networking`, `networking--pod-to-pod-communication` | yes | | Every pod gets its own IP; a packet travels from a pod on one node to a pod on another through the CNI plugin. | Find pod IPs and the pod CIDR per node, `curl` pod to pod across nodes, and look at the CNI config inside a node. |
| 38 | `38-services-clusterip` | Services: ClusterIP, endpoints and kube-proxy | exercise | `services-and-networking` | yes | yes | A client talks to one stable Service IP; kube-proxy spreads requests over the pods behind it. | Create a ClusterIP Service, read its EndpointSlices, scale the pods and watch the endpoints change. |
| 39 | `39-nodeport-loadbalancer` | Getting traffic in: NodePort and LoadBalancer | exercise | `external-access-to-services`, `load-balancing` | yes | yes | Traffic from outside enters on a node port, or on a load balancer address that forwards to the nodes. | Expose an app as NodePort and as LoadBalancer (MetalLB inside kind), and reach both from the toolbox. |
| 40 | `40-coredns` | Service discovery and CoreDNS | exercise | none (exam) | yes | | A pod asks CoreDNS for `web.shop.svc.cluster.local` and gets the Service IP. | Read `/etc/resolv.conf` in a pod, look up short and full names, and read the CoreDNS Corefile. |
| 41 | `41-ingress` | Ingress and ingress controllers | exercise | review: `external-access-to-services` | yes | yes | One entry point routes `/shop` to one Service and `/blog` to another, by host and path. | Install an ingress controller, write path and host rules, and test them with `curl -H Host:`. |
| 42 | `42-gateway-api` | Gateway API: the successor to Ingress | exercise | `gateway-api` | yes | | GatewayClass, Gateway and HTTPRoute as three layers owned by three different people. | Install a Gateway API implementation, route two paths with an HTTPRoute, and split traffic by weight. |
| 43 | `43-network-policies` | Network policies: who may talk to whom | lab | `network-security` | yes | yes | Pods in a shop namespace with walls added one at a time: deny all, then allow web to api, then api to db. | A database is reachable from everywhere; write policies so only the api can reach it, and get the flag. |


## Track 5. Configuration and packaging

4 lessons, 44 to 47.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 44 | `44-configmaps` | ConfigMaps: settings outside the image | exercise | `configuration-management`, `injecting-pod-config-with-configmaps` | yes | yes | One image, two ConfigMaps, two differently behaving pods; values arrive as env vars and as files. | Create ConfigMaps from literals and files, consume them as env and as a volume, and see which one updates live. |
| 45 | `45-secrets` | Secrets for passwords and keys | exercise | `using-secrets-for-sensitive-data` | yes | yes | A Secret stored in etcd, delivered to only the pod that needs it; base64 shown as wrapping paper, not a lock. | Create Secrets, mount them, decode one with `base64 -d`, and read how encryption at rest is switched on. |
| 46 | `46-kustomize` | Kustomize: one set of files, many environments | exercise | none (exam) | yes | yes | A base set of manifests with dev and prod overlays layered on top. | Build a base and two overlays, change replicas and images per overlay, and apply with `kubectl apply -k`. |
| 47 | `47-helm` | Helm charts: installing packaged software | exercise | `helm-charts` | yes | yes | A chart plus values rendered into manifests, installed as a release with a history. | Add a repo, install a chart with custom values, upgrade, roll back, and uninstall. |


## Track 6. Resource management

3 lessons, 48 to 50.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 48 | `48-requests-limits` | Requests, limits and quality of service | exercise | `resource-management`, `setting-resource-requests-and-limits` | yes | yes | A node's CPU and memory as a box filled by pods' requests; one pod passes its memory limit and is killed. | Set requests and limits, read the QoS class, and trigger an OOMKilled container on purpose. |
| 49 | `49-quotas-limitranges` | ResourceQuotas and LimitRanges for a namespace | lab | `assigning-quotas-to-namespaces` | yes | yes | A namespace with a budget; a pod that would go over it is refused at the door. | Set a quota and a LimitRange on a team namespace so the setup script's greedy pod is refused and the normal ones fit. |
| 50 | `50-metrics-server-top` | Watching resource usage: metrics-server and kubectl top | exercise | `monitoring--optimizing-resource-usage` | yes | yes | Each kubelet reports usage, metrics-server collects it, `kubectl top` shows it. | Install metrics-server in kind, run `kubectl top nodes` and `top pods`, and right-size an over-requested app. |


## Track 7. Security

5 lessons, 51 to 55.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 51 | `51-authentication` | Who are you? Users, certificates and kubeconfig | exercise | `security` | yes | yes | A request arrives at the API server and passes authentication, then authorization, then admission. | Create a user with a certificate signing request, approve it, build a kubeconfig for them and log in as them. |
| 52 | `52-rbac` | Role-based access control | lab | `role-based-access-control-rbac` | yes | yes | Subjects, Roles and RoleBindings as three linked cards; the same user allowed in one namespace and refused in another. | Give the lesson 51 user exactly the rights the scenario asks for, check with `kubectl auth can-i`, and get the flag. |
| 53 | `53-service-accounts` | ServiceAccounts: identities for pods | exercise | none (exam) | yes | yes | A pod carries a short-lived token and calls the API server as its ServiceAccount. | Create a ServiceAccount, call the API from a pod with its token, bind it to a Role, and turn off token mounting. |
| 54 | `54-admission-control` | Admission control and Pod Security | exercise | none (exam) | yes | yes | A request passes through mutating and validating admission before it is saved; a privileged pod is turned away. | Label a namespace for the `restricted` Pod Security level, try to run a privileged pod, and write a small ValidatingAdmissionPolicy. |
| 55 | `55-security-context` | Security contexts: running containers safely | exercise | `container-and-pod-security` | | yes | One container as root with every capability, the same one as non-root, read-only, with capabilities dropped. | Set `runAsUser`, `runAsNonRoot`, `readOnlyRootFilesystem` and dropped capabilities, and check each with `id` and a write test. |


## Track 8. Monitoring and logging

5 lessons, 56 to 60.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 56 | `56-logs` | Logs: container output and where it goes | exercise | `monitoring-and-logging`, `logs` | yes | yes | A container writes to stdout and stderr; the runtime stores it on the node; `kubectl logs` reads it back. | `kubectl logs` with `-f`, `--previous`, `-c` and label selectors, then find the same log file on the node. |
| 57 | `57-events-health` | Events, conditions and resource health | exercise | `resource-health` | yes | yes | Objects report conditions; events form a timeline of what the cluster did and why. | Read events sorted by time, and the conditions of a node, a pod and a Deployment. |
| 58 | `58-metrics` | Metrics and Prometheus | exercise | `metrics` | yes | | Prometheus scraping numbers from apps and the cluster over time and drawing them as a line. | Install Prometheus with Helm and query CPU and restarts with PromQL. |
| 59 | `59-traces` | Traces: following one request through many services | walkthrough | `traces` | | | One request crossing three services, timed as spans in a waterfall. | n/a |
| 60 | `60-observability-stack` | Observability engines: putting logs, metrics and traces together | exercise | `observability-engines` | | | Logs, metrics and traces flowing into one place, with an alert raised. | Install a small Grafana and Loki stack with Helm and find one app's errors through their APIs with `curl`; the dashboards are shown as walkthrough screens. |


## Track 9. Storage

4 lessons, 61 to 64.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 61 | `61-volumes` | Volumes: emptyDir, hostPath, projected and ephemeral | exercise | `storage-and-volumes` | yes | yes | A pod dies and its emptyDir goes with it; a hostPath stays on the node. | Share an emptyDir between two containers, mount a hostPath, and combine a ConfigMap and a Secret in one projected volume. |
| 62 | `62-pv-pvc` | PersistentVolumes and PersistentVolumeClaims | lab | `storage-and-volumes` | yes | yes | A claim asks for 1 Gi with an access mode and is bound to a matching volume; reclaim policy decides what happens on delete. | A claim stays Pending; fix the size, access mode or class mismatch and get the flag. Then delete it under Retain and Delete. |
| 63 | `63-storageclasses-csi` | StorageClasses, dynamic provisioning and CSI drivers | exercise | `csi-drivers` | yes | | A claim names a class; the CSI driver creates the disk on demand. | Read kind's default StorageClass and its provisioner, make a second class, and watch volumes appear for new claims. |
| 64 | `64-stateful-apps` | Running a stateful application: a database | exercise | `stateful-applications` | | | PostgreSQL in a StatefulSet with its own claim, surviving a pod deletion with its data intact. | Run PostgreSQL, write a row, delete the pod, read the row back, then back it up with `pg_dump`. |


## Track 10. Scheduling

5 lessons, 65 to 69.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 65 | `65-scheduling-basics` | How the scheduler picks a node: selectors and affinity | exercise | `scheduling`, `basics` | yes | | The scheduler filters out nodes that cannot fit, scores the rest and binds the pod to the winner. | Use `nodeName`, `nodeSelector`, node affinity and pod anti-affinity on the two workers. |
| 66 | `66-taints-tolerations` | Taints and tolerations | exercise | `taints-and-tolerations` | yes | | A tainted node turns pods away unless they carry the matching toleration. | Taint a worker, see pods avoid it, add a toleration, and read the control-plane node's own taint. |
| 67 | `67-topology-spread` | Topology spread constraints | exercise | `topology-spread-constraints` | yes | | Six pods spread evenly across two zones instead of piling up on one. | Label the workers as two zones and spread a Deployment with `maxSkew`. |
| 68 | `68-pod-priority` | Pod priority and preemption | exercise | `pod-priorities` | yes | | A full node; a high-priority pod arrives and a low-priority one is evicted to make room. | Create two PriorityClasses, fill a node, and watch preemption happen. |
| 69 | `69-evictions` | Evictions, disruption budgets and draining | exercise | `evictions` | yes | yes | A node under memory pressure evicts pods; a drain respects a PodDisruptionBudget. | Write a PodDisruptionBudget, `kubectl drain` a worker, and see which pods move and which are protected. |


## Track 11. Autoscaling

3 lessons, 70 to 72.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 70 | `70-hpa` | Horizontal Pod Autoscaler | exercise | `autoscaling`, `horizontal-pod-autoscaler-hpa` | yes | | CPU rises, the HPA adds pods; load drops, it removes them. | Create an HPA, generate load from a pod, and watch replicas rise and fall with `kubectl get hpa -w`. |
| 71 | `71-vpa` | Vertical Pod Autoscaler and resizing pods in place | exercise | `vertical-pod-autoscaler-vpa` | yes | | The VPA watches usage and recommends bigger or smaller requests for the same pods. | Install the VPA, read its recommendation for an app, and resize a running pod's CPU in place. |
| 72 | `72-cluster-autoscaling` | Cluster autoscaling: adding and removing nodes | walkthrough | `cluster-autoscaling` | yes | | Pending pods cause a new node to be bought; empty nodes are removed later. Cluster Autoscaler and Karpenter compared. | n/a (needs a cloud provider) |


## Track 12. Deployment patterns

4 lessons, 73 to 76.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 73 | `73-blue-green` | Blue-green deployments | exercise | `deployment-patterns`, `blue-green-deployments` | | yes | Two full copies of the app, blue live and green waiting; the Service selector flips all traffic at once. | Run blue and green Deployments and switch the Service's selector, then switch back. |
| 74 | `74-canary` | Canary deployments | exercise | `canary-deployments` | | yes | A small share of users is sent to the new version while most stay on the old one. | A canary by replica ratio behind one Service, then by weight with an HTTPRoute (lesson 42). |
| 75 | `75-ci-cd` | CI/CD: from a code change to the cluster | walkthrough | `ci--cd-integration` | | | A commit triggers tests, an image build, a push and a deploy. | n/a (code pair: a pipeline that runs `kubectl apply` vs one that only updates a git repo for GitOps) |
| 76 | `76-gitops` | GitOps with Argo CD | exercise | `gitops` | | | Argo CD watches a git repo and keeps the cluster in step with it, undoing manual changes. | Install Argo CD, point it at a local git repo served inside the cluster, change the repo and watch it sync. |


## Track 13. Cluster operations

10 lessons, 77 to 86. The roadmap groups these under the "Cluster Operations" label inside Advanced
Topics. The CKA's largest install-and-maintain tasks live here.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 77 | `77-own-cluster` | Should you manage your own cluster? | walkthrough | `should-you-manage-your-own-cluster`, Cluster Operations label | | | A line showing who looks after what: managed services on one side, self-built clusters on the other. | n/a |
| 78 | `78-extension-interfaces` | Plug-in points: CRI, CNI and CSI | exercise | none (exam); review: `csi-drivers` | yes | | The kubelet talks to the runtime through CRI, to the network plugin through CNI, and to storage through CSI. | Inside a node, use `crictl` against containerd, read the CNI config and binaries, and list CSI drivers. |
| 79 | `79-prepare-infrastructure` | Preparing machines for Kubernetes | exercise | none (exam) | yes | | A bare machine made ready step by step: runtime, kernel modules, sysctl, swap off, kubeadm, kubelet and kubectl. | Prepare a bare node container in the throwaway `kubernetes-course-kubeadm` cluster. |
| 80 | `80-kubeadm-control-plane` | Installing the control plane with kubeadm | lab | `installing-the-control-plane` | yes | | `kubeadm init` writing certificates, static pod manifests and a kubeconfig, then a CNI bringing the node to Ready. | Run `kubeadm init` by hand, install a CNI, and get the flag when the node is Ready. |
| 81 | `81-worker-nodes` | Adding and managing worker nodes | lab | `adding-and-managing-worker-nodes` | yes | | A worker joins with a token; cordon, drain and uncordon move it in and out of service. | Join a worker to your kubeadm cluster, label it, cordon, drain and uncordon it. |
| 82 | `82-ha-control-plane` | A highly available control plane | exercise | none (exam) | yes | | Three control planes behind a load balancer, stacked etcd versus external etcd; one control plane dies and the cluster keeps working. | Create the throwaway `kubernetes-course-ha` cluster, stop one control-plane container, and show the API still answers. |
| 83 | `83-upgrades` | Upgrading a cluster with kubeadm | lab | none (exam) | yes | | Control plane first, then each node drained, upgraded and returned, one minor version at a time. | Upgrade your kubeadm cluster by one minor version and get the flag when every node reports the new version. |
| 84 | `84-etcd-backup` | Backing up and restoring etcd | lab | none (exam) | yes | | A snapshot taken from etcd, the cluster damaged, the snapshot restored. | Take an `etcdctl` snapshot, delete a namespace, restore the snapshot and get the flag when the namespace is back. |
| 85 | `85-certificates` | The cluster's certificates and renewing them | exercise | none (exam) | yes | | The CA at the root of the cluster's certificates: API server, kubelet, etcd and admin. | `kubeadm certs check-expiration`, read a certificate with `openssl`, and renew them. |
| 86 | `86-multi-cluster` | Managing more than one cluster | exercise | `multi-cluster-management` | | | Two clusters, one kubeconfig, a context switch between them, and tools that manage many clusters at once. | Create the throwaway `kubernetes-course-east` cluster, switch contexts, deploy to both, then delete it. |


## Track 14. Extending Kubernetes

5 lessons, 87 to 91.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 87 | `87-extensions-apis` | How Kubernetes is extended: APIs, webhooks and the aggregation layer | walkthrough | `advanced-topics`, `kubernetes-extensions-and-apis` | yes | | The API server with plug-ins: new resource types, admission webhooks and aggregated APIs. | n/a |
| 88 | `88-crds` | Custom Resource Definitions | exercise | `custom-resource-definitions-crds` | yes | yes | A new kind, `Backup`, added to the API and then created like any built-in object. | Write a CRD, create objects of it, and read them with `kubectl get backups`. |
| 89 | `89-operators` | Operators: installing and configuring them | exercise | review: `creating-custom-controllers` | yes | yes | An operator watching its custom resources and running the real software for you. | Install an operator with Helm (for example CloudNativePG), create a database by writing one custom resource. |
| 90 | `90-custom-controllers` | Writing a custom controller | walkthrough | `creating-custom-controllers` | | | A watch, a queue and a reconcile function keeping one resource in its desired state. | n/a (code pair: a shell loop controller vs a short controller-runtime reconciler in Go) |
| 91 | `91-custom-schedulers` | Custom schedulers, profiles and extenders | exercise | `custom-schedulers-and-extenders` | | | A pod naming a second scheduler is placed by it while the default scheduler ignores it. | Run a second scheduler in the cluster and send a pod to it with `schedulerName`. |


## Track 15. Troubleshooting

5 lessons, 92 to 96. 30% of the CKA. Every lesson is a lab with broken scenarios.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 92 | `92-debugging-method` | A method for debugging anything in Kubernetes | lab | review: `resource-health`, `logs` | yes | yes | A decision tree from symptom to cause: get, describe, events, logs, exec, debug. | Use `kubectl debug` with an ephemeral container on a container that has no shell, find the fault, get the flag. |
| 93 | `93-troubleshoot-apps` | Troubleshooting applications | lab | review: `pods`, `deployments` | yes | yes | Five broken pods: Pending, ImagePullBackOff, CrashLoopBackOff, OOMKilled and not ready. | Fix five broken apps from the setup script, one flag each. |
| 94 | `94-troubleshoot-networking` | Troubleshooting services and networking | lab | review: `services-and-networking`, `network-security` | yes | yes | A request that should reach a pod stopping at each possible break: DNS, selector, port, policy. | Fix a Service with a wrong selector, a wrong targetPort, a DNS failure and a blocking policy. |
| 95 | `95-troubleshoot-control-plane` | Troubleshooting cluster components | lab | none (exam) | yes | | A control plane with one component down, found through static pod manifests and their logs. | In the kubeadm cluster, fix a broken API server manifest, a broken scheduler and a stopped controller manager. |
| 96 | `96-troubleshoot-nodes` | Troubleshooting clusters and nodes | lab | none (exam) | yes | | A NotReady node traced to the kubelet, the container runtime or the network. | Fix a node with a stopped kubelet, a wrong kubelet config and a stopped containerd, using `systemctl` and `journalctl`. |


## Track 16. The exams

3 lessons, 97 to 99.

| # | id | Title | Kind | Roadmap topics | CKA | CKAD | Diagram | Hands-on |
|---|---|---|---|---|---|---|---|---|
| 97 | `97-exam-prep` | The CKA and CKAD exams: format, environment and speed | walkthrough | none (exam) | skill | skill | Two hours, a remote desktop, many clusters and contexts, the official docs in a browser tab, and a clock. | n/a (code pair: a slow way and a fast way to do the same task with `--dry-run=client -o yaml`) |
| 98 | `98-cka-mock` | CKA practice exam | lab | review | yes | | The five CKA domains as a map, each task linked back to its lesson. | A timed set of tasks across all five domains, checked by script, one flag per task. |
| 99 | `99-ckad-mock` | CKAD practice exam | lab | review | | yes | The five CKAD domains as a map, each task linked back to its lesson. | A timed set of tasks across all five domains, checked by script, one flag per task. |


## CKAD lessons

Lessons that teach a CKAD competency (`yes` above): 13, 14, 22 to 36, 38, 39, 41, 43 to 57,
61, 62, 69, 73, 74, 88, 89, 92 to 94, 99. Skill lessons for the CKAD: 2, 3, 6, 7, 10, 11,
97.

A CKAD-only path: lesson 0, track 1, then the lessons above in order.


## Build order

Batches of 8 to 12 lessons that share tools and diagram nodes, in course order.

| Batch | Lessons | Theme | Why together |
|---|---|---|---|
| 1 | 0 to 11 (12) | Setup and foundations up to JSON | Lesson 0 builds the toolbox and cluster everything else needs; the rest are terminal and networking basics. |
| 2 | 12 to 25 (14) | Containers, then Kubernetes introduction | One diagram set (machine, container, node, control plane); ends with the first deployed app. |
| 3 | 26 to 36 (11) | Running applications | Shared pod, ReplicaSet and Deployment nodes; first labs and the checker pattern. |
| 4 | 37 to 47 (11) | Networking, configuration, packaging | MetalLB, ingress controller, Gateway API and Helm installed once and reused. |
| 5 | 48 to 60 (13) | Resources, security, monitoring | metrics-server and Prometheus feed each other; security lessons share the lesson 51 user. |
| 6 | 61 to 72 (12) | Storage, scheduling, autoscaling | All use the two-worker cluster, labels and zones. |
| 7 | 73 to 86 (14) | Deployment patterns and cluster operations | The kubeadm throwaway cluster serves lessons 79 to 85. |
| 8 | 87 to 99 (13) | Extending, troubleshooting, exams | Troubleshooting and mock exams reuse every earlier setup. |

Each batch ships English and Arabic together, then gets the same review as the other courses.


## Exam coverage

### CKA v1.37

| Domain | Weight | Competency | Lessons |
|---|---|---|---|
| Storage | 10% | Implement storage classes and dynamic volume provisioning | 63 |
| | | Configure volume types, access modes and reclaim policies | 61, 62 |
| | | Manage persistent volumes and persistent volume claims | 62, 64 |
| Troubleshooting | 30% | Troubleshoot clusters and nodes | 96, 81 |
| | | Troubleshoot cluster components | 95, 20, 78 |
| | | Monitor cluster and application resource usage | 50, 58, 57 |
| | | Manage and evaluate container output streams | 56, 92 |
| | | Troubleshoot services and networking | 94, 40, 43 |
| Workloads and Scheduling | 15% | Understand application deployments and how to perform rolling update and rollbacks | 30, 31 |
| | | Use ConfigMaps and Secrets to configure applications | 44, 45 |
| | | Configure workload autoscaling | 70, 71, 72 |
| | | Understand the primitives used to create robust, self-healing, application deployments | 29, 30, 32, 33, 34, 69 |
| | | Configure Pod admission and scheduling (limits, node affinity, etc.) | 48, 49, 54, 65, 66, 67, 68 |
| Cluster Architecture, Installation and Configuration | 25% | Manage role based access control (RBAC) | 52, 51, 53 |
| | | Prepare underlying infrastructure for installing a Kubernetes cluster | 79 |
| | | Create and manage Kubernetes clusters using kubeadm | 80, 81 |
| | | Manage the lifecycle of Kubernetes clusters | 83, 84, 85, 81 |
| | | Implement and configure a highly-available control plane | 82 |
| | | Use Helm and Kustomize to install cluster components | 47, 46 |
| | | Understand extension interfaces (CNI, CSI, CRI, etc.) | 78, 37, 63 |
| | | Understand CRDs, install and configure operators | 88, 89 |
| Services and Networking | 20% | Understand connectivity between Pods | 37 |
| | | Define and enforce Network Policies | 43 |
| | | Use ClusterIP, NodePort, LoadBalancer service types and endpoints | 38, 39 |
| | | Use the Gateway API to manage Ingress traffic | 42 |
| | | Know how to use Ingress controllers and Ingress resources | 41 |
| | | Understand and use CoreDNS | 40 |

The CKA PDF titles the networking domain "Servicing and Networking"; the curriculum README calls it
"Services & Networking". They are the same domain.

### CKAD v1.37

| Domain | Weight | Competency | Lessons |
|---|---|---|---|
| Application Design and Build | 20% | Define, build and modify container images | 13, 14 |
| | | Choose and use the right workload resource (Deployment, DaemonSet, CronJob, etc.) | 30, 33, 34, 35, 36 |
| | | Understand multi-container Pod design patterns (e.g. sidecar, init and others) | 28 |
| | | Utilize persistent and ephemeral volumes | 61, 62 |
| Application Deployment | 20% | Use Kubernetes primitives to implement common deployment strategies (e.g. blue/green or canary) | 73, 74 |
| | | Understand Deployments and how to perform rolling updates | 30, 31 |
| | | Use the Helm package manager to deploy existing packages | 47 |
| | | Kustomize | 46 |
| Application Observability and Maintenance | 15% | Understand API deprecations | 23 |
| | | Implement probes and health checks | 32 |
| | | Use built-in CLI tools to monitor Kubernetes applications | 50, 57 |
| | | Utilize container logs | 56 |
| | | Debugging in Kubernetes | 92, 93, 94 |
| Application Environment, Configuration and Security | 25% | Discover and use resources that extend Kubernetes (CRD, Operators) | 88, 89 |
| | | Understand authentication, authorization and admission control | 51, 52, 54 |
| | | Understand requests, limits, quotas | 48, 49 |
| | | Define resource requirements | 48 |
| | | Understand ConfigMaps | 44 |
| | | Create & consume Secrets | 45 |
| | | Understand ServiceAccounts | 53 |
| | | Understand Application Security (SecurityContexts, Capabilities, etc.) | 55 |
| Services and Networking | 20% | Demonstrate basic understanding of NetworkPolicies | 43 |
| | | Provide and troubleshoot access to applications via services | 38, 39, 94 |
| | | Use Ingress rules to expose applications | 41 |

Every CKA and CKAD competency maps to at least one lesson.


## Roadmap coverage

67 topic slugs (14 sections and 53 subtopics, including `gateway-api`). Listed in roadmap
order. Lessons after "review" revisit the topic.

| Slug | Roadmap label | Covered by |
|---|---|---|
| `introduction` | Introduction | 17 |
| `overview-of-kubernetes` | Overview of Kubernetes | 17 |
| `why-use-kubernetes` | Why use Kubernetes? | 18 |
| `key-concepts-and-terminologies` | Key Concepts and Terminologies | 19 |
| `kubernetes-alternatives` | Kubernetes Alternatives | 18 |
| `containers` | Containers | 12, 13, 14, 15 |
| `setting-up-kubernetes` | Setting up Kubernetes | 21 |
| `deploying-your-first-application` | Deploying your First Application | 25 |
| `choosing-a-managed-provider` | Choosing a Managed Provider | 21 |
| `installing-a-local-cluster` | Installing a Local Cluster | 21; review: 0 |
| `running-applications` | Running Applications | 26; review: 36 |
| `pods` | Pods | 26, 27, 28; review: 93 |
| `replicasets` | ReplicaSets | 29 |
| `deployments` | Deployments | 30; review: 93 |
| `statefulsets` | StatefulSets | 34 |
| `jobs` | Jobs | 35 |
| `configuration-management` | Configuration Management | 44 |
| `injecting-pod-config-with-configmaps` | Injecting Pod Config with ConfigMaps | 44 |
| `using-secrets-for-sensitive-data` | Using Secrets for Sensitive Data | 45 |
| `services-and-networking` | Services and Networking | 37, 38; review: 94 |
| `gateway-api` | Gateway API | 42 |
| `external-access-to-services` | External Access to Services | 39; review: 41 |
| `load-balancing` | Load Balancing | 39 |
| `networking--pod-to-pod-communication` | Networking & Pod-to-Pod Communication | 37 |
| `role-based-access-control-rbac` | Role Based Access Control (RBAC) | 52 |
| `network-security` | Network Security | 43; review: 94 |
| `container-and-pod-security` | Container and Pod Security | 55 |
| `security` | Security | 51 |
| `resource-management` | Resource Management | 48 |
| `setting-resource-requests-and-limits` | Setting Resource Requests and Limits | 48 |
| `assigning-quotas-to-namespaces` | Assigning Quotas to Namespaces | 49 |
| `monitoring--optimizing-resource-usage` | Monitoring & Optimizing Resource Usage | 50 |
| `monitoring-and-logging` | Monitoring and Logging | 56 |
| `logs` | Logs | 56; review: 92 |
| `metrics` | Metrics | 58 |
| `traces` | Traces | 59 |
| `resource-health` | Resource Health | 57; review: 32, 92 |
| `observability-engines` | Observability Engines | 60 |
| `storage-and-volumes` | Storage and Volumes | 61, 62 |
| `csi-drivers` | CSI Drivers | 63; review: 78 |
| `stateful-applications` | Stateful Applications | 64 |
| `scheduling` | Scheduling | 65 |
| `basics` | Basics (under Scheduling) | 65 |
| `taints-and-tolerations` | Taints and Tolerations | 66 |
| `topology-spread-constraints` | Topology Spread Constraints | 67 |
| `pod-priorities` | Pod Priorities | 68 |
| `evictions` | Evictions | 69 |
| `autoscaling` | Autoscaling | 70 |
| `horizontal-pod-autoscaler-hpa` | Horizontal Pod Autoscaler (HPA) | 70 |
| `vertical-pod-autoscaler-vpa` | Vertical Pod Autoscaler (VPA) | 71 |
| `cluster-autoscaling` | Cluster Autoscaling | 72 |
| `deployment-patterns` | Deployment Patterns | 73 |
| `ci--cd-integration` | CI / CD Integration | 75 |
| `gitops` | GitOps | 76 |
| `helm-charts` | Helm Charts | 47 |
| `canary-deployments` | Canary Deployments | 74 |
| `blue-green-deployments` | Blue-Green Deployments | 73 |
| `rolling-updates--rollbacks` | Rolling Updates / Rollbacks | 31 |
| `advanced-topics` | Advanced Topics | 87 |
| `should-you-manage-your-own-cluster` | Should you manage your own Cluster? | 77 |
| `installing-the-control-plane` | Installing the Control Plane | 80 |
| `adding-and-managing-worker-nodes` | Adding and Managing Worker Nodes | 81 |
| `multi-cluster-management` | Multi-Cluster Management | 86 |
| `creating-custom-controllers` | Creating Custom Controllers | 90; review: 89 |
| `custom-schedulers-and-extenders` | Custom Schedulers and Extenders | 91 |
| `custom-resource-definitions-crds` | Custom Resource Definitions (CRDs) | 88 |
| `kubernetes-extensions-and-apis` | Kubernetes Extensions and APIs | 87 |

All 67 slugs are covered by at least one lesson. The "Cluster Operations" group label is covered by
77.


## Gaps

### Coverage gaps

None. Every roadmap topic, every CKA competency and every CKAD competency has a lesson.

### Hands-on gaps (what the local cluster cannot really do)

| Topic | Lesson | What happens instead |
|---|---|---|
| Managed providers (EKS, GKE, AKS) | 21, 77 | Explained and compared, not used. No cloud account, no cost. |
| Cluster autoscaling | 72 | Walkthrough. kind cannot buy new nodes. |
| CI/CD and custom controllers | 75, 90 | Walkthroughs with code pairs. Writing a Go controller is beyond a non-technical learner's hands-on path; reading one is not. |
| Traces | 59 | Walkthrough. A tracing stack is heavy for the little it shows locally. |
| LoadBalancer Services | 39 | Works only with MetalLB added to kind (to verify). |
| kubeadm install, upgrade, HA, etcd restore | 79 to 85 | Depends on running kubeadm by hand inside kind node containers (to verify). Fallback: walkthroughs with real output. |
| Browser access to cluster apps | 41, 42, 60, 76 | Terminal only (decision 2). Ingress and Gateway are tested with `curl`; Grafana and Argo CD screens are shown as walkthrough views. |
| The real exam environment | 97 to 99 | The mock exams copy its style (contexts, time limit, docs only), but not its remote desktop. |

### Roadmap data gaps

- `gateway-api` has no content file upstream (slug assumed).
- `container-and-pod-security` has a duplicate, unlinked content file upstream.
- The roadmap has no nodes for many exam topics. Those lessons are marked "none (exam)".


## Decisions (user, 2026-11-29)

1. **Bilingual**, Arabic and English, the same as the other two courses: Modern Standard Arabic,
   English is the source, one Arabic overlay file per lesson, commands, output, YAML and diagram
   labels stay English and left to right.
2. **Terminal only** (option a). Every lesson works from `curl` and `kubectl` in the toolbox. No
   browser access to apps inside the cluster, and no VPN changes. Lessons 60 and 76 show their
   dashboards as walkthrough screens instead of opening them.
3. **kind**, cluster name `kubernetes-course`.
4. Track 1 stays at 16 foundation lessons, written for people with no technical background.

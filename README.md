# Kubernetes from zero

A bilingual (English and Arabic) interactive Kubernetes course for people with no technical
background. It covers every topic on [roadmap.sh/kubernetes](https://roadmap.sh/kubernetes) and
every CKA competency, and marks the lessons that cover the CKAD. The lesson map is in
[docs/curriculum.md](docs/curriculum.md).

Live site: https://kubernetes-course.vercel.app

Each lesson is an animated isometric diagram you step through (the Vite site under `site/`), with
hands-on work in a course toolbox against a local practice cluster.

## Run the site

```sh
npm install
npm run dev      # http://localhost:5173
npm run build
npm test
```

## The toolbox and the cluster

Nothing is installed on the host except Docker. kubectl, kind, helm, yq, jq, vim and the network
tools live in the `kubernetes-course-toolbox` image.

```sh
docker compose --profile toolbox run --rm toolbox     # from the repo root
/course/scripts/cluster.sh up                          # inside the toolbox
kubectl get nodes
/course/scripts/cluster.sh down
```

- The cluster is a kind cluster named `kubernetes-course`: one control-plane node and two workers,
  Kubernetes v1.37, each a Docker container.
- It runs on its own Docker network, `kubernetes-course`, not kind's shared `kind` network.
- The toolbox joins that network and talks to the API server at
  `https://kubernetes-course-control-plane:6443`. That also keeps it working where host traffic to
  ports published from Docker's bridge network is blocked, as some VPN clients do.
- The toolbox mounts the Docker socket so kind can create node containers. Course scripts only act
  on names starting with `kubernetes-course`.
- `/work` in the toolbox is the `kubernetes-course-work` volume and survives between sessions. The
  repo is mounted read-only at `/course`.

## Cleanup rule

The course removes only what it created. Never use Docker's prune commands or anything that acts
on all containers: other projects run on this machine.

```sh
scripts/cleanup.sh --dry-run          # list what would go
scripts/cleanup.sh                    # list, ask, remove
scripts/cleanup.sh --with-node-image  # also remove the kindest/node image the course pulled
```

It matches kind clusters named `kubernetes-course*` (node containers and their anonymous volumes),
containers named `kubernetes-course-*`, images named `kubernetes-course-*` or `kubernetes-course/*`
(plus untagged leftovers carrying the compose project label or `course=kubernetes-course`), the
`kubernetes-course` network and volumes named `kubernetes-course-*`. It refuses to remove the
network while a container the course did not create is attached to it.

Public images are pulled only with `course-pull IMAGE` inside the toolbox. It pulls only when the
image is missing and records it in `.state/pulled-images` (gitignored); cleanup removes exactly
those, and skips any that a non-course container uses. An image that was already on the machine
is never recorded. Images the lessons build are tagged `kubernetes-course/<name>` and their
Dockerfiles carry `LABEL course="kubernetes-course"`, so untagged leftovers from rebuilds are
cleaned too. Lessons never use folder paths with `docker run -v` from the toolbox: the path would
refer to the host, and Docker would create it there.

## Lessons

- English lessons: `site/src/lessons/<id>.js`, registered in `site/src/lessons/index.js`.
- Arabic overlays: `site/src/lessons/ar/<id>.js`, translatable text only, matched by position.
  Commands, output, YAML and diagram labels stay English. `factLabels` and `factValues` translate
  the facts strip.
- `validateLesson` and `validateOverlay` must return `[]` (`npm test` checks both).
- Reference lessons from the pentest course: `docs/reference-lessons/`.

## Labs

Each lab lives in `labs/<lesson id>/`: `setup.sh` builds the scenario, `check.sh` prints a flag
for each part that is right and a hint for each part that is not, and `flags.json` holds the plain
flags (the lesson stores only their SHA-256, and `npm test` checks they match). `labs/lib.sh` has
the shared helpers. Learners run them inside the toolbox:

```sh
/course/scripts/lab.sh start 31   # create namespace lab-31, label it, run setup.sh
/course/scripts/lab.sh check 31   # run check.sh
/course/scripts/lab.sh reset 31   # stop, then start
/course/scripts/lab.sh stop 31    # delete namespace lab-31
```

`lab.sh` talks only to the context `kind-kubernetes-course`, and `stop` deletes a namespace only
if it carries the label `lab=<lesson id>` that `start` put on it. Deleting the cluster removes
every lab namespace too.

## Engine changes from the pentest course

The engine was copied from `~/Projects/web-pentest-course`. Changes:

- Branding and storage keys (`k8sc-lang`, `k8sc-theme`, `k8sc-progress`, `k8sc-exchange`).
- Flow tones are `request`, `response`, `failure` and `warning` (were `attack` and `leak`).
- Code blocks accept `yaml`, `json` and `dockerfile`.
- Prose supports `**bold**` for new terms.
- Overlays can translate fact values (`factValues`).
- The code pair is labelled Before and After unless a side sets its own `label`.
- New isometric objects: `pod`, `container`, `image`, `control` (control plane) and `person`.
- The flag-hash test skips when no lesson has a lab.
- The lab tab shows the `lab.sh` commands and the lab's namespace instead of a localhost port.
- Ported from the pentest course later: the track-by-track home page, the phone layout fix for the
  lesson page, and the GitHub profile link in the header.

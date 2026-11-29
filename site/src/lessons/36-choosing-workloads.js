export default {
  id: "36-choosing-workloads", number: 36, title: "Choosing the right workload", track: "Running applications",
  summary: "Match five everyday programs to the object that should run them: a website, a database, a log shipper, a nightly report and a one-off database migration. Three questions decide every case.",
  kind: "walkthrough",
  learn: [
    "The three questions that pick a workload",
    "Deployment, StatefulSet and DaemonSet for programs that keep running",
    "Job and CronJob for work that finishes",
    "When a bare pod or a bare ReplicaSet is acceptable",
    "How one real application combines several workloads",
  ],
  intro: [
    { p: "Lessons 26 to 35 gave you seven ways to run containers. Kubernetes calls the objects that run pods **workloads**. This lesson puts them side by side and picks the right one for five real programs. There are no commands; it is a map to come back to." },
  ],
  diagram: { nodes: [
    { id: "you", label: "you, choosing", kind: "person", x: 320, y: 320 },
    { id: "web", label: "website", kind: "server", x: 0, y: 0 },
    { id: "db", label: "database", kind: "db", x: 640, y: 0 },
    { id: "logs", label: "log shipper", kind: "bot", x: 0, y: 640 },
    { id: "report", label: "nightly report", kind: "service", x: 640, y: 640 },
    { id: "migrate", label: "migration", kind: "container", x: 320, y: 0 },
  ] },
  steps: [
    {
      title: "The questions",
      caption: "Does it run forever, or finish? If it runs forever: are the copies interchangeable, or does each need its own identity? And does it belong to each node rather than to the app?",
      show: ["you", "web", "db", "logs", "report", "migrate"], highlight: ["you"],
      facts: [{ label: "App", value: "any" }, { label: "Workload", value: "to be chosen" }],
      detail: [
        { p: "Finishes, once: **Job**. Finishes, on a schedule: **CronJob**. Runs forever, one copy per node: **DaemonSet**. Runs forever, copies with names and their own data: **StatefulSet**. Runs forever, interchangeable copies: **Deployment**. That covers nearly everything." },
        { p: "Each of them ends in pods made from a template (a CronJob through the Jobs it creates), and each replaces pods that fail, within its rules: a Job, for example, gives up after its backoff limit. What differs is how many pods, where, in what order, and when they are allowed to stop." },
      ],
    },
    {
      title: "Website",
      caption: "A website or web API runs forever, and any copy can answer any request. Deployment: scale it freely, update it with rolling updates, roll back in one command.",
      show: ["you", "web"], highlight: ["web"],
      flow: { from: "you", to: "web", label: "Deployment", tone: "request" },
      facts: [{ label: "App", value: "website" }, { label: "Workload", value: "Deployment" }],
      detail: [
        { p: "The test for \"interchangeable\": if a user's next request reached a different copy, would anything break? For a well-built website, no: the copies keep nothing on their own disk, and shared data lives in a database. Such apps are called **stateless**." },
        { p: "Most of what you will ever deploy is a Deployment: websites, APIs, background workers that take tasks from a queue. Add a readiness probe (lesson 32) and a Service (lesson 38), and it is production-shaped." },
      ],
    },
    {
      title: "Database",
      caption: "A database runs forever, but its copies are not interchangeable: each has its own data and often its own role, such as the leader. StatefulSet: stable names, one disk each, ordered start.",
      show: ["you", "db"], highlight: ["db"],
      flow: { from: "you", to: "db", label: "StatefulSet", tone: "request" },
      facts: [{ label: "App", value: "database" }, { label: "Workload", value: "StatefulSet" }],
      detail: [
        { p: "Apps that keep data and need to know who they are are **stateful**: databases, message queues, search clusters. The code panel compares the two files. Lesson 64 runs a real database this way." },
        { p: "A StatefulSet is not a database expert: it gives you names, disks and order, but not backups, failover or upgrades. For important databases, teams often use an **operator** (lesson 89), a program inside the cluster that runs a database the way an expert would, or a managed database that a cloud provider runs for them." },
      ],
    },
    {
      title: "Log shipper",
      caption: "A log shipper reads the log files on each machine and sends them away. It belongs to the node, not to an app: one copy on each eligible node, including eligible nodes added later. DaemonSet.",
      show: ["you", "logs"], highlight: ["logs"],
      flow: { from: "you", to: "logs", label: "DaemonSet", tone: "request" },
      facts: [{ label: "App", value: "log shipper" }, { label: "Workload", value: "DaemonSet" }],
      detail: [
        { p: "Other node-level programs: monitoring agents that measure each machine, network plugins such as kindnet, storage drivers. If the question is \"how many?\" and the answer is \"one per machine\", it is a DaemonSet." },
        { p: "Compare with lesson 28's sidecar, which shipped the logs of one pod. A sidecar is one helper per pod; a DaemonSet is one helper per node, serving every pod on it. Clusters usually prefer the DaemonSet, because it costs one copy per node instead of one per pod." },
      ],
    },
    {
      title: "Nightly report",
      caption: "A sales report built every night at two o'clock finishes, and must run again tomorrow. CronJob with the schedule 0 2 * * *. Each night it creates a Job, which creates the pod.",
      show: ["you", "report"], highlight: ["report"],
      flow: { from: "you", to: "report", label: "CronJob", tone: "request" },
      facts: [{ label: "App", value: "nightly report" }, { label: "Workload", value: "CronJob" }],
      detail: [
        { p: "Backups, clean-ups, renewing certificates, sending reminder emails: anything on a timetable. Think about what happens if a run overruns (`concurrencyPolicy: Forbid` usually), and give it `ttlSecondsAfterFinished` or history limits so old runs do not pile up (lesson 35)." },
        { p: "Why not a Deployment whose program sleeps until two o'clock? Because it would hold its memory all day for a few minutes of work, a crash at the wrong moment would skip that night, and nothing would record whether the report succeeded. A CronJob starts a fresh Job each night and keeps a short history of recent runs. Rarely, a run can be missed or happen twice, so the report should cope with that." },
      ],
    },
    {
      title: "Migration",
      caption: "Changing the database's tables before a new version starts is work that must finish successfully, and be retried if it fails. Job.",
      show: ["you", "migrate", "db"], highlight: ["migrate"],
      flow: { from: "you", to: "migrate", label: "Job", tone: "request" },
      facts: [{ label: "App", value: "migration" }, { label: "Workload", value: "Job" }],
      detail: [
        { p: "A migration is a script that updates the database's structure for a new version. Because a Job may start it again after a failure, a migration script must be safe to run twice. It is a Job, not a Deployment: a Deployment would restart it forever after it finished. Not a CronJob either: it runs when you release, not by the clock." },
        { p: "Helm (lesson 47) can run such a Job automatically before an upgrade. An init container (lesson 28) is the other choice when every single pod must prepare something before it starts, but a migration should run once, not once per pod." },
      ],
    },
    {
      title: "Bare objects",
      caption: "A bare pod has nobody to replace it, so use one only for a quick test or a debug shell. A bare ReplicaSet cannot update its pods; a Deployment does everything it does, and more.",
      show: ["you", "web", "migrate"], highlight: ["you"],
      facts: [{ label: "App", value: "a quick test" }, { label: "Workload", value: "bare pod" }],
      detail: [
        { p: "Your throwaway `kubectl run tmp --rm` pods were exactly the right use of bare pods: one command, one answer, gone. Anything that must keep running belongs to a controller. In the exam, read the task: if it says \"pod\", create a pod; if it says the app must survive failures, create a Deployment." },
        { p: "You will meet ReplicaSets only as the middle layer under Deployments. Older material also mentions **ReplicationControllers**, the predecessor of ReplicaSets; do not use them for anything new." },
      ],
    },
    {
      title: "A whole shop",
      caption: "A real application uses several at once. An online shop: a Deployment for the website, a StatefulSet for its database, a CronJob for nightly backups, a Job for each migration, and a DaemonSet that ships everyone's logs.",
      show: ["you", "web", "db", "logs", "report", "migrate"], highlight: ["web", "db", "logs", "report", "migrate"],
      facts: [{ label: "App", value: "online shop" }, { label: "Workload", value: "all five" }],
      detail: [
        { p: "Workloads are only part of the picture. The website also needs a Service so others can reach it (lessons 38 and 39), settings and passwords from ConfigMaps and Secrets (lessons 44 and 45), and resource requests so the scheduler knows how much room it needs (lesson 48). The following tracks add these one by one." },
        { try: "Pick three programs you use every day, such as a chat app, a photo backup or a weather service, and decide which workload would run each part of them on Kubernetes. Use the three questions from the first step and say your reason for each." },
      ],
    },
  ],
  code: {
    vulnerable: { label: "Deployment", lang: "yaml", source: "apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: web\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: web\n  template:\n    metadata:\n      labels:\n        app: web\n    spec:\n      containers:\n      - name: web\n        image: busybox:1.37" },
    fixed: { label: "StatefulSet", lang: "yaml", source: "apiVersion: apps/v1\nkind: StatefulSet\nmetadata:\n  name: db\nspec:\n  serviceName: db\n  replicas: 3\n  selector:\n    matchLabels:\n      app: db\n  template:\n    metadata:\n      labels:\n        app: db\n    spec:\n      containers:\n      - name: db\n        image: busybox:1.37\n        volumeMounts:\n        - name: data\n          mountPath: /data\n  volumeClaimTemplates:\n  - metadata:\n      name: data\n    spec:\n      accessModes: [\"ReadWriteOnce\"]\n      resources:\n        requests:\n          storage: 1Gi" },
    explanation: "The two files share most of their shape: replicas, a selector and a pod template. The StatefulSet adds serviceName, the name of a headless Service (one with no address of its own, created separately, as in lesson 34) through which each pod gets its own DNS name, and volumeClaimTemplates, which gives each pod its own disk that follows it when it is replaced. Those two additions are the whole difference between interchangeable copies and copies with an identity.",
  },
};

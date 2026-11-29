export default {
  id: "18-why-kubernetes", number: 18, title: "Why use Kubernetes, and when not to", track: "Introduction and setting up",
  summary: "Weigh what Kubernetes gives you (self-healing, scaling, the same setup everywhere, a huge ecosystem) against what it costs, and compare it with the simpler alternatives: one server, Docker Compose, Swarm, Nomad, ECS and serverless platforms.",
  kind: "walkthrough",
  learn: [
    "The real reasons teams choose Kubernetes",
    "What Kubernetes costs in effort and money",
    "Simpler options: one server, Docker Compose, Swarm, Nomad",
    "Managed options: ECS, Cloud Run, platforms and serverless",
    "How to decide which fits a given app",
  ],
  intro: [
    { p: "Kubernetes is powerful and popular, which makes it tempting to use for everything. It is not always the right tool. Knowing when not to use it is part of knowing it well, and the roadmap asks you to understand the alternatives too." },
    { p: "This lesson is a walkthrough with no commands. The code panel at the end puts a Docker Compose file and a Kubernetes file for the same image side by side." },
  ],
  diagram: { nodes: [
    { id: "app", label: "your app", kind: "container", x: 0, y: 0 },
    { id: "vm", label: "one server", kind: "server", x: 320, y: 0 },
    { id: "compose", label: "Docker Compose", kind: "service", x: 320, y: 320 },
    { id: "k8s", label: "Kubernetes", kind: "control", x: 640, y: 0 },
    { id: "cloud", label: "managed platform", kind: "db", x: 640, y: 320 },
  ] },
  steps: [
    {
      title: "Why teams use",
      caption: "Teams choose Kubernetes for four things: it heals itself, it scales, it works the same everywhere, and nearly every tool already speaks to it.",
      show: ["app", "k8s"], highlight: ["k8s"],
      flow: { from: "app", to: "k8s", label: "run me, keep me alive", tone: "request" },
      facts: [{ label: "Option", value: "Kubernetes" }, { label: "Effort", value: "high" }],
      detail: [
        { p: "**Self-healing**: crashed copies restart, dead machines are worked around (lesson 17). **Scaling**: more copies when busy, fewer when quiet, even more machines in the cloud, once you set up automatic scaling (lessons 70 to 72). **One way of working**: the same YAML files describe the app on a laptop, in any cloud, or on a company's own servers." },
        { p: "**Ecosystem**: monitoring, logging, security scanners, databases and deployment tools all come ready for Kubernetes, and many are installed with one command (lesson 47). It is also the most asked-for skill in job adverts for this kind of work." },
      ],
    },
    {
      title: "The price",
      caption: "Kubernetes is a large system with many moving parts. Someone has to learn it, run it, upgrade it and pay for the machines it needs.",
      show: ["k8s"], highlight: ["k8s"],
      facts: [{ label: "Option", value: "Kubernetes" }, { label: "Effort", value: "high" }],
      detail: [
        { p: "Real clusters usually set aside separate machines just for the control plane. Upgrades come three times a year and each version is supported for about a year (lesson 83). Networking, storage and security all need decisions. This course is long for a reason." },
        { p: "For one small website, all of that work buys very little. A useful rule: if your whole app fits on one server and a few minutes of downtime a month is fine, you probably do not need Kubernetes yet." },
      ],
    },
    {
      title: "One server",
      caption: "The simplest option: one server running your app as a service (lesson 5), maybe in a container. Cheap, easy to understand, and enough for many apps.",
      show: ["app", "vm"], highlight: ["vm"],
      flow: { from: "app", to: "vm", label: "systemd or docker run", tone: "request" },
      facts: [{ label: "Option", value: "one server" }, { label: "Effort", value: "low" }],
      detail: [
        { p: "Plenty of successful businesses run on a single well-looked-after server with backups. The weakness is clear: when that server is down, so is the app, and growing means buying a bigger server." },
        { p: "This is how you ran the web server in lessons 6 and 14: one machine, one container, started by hand. With a restart setting and good backups, it can be enough for years." },
      ],
    },
    {
      title: "Compose",
      caption: "Docker Compose describes several containers that belong together in one YAML file and starts them with one command, on one machine. The course toolbox uses it.",
      show: ["app", "compose"], highlight: ["compose"],
      flow: { from: "app", to: "compose", label: "docker compose up", tone: "request" },
      facts: [{ label: "Option", value: "Docker Compose" }, { label: "Effort", value: "low" }],
      detail: [
        { p: "You have used Compose since lesson 0: `docker-compose.yml` in the course folder describes the toolbox, its network and its volume. Compose is excellent for development and for small apps on one machine." },
        { p: "It does not spread containers over several machines or move them when one dies. When an app outgrows one machine, Compose files are often the starting point for Kubernetes files (see the code panel)." },
      ],
    },
    {
      title: "Smaller tools",
      caption: "Between Compose and Kubernetes sit lighter orchestrators (software that places and looks after programs across machines): Docker Swarm, built into Docker, and HashiCorp Nomad, which also runs programs that are not containers.",
      show: ["compose", "k8s"], highlight: ["compose"],
      facts: [{ label: "Option", value: "Swarm or Nomad" }, { label: "Effort", value: "medium" }],
      detail: [
        { p: "**Docker Swarm** turns several Docker machines into one cluster with commands you mostly know already. **Nomad** is a single program that schedules containers, plain programs and virtual machines across a cluster." },
        { p: "Both are simpler to run than Kubernetes, and both handle restarts, placement and scaling. The cost is smaller ecosystems and fewer people who know them, so fewer ready-made tools and less help when something goes wrong." },
      ],
    },
    {
      title: "Managed",
      caption: "Cloud providers will run containers for you without you managing any cluster: Amazon ECS on AWS Fargate, Google Cloud Run, Azure Container Apps, and serverless functions.",
      show: ["app", "cloud"], highlight: ["cloud"],
      flow: { from: "app", to: "cloud", label: "here is my image", tone: "request" },
      facts: [{ label: "Option", value: "managed platform" }, { label: "Effort", value: "low to medium" }],
      detail: [
        { p: "You hand over an image and a few settings; the provider runs, scales and heals it. With **serverless functions** you go further: you provide a small piece of code that runs only when a request or event (for example, a photo being uploaded) triggers it, and you pay for how often and how long it runs. The trade-offs are cost at large scale, less control, and being tied to one provider's way of doing things." },
        { p: "Do not confuse these with **managed Kubernetes** (EKS, GKE, AKS), where the provider runs the control plane but you still use full Kubernetes. Lesson 21 covers those." },
      ],
    },
    {
      title: "Choosing",
      caption: "Pick the simplest option that meets your needs today and for the next year. Move to Kubernetes when you need many machines, many services, or the same setup across environments.",
      show: ["app", "vm", "compose", "k8s", "cloud"], highlight: ["app"],
      facts: [{ label: "Option", value: "depends" }, { label: "Effort", value: "match the need" }],
      detail: [
        { p: "Rough guide: a small site, one server. Several containers on one machine, Compose. A busy service that must survive machine failures, or a company with many teams and services, Kubernetes, ideally managed. A few small tasks that react to events, such as resizing each uploaded photo, serverless functions." },
        { p: "Many companies choose Kubernetes because they have many services and teams, and one standard platform pays back its cost. That is the world the CKA and CKAD exams prepare you for." },
        { try: "Think of three apps: a family photo site, an online shop with sales peaks, a company with 40 internal services. For each, choose an option from this lesson and give one reason." },
      ],
    },
  ],
  code: {
    vulnerable: { label: "Docker Compose", lang: "yaml", source: "# docker-compose.yml: one machine\nservices:\n  hello:\n    image: kubernetes-course/hello:2\n    ports:\n      - \"127.0.0.1:18015:80\"\n    environment:\n      GREETING: Salam\n    restart: unless-stopped" },
    fixed: { label: "Kubernetes", lang: "yaml", source: "# Kubernetes: any number of machines\napiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: hello\nspec:\n  replicas: 3\n  selector:\n    matchLabels:\n      app: hello\n  template:\n    metadata:\n      labels:\n        app: hello\n    spec:\n      containers:\n      - name: hello\n        image: kubernetes-course/hello:2\n        env:\n        - name: GREETING\n          value: Salam" },
    explanation: "Both describe the same container image with the same setting, but they are not identical. The Compose file runs one copy on the machine you are on, publishes a port on it and restarts it there. The Kubernetes file asks for three copies anywhere in the cluster and publishes no port; reaching them is a separate object, a Service (lessons 38 and 39). Kubernetes files are longer because they say more: which copies belong together (the labels) and how many there should be.",
  },
};

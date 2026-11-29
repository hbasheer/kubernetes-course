export default {
  id: "17-what-is-kubernetes", number: 17, title: "What Kubernetes is", track: "Introduction and setting up",
  summary: "Meet Kubernetes: where the name comes from, what a cluster is made of, and what happens, step by step, when you ask it to run three copies of an app.",
  kind: "walkthrough",
  learn: [
    "What Kubernetes is, in one sentence, and where it came from",
    "A cluster is a control plane plus worker nodes",
    "You describe what you want; Kubernetes makes it happen",
    "Pods are the smallest thing Kubernetes runs",
    "What Kubernetes does not do for you",
  ],
  intro: [
    { p: "**Kubernetes** is an orchestrator (lesson 16): software that runs containers across a group of machines and keeps them running the way you asked. You tell it what you want, it decides where and how, and it keeps checking that reality matches your request." },
    { p: "This lesson is a tour, with no commands. Lesson 20 lets you poke at every part of it in your own cluster." },
  ],
  diagram: { nodes: [
    { id: "you", label: "you + kubectl", kind: "person", x: 0, y: 0 },
    { id: "cp", label: "control plane", kind: "control", x: 320, y: 0 },
    { id: "w1", label: "worker node 1", kind: "server", x: 640, y: 0 },
    { id: "w2", label: "worker node 2", kind: "server", x: 640, y: 320 },
    { id: "p1", label: "pod", kind: "pod", x: 960, y: 0 },
    { id: "p2", label: "pod", kind: "pod", x: 960, y: 320 },
  ] },
  steps: [
    {
      title: "The name",
      caption: "Kubernetes is Greek for the person who steers a ship, the helmsman. People shorten it to K8s: a K, then 8 letters, then an s.",
      show: ["cp"], highlight: ["cp"],
      facts: [{ label: "You asked for", value: "nothing yet" }, { label: "Running", value: "nothing" }],
      detail: [
        { p: "It was started at Google in 2014, based on what Google learned from running its own services on huge clusters for years, and given away as **open source**: anyone may read, use and change the code for free. Today it is looked after by the Cloud Native Computing Foundation (CNCF), the same group that runs the CKA and CKAD exams." },
        { p: "A new version comes out about three times a year. Your course cluster runs version 1.37." },
      ],
    },
    {
      title: "A cluster",
      caption: "A Kubernetes cluster is a set of machines. The control plane is the brain that makes decisions. The worker nodes are the hands that run your apps.",
      show: ["cp", "w1", "w2"], highlight: ["cp", "w1", "w2"],
      facts: [{ label: "You asked for", value: "nothing yet" }, { label: "Running", value: "nothing" }],
      detail: [
        { p: "A **node** is one machine in the cluster: a real server, a virtual machine, or, in your course cluster, a container pretending to be a machine. **Worker nodes** run your programs. The **control plane** runs the programs that manage the cluster: it stores what you asked for, decides where things go, and watches over everything." },
        { p: "Big clusters have thousands of worker nodes and run the control plane on three machines, so the brain survives if one fails (lesson 82). Your course cluster has one control-plane node and two workers." },
      ],
    },
    {
      title: "You ask",
      caption: "You never log in to a worker to start a program. You send a request to the control plane, usually with the kubectl command: \"I want three copies of hello\".",
      show: ["you", "cp"], highlight: ["you"],
      flow: { from: "you", to: "cp", label: "3 copies of hello", tone: "request" },
      facts: [{ label: "You asked for", value: "3 copies of hello" }, { label: "Running", value: "nothing yet" }],
      detail: [
        { p: "Everything goes through one front door on the control plane, the **API server**, which you met in lesson 0 at `https://kubernetes-course-control-plane:6443`. kubectl, other tools, and even Kubernetes' own parts all talk to the cluster through it." },
        { p: "Your request is stored as an **object**: a record of what you want, written in YAML or JSON (lessons 10 and 11). The request is not \"start three containers now\" but \"there should be three\", which is the desired state from lesson 16." },
      ],
    },
    {
      title: "It decides",
      caption: "A part of the control plane called the scheduler looks at the nodes, sees which have room, and assigns each copy to a node.",
      show: ["cp", "w1", "w2"], highlight: ["cp"],
      flow: { from: "cp", to: "w1", label: "copy 1 and 3 go here", tone: "request" },
      facts: [{ label: "You asked for", value: "3 copies of hello" }, { label: "Running", value: "placed, not started" }],
      detail: [
        { p: "The **scheduler** only decides. It writes down \"this copy belongs on worker node 1\" and moves on. It checks whether each node has enough unreserved CPU and memory for what the app asks for, and any rules you set (lessons 48 and 65 to 69)." },
        { p: "Notice the pattern already: parts of Kubernetes do not order each other around. They write their decisions into the shared record, and other parts react." },
      ],
    },
    {
      title: "Nodes run it",
      caption: "On every node runs a program called the kubelet. It notices copies assigned to its node, pulls the image, and starts the containers.",
      show: ["cp", "w1", "w2", "p1", "p2"], highlight: ["w1", "w2"],
      flow: { from: "w2", to: "p2", label: "kubelet starts it", tone: "request" },
      facts: [{ label: "You asked for", value: "3 copies of hello" }, { label: "Running", value: 3 }],
      detail: [
        { p: "You met the **kubelet** in lesson 5 as a service on each node. It asks the API server \"what should run here?\", tells the container runtime (containerd) to start it, and reports back how it is doing." },
        { p: "Each node also runs **kube-proxy**, which handles network traffic for apps (lesson 38). Both run on every node, including the control-plane node in your course cluster." },
      ],
    },
    {
      title: "Pods",
      caption: "Kubernetes does not run bare containers. It wraps each one in a pod: a small box for one container, or a few that must stay together, sharing one IP address.",
      show: ["w1", "w2", "p1", "p2"], highlight: ["p1", "p2"],
      facts: [{ label: "You asked for", value: "3 copies of hello" }, { label: "Running", value: "3 pods" }],
      detail: [
        { p: "A **pod** is the smallest thing Kubernetes runs. Usually a pod holds exactly one container, so for now think \"one pod, one copy of my app\". Each pod gets its own IP address from its node's range (lesson 8)." },
        { p: "Pods are disposable. Kubernetes creates and deletes them freely, and a replacement is a separate pod with a new name, usually with a different address. Lesson 26 opens one up." },
      ],
    },
    {
      title: "It watches",
      caption: "A copy crashes: the kubelet restarts its container in the same pod. A whole node disappears: Kubernetes sees two pods where you asked for three, and starts a new one elsewhere. Nobody has to wake up.",
      show: ["cp", "w1", "w2", "p1", "p2"], highlight: ["cp"],
      flow: { from: "cp", to: "w2", label: "replace the lost pod", tone: "warning" },
      facts: [{ label: "You asked for", value: "3 copies of hello" }, { label: "Running", value: "2, then 3 again" }],
      detail: [
        { p: "Programs in the control plane called **controllers** keep comparing what you asked for with what is actually running, and fix any difference. This never stops. Lesson 19 looks at this loop closely, because it explains almost everything Kubernetes does." },
        { p: "This is jobs 1 and 2 from lesson 16, done automatically. Scaling, stable addresses and safe updates (jobs 3 to 5) work the same way: you change the description, and controllers make it true." },
      ],
    },
    {
      title: "What it isn't",
      caption: "Kubernetes runs and looks after containers. It does not write your app, build your images, or make a badly written app reliable. It is a foundation, not a finished platform.",
      show: ["you", "cp", "w1", "w2"], highlight: ["you"],
      facts: [{ label: "You asked for", value: "3 copies of hello" }, { label: "Running", value: 3 }],
      detail: [
        { p: "You still build images (lesson 14), choose a database, set up monitoring (lessons 56 to 60) and decide how updates reach the cluster (lessons 75 and 76). Kubernetes gives you the building blocks; many companies add tools on top." },
        { p: "It is also a lot to run. Lesson 18 asks when it is worth it, and when something simpler is the better choice." },
        { try: "Without looking back, name the two kinds of machine in a cluster, the front door everything talks to, the part that picks a node, and the program on each node that starts containers." },
      ],
    },
  ],
  code: {
    vulnerable: { label: "Docker", lang: "bash", source: "# Docker: one machine, one container, you watch it\ndocker run -d --name hello kubernetes-course/hello:1" },
    fixed: { label: "Kubernetes", lang: "bash", source: "# Kubernetes: a whole cluster, three copies, kept alive\nkubectl create deployment hello \\\n  --image=kubernetes-course/hello:1 --replicas=3" },
    explanation: "They look similar, but the second one means something very different. docker run starts one container on the computer you typed it on, once. kubectl create deployment stores a request in the cluster: three copies, on any nodes with room, replaced whenever one fails. You will run exactly this command in lesson 25.",
  },
};

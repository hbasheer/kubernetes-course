export default {
  id: "19-key-concepts", number: 19, title: "Key concepts: objects, desired state and control loops", track: "Introduction and setting up",
  summary: "Learn the handful of ideas that explain how Kubernetes thinks: everything is an object, most objects have a spec and a status, controllers run endless loops that make the status match the spec, and labels tie objects together.",
  kind: "walkthrough",
  learn: [
    "Everything in Kubernetes is an object with a kind and a name",
    "Spec is what you want; status is what is",
    "Controllers run loops: observe, compare, act, repeat",
    "Labels and selectors are how objects find each other",
    "Declarative versus imperative ways of working",
  ],
  intro: [
    { p: "The Kubernetes vocabulary can feel endless: pods, deployments, replica sets, services, namespaces. But nearly all of it rests on four ideas. Learn them now and every later lesson is just another example of the same pattern." },
    { p: "No commands in this lesson. The YAML shown is real: it was taken from a pod in the course cluster." },
  ],
  diagram: { nodes: [
    { id: "you", label: "you", kind: "person", x: 0, y: 0 },
    { id: "api", label: "API server + etcd", kind: "control", x: 320, y: 0 },
    { id: "ctrl", label: "controller", kind: "bot", x: 320, y: 320 },
    { id: "p1", label: "pod app=hello", kind: "pod", x: 640, y: 0 },
    { id: "p2", label: "pod app=hello", kind: "pod", x: 640, y: 320 },
  ] },
  steps: [
    {
      title: "Objects",
      caption: "Everything you create in Kubernetes is an object: a record stored in the cluster. A pod is an object, so is a deployment, a service, even a node.",
      show: ["you", "api"], highlight: ["api"],
      flow: { from: "you", to: "api", label: "create object", tone: "request" },
      facts: [{ label: "Desired", value: "2 pods" }, { label: "Actual", value: 0 }],
      detail: [
        { p: "An **object** always says what **kind** it is (Pod, Deployment, Service...), which **apiVersion** describes it, and has **metadata** with at least a **name**. Objects are stored by the API server in a database called **etcd** (lesson 20). If it is not in etcd, the cluster does not know about it." },
        { p: "A **resource** is the type, an object is one thing of that type: \"pods\" is a resource, the pod called `web` is an object. You will hear both words often." },
      ],
    },
    {
      title: "Spec, status",
      caption: "Most objects have two halves. spec is what you want, written by you. status is what is actually happening, written by Kubernetes.",
      show: ["api", "p1"], highlight: ["p1"],
      facts: [{ label: "Desired", value: "spec" }, { label: "Actual", value: "status" }],
      detail: [
        { p: "For a pod, the spec says which image to run and with what settings; Kubernetes also adds a few spec fields itself, such as the chosen node (`nodeName`). The status says its phase, its IP address, and whether it is ready. You edit the spec. You only read the status. The code panel shows both halves of a real pod." },
        { p: "This split is the whole idea of desired state from lesson 16, built into most objects. A few simple objects, such as a ConfigMap that only stores settings (lesson 44), have neither." },
      ],
    },
    {
      title: "The loop",
      caption: "A thermostat checks the room, compares it with the temperature you set, and turns the heating on or off. Then it checks again. Kubernetes works the same way.",
      show: ["api", "ctrl"], highlight: ["ctrl"],
      flow: { from: "ctrl", to: "api", label: "observe, compare, act", tone: "request" },
      facts: [{ label: "Desired", value: "2 pods" }, { label: "Actual", value: 0 }],
      detail: [
        { p: "This is called a **control loop** or **reconciliation loop**: observe what is, compare with what should be, act to close the gap, and repeat forever. The loop does not care how the gap appeared. A crash, a deleted pod or a change you made all look the same: a difference to fix." },
        { p: "That is why Kubernetes is called **self-healing**. Nothing special happens when something breaks. The loop simply notices a difference on its next turn." },
      ],
    },
    {
      title: "Controllers",
      caption: "A controller is a program running one of these loops for one kind of object. The deployment controller makes sure each deployment has the pods it asks for.",
      show: ["api", "ctrl", "p1", "p2"], highlight: ["ctrl"],
      flow: { from: "ctrl", to: "p2", label: "create missing pod", tone: "request" },
      facts: [{ label: "Desired", value: "2 pods" }, { label: "Actual", value: 2 }],
      detail: [
        { p: "Kubernetes has dozens of controllers, most running inside one program on the control plane called the **controller manager** (lesson 20). Controllers work in layers: you create a Deployment, its controller creates a ReplicaSet, the ReplicaSet's controller creates pods, the scheduler (which picks a machine for each pod) places them, and the kubelet (the agent on each machine) starts them. Lessons 29 and 30 trace this chain." },
        { p: "Each controller only writes objects through the API server. None of them talks directly to another. That is what keeps such a big system understandable." },
      ],
    },
    {
      title: "Labels",
      caption: "Labels are short key and value tags on objects, like app=hello. A selector picks every object with a matching label. That is how a controller knows which pods are its own.",
      show: ["ctrl", "p1", "p2"], highlight: ["p1", "p2"],
      flow: { from: "ctrl", to: "p1", label: "select app=hello", tone: "response" },
      facts: [{ label: "Desired", value: "2 pods app=hello" }, { label: "Actual", value: 2 }],
      detail: [
        { p: "Objects do not hold lists of each other's names, because pods come and go and names change. Instead a deployment says \"my pods are the ones labelled `app=hello`\", and a service says \"send traffic to pods labelled `app=hello`\". For a service, whoever matches right now gets traffic. A deployment also records which pods it owns, so it does not grab pods that already belong to something else (lesson 29)." },
        { p: "So a label typo quietly disconnects things. A pod with `app=helo` is ignored by its deployment and gets no traffic from its service. You will debug exactly this in lesson 94." },
      ],
    },
    {
      title: "Namespaces",
      caption: "A namespace is a named area inside the cluster. Names only need to be unique per kind inside one namespace, so two teams can both have a pod called web. A few kinds, such as nodes, belong to the whole cluster.",
      show: ["api", "p1", "p2"], highlight: ["api"],
      facts: [{ label: "Desired", value: "2 pods" }, { label: "Actual", value: 2 }],
      detail: [
        { p: "Think of namespaces as rooms in one building. Your cluster already has several: `default` (where things go if you do not say), `kube-system` (Kubernetes' own parts) and a few more. Lesson 24 creates your own." },
        { p: "Each object also gets a **UID**, a long unique ID that is never reused. If you delete `web` and create a new `web`, the name is the same but the UID differs: to Kubernetes it is a different object." },
      ],
    },
    {
      title: "Declarative",
      caption: "You can work in two styles. Imperative: give commands one at a time. Declarative: keep files that describe what you want, and apply them. Kubernetes is built for the second.",
      show: ["you", "api", "ctrl", "p1", "p2"], highlight: ["you"],
      flow: { from: "you", to: "api", label: "kubectl apply -f", tone: "request" },
      facts: [{ label: "Desired", value: "what the file says" }, { label: "Actual", value: "matches" }],
      detail: [
        { p: "**Imperative** is `kubectl create deployment hello ...`: quick, good for trying things and in the exam. **Declarative** is a YAML file and `kubectl apply -f hello.yaml`: you can apply the same file again and again, and Kubernetes changes only what differs. Files can be kept in git (a tool that tracks every change to files), reviewed and reused." },
        { p: "Both end up the same way: as objects with a spec, which controllers make true. Lesson 25 does both, one after the other." },
        { try: "Explain in your own words, using the thermostat, what happens when you delete one of the two pods in this picture. Which object's spec says there should be two, and which part notices?" },
      ],
    },
  ],
  code: {
    vulnerable: { label: "spec", lang: "yaml", source: "# spec: what you asked for (shortened)\nspec:\n  containers:\n  - name: web\n    image: busybox:1.37\n    args:\n    - sleep\n    - \"3600\"\n  restartPolicy: Always" },
    fixed: { label: "status", lang: "yaml", source: "# status: what Kubernetes reports (shortened)\nspec:\n  nodeName: kubernetes-course-worker\nstatus:\n  phase: Running\n  podIP: 10.244.1.3\n  conditions:\n  - type: Ready\n    status: \"True\"" },
    explanation: "Both halves come from the same real pod in the course cluster (lesson 23 shows the whole thing). On the left is what was asked for: one container running busybox's sleep. On the right is what Kubernetes filled in: the scheduler chose a node and wrote it into the spec as nodeName, and the kubelet reported the phase, the IP address and that the pod is Ready. You never write the status yourself.",
  },
};

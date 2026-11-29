export default {
  id: "16-why-orchestration", number: 16, title: "From one container to hundreds: why orchestration exists", track: "Foundations",
  summary: "Follow a small shop from one container on one server to many containers on many servers, and meet each problem that appears on the way: crashes, full servers, updates, finding each other. Orchestration is the answer to all of them.",
  kind: "walkthrough",
  learn: [
    "What goes wrong when you run containers by hand",
    "The jobs an orchestrator does: place, restart, scale, update, connect",
    "Desired state: describing what you want instead of each step",
    "Why surviving a server failure needs copies on separate machines",
    "Where Kubernetes fits in",
  ],
  intro: [
    { p: "In lessons 12 to 15 you ran containers by typing `docker run` yourself. That works for one container on one computer, while you are watching. A real shop runs dozens of containers on several servers, all day and all night, and nobody is watching at 3 a.m." },
    { p: "This lesson has no commands. It tells the story of a shop growing up, so you can see exactly which problems Kubernetes solves before you meet it in lesson 17." },
  ],
  diagram: { nodes: [
    { id: "you", label: "you, at 3 a.m.", kind: "person", x: 0, y: 0 },
    { id: "s1", label: "server 1", kind: "server", x: 320, y: 0 },
    { id: "s2", label: "server 2", kind: "server", x: 320, y: 320 },
    { id: "c1", label: "shop copy 1", kind: "container", x: 640, y: 0 },
    { id: "c2", label: "shop copy 2", kind: "container", x: 640, y: 320 },
    { id: "boss", label: "orchestrator", kind: "control", x: 0, y: 320 },
  ] },
  steps: [
    {
      title: "One box",
      caption: "The shop starts as one container on one server, started with one docker run command. Simple, and fine for a while.",
      show: ["you", "s1", "c1"], highlight: ["c1"],
      flow: { from: "you", to: "s1", label: "docker run shop", tone: "request" },
      facts: [{ label: "Servers", value: 1 }, { label: "Copies running", value: 1 }],
      detail: [
        { p: "This is exactly what you did in lesson 14 with `kubernetes-course/hello`. One command, one container, one place to look when something is wrong." },
        { p: "Every problem in the next steps comes from just two facts: things break, and things grow." },
      ],
    },
    {
      title: "It crashes",
      caption: "At 3 a.m. the shop program hits a bug and exits. The container stops. Nothing starts it again. The shop is down until someone wakes up.",
      show: ["you", "s1", "c1"], highlight: ["c1"],
      flow: { from: "c1", to: "you", label: "Exited (1)", tone: "failure" },
      facts: [{ label: "Servers", value: 1 }, { label: "Copies running", value: 0 }],
      detail: [
        { p: "You saw in lesson 15 that a stopped container stays stopped. Docker has a simple restart setting, but it only works on that one machine, and it cannot help if the machine itself dies." },
        { p: "**Job 1: notice when something stops, and start it again.** Automatically, at any hour." },
      ],
    },
    {
      title: "Server dies",
      caption: "Then the server itself fails: a disk breaks. Every container on it is gone. To survive, copies of the shop must already be running somewhere else.",
      show: ["you", "s1", "s2", "c1", "c2"], highlight: ["s1"],
      flow: { from: "s1", to: "c1", label: "server down", tone: "failure" },
      facts: [{ label: "Servers", value: 2 }, { label: "Copies running", value: 1 }],
      detail: [
        { p: "No single machine is perfectly reliable. A service that must keep running when a server fails needs at least two copies on at least two machines: when one machine fails, the other copy keeps serving while a replacement starts. A small service that can accept some downtime may be fine on one machine." },
        { p: "**Job 2: decide where each copy runs**, spread across machines, and move work off machines that fail. Choosing the machine is called **scheduling**." },
      ],
    },
    {
      title: "Too busy",
      caption: "A sale starts. Two copies are not enough. You need ten, now, and back to two tonight. Each server can only hold so many.",
      show: ["s1", "s2", "c1", "c2"], highlight: ["c1", "c2"],
      facts: [{ label: "Servers", value: 2 }, { label: "Copies running", value: "2, need 10" }],
      detail: [
        { p: "Starting eight more containers by hand means deciding which server has room for each one, typing eight commands, and remembering to remove them later. With more servers and more apps, nobody can keep track by hand." },
        { p: "**Job 3: scale up and down**, putting each new copy where there is room. Lesson 1 called this the \"too many users\" problem." },
      ],
    },
    {
      title: "Finding apps",
      caption: "With copies starting and stopping on different servers, their addresses keep changing. How does the shop find its database, and how do customers find the shop?",
      show: ["s1", "s2", "c1", "c2"], highlight: ["c2"],
      flow: { from: "c1", to: "c2", label: "where are you now?", tone: "warning" },
      facts: [{ label: "Servers", value: 2 }, { label: "Copies running", value: 10 }],
      detail: [
        { p: "When a copy is replaced by a new one, the new one usually has a different IP address (lesson 6). A list of addresses written into a settings file quickly goes out of date." },
        { p: "**Job 4: give each app one stable name and address**, and spread requests across whichever copies are healthy right now. Lessons 38 to 41 show how Kubernetes does this." },
      ],
    },
    {
      title: "Update it",
      caption: "A new version is ready. Replacing ten copies at once means a gap where nothing answers. Replacing them one at a time, checking each, by hand, takes all evening.",
      show: ["s1", "s2", "c1", "c2"], highlight: ["c1"],
      flow: { from: "you", to: "c1", label: "version 2, one by one", tone: "request" },
      facts: [{ label: "Servers", value: 2 }, { label: "Copies running", value: 10 }],
      detail: [
        { p: "A good update swaps old copies for new ones gradually, checks each new copy is ready before continuing, and makes going back to the old version easy if something is wrong. Kubernetes can only tell \"ready\" from \"merely started\" if you give it a readiness check (lesson 32), and it reports a stuck update rather than undoing it by itself: going back is one command for you (lesson 31)." },
        { p: "**Job 5: roll out updates safely, and roll back.** Lesson 31 does this in a few seconds with one command." },
      ],
    },
    {
      title: "Orchestrator",
      caption: "An orchestrator does all five jobs. You tell it what you want, for example ten copies of shop version 2, and it works out the steps and keeps it true.",
      show: ["you", "boss", "s1", "s2", "c1", "c2"], highlight: ["boss"],
      flow: { from: "boss", to: "s2", label: "keep 10 copies running", tone: "request" },
      facts: [{ label: "Servers", value: 2 }, { label: "Copies running", value: "10, kept at 10" }],
      detail: [
        { p: "An **orchestrator** is like the conductor of an orchestra: it does not play the instruments, it makes sure every player starts and stops at the right moment. Here the players are containers and the orchestra is a group of servers called a **cluster**." },
        { p: "The big change is how you talk to it. Instead of commands (\"start this here, then that there\") you give it a description of what should be true: the **desired state**. It compares that with what is actually running and fixes any difference, again and again. The code panel shows the difference." },
        { p: "Kubernetes is the most widely used orchestrator. Lesson 17 introduces it, and lesson 19 looks closely at how it keeps comparing and fixing." },
      ],
    },
  ],
  code: {
    vulnerable: { label: "By hand", lang: "bash", source: "# By hand: you are the orchestrator\ndocker run -d --name shop-1 shop:2   # on server 1\ndocker run -d --name shop-2 shop:2   # on server 2\n# ...and you must notice crashes, pick servers,\n# track addresses and do updates yourself, forever" },
    fixed: { label: "Desired state", lang: "yaml", source: "# Desired state: Kubernetes does the rest\napiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: shop\nspec:\n  replicas: 10\n  selector:\n    matchLabels:\n      app: shop\n  template:\n    metadata:\n      labels:\n        app: shop\n    spec:\n      containers:\n      - name: shop\n        image: shop:2" },
    explanation: "On the left, every step is a command you type and every failure is yours to notice. On the right, you describe the result: ten copies of shop:2. Kubernetes picks the servers, restarts crashed copies, replaces copies on dead servers and swaps versions gradually when you change the image line. You will write exactly this kind of file in lesson 25.",
  },
};

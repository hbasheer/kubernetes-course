export default {
  id: "01-computers-servers-apps", number: 1, title: "Computers, servers and apps: what is actually running", track: "Foundations",
  summary: "Follow one tap on a phone to a server and back, and meet the words this whole course is built on: computer, program, process, client, server and app.",
  kind: "walkthrough",
  learn: [
    "The four parts found in almost every computer, and what each one does",
    "The difference between a program and a running process",
    "What a client and a server are, and why a server is just a computer",
    "What happens between tapping a link and seeing a page",
    "The problem Kubernetes was made to solve",
  ],
  intro: [
    { p: "You use servers every day without seeing them. When you open a shopping app, check the weather or send a message, your phone asks a computer somewhere else for something, and that computer answers. Kubernetes is a tool for running those faraway programs, so before anything else you need a clear picture of what they are." },
    { p: "This lesson has no commands. Step through the picture, read each step, and make sure every word in bold makes sense before you go on. Each later lesson leans on these words." },
  ],
  diagram: { nodes: [
    { id: "phone", label: "Your phone", kind: "browser", x: 0, y: 0 },
    { id: "server", label: "Server", kind: "server", x: 320, y: 0 },
    { id: "app", label: "Shop app", kind: "service", x: 640, y: 0 },
    { id: "db", label: "Database", kind: "db", x: 640, y: 320 },
  ] },
  steps: [
    {
      title: "A computer",
      caption: "Almost every computer, from a phone to a giant server, has the same four parts: a processor that does the work, memory for what it is doing right now, a disk for what it keeps, and a network card to talk to others.",
      show: ["phone"], highlight: ["phone"],
      facts: [{ label: "Who asks", value: "nobody yet" }, { label: "Who answers", value: "nobody yet" }],
      detail: [
        { p: "The processor, or **CPU** (central processing unit), follows instructions very fast, billions per second. Memory, or **RAM**, is like the top of a desk: quick to reach, but cleared when the power goes off. The **disk** is like a filing cabinet: slower, but it keeps things when the power is off. The **network card** connects the computer to other computers, by cable or by radio (Wi-Fi)." },
        { p: "Later you will tell Kubernetes how much CPU and memory each program may use (lesson 48). That only makes sense if you picture these parts." },
        { tip: "When people say a computer is \"slow\", the cause is almost always one of these four: the CPU is busy, memory is full, the disk is slow, or the network is." },
      ],
    },
    {
      title: "Programs",
      caption: "A program is a list of instructions saved on the disk. When you start it, the computer copies it into memory and the CPU follows it. A running program is called a process.",
      show: ["phone"], highlight: ["phone"],
      facts: [{ label: "Who asks", value: "nobody yet" }, { label: "Who answers", value: "nobody yet" }],
      detail: [
        { p: "A **program** is like a recipe written in a book. A **process** is someone actually cooking from it in a kitchen. The same recipe can be cooked by several people at once, and the same program can run as several processes at once." },
        { p: "An **app** (short for application) is just a program made for people to use: the weather app, a shop's website, a banking system. Some apps run on your phone. Many run on computers far away, and your phone only shows you their answers." },
        { p: "Some processes start, do one job and stop, like a calculator adding two numbers. Others start and keep running for months, waiting for requests. Kubernetes runs both kinds, and this course starts with the second, because keeping it alive is Kubernetes' main job. The first kind comes back in lesson 35." },
      ],
    },
    {
      title: "Client, server",
      caption: "A client is a program that asks for something. A server is a program, or the computer running it, that waits for questions and answers them. Your phone is the client. The shop's computer is the server.",
      show: ["phone", "server"], highlight: ["server"],
      facts: [{ label: "Who asks", value: "your phone" }, { label: "Who answers", value: "the server" }],
      detail: [
        { p: "Think of a restaurant. You (the **client**) order from a waiter, and the kitchen (the **server**) prepares the food and sends it back. The kitchen does not come to your table unasked. It waits for orders." },
        { p: "A **server** is not a special kind of machine. It is an ordinary computer, usually without a screen or keyboard, kept in a building full of other computers called a **data centre**. When a company says it runs \"in the cloud\", it means it rents computers in someone else's data centre." },
        { p: "The word server is used for both the computer and the program that does the answering. Usually it is clear from the sentence which one is meant." },
      ],
    },
    {
      title: "The question",
      caption: "You tap a product in the shop app. Your phone sends a short message, a request, across the internet to the shop's server, asking for that product's page.",
      show: ["phone", "server"], highlight: ["phone"],
      flow: { from: "phone", to: "server", label: "GET /products/42", tone: "request" },
      http: {
        request: "GET /products/42 HTTP/1.1\nHost: shop.example\nAccept: text/html",
        note: "HTTP is the set of rules for these requests and answers. This is a request in its version 1.1. HTTPS is the same thing scrambled so nobody on the way can read it. Lesson 7 reads one line by line.",
      },
      facts: [{ label: "Who asks", value: "your phone" }, { label: "Who answers", value: "the server" }],
      detail: [
        { p: "The request is plain text with a strict layout. The first line says what you want (`GET` means \"give me\") and which page (`/products/42`). The next lines add details, such as which website the request is for." },
        { p: "To find the shop's server, your phone first turns the name `shop.example` into a number, the server's address. Lesson 6 covers addresses and lesson 7 covers how names become numbers." },
      ],
    },
    {
      title: "The app works",
      caption: "On the server, the shop app is a process waiting for exactly this. It reads the request, asks the database for product 42, and builds a page from the answer.",
      show: ["phone", "server", "app", "db"], highlight: ["app", "db"],
      flow: { from: "app", to: "db", label: "product 42?", tone: "request" },
      facts: [{ label: "Who asks", value: "the shop app" }, { label: "Who answers", value: "the database" }],
      detail: [
        { p: "A **database** is a program whose whole job is storing information safely and finding it quickly: products, prices, customers, orders. The shop app does not keep that information itself. It asks the database every time." },
        { p: "Notice that the shop app is a client here: it asks the database a question. Client and server are roles in one conversation, not fixed kinds of programs. The same program can be a server to your phone and a client to the database." },
        { p: "Real apps are often made of several such programs talking to each other: one for the website, one for payments, one for search. Each runs as its own process." },
      ],
    },
    {
      title: "The answer",
      caption: "The server sends back a response: a status saying it worked, and the page itself. Your phone draws the page on the screen. The whole round trip took less than a second.",
      show: ["phone", "server", "app", "db"], highlight: ["phone"],
      flow: { from: "server", to: "phone", label: "200 OK + page", tone: "response" },
      http: {
        response: "HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Blue kettle</h1>\n<p>Price: 25.00</p>",
        note: "200 OK means \"it worked\". Lesson 7 lists the other answers a server can give.",
      },
      facts: [{ label: "Who asks", value: "your phone" }, { label: "Who answers", value: "the server" }],
      detail: [
        { p: "The **response** starts with a status code. `200` means success. You may have seen `404`, which means \"there is no such page\". After the status come details, then the content: here, a small web page." },
        { p: "Every online app you use repeats this loop: request, work, response. A busy shop does it thousands of times every second." },
      ],
    },
    {
      title: "Too many users",
      caption: "Now a sale starts and a hundred thousand people tap at once. One server cannot keep up. Requests wait, then fail. If that server breaks, the whole shop is gone.",
      show: ["phone", "server", "app", "db"], highlight: ["server"],
      flow: { from: "phone", to: "server", label: "100,000 requests", tone: "failure" },
      facts: [{ label: "Who asks", value: "100,000 phones" }, { label: "Who answers", value: "one tired server" }],
      detail: [
        { p: "One computer has a limited CPU and memory. Past that limit it slows down, and then it stops answering. And any single machine can fail: a disk dies, the power goes off, someone installs a broken update." },
        { p: "The answer is to run the shop app on many computers at once, add more when it is busy, remove them when it is quiet, and replace any copy that breaks. Doing that by hand, day and night, is exhausting and error-prone." },
      ],
    },
    {
      title: "Kubernetes",
      caption: "Kubernetes does that job for you. You tell it what you want, for example ten copies of the shop app, and it starts them on the computers you give it and replaces any copy that fails, as long as it has working computers to use.",
      show: ["phone", "server", "app", "db"], highlight: ["server", "app"],
      flow: { from: "server", to: "phone", label: "200 OK, still fast", tone: "response" },
      facts: [{ label: "Who asks", value: "100,000 phones" }, { label: "Who answers", value: "many copies" }],
      detail: [
        { p: "You will not meet Kubernetes properly until lesson 17. Lessons 2 to 16 teach the everyday skills it assumes: the terminal, files, networking, certificates, the YAML file format and containers." },
        { p: "Keep this lesson's picture in mind: a client asks, a server answers, and the shop's server program is a process waiting for questions. Everything Kubernetes does is about keeping those processes running well." },
        { try: "Pick an app on your phone. Say out loud what the client is, what the server probably is, what request it sends when you tap something, and what might be in its database." },
      ],
    },
  ],
  code: {
    vulnerable: { label: "Runs once", lang: "bash", source: "# A program that does one job and stops\ndate\n# prints the time, then the process ends" },
    fixed: { label: "Keeps running", lang: "bash", source: "# A server program that keeps running\nbusybox httpd -f -p 80 -h /srv\n# waits for requests on port 80, forever,\n# and answers each one with a file from /srv" },
    explanation: "Two programs, two lifetimes. The first runs, prints the date and is gone. The second never ends on its own: it sits waiting for clients and answers each request. You will start this exact web server yourself in lesson 6. Kubernetes exists to keep the second kind of program alive.",
  },
};

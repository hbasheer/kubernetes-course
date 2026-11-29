const T = "toolbox:/work/yaml#";
const GOOD = "name: Sara\nage: 34\nlanguages:\n  - Arabic\n  - English\naddress:\n  city: Damascus\n  country: Syria";

export default {
  id: "10-yaml", number: 10, title: "YAML from zero", track: "Foundations",
  summary: "Learn the file format Kubernetes objects are usually written in: keys and values, nesting by indentation, lists, quotes and multiple documents, and read the errors yq and kubectl give when a file is wrong.",
  kind: "exercise",
  learn: [
    "YAML is key: value pairs, nested by indentation with spaces",
    "How to write lists and objects inside objects",
    "How to read a value with yq",
    "The four mistakes that break YAML files, and their error messages",
    "When to put quotes around a value, and why Kubernetes cares",
  ],
  intro: [
    { p: "In Kubernetes you rarely click buttons. You write a description of what you want in a text file, in a format called **YAML**, and give it to the cluster. A Kubernetes YAML file says things like \"run 3 copies of this program, with this much memory, reachable on this port\". Lesson 25 writes your first real one." },
    { p: "YAML was designed to be easy for people to read. It is also strict about spaces, and a single wrong indent changes the meaning or breaks the file. This lesson makes you fluent in the format before any Kubernetes words are added." },
    { p: "Start the toolbox. `yq` is a tool that reads YAML files and pulls values out of them, and it reports mistakes clearly." },
  ],
  diagram: { nodes: [
    { id: "file", label: "person.yaml", kind: "db", x: 0, y: 0 },
    { id: "yq", label: "yq", kind: "service", x: 320, y: 0 },
    { id: "kubectl", label: "kubectl", kind: "service", x: 320, y: 320 },
    { id: "cluster", label: "cluster", kind: "server", x: 640, y: 320 },
  ] },
  steps: [
    {
      title: "Key: value",
      caption: "The simplest YAML is a list of settings, one per line: a key, a colon, a space, and a value.",
      show: ["file"], highlight: ["file"],
      facts: [{ label: "File", value: "simple" }, { label: "Valid", value: "yes" }],
      detail: [
        { p: "`name: Sara` means \"the key `name` has the value `Sara`\". The space after the colon is required. Keys are on the left, usually lowercase words, and each key appears only once at the same level." },
        { p: "Values can be text (`Sara`), numbers (`34`), or `true` and `false`. Lines starting with `#` are **comments**: notes for people, ignored by programs." },
        { code: "# a person\nname: Sara\nage: 34\nstudent: false", lang: "yaml" },
      ],
    },
    {
      title: "Indentation",
      caption: "A value can itself be a group of keys. Indent them under their parent with spaces, two per level, and they belong to it.",
      show: ["file"], highlight: ["file"],
      facts: [{ label: "File", value: "nested" }, { label: "Valid", value: "yes" }],
      detail: [
        { p: "Here `address` has no value on its own line. The indented lines below it are its value: `city` and `country` belong to `address`. Indentation is the only thing that says so. There are no brackets." },
        { code: "address:\n  city: Damascus\n  country: Syria", lang: "yaml" },
        { p: "The rule: every key at the same level must start in exactly the same column. Kubernetes files use 2 spaces per level by convention. Never indent with tabs, as lesson 3 warned." },
      ],
    },
    {
      title: "Lists",
      caption: "A list is a set of items, each on its own line starting with a dash and a space, indented under the key that owns the list.",
      show: ["file"], highlight: ["file"],
      facts: [{ label: "File", value: "with a list" }, { label: "Valid", value: "yes" }],
      detail: [
        { code: GOOD, lang: "yaml" },
        { p: "`languages` holds a list of two items. List items can be groups of keys too. That is very common in Kubernetes, where a program can have a list of containers, each with a name and an image:" },
        { code: "containers:\n  - name: web\n    image: nginx\n  - name: helper\n    image: busybox", lang: "yaml" },
        { p: "Read it as: a list of two items, the first item has `name: web` and `image: nginx`. The keys of one item line up under each other, two spaces in from the dash." },
      ],
    },
    {
      title: "Read with yq",
      caption: "yq reads a YAML file and can pick out one value with a path: a dot, then the keys, with [n] for list items counting from 0.",
      show: ["file", "yq"], highlight: ["yq"],
      flow: { from: "yq", to: "file", label: ".address.city", tone: "request" },
      facts: [{ label: "File", value: "good.yaml" }, { label: "Valid", value: "yes" }],
      detail: [
        { code: `mkdir -p /work/yaml && cd /work/yaml\ncat > good.yaml <<'EOF'\n${GOOD}\nEOF\nyq '.address.city' good.yaml\nyq '.languages[1]' good.yaml`, lang: "bash", where: "toolbox" },
        { p: "The `cat > good.yaml <<'EOF'` line starts a block: everything you type until a line saying `EOF` goes into the file. It is a quick way to write a file without opening an editor. You can also write it in vim." },
        { p: "`.address.city` means \"start at the top, go into `address`, then `city`\". `.languages[1]` is the second item, because counting starts at 0. kubectl uses the same idea for its paths (lesson 11)." },
      ],
      result: { view: "terminal", where: "toolbox", prompt: T, lines: [
        `${T} yq '.address.city' good.yaml`,
        "[[Damascus]]",
        `${T} yq '.languages[1]' good.yaml`,
        "[[English]]",
      ] },
    },
    {
      title: "Broken files",
      caption: "Three classic mistakes: a stray indent, a tab, and a list item without its dash. yq refuses each one and names the line and column.",
      show: ["file", "yq"], highlight: ["file"],
      flow: { from: "yq", to: "file", label: "load error", tone: "failure" },
      facts: [{ label: "File", value: "broken" }, { label: "Valid", value: "no" }],
      detail: [
        { code: "printf 'name: Sara\\n  age: 34\\n' > bad-indent.yaml\nyq . bad-indent.yaml\nprintf 'address:\\n\\tcity: Damascus\\n' > bad-tab.yaml\nyq . bad-tab.yaml\nprintf 'languages:\\n  - Arabic\\n  English\\n' > bad-list.yaml\nyq . bad-list.yaml", lang: "bash", where: "toolbox" },
        { p: "`L2.C6` means line 2, column 6: where the reader gave up. The real mistake is often just before that point. In the first file, `age` is indented as if it belonged inside `name`, but `name` already has a value, so the second colon makes no sense." },
        { p: "The error words are cryptic, but the position is precise. Open the file in vim with line numbers on, go to that line, and compare its indentation with the lines around it." },
      ],
      result: { view: "terminal", where: "toolbox", prompt: T, lines: [
        `${T} yq . bad-indent.yaml`,
        "Error: bad file 'bad-indent.yaml': go-yaml load error in scanner at [[L2.C6]]: mapping values are not allowed in this context",
        `${T} yq . bad-tab.yaml`,
        "Error: bad file 'bad-tab.yaml': go-yaml load error in scanner (while scanning for the next token) at [[L2.C1]]: found character that cannot start any token",
        `${T} yq . bad-list.yaml`,
        "Error: bad file 'bad-list.yaml': go-yaml load error in scanner (while scanning a simple key) at [[L3.C3-L4.C1]]: could not find expected ':'",
      ] },
    },
    {
      title: "Silent mistake",
      caption: "The worst mistake gives no error. Forget the space after a colon and the whole line becomes one piece of text. The key you meant to set simply does not exist.",
      show: ["file", "yq"], highlight: ["file"],
      flow: { from: "yq", to: "file", label: ".name", tone: "warning" },
      facts: [{ label: "File", value: "name:Sara" }, { label: "Valid", value: "yes, but wrong" }],
      detail: [
        { code: "printf 'name:Sara\\n' > bad-colon.yaml\nyq '.name' bad-colon.yaml\nyq -o json . bad-colon.yaml", lang: "bash", where: "toolbox" },
        { p: "`yq '.name'` prints nothing, because there is no key called `name`. Showing the file as JSON (lesson 11) reveals what the reader really saw: one string, `\"name:Sara\"`. The lesson: a file that YAML accepts is not necessarily a file Kubernetes accepts, or one that means what you intended. Always read the result back." },
      ],
      result: { view: "terminal", where: "toolbox", prompt: T, lines: [
        `${T} yq '.name' bad-colon.yaml`,
        `${T} yq -o json . bad-colon.yaml`,
        "[[\"name:Sara\"]]",
      ] },
    },
    {
      title: "Quotes",
      caption: "Some words look like numbers or yes/no to the reader. Kubernetes reads no as false and refuses it where text is expected. Put quotes around values that must stay text.",
      show: ["file", "kubectl", "cluster"], highlight: ["kubectl"],
      flow: { from: "kubectl", to: "cluster", label: "answer: no", tone: "failure" },
      facts: [{ label: "File", value: "cm.yaml" }, { label: "Valid", value: "rejected" }],
      detail: [
        { code: "cat > cm.yaml <<'EOF'\napiVersion: v1\nkind: ConfigMap\nmetadata:\n  name: settings\ndata:\n  version: 1.10\n  answer: no\nEOF\nkubectl apply --dry-run=server -f cm.yaml", lang: "bash", where: "toolbox" },
        { p: "This is a real Kubernetes object (a ConfigMap, lesson 44), whose values under `data` must all be text. Kubernetes reads `no` as the true-or-false value `false`, and refuses it. `--dry-run=server` asks the cluster to check the file without saving anything." },
        { p: "The fix is quotes: `version: \"1.10\"` and `answer: \"no\"`. Quotes also protect `1.10` (which would otherwise become the number 1.1), postcodes with a leading zero like `\"01234\"`, and words like `yes`, `on` and `off`." },
      ],
      result: { view: "terminal", where: "toolbox", prompt: T, lines: [
        `${T} kubectl apply --dry-run=server -f cm.yaml`,
        "Error from server (BadRequest): error when creating \"cm.yaml\": ConfigMap in version \"v1\" cannot be handled as a ConfigMap: json: [[cannot unmarshal bool]] into Go struct field ConfigMap.data of type string",
      ] },
    },
    {
      title: "Many in one",
      caption: "One file can hold several YAML documents, separated by a line with three dashes. Kubernetes files often hold several objects this way.",
      show: ["file", "kubectl"], highlight: ["file"],
      facts: [{ label: "File", value: "two documents" }, { label: "Valid", value: "yes" }],
      detail: [
        { code: "printf 'a: 1\\n---\\nb: 2\\n' > two.yaml\nyq '.' two.yaml", lang: "bash", where: "toolbox" },
        { p: "`---` starts a new document. A file describing an app might hold its program settings, its network address and its passwords as three documents, so they can be created together with one command." },
        { try: "Write `me.yaml` describing yourself: your name, a list of two hobbies, and an address with a city. Check it with `yq . me.yaml`, then pull out the second hobby with a path. Break it on purpose with a tab and read the error." },
      ],
      result: { view: "terminal", where: "toolbox", prompt: T, lines: [
        `${T} yq '.' two.yaml`,
        "a: 1",
        "[[---]]",
        "b: 2",
      ] },
    },
  ],
  checklist: [
    { id: "write", text: "Write good.yaml with a key, a nested group and a list." },
    { id: "read", text: "Read .address.city and .languages[1] with yq." },
    { id: "indent", text: "Break a file with a wrong indent and find the line from yq's error." },
    { id: "tab", text: "Break a file with a tab, find the ^I with cat -A bad-tab.yaml, and replace the tab with spaces." },
    { id: "colon", text: "Show that name:Sara without a space is one string, not a key." },
    { id: "quotes", text: "See kubectl reject answer: no, then fix it with quotes and run the dry run again." },
    { id: "multi", text: "Write a file with two documents separated by ---." },
    { id: "me", text: "Write me.yaml about yourself and read one value from it." },
  ],
};

const MAC_A = "c2:0e:3f:52:50:6e";
const MAC_B = "12:a4:36:f7:6d:6e";

export default {
  id: "18-switches-vlans-arp", number: 18, title: "Switches, VLANs and ARP", track: "Networking Knowledge",
  summary: "See a switch learn MAC addresses from an ARP broadcast, how a VLAN splits one switch into separate networks, and capture real ARP between two containers.",
  kind: "exercise",
  learn: [
    "ARP maps an IP address to a MAC address",
    "A switch learns which port each MAC lives on",
    "A VLAN splits one switch into separate networks",
    "ARP has no authentication, so it can be spoofed",
  ],
  intro: [
    { p: "Your app cannot reach a machine on the same network, though its IP address is right and the subnet matches. The missing piece is often one layer down: the hardware address. This lesson shows how a machine finds it, and lets you watch it happen." },
    { p: "Every network card has a MAC address, six bytes such as `12:a4:36:f7:6d:6e`, used only on the local network (lesson 13). IP says which machine; MAC says which card to hand the frame to. ARP (Address Resolution Protocol) is how a machine asks \"which MAC has this IP?\"" },
    { p: "You read your machine's ARP table in the toolbox, then capture ARP between two containers on a private Docker network, using two terminals on your machine. You need the toolbox image from lesson 7. Your real network is never touched." },
    { warn: "ARP spoofing is shown as a diagram only. Never run it on a network you share." },
  ],
  diagram: { nodes: [
    { id: "a", label: "Host A .10", kind: "browser", x: 0, y: 0 },
    { id: "sw", label: "Switch", kind: "service", x: 320, y: 0 },
    { id: "b", label: "Host B .20", kind: "server", x: 640, y: 0 },
    { id: "c", label: "Host C", kind: "browser", x: 320, y: 320 },
  ] },
  steps: [
    {
      title: "Who has?",
      caption: "Host A (192.0.2.10) wants to reach 192.0.2.20 on its own subnet. It knows the IP but not the MAC, so it asks everyone on the network.",
      show: ["a", "sw"], highlight: ["a"],
      flow: { from: "a", to: "sw", label: "who has 192.0.2.20?", tone: "request" },
      facts: [{ label: "Frame", value: "ARP request" }, { label: "Dest MAC", value: "broadcast" }],
      detail: [
        { p: "The question goes to the broadcast MAC, `ff:ff:ff:ff:ff:ff`, which every machine on the local network accepts. It reads: who has 192.0.2.20, tell 192.0.2.10." },
        { p: "Broadcasts stop at the router, so ARP only works inside one local network. A first checks its ARP table, a cache of earlier answers, and asks only if the answer is missing." },
      ],
      http: {
        request: `Ethernet\n  src: ${MAC_A}\n  dst: [[ff:ff:ff:ff:ff:ff]]\nARP request\n  who-has 192.0.2.20\n  tell    192.0.2.10`,
        note: "Everyone on the network hears this",
      },
    },
    {
      title: "Switch learns",
      caption: "A switch joins the cables of a local network. It notes that A's MAC arrived on switch port 1, then copies the broadcast out of every other switch port.",
      show: ["a", "sw", "b"], highlight: ["sw"],
      flow: { from: "sw", to: "b", label: "broadcast copied", tone: "request" },
      facts: [{ label: "Frame", value: "ARP request" }, { label: "Dest MAC", value: "broadcast" }],
      detail: [
        { p: "A switch port is a physical socket on the switch where one cable plugs in. It is not a port number like 443 from lesson 13, which picks a program." },
        { p: "A switch starts with an empty MAC table. For every frame it records which port the sender's MAC came from. A broadcast, or a MAC it has not seen yet, is copied to every port except the one it came in on." },
        { p: "So B receives the question, and so would C on port 3. Port 2's MAC stays unknown until B sends something." },
      ],
      result: { view: "browser", url: "switch://mac-table", title: "MAC table", blocks: [
        { h: "Switch MAC table" },
        { table: { head: ["Port", "MAC", "Host"], rows: [["1", `[[${MAC_A}]]`, "A"], ["2", "unknown", "B"]] } },
      ] },
    },
    {
      title: "B answers",
      caption: "Host B sees its own IP and replies to A's MAC alone, not to everyone: 192.0.2.20 is at 12:a4:36:f7:6d:6e.",
      show: ["sw", "b"], highlight: ["b"],
      flow: { from: "b", to: "sw", label: "192.0.2.20 is-at ..:6e", tone: "response" },
      facts: [{ label: "Frame", value: "ARP reply" }, { label: "Dest MAC", value: "A's MAC" }],
      detail: [
        { p: "The reply is unicast: sent to one MAC only, here A's, which B learned from the question. All other hosts simply ignore the question." },
        { p: "Nothing proves B is really B. ARP has no password or signature; a machine believes whatever reply it gets. The Spoofed ARP step shows why that matters." },
      ],
      http: {
        response: `Ethernet\n  src: ${MAC_B}\n  dst: ${MAC_A}\nARP reply\n  192.0.2.20 is-at [[${MAC_B}]]`,
        note: "A unicast answer, no broadcast",
      },
    },
    {
      title: "Delivered",
      caption: "The switch now knows both MACs and sends the reply out of port 1 only. From now on, frames between A and B go to just their two ports.",
      show: ["a", "sw", "c"], highlight: ["a"],
      flow: { from: "sw", to: "a", label: "frame to port 1 only", tone: "response" },
      facts: [{ label: "Frame", value: "ARP reply" }, { label: "Dest MAC", value: "A's MAC" }],
      detail: [
        { p: "A saves the answer in its ARP table with a timer, and asks again when it expires. Host C, on port 3, never sees this unicast frame." },
        { p: "C did receive A's broadcast question. So a switch limits eavesdropping: others hear who asked for whom, but not the conversation that follows." },
      ],
      result: { view: "browser", url: "switch://mac-table", title: "MAC table", blocks: [
        { h: "Switch MAC table" },
        { table: { head: ["Port", "MAC", "Host"], rows: [["1", MAC_A, "A"], ["2", `[[${MAC_B}]]`, "B"]] } },
      ] },
    },
    {
      title: "ip neigh",
      caption: "Your own machine keeps an ARP table too. ip neigh lists each neighbour's IP, interface, MAC and state.",
      show: ["a"], highlight: ["a"],
      facts: [{ label: "Frame", value: "none" }, { label: "Dest MAC", value: "from the table" }],
      detail: [
        { p: "In a terminal at the repository root, open the toolbox with `docker compose run --rm toolbox`. It shares your machine's network, so it shows your machine's table." },
        { code: "ip neigh", lang: "bash", where: "toolbox" },
        { p: "`lladdr` is the MAC. `REACHABLE` means recently confirmed, `STALE` old but usable, `FAILED` nobody answered: a dead host or wrong subnet. Your gateway (lesson 14) is usually listed. Empty output just means no recent traffic: read the window's gateway row instead." },
        { tip: "Type `exit` when done. The remaining steps run in your host terminal." },
      ],
      result: { view: "terminal", where: "toolbox", prompt: "#", lines: [
        "# ip neigh",
        "[[192.168.1.1]] dev wlp1s0 lladdr 02:00:5e:10:00:01 [[REACHABLE]]",
        "172.17.0.4 dev docker0 lladdr 02:00:5e:10:00:34 STALE",
        "192.168.1.102 dev wlp1s0 FAILED",
        "(MACs replaced with example values)",
      ] },
    },
    {
      title: "VLANs",
      caption: "Until now the switch was one LAN, so C heard A's broadcast. Now split it: a VLAN (virtual LAN) puts A and B in group 10 and C in group 20. C no longer hears it.",
      show: ["a", "sw", "c"], highlight: ["c"],
      flow: { from: "sw", to: "c", label: "VLAN 20: not copied", tone: "attack" },
      facts: [{ label: "Frame", value: "VLAN 10" }, { label: "Dest MAC", value: "isolated" }],
      detail: [
        { p: "The network admin gives each switch port a VLAN number, as in the table. The switch then acts as if it were two switches: broadcasts and MAC tables stay inside each VLAN. For A to reach C, traffic must go through a router, where firewall rules can allow or block it." },
        { p: "That is how a flat network (lesson 17) is split: office laptops in one VLAN, servers in another, cameras in a third." },
        { tip: "A VLAN isolates, it does not encrypt. Hosts in the same VLAN still share broadcasts." },
      ],
      result: { view: "browser", url: "switch://vlans", title: "VLANs", blocks: [
        { h: "Switch port VLANs" },
        { table: { head: ["Port", "Host", "VLAN"], rows: [["1", "A", "10"], ["2", "B", "10"], ["3", "C", "[[20]]"]] } },
      ] },
    },
    {
      title: "Spoofed ARP",
      caption: "Nothing stops B lying. If B keeps telling A \"the gateway 192.0.2.1 is at my MAC\", A sends its internet traffic to B first.",
      show: ["a", "sw", "b"], highlight: ["b"],
      flow: { from: "b", to: "sw", label: "forged ARP reply", tone: "attack" },
      facts: [{ label: "Frame", value: "ARP reply" }, { label: "Dest MAC", value: "A's MAC" }],
      detail: [
        { p: "ARP accepts replies nobody asked for, so a forged one overwrites the true entry. B passes the traffic on and A notices nothing. B now sits in the middle and can read anything not encrypted." },
        { p: "The defence a developer controls is TLS (lesson 23): even through B, encrypted traffic stays unreadable. Managed switches can also check ARP replies." },
        { warn: "Explained, never practised. It disrupts everyone on the network." },
      ],
      http: {
        response: `ARP reply (forged)\n  192.0.2.1 is-at [[${MAC_B}]]\n  sent to ${MAC_A}\nA now sends gateway traffic to B`,
        note: "Unauthenticated, so it works",
      },
    },
    {
      title: "Set up",
      caption: "In a terminal on your machine, create a private Docker network with the diagram's addresses, and start two containers: Host B and Host A.",
      show: ["a", "b"], highlight: ["a", "b"],
      facts: [{ label: "Frame", value: "none yet" }, { label: "Dest MAC", value: "none yet" }],
      detail: [
        { p: "`arpnet` is a private network on your machine. `target` plays Host B at 192.0.2.20 and `hosta` plays Host A at 192.0.2.10. Both just sleep for ten minutes. `NET_RAW` is the permission a container needs to capture traffic." },
        { code: "docker network create \\\n  --subnet 192.0.2.0/24 arpnet\ndocker run -d --name target \\\n  --network arpnet --ip 192.0.2.20 \\\n  wpc-toolbox sleep 600\ndocker run -d --name hosta \\\n  --network arpnet --ip 192.0.2.10 \\\n  --cap-add NET_RAW \\\n  wpc-toolbox sleep 600\ndocker ps --filter network=arpnet \\\n  --format '{{.Names}} {{.Status}}'", lang: "bash", where: "host" },
        { p: "Expect three long IDs, then `target` and `hosta` with status `Up`. `Unable to find image`: build it with `docker compose --profile toolbox build toolbox` from the repository root." },
        { warn: "Anything fails or is left over (`already exists`, `already in use`)? Reset with `docker rm -f target hosta` and `docker network rm arpnet`, then run the whole block again." },
      ],
      result: { view: "terminal", where: "host", prompt: "$", lines: [
        "$ docker ps --filter network=arpnet --format '{{.Names}} {{.Status}}'",
        "hosta [[Up 5 seconds]]",
        "target [[Up 6 seconds]]",
      ] },
    },
    {
      title: "Capture",
      caption: "Terminal 1 listens for ARP inside Host A. Terminal 2 makes Host A contact 192.0.2.20, which forces it to ask who has that IP.",
      show: ["a", "b"], highlight: ["a", "b"],
      flow: { from: "a", to: "b", label: "who has 192.0.2.20?", tone: "request" },
      facts: [{ label: "Frame", value: "ARP" }, { label: "Dest MAC", value: "from capture" }],
      detail: [
        { p: "tcpdump prints packets as they pass; `arp -c 2` keeps ARP only and stops after two. Run it in the terminal from Set up. It waits." },
        { code: "docker exec hosta tcpdump -l -n -e \\\n  -i eth0 arp -c 2", lang: "bash", where: "host" },
        { p: "Open a second terminal on your machine. nc (netcat) tries to connect to port 80 on target. It fails, since nothing listens there, and prints nothing. That is fine: asking for the MAC happens first." },
        { code: "docker exec hosta nc -z -w1 192.0.2.20 80", lang: "bash", where: "host" },
        { p: "Terminal 1 then prints two packet lines and `2 packets captured`. Nothing after 10 seconds? Run `docker ps`: if `hosta` or `target` is missing (they stop after ten minutes), reset as in Set up." },
      ],
      result: { view: "terminal", title: "Terminal 1", where: "host", prompt: "$", lines: [
        "$ docker exec hosta tcpdump -l -n -e -i eth0 arp -c 2",
        "listening on eth0, link-type EN10MB (Ethernet), snapshot length 262144 bytes",
        `04:43:41.742422 ${MAC_A} > [[ff:ff:ff:ff:ff:ff]], ethertype ARP (0x0806), length 42: [[Request who-has 192.0.2.20 tell 192.0.2.10]], length 28`,
        `04:43:41.742442 ${MAC_B} > ${MAC_A}, ethertype ARP (0x0806), length 42: [[Reply 192.0.2.20 is-at ${MAC_B}]], length 28`,
        "2 packets captured",
      ] },
    },
    {
      title: "Read it",
      caption: "Match the two packet lines to the story: the first is A's broadcast question, the second is B's unicast answer. Then clean up.",
      show: ["a", "sw", "b"], highlight: ["a", "b"],
      flow: { from: "b", to: "a", label: "is-at ..:6e", tone: "response" },
      facts: [{ label: "Frame", value: "ARP reply" }, { label: "Dest MAC", value: "A's MAC" }],
      detail: [
        { p: "Read only the two lines with `Request` and `Reply`. In each, the first MAC is the sender and the one after `>` the destination. Ignore the time, `ethertype` and `length`. Your MACs differ every run." },
        { p: "Two lines that do not match, such as `who-has 192.0.2.20 tell 192.0.2.20`, are startup announcements: reset as in Set up, wait ten seconds, and capture again." },
        { try: "Explain in two sentences why the request went to everyone and the reply to A only, and what a switch would learn from each." },
        { code: "docker rm -f target hosta\ndocker network rm arpnet", lang: "bash", where: "host" },
      ],
    },
  ],
  checklist: [
    { id: "neigh", text: "Run ip neigh in the toolbox and say what your gateway entry's state means (if your table is empty, use the sample's gateway row)." },
    { id: "vlan", text: "Explain why A's broadcast reaches B but not C when C is in another VLAN." },
    { id: "setup", text: "On your machine, create arpnet, start target and hosta, and confirm both are Up." },
    { id: "capture", text: "Capture in one terminal while nc runs in another, and get one ARP request and one ARP reply." },
    { id: "read", text: "Point to the broadcast MAC, the IP that asked, the IP asked about and the MAC in the reply." },
    { id: "why", text: "Explain why the request is a broadcast and the reply is not, then remove target, hosta and arpnet." },
  ],
};

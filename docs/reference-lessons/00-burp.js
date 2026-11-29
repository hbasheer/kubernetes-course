const HOST = "Host: 127.0.0.1:4200";
const FORM = "Content-Type: application/x-www-form-urlencoded";
const FROM_SHOP = "Origin: http://127.0.0.1:4200\nReferer: http://127.0.0.1:4200/";
const HTML_OK = "HTTP/1.1 200 OK\nX-Powered-By: Express\nContent-Type: text/html; charset=utf-8";
const SHOP_URL = "http://127.0.0.1:4200/";
const SHOP_HEAD = [{ h: "Gadget Shop" }, { p: "Signed in as Dana Whitfield" }];
const receipt = (total, ...after) => ({
  view: "browser", url: "http://127.0.0.1:4200/checkout", title: "Gadget Shop",
  blocks: [
    ...SHOP_HEAD,
    { h: "Order GS-10482 confirmed" },
    { row: ["Item", "Lowkey 75 keyboard"] },
    { row: ["List price", "$129.00"] },
    { row: ["Total charged", `[[${total}]]`] },
    ...after,
  ],
});

export default {
  id: "00-burp", number: 0, title: "Burp setup", track: "Course setup",
  summary: "Put Burp between Firefox and a local shop, change a hidden price field on its way to the server, and see why the server must decide the price.",
  kind: "exercise",
  learn: [
    "Only test what you own or may test",
    "What a proxy like Burp does",
    "Hidden fields are visible to the client",
    "Why the server must own the price",
  ],
  intro: [
    { p: "A checkout form with a hidden price field, or a disabled input, looks locked. It is not. Whatever the browser sends, the person using it can change, so only the server can decide what an order costs." },
    { p: "Gadget Shop runs on your own machine. You are signed in as Dana Whitfield, and the Lowkey 75 keyboard costs $129.00. You will buy it for $0.00 by editing one request in Burp Suite, a tool that sits between your browser and a website and lets you pause and change what the browser sends." },
    { warn: "Only test systems you own or have written permission to test. Changing a price on a real shop is fraud. This lab answers only on your machine, at 127.0.0.1, and a restart resets it." },
    { tip: "Do the steps in order: 1 to 4 set up Burp, Firefox and the shop, 5 to 10 are the attack and the fix. The Hands-on tab repeats the same actions as a checklist and holds the flag box." },
  ],
  diagram: { nodes: [
    { id: "browser", label: "Firefox", kind: "browser", x: 0, y: 0 },
    { id: "burp", label: "Burp proxy", kind: "attacker", x: 320, y: 0 },
    { id: "shop", label: "Gadget Shop", kind: "server", x: 640, y: 0 },
  ] },
  steps: [
    {
      title: "Install Burp",
      caption: "Install Burp Suite Community and start it. Burp is a proxy: a program your browser sends its requests to, which passes them on to the website and can show, pause or edit them on the way.",
      show: ["burp"], highlight: ["burp"],
      facts: [{ label: "Proxy", value: "127.0.0.1:8080" }],
      detail: [
        { p: "This course assumes a Linux machine with Firefox and Docker. Download the Linux installer from `portswigger.net/burp/releases/community/latest`, then run it and accept the default folder, `~/BurpSuiteCommunity`:" },
        { code: "sh ~/Downloads/burpsuite_community_linux_*.sh\n~/BurpSuiteCommunity/BurpSuiteCommunity", lang: "bash", where: "host" },
        { p: "In Burp choose Temporary project, Next, Use Burp defaults, Start Burp. Open Proxy, Proxy settings: the listener `127.0.0.1:8080` should be ticked as running. `127.0.0.1` is the address every computer uses for itself, and `8080` is the port, the number that picks which program receives a request." },
        { tip: "If the listener is not running, port 8080 is busy. Close the other program using it, or in Proxy settings edit the listener and pick 8081, then use 8081 in step 2." },
      ],
    },
    {
      title: "Firefox",
      caption: "Tell Firefox to send its requests to Burp at 127.0.0.1:8080, including requests to your own machine.",
      flow: { from: "browser", to: "burp", label: "127.0.0.1:8080", tone: "request" },
      facts: [{ label: "Proxy", value: "127.0.0.1:8080" }],
      detail: [
        { p: "In Firefox open Settings, General, Network Settings, Settings. Choose Manual proxy configuration, type `127.0.0.1` in HTTP Proxy and `8080` in Port, tick Also use this proxy for HTTPS, and click OK." },
        { p: "Firefox normally skips proxies for 127.0.0.1. Type `about:config` in the address bar, accept the warning, search for `network.proxy.allow_hijacking_localhost` and set it to `true`." },
        { warn: "While Firefox uses Burp, Burp records every site you visit. Browse only the lab, and switch the proxy back to No proxy at the end (step 10)." },
      ],
    },
    {
      title: "Start shop",
      caption: "Start the shop in a terminal and leave that terminal open. It prints one line when the shop is ready.",
      show: ["shop"], highlight: ["shop"],
      facts: [{ label: "Target", value: "127.0.0.1:4200" }],
      detail: [
        { p: "Open a terminal in the course repository folder (the one with `docker-compose.yml`). Check Docker first: `docker compose version` should print a version line. If it says command not found or cannot connect, install or start Docker before going on. Then run:" },
        { code: "docker compose --profile burp up", lang: "bash", where: "host" },
        { p: "The first run builds the image and takes a minute. You should then see `00-burp listening on http://127.0.0.1:4200`. The terminal stays busy while the shop runs. That is normal." },
        { tip: "If it says `port 4200 is already in use`, the shop is probably running already in another terminal. Use that one, or press Ctrl+C there first." },
      ],
      result: { view: "terminal", where: "host", prompt: "$", lines: [
        "$ docker compose --profile burp up",
        "burp-1  | 00-burp listening on [[http://127.0.0.1:4200]]",
      ] },
    },
    {
      title: "Browse",
      caption: "With Intercept off, open the shop in Firefox. The request goes to Burp first. The diagram pauses on this first hop, but on your screen the page loads at once.",
      flow: { from: "browser", to: "burp", label: "GET /", tone: "request" },
      facts: [{ label: "Proxy", value: "127.0.0.1:8080" }],
      detail: [
        { p: "Browse to `http://127.0.0.1:4200`. Firefox sends a GET request, which asks for a page. Burp passes it straight on because Intercept is off (Proxy, Intercept should read `Intercept is off`)." },
        { p: "A request starts with a line like `GET / HTTP/1.1`, then headers: `Name: value` lines that describe the request, such as `Host`. Firefox sends more headers than the Exchange panel shows. Nothing here depends on them." },
        { try: "In Burp open Proxy, HTTP history. The newest row is `GET /` to `http://127.0.0.1:4200`: setup works. If no row appears, recheck step 2, especially the about:config switch." },
      ],
      http: {
        request: `GET / HTTP/1.1\n${HOST}\nAccept: text/html`,
        note: "Frozen at the Firefox to Burp hop",
      },
    },
    {
      title: "Hidden field",
      caption: "Burp forwards the request and the shop replies with the page. Each Buy now form carries the price as a hidden field, in cents.",
      flow: { from: "burp", to: "shop", label: "GET /", tone: "request" },
      facts: [{ label: "Price", value: "12900" }],
      detail: [
        { p: "A hidden input is a form field the page does not draw. Its value is still in the HTML your browser downloaded, so you can read it and change it." },
        { p: "Here the form has two: `item` with value `1` (which product) and `price` with value `12900` (cents, so $129.00). The Exchange panel shows the HTML." },
        { try: "Right-click Buy now under the keyboard and pick Inspect. The two hidden inputs sit just above the button. Click the history row in Burp to see the same HTML in the response." },
      ],
      http: {
        request: `GET / HTTP/1.1\n${HOST}\nAccept: text/html`,
        response: `${HTML_OK}\n\n<h2>Lowkey 75 keyboard</h2>\n<span class="price">$129.00</span>\n<form method="post" action="/checkout">\n  <input type="hidden" name="item" value="1">\n  <input type="hidden" name="price" value="[[12900]]">\n  <button type="submit">Buy now</button>\n</form>`,
        note: "The price travels to your browser as a form field",
      },
      result: {
        view: "browser", url: SHOP_URL, title: "Gadget Shop",
        blocks: [
          ...SHOP_HEAD,
          { h: "Lowkey 75 keyboard" },
          { p: "Hot-swap 75% board with tactile switches and a gasket mount." },
          { row: ["Price", "$129.00"] },
          { row: ["Stock", "14 in stock"] },
          { button: "Buy now" },
          { table: { head: ["Product", "Price", "Stock"], rows: [
            ["Hushline ANC headphones", "$249.00", "6"],
            ["Arc desk lamp", "$45.00", "23"],
            ["Portside USB-C dock", "$89.00", "9"],
            ["Clearview 27\" 4K monitor", "$329.00", "3"],
            ["Braided USB-C cable, 2 m", "$15.00", "120"],
            ["Walnut wrist rest", "$34.00", "17"],
          ] } },
        ],
      },
    },
    {
      title: "Buy",
      caption: "Turn Intercept on, then click Buy now. Burp holds the checkout request before it reaches the shop, so you can read it.",
      flow: { from: "browser", to: "burp", label: "item=1&price=12900", tone: "request" },
      highlight: ["burp"],
      facts: [{ label: "Price", value: "12900" }],
      detail: [
        { p: "In Burp, Proxy, Intercept, click the toggle until it reads `Intercept is on`. Then click Buy now on the keyboard. The Firefox tab keeps loading: Burp is holding the request." },
        { p: "Submitting a form sends a POST request: `POST /checkout` sends data to the shop's checkout page. The data goes in the body, after the headers and a blank line, as `name=value` pairs joined by `&`: `item=1&price=12900`. Firefox copied both values from the hidden inputs." },
        { tip: "If the request does not appear in Intercept, check the toggle text, then click Buy now again." },
      ],
      http: {
        request: `POST /checkout HTTP/1.1\n${HOST}\n${FORM}\nContent-Length: 18\n${FROM_SHOP}\n\nitem=1&[[price=12900]]`,
        note: "Held in Burp's Intercept tab, not sent yet",
      },
      result: {
        view: "browser", url: SHOP_URL, title: "Gadget Shop (loading)",
        blocks: [
          ...SHOP_HEAD,
          { h: "Lowkey 75 keyboard" },
          { row: ["Price", "$129.00"] },
          { field: { label: "item (hidden input)", value: "1" } },
          { field: { label: "price (hidden input)", value: "[[12900]]" } },
          { button: "Buy now" },
          { p: "The tab keeps loading. Burp is holding the POST." },
        ],
      },
    },
    {
      title: "Tamper",
      caption: "In the held request, change price=12900 to price=0 and click Forward. The page never offered that choice, but nothing stops you.",
      flow: { from: "burp", to: "shop", label: "item=1&price=0", tone: "attack" },
      facts: [{ label: "Price", value: "0" }],
      detail: [
        { p: "Click into the request text in the Intercept view and edit the last line so it reads `item=1&price=0`. The window shows that moment. Then click Forward: the request leaves Burp and the Intercept view empties. Burp corrects `Content-Length` (the body size in bytes) from 18 to 14." },
        { p: "The vulnerable shop reads the total from the request body, `const total = Number(req.body.price);`, instead of from its own product table." },
        { tip: "Leave Intercept on only while you need it. With it on, every page load waits for you to click Forward." },
      ],
      http: {
        request: `POST /checkout HTTP/1.1\n${HOST}\n${FORM}\nContent-Length: 14\n${FROM_SHOP}\n\nitem=1&price=[[0]]`,
        server: "item  = SELECT * FROM items WHERE id = 1\n        -> Lowkey 75 keyboard, price 12900\ntotal = Number(req.body.price)\n        -> [[0]]",
        note: "The one character you changed decides the total",
      },
      result: {
        view: "terminal", where: "host", title: "Burp: Intercept, before Forward",
        lines: [
          "Intercept is on   [Forward]  [Drop]",
          "Request to http://127.0.0.1:4200",
          "",
          "POST /checkout HTTP/1.1",
          HOST,
          FORM,
          "Content-Length: 14",
          "",
          "item=1&price=[[0]]",
        ],
      },
    },
    {
      title: "Flag",
      caption: "The shop charged the price it was sent. The receipt shows a total of $0.00 and, under it, the flag: a FLAG{...} string that proves you finished the lab.",
      flow: { from: "shop", to: "burp", label: "total $0.00 + FLAG", tone: "leak" },
      highlight: ["shop"],
      facts: [{ label: "Price", value: "0" }, { label: "Total", value: "$0.00" }],
      detail: [
        { p: "The receipt lists the keyboard at $129.00, then charges $0.00. The shop knew the real price and ignored it." },
        { p: "Copy the whole `FLAG{...}` line and paste it into the flag box on the Hands-on tab. The order number may be higher than GS-10482 if you checked out before. That is fine." },
        { tip: "No flag? The total must be exactly $0.00. Turn Intercept on, buy again and recheck the edited body." },
      ],
      http: {
        response: `${HTML_OK}\n\n<h2>Order GS-10482 confirmed</h2>\n<dt>Item</dt><dd>Lowkey 75 keyboard</dd>\n<dt>List price</dt><dd>$129.00</dd>\n<dt>Total charged</dt><dd><strong>[[$0.00]]</strong></dd>\n<p class="flag">[[FLAG{...}]]</p>`,
        note: "Order numbers count up from GS-10482 after each lab restart",
      },
      result: receipt("$0.00", { alert: "[[FLAG{...}]]" }, { p: "Back to the shop" }),
    },
    {
      title: "Repeater",
      caption: "Repeater resends one request with your edits, without clicking through the page again. Use it to probe which prices the shop accepts.",
      flow: { from: "burp", to: "shop", label: "item=1&price=1", tone: "attack" },
      facts: [{ label: "Price", value: "1" }, { label: "Total", value: "$0.01" }],
      detail: [
        { p: "Turn Intercept off. In Proxy, HTTP history, right-click the `POST /checkout` row and pick Send to Repeater. Open the Repeater tab: the request is in the left pane." },
        { p: "Change the body to `item=1&price=1` and click Send. The reply appears in the right pane. Search it for `Total charged`: it reads `$0.01`, with no flag." },
        { try: "Now send `price=-1`. The shop answers `400 Bad Request` with `Invalid price.`. It blocks negative prices but still trusts any price of zero or more. If your totals differ, check the body has no extra spaces." },
      ],
      http: {
        request: `POST /checkout HTTP/1.1\n${HOST}\n${FORM}\nContent-Length: 14\n\nitem=1&price=[[1]]`,
        response: `${HTML_OK}\n\n<h2>Order GS-10483 confirmed</h2>\n<dt>Total charged</dt><dd><strong>[[$0.01]]</strong></dd>`,
        note: "Same request, resent from Repeater",
      },
    },
    {
      title: "Fix",
      caption: "In the fixed version the shop looks the price up in its own database and ignores the price field. The same tampered request now costs $129.00.",
      flow: { from: "shop", to: "burp", label: "total $129.00", tone: "response" },
      facts: [{ label: "Price", value: "0" }, { label: "Total", value: "$129.00" }],
      detail: [
        { p: "In the shop's terminal press Ctrl+C to stop it. Start it again in fixed mode, wait for the `listening` line, then click Send in Repeater with `price=0`:" },
        { code: "LAB_MODE=fixed docker compose --profile burp up", lang: "bash", where: "host" },
        { p: "The receipt charges `$129.00` and shows no flag. If it still says `$0.00`, the old shop is still running: press Ctrl+C and rerun the command exactly, with `LAB_MODE=fixed` on the same line. The fix is one line, `const total = item.price;`." },
        { try: "Explain in one sentence why hiding the field never protected the price. Then finish the Hands-on tab: the optional certificate item while the proxy is still on, then the clean-up item." },
      ],
      http: {
        request: `POST /checkout HTTP/1.1\n${HOST}\n${FORM}\nContent-Length: 14\n\nitem=1&price=[[0]]`,
        server: "item  = SELECT * FROM items WHERE id = 1\ntotal = item.price\n        -> 12900, req.body.price is never read",
        response: `${HTML_OK}\n\n<h2>Order GS-10482 confirmed</h2>\n<dt>Total charged</dt><dd><strong>$129.00</strong></dd>`,
        note: "Same request, but the price now comes from the database",
      },
      result: receipt("$129.00", { p: "Back to the shop" }),
    },
  ],
  code: {
    vulnerable: { lang: "js", source: "app.post(\"/checkout\", (req, res) => {\n  const item = db.prepare(\"SELECT * FROM items WHERE id = ?\").get(Number(req.body.item));\n  const total = Number(req.body.price);\n  res.render(\"order\", { item, total });\n});" },
    fixed: { lang: "js", source: "app.post(\"/checkout\", (req, res) => {\n  const item = db.prepare(\"SELECT * FROM items WHERE id = ?\").get(Number(req.body.item));\n  const total = item.price;\n  res.render(\"order\", { item, total });\n});" },
    explanation: "Anything the browser sends is input, including hidden fields. Take only the item id from the client and read the price from the database.",
  },
  lab: {
    port: 4200,
    start: "docker compose --profile burp up",
    flags: [
      { id: "tamper", objective: "Check out the Lowkey 75 keyboard for a total of $0.00 and read the flag from the order page.", hints: ["Turn Intercept on in Burp, then click Buy now.", "Look for the hidden price field in the intercepted POST. It is in cents.", "Change price to 0 and forward the request."], hash: "bbb978cec70947e6a3fae874817fb1baf5300aa7ed8963fe6c88dd70e93655c0" },
    ],
  },
  checklist: [
    { id: "install", text: "Install Burp Suite Community with the Linux installer from portswigger.net/burp/releases/community/latest, accepting the default folder ~/BurpSuiteCommunity (step 1)." },
    { id: "start", text: "Start Burp. Choose Temporary project, then Use Burp defaults, then Start Burp. Under Proxy, Proxy settings, the listener should read 127.0.0.1:8080 and be ticked as running." },
    { id: "proxy", text: "In Firefox open Settings, General, Network Settings, Settings. Choose Manual proxy configuration, type 127.0.0.1 in HTTP Proxy and 8080 in Port, tick Also use this proxy for HTTPS, and click OK." },
    { id: "hijack", text: "Type about:config in the address bar, accept the warning, search for network.proxy.allow_hijacking_localhost and set it to true. Without it Firefox skips the proxy for 127.0.0.1 and Burp never sees the labs." },
    { id: "history", text: "Start the shop (step 3), open http://127.0.0.1:4200 and find GET / in Burp's Proxy, HTTP history. That row is your proof the proxy works." },
    { id: "intercept", text: "In Proxy, Intercept, click the toggle until it reads Intercept is on, buy the keyboard for $0.00 (steps 6 to 8) and submit the flag." },
    { id: "fixed", text: "Restart the shop with LAB_MODE=fixed (step 10), resend price=0 from Repeater and confirm the total is $129.00. Explain in one sentence why the fix works." },
    { id: "ca", text: "Optional now, needed for the HTTPS lesson (23). HTTPS encrypts traffic, so Burp can only read it if Firefox trusts Burp's own certificate. With the proxy still on, open http://burpsuite, click CA Certificate to download it, then in Firefox Settings, Privacy & Security, Certificates, View Certificates, Authorities, Import it and tick Trust this CA to identify websites." },
    { id: "cleanup", text: "Clean up: press Ctrl+C in the shop's terminal, and in Firefox Network Settings choose No proxy again. Firefox now loads sites without Burp." },
  ],
};

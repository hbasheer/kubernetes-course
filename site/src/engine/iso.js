import { s } from "../dom.js";

export const UNIT = 130;
export const TILE = 46;
const SLAB_DEPTH = 12;
const SLAB_RADIUS = 10;
const C = Math.cos(Math.PI / 6);

export const project = (u, v, z = 0) => [(u - v) * C, (u + v) / 2 - z];

const fmt = (list) => list.map((p) => p.map((n) => n.toFixed(2)).join(",")).join(" ");
const points = (list) => fmt(list.map(([u, v, z]) => project(u, v, z)));
const poly = (cls, list) => s("polygon", { class: cls, points: points(list) });
const line = (cls, list) => s("polyline", { class: cls, points: points(list) });

const matrix = (a, b, c, d, [e, f]) => `matrix(${a} ${b} ${c} ${d} ${e.toFixed(2)} ${f.toFixed(2)})`;
const onTop = (u, v, z) => matrix(C, 0.5, -C, 0.5, project(u, v, z));
const onLeft = (u, v, z) => matrix(C, 0.5, 0, 1, project(u, v, z));
const onRight = (u, v, z) => matrix(C, -0.5, 0, 1, project(u, v, z));

function box(u, v, a, b, h, z0 = 0, cls = "") {
  const z1 = z0 + h;
  return s(
    "g",
    { class: `iso-box ${cls}`.trim() },
    poly("face-left", [[u - a, v + b, z0], [u + a, v + b, z0], [u + a, v + b, z1], [u - a, v + b, z1]]),
    poly("face-right", [[u + a, v - b, z0], [u + a, v + b, z0], [u + a, v + b, z1], [u + a, v - b, z1]]),
    poly("face-top", [[u - a, v - b, z1], [u + a, v - b, z1], [u + a, v + b, z1], [u - a, v + b, z1]]),
    line("edge-hi", [[u - a, v + b, z1], [u + a, v + b, z1], [u + a, v - b, z1]]),
  );
}

function roundedOutline(a, r, z) {
  const out = [];
  const corners = [[a - r, a - r, 0], [-(a - r), a - r, 90], [-(a - r), -(a - r), 180], [a - r, -(a - r), 270]];
  for (const [cu, cv, start] of corners) {
    for (let i = 0; i <= 6; i++) {
      const t = ((start + i * 15) * Math.PI) / 180;
      out.push(project(cu + Math.cos(t) * r, cv + Math.sin(t) * r, z));
    }
  }
  return out;
}

function hull(pts) {
  const sorted = [...pts].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

function clipSide(polygon, keepLeft) {
  const inside = (p) => (keepLeft ? p[0] <= 0 : p[0] >= 0);
  const out = [];
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length];
    if (inside(p)) out.push(p);
    if (inside(p) !== inside(q)) {
      const t = p[0] / (p[0] - q[0]);
      out.push([0, p[1] + (q[1] - p[1]) * t]);
    }
  });
  return out;
}

export function tile() {
  const a = TILE;
  const side = hull([...roundedOutline(a, SLAB_RADIUS, 0), ...roundedOutline(a, SLAB_RADIUS, -SLAB_DEPTH)]);
  return s(
    "g",
    { class: "tile" },
    s("polygon", { class: "contact-shadow", points: fmt(hull(roundedOutline(a + 1, SLAB_RADIUS, -SLAB_DEPTH - 3))) }),
    s("polygon", { class: "slab-left", points: fmt(clipSide(side, true)) }),
    s("polygon", { class: "slab-right", points: fmt(clipSide(side, false)) }),
    s(
      "g",
      { transform: onTop(0, 0, 0) },
      s("rect", { class: "slab-top", x: -a, y: -a, width: 2 * a, height: 2 * a, rx: SLAB_RADIUS }),
      s("rect", { class: "slab-inset", x: -a + 7, y: -a + 7, width: 2 * a - 14, height: 2 * a - 14, rx: SLAB_RADIUS - 4 }),
      s("rect", { class: "slab-rim", x: -a + 0.8, y: -a + 0.8, width: 2 * a - 1.6, height: 2 * a - 1.6, rx: SLAB_RADIUS - 0.5 }),
    ),
  );
}

export function tileAlert() {
  const a = TILE;
  return s("g", { transform: onTop(0, 0, 0) }, s("rect", { class: "tile-alert", x: -a, y: -a, width: 2 * a, height: 2 * a, rx: SLAB_RADIUS }));
}

export const objectShadow = () => s("ellipse", { class: "object-shadow", cx: 0, cy: 2, rx: 40, ry: 21 });

export const tileFrontY = project(TILE, TILE, -SLAB_DEPTH)[1];

function lidMatrix(u, v, z, tilt, lid) {
  const length = Math.hypot(tilt, lid);
  const dx = (-tilt * C) / length;
  const dy = (tilt / 2 + lid) / length;
  return { transform: matrix(C, 0.5, dx.toFixed(4), dy.toFixed(4), project(u, v, z)), length };
}

function laptop({ u, v, z, a, b, lid, content }) {
  const baseH = 3;
  const zb = z + baseH;
  const hinge = v - b + 1.5;
  const tilt = lid * 0.24;
  const zt = zb + lid;
  const back = 2.4;
  const keys = [];
  const cols = Math.floor((2 * a - 8) / 6.4);
  const rows = 3;
  const keyLeft = -((cols - 1) * 6.4) / 2;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      keys.push(s("rect", { class: "key", x: keyLeft + c * 6.4 - 2.5, y: -b + 5 + r * 5.6, width: 5, height: 4, rx: 0.9 }));
    }
  }
  const { transform, length } = lidMatrix(u - a, hinge - tilt, zt, tilt, lid);
  const width = 2 * a;
  const screen = s("rect", { class: "screen", x: 2.6, y: 2.6, width: width - 5.2, height: length - 5.2, rx: 1.6 });
  return {
    parts: [
      box(u, v, a, b, baseH, z, "laptop-base"),
      s(
        "g",
        { transform: onTop(u, v, zb) },
        keys,
        s("rect", { class: "trackpad", x: -9, y: b - 9, width: 18, height: 6.5, rx: 1.2 }),
      ),
      poly("face-right", [[u - a, hinge - back, zb], [u + a, hinge - back, zb], [u + a, hinge - back - tilt, zt], [u - a, hinge - back - tilt, zt]]),
      poly("face-right lid-edge", [[u + a, hinge, zb], [u + a, hinge - back, zb], [u + a, hinge - back - tilt, zt], [u + a, hinge - tilt, zt]]),
      poly("face-left lid", [[u - a, hinge, zb], [u + a, hinge, zb], [u + a, hinge - tilt, zt], [u - a, hinge - tilt, zt]]),
      s(
        "g",
        { transform },
        s("rect", { class: "screen-glow", x: 2.6, y: 2.6, width: width - 5.2, height: length - 5.2, rx: 1.6 }),
        screen,
        content(width, length),
      ),
    ],
    screen,
  };
}

function browserScreen(width, height) {
  return [
    s("rect", { class: "screen-bar", x: 2.6, y: 2.6, width: width - 5.2, height: 5, rx: 1.4 }),
    [0, 1, 2].map((i) => s("circle", { class: "screen-dot", cx: 6 + i * 3.6, cy: 5.1, r: 1 })),
    s("rect", { class: "screen-line", x: 7, y: 11, width: width * 0.42, height: 3, rx: 1.5 }),
    s("rect", { class: "screen-card", x: 7, y: 17, width: width * 0.38, height: height - 24, rx: 1.5 }),
    [0, 1, 2].map((i) => s("rect", { class: "screen-line dim", x: width * 0.5, y: 18 + i * 5, width: width * [0.36, 0.28, 0.32][i], height: 2.2, rx: 1.1 })),
  ];
}

function codeScreen(width) {
  const rows = [[0, 0.5], [1, 0.38], [1, 0.46], [2, 0.3], [1, 0.22], [0, 0.34]];
  return [
    rows.map(([indent, w], i) =>
      s("rect", { class: `screen-line${i % 3 === 2 ? " dim" : ""}`, x: 5 + indent * 4, y: 5 + i * 3.8, width: (width - 10) * w, height: 2.2, rx: 1.1 }),
    ),
    s("rect", { class: "screen-cursor", x: 5, y: 5 + rows.length * 3.8, width: 3.4, height: 2.6 }),
  ];
}

function browserLaptop() {
  const { parts, screen } = laptop({ u: 0, v: 6, z: 0, a: 30, b: 21, lid: 40, content: browserScreen });
  return { parts, react: [screen] };
}

function serverTower() {
  const leds = [0, 1, 2, 3, 4].map((i) => s("circle", { class: "led", cx: 9 + i * 5.6, cy: 8.5, r: 1.6 }));
  const bayLeds = [0, 1, 2, 3, 4].map((i) => s("rect", { class: "bay-led", x: 30, y: 18.5 + i * 10, width: 3, height: 2, rx: 0.6 }));
  return {
    parts: [
      box(0, 0, 21, 25, 76, 0),
      s(
        "g",
        { transform: onLeft(-21, 25, 76) },
        s("rect", { class: "panel-strip", x: 4, y: 4, width: 34, height: 9, rx: 2 }),
        leds,
        [0, 1, 2, 3, 4].map((i) =>
          s(
            "g",
            null,
            s("rect", { class: "bay", x: 4, y: 16 + i * 10, width: 34, height: 7.5, rx: 1.4 }),
            s("line", { class: "bay-grip", x1: 8, y1: 19.8 + i * 10, x2: 22, y2: 19.8 + i * 10 }),
          ),
        ),
        bayLeds,
        [0, 1, 2, 3, 4, 5].map((i) => s("line", { class: "vent", x1: 6 + i * 5, y1: 69, x2: 6 + i * 5, y2: 72 })),
      ),
      s(
        "g",
        { transform: onRight(21, 25, 76) },
        [0, 1, 2, 3, 4, 5, 6, 7].map((r) =>
          [0, 1, 2, 3].map((c) => s("rect", { class: "grille", x: 9 + c * 8.5, y: 10 + r * 6.5, width: 5.5, height: 2, rx: 1 })),
        ),
      ),
    ],
    react: [...leds, ...bayLeds],
  };
}

function cylinder(z0, r, h, top) {
  const rx = r * Math.SQRT2 * C;
  const ry = (r * Math.SQRT2) / 2;
  const yb = -z0;
  const yt = -(z0 + h);
  const split = rx * 0.28;
  const splitY = ry * Math.sqrt(1 - (split / rx) ** 2);
  const ring = s("path", { class: "ring", d: `M ${-rx},${yt} A ${rx} ${ry} 0 0 0 ${rx},${yt}` });
  const gloss = top ? s("ellipse", { class: "gloss", cx: -rx * 0.28, cy: yt - ry * 0.22, rx: rx * 0.42, ry: ry * 0.32 }) : null;
  return {
    el: s(
      "g",
      { class: "iso-cyl" },
      s("path", { class: "face-left cyl-body", d: `M ${-rx},${yt} V ${yb} A ${rx} ${ry} 0 0 0 ${rx},${yb} V ${yt} Z` }),
      s("path", { class: "cyl-dark", d: `M ${split},${yt + splitY} V ${yb + splitY} A ${rx} ${ry} 0 0 0 ${rx},${yb} V ${yt} A ${rx} ${ry} 0 0 1 ${split},${yt + splitY} Z` }),
      s("ellipse", { class: "face-top cyl-top", cx: 0, cy: yt, rx, ry }),
      top ? s("ellipse", { class: "cyl-cap", cx: 0, cy: yt, rx: rx * 0.62, ry: ry * 0.62 }) : null,
      gloss,
      ring,
    ),
    react: [ring, gloss].filter(Boolean),
  };
}

function database() {
  const stack = [0, 17, 34].map((z, i) => cylinder(z, 27, 14, i === 2));
  return { parts: stack.map((c) => c.el), react: stack.flatMap((c) => c.react) };
}

function gearPath(r, teeth) {
  const out = [];
  for (let i = 0; i < teeth * 2; i++) {
    const radius = i % 2 === 0 ? r : r * 0.76;
    const a0 = ((i + 0.12) / (teeth * 2)) * Math.PI * 2;
    const a1 = ((i + 0.88) / (teeth * 2)) * Math.PI * 2;
    out.push(`${(Math.cos(a0) * radius).toFixed(2)},${(Math.sin(a0) * radius).toFixed(2)}`);
    out.push(`${(Math.cos(a1) * radius).toFixed(2)},${(Math.sin(a1) * radius).toFixed(2)}`);
  }
  return `M ${out.join(" L ")} Z`;
}

function serviceBox() {
  const gear = s("g", { class: "gear" }, s("path", { class: "gear-body", d: gearPath(14, 8) }), s("circle", { class: "gear-hole", r: 4.6 }));
  const port = s("rect", { class: "port-light", x: 39, y: 10, width: 6, height: 3.4, rx: 1 });
  return {
    parts: [
      box(0, 0, 27, 27, 32, 0),
      s("g", { transform: onTop(0, 0, 32) }, s("rect", { class: "top-plate", x: -20, y: -20, width: 40, height: 40, rx: 5 }), gear),
      s(
        "g",
        { transform: onLeft(-27, 27, 32) },
        s("rect", { class: "port", x: 7, y: 8, width: 26, height: 14, rx: 2.4 }),
        [0, 1, 2, 3].map((i) => s("rect", { class: "port-pin", x: 11 + i * 5, y: 11.5, width: 2.6, height: 5, rx: 0.5 })),
        port,
        s("rect", { class: "panel-strip", x: 7, y: 25, width: 40, height: 2.4, rx: 1.2 }),
      ),
      s(
        "g",
        { transform: onRight(27, 27, 32) },
        [0, 1, 2].map((i) => s("rect", { class: "grille", x: 10 + i * 11, y: 10, width: 7, height: 12, rx: 2 })),
      ),
    ],
    react: [port],
    spin: [gear],
  };
}

function robot() {
  const eyes = [0, 1].map((i) => s("circle", { class: "eye", cx: 15 + i * 14, cy: 16, r: 3.4 }));
  const [ax, ay] = project(0, 0, 48);
  const tip = s("circle", { class: "antenna-tip", cx: ax, cy: ay - 17, r: 3.4 });
  return {
    parts: [
      box(0, 0, 8, 8, 9, 0),
      box(0, 0, 23, 23, 39, 9),
      s(
        "g",
        { transform: onLeft(-23, 23, 48) },
        s("rect", { class: "visor", x: 5, y: 7, width: 36, height: 18, rx: 6 }),
        s("rect", { class: "visor-shine", x: 8, y: 9, width: 14, height: 2, rx: 1 }),
        eyes,
        [0, 1, 2, 3].map((i) => s("rect", { class: "grille", x: 13 + i * 5.5, y: 30, width: 3, height: 4, rx: 0.8 })),
      ),
      s(
        "g",
        { transform: onRight(23, 23, 48) },
        s("circle", { class: "ear", cx: 23, cy: 19, r: 7 }),
        s("circle", { class: "ear-core", cx: 23, cy: 19, r: 3 }),
      ),
      s("line", { class: "antenna", x1: ax, y1: ay, x2: ax, y2: ay - 14 }),
      s("circle", { class: "antenna-glow", cx: ax, cy: ay - 17, r: 6 }),
      tip,
    ],
    react: [...eyes, tip],
  };
}

function hoodedAttacker() {
  const [fx, fy] = project(-6, -26, 0);
  const eyes = [-1, 1].map((d) => s("circle", { class: "eye", cx: fx + d * 4.6, cy: fy - 66, r: 1.6 }));
  const figure = s(
    "g",
    { class: "figure" },
    s("path", {
      class: "face-left",
      d: `M ${fx - 25},${fy - 26} C ${fx - 25},${fy - 44} ${fx - 16},${fy - 52} ${fx},${fy - 52} C ${fx + 16},${fy - 52} ${fx + 25},${fy - 44} ${fx + 25},${fy - 26} Z`,
    }),
    s("path", { class: "face-right", d: `M ${fx + 4},${fy - 52} C ${fx + 16},${fy - 52} ${fx + 25},${fy - 44} ${fx + 25},${fy - 26} L ${fx + 8},${fy - 26} Z` }),
    s("path", {
      class: "face-top hood",
      d: `M ${fx - 16},${fy - 48} C ${fx - 19},${fy - 70} ${fx - 9},${fy - 84} ${fx},${fy - 86} C ${fx + 9},${fy - 84} ${fx + 19},${fy - 70} ${fx + 16},${fy - 48} Z`,
    }),
    s("ellipse", { class: "hood-face", cx: fx, cy: fy - 63, rx: 9, ry: 11 }),
    s("ellipse", { class: "face-glow", cx: fx, cy: fy - 58, rx: 8, ry: 6 }),
    eyes,
  );
  const { parts, screen } = laptop({ u: 6, v: 6, z: 18, a: 21, b: 13, lid: 30, content: codeScreen });
  return {
    parts: [figure, box(0, 4, 31, 19, 18, 0, "desk"), ...parts],
    react: [screen, ...eyes],
  };
}

function shippingBox(u, v, a, b, h, z0) {
  const ribsLeft = Array.from({ length: Math.floor((2 * a) / 4.5) - 1 }, (_, i) => s("line", { class: "rib", x1: 4.5 + i * 4.5, y1: 3, x2: 4.5 + i * 4.5, y2: h - 3 }));
  const ribsRight = Array.from({ length: Math.floor((2 * b) / 4.5) - 1 }, (_, i) => s("line", { class: "rib", x1: 4.5 + i * 4.5, y1: 3, x2: 4.5 + i * 4.5, y2: h - 3 }));
  return [
    box(u, v, a, b, h, z0, "shipping"),
    s("g", { transform: onLeft(u - a, v + b, z0 + h) }, ribsLeft),
    s("g", { transform: onRight(u + a, v + b, z0 + h) }, ribsRight),
  ];
}

function containerBox() {
  const lamp = s("rect", { class: "port-light", x: 4, y: 4, width: 5, height: 2.6, rx: 1 });
  return {
    parts: [...shippingBox(0, 0, 17, 30, 30, 0), s("g", { transform: onLeft(-17, 30, 30) }, lamp)],
    react: [lamp],
  };
}

function podShell() {
  const lamps = [-11, 11].map((u) => s("g", { transform: onLeft(u - 8, 16, 33) }, s("rect", { class: "port-light", x: 3, y: 3, width: 4, height: 2.4, rx: 0.8 })));
  return {
    parts: [
      box(0, 0, 32, 32, 5, 0, "pod-base"),
      ...shippingBox(-11, 0, 8, 16, 28, 5),
      ...shippingBox(11, 0, 8, 16, 28, 5),
      lamps,
      box(0, 0, 31, 31, 40, 0, "pod-shell"),
    ],
    react: lamps,
  };
}

function imageStack() {
  const layers = [0, 11, 22].map((z, i) => box(0, 0, 25, 25, 8, z, `layer layer-${i}`));
  const label = s("g", { transform: onTop(0, 0, 30) }, s("rect", { class: "top-plate", x: -16, y: -16, width: 32, height: 32, rx: 4 }), [0, 1, 2].map((i) => s("rect", { class: "label-line", x: -11, y: -9 + i * 7, width: [22, 16, 19][i], height: 2.4, rx: 1.2 })));
  return { parts: [...layers, label], react: [] };
}

function controlUnit() {
  const leds = [0, 1, 2, 3].map((i) => s("circle", { class: "led", cx: 10 + i * 6.5, cy: 9, r: 1.6 }));
  const spokes = [0, 1, 2, 3, 4, 5].map((i) => {
    const t = (i * Math.PI) / 3;
    return s("line", { class: "dial-spoke", x1: 0, y1: 0, x2: (Math.cos(t) * 13).toFixed(2), y2: (Math.sin(t) * 13).toFixed(2) });
  });
  const dial = s("g", { class: "gear" }, s("circle", { class: "dial-ring", r: 15 }), spokes, s("circle", { class: "gear-hole", r: 4 }));
  return {
    parts: [
      box(0, 0, 27, 27, 42, 0),
      s("g", { transform: onTop(0, 0, 42) }, s("rect", { class: "top-plate", x: -21, y: -21, width: 42, height: 42, rx: 5 }), dial),
      s(
        "g",
        { transform: onLeft(-27, 27, 42) },
        s("rect", { class: "panel-strip", x: 5, y: 4, width: 44, height: 10, rx: 2 }),
        leds,
        [0, 1, 2].map((i) => s("rect", { class: "bay", x: 5, y: 18 + i * 7.5, width: 44, height: 5, rx: 1.2 })),
      ),
      s("g", { transform: onRight(27, 27, 42) }, [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => s("rect", { class: "grille", x: 9 + c * 10, y: 9 + r * 7, width: 6, height: 2.2, rx: 1 })))),
    ],
    react: leds,
    spin: [dial],
  };
}

function person() {
  const [fx, fy] = project(0, 0, 0);
  const body = s(
    "g",
    { class: "figure" },
    s("path", { class: "face-left", d: `M ${fx - 20},${fy} C ${fx - 21},${fy - 26} ${fx - 14},${fy - 40} ${fx},${fy - 40} C ${fx + 14},${fy - 40} ${fx + 21},${fy - 26} ${fx + 20},${fy} Z` }),
    s("path", { class: "face-right", d: `M ${fx + 3},${fy - 40} C ${fx + 14},${fy - 40} ${fx + 21},${fy - 26} ${fx + 20},${fy} L ${fx + 6},${fy} Z` }),
    s("circle", { class: "face-top head", cx: fx, cy: fy - 54, r: 12 }),
    s("ellipse", { class: "gloss", cx: fx - 4, cy: fy - 59, rx: 4, ry: 3 }),
  );
  const badge = s("circle", { class: "port-light", cx: fx - 9, cy: fy - 26, r: 2.4 });
  return { parts: [body, badge], react: [badge] };
}

export const OBJECT_TOP = { browser: -58, attacker: -106, server: -104, db: -62, service: -56, bot: -74, pod: -66, container: -54, image: -56, control: -68, person: -72 };

const OBJECTS = {
  browser: browserLaptop,
  attacker: hoodedAttacker,
  server: serverTower,
  db: database,
  service: serviceBox,
  bot: robot,
  pod: podShell,
  container: containerBox,
  image: imageStack,
  control: controlUnit,
  person,
};

export function isoObject(kind) {
  const make = OBJECTS[kind] ?? serviceBox;
  const { parts, react = [], spin = [] } = make();
  return { el: s("g", { class: "iso-object" }, parts), react, spin };
}

const ICONS = {
  browser: ["M2.5 3.5 H9.5 V8 H2.5 Z", "M1 9.5 H11"],
  attacker: ["M3 10 C3 4 4.5 1.8 6 1.8 C7.5 1.8 9 4 9 10", "M4.6 6 H7.4"],
  server: ["M3 1.5 H9 V10.5 H3 Z", "M4.5 4 H7.5", "M4.5 6.5 H7.5"],
  db: ["M2.5 3 C2.5 1.4 9.5 1.4 9.5 3 V9 C9.5 10.6 2.5 10.6 2.5 9 Z", "M2.5 3 C2.5 4.6 9.5 4.6 9.5 3", "M2.5 6 C2.5 7.6 9.5 7.6 9.5 6"],
  service: ["M2 3.5 H10 V9.5 H2 Z", "M4.5 5.5 V7.5", "M7.5 5.5 V7.5"],
  bot: ["M2.5 4 H9.5 V10 H2.5 Z", "M6 4 V1.8", "M4.4 7 H4.6", "M7.4 7 H7.6"],
  pod: ["M1.5 2.5 H10.5 V10 H1.5 Z", "M3.5 4.5 V8", "M8.5 4.5 V8"],
  container: ["M1.5 3 H10.5 V9.5 H1.5 Z", "M4 3 V9.5", "M6 3 V9.5", "M8 3 V9.5"],
  image: ["M2 3 H10", "M2 6 H10", "M2 9 H10"],
  control: ["M6 1.5 A4.5 4.5 0 1 1 5.99 1.5", "M6 6 L9 3.5"],
  person: ["M6 5 A2 2 0 1 1 5.99 5", "M2.5 10.5 C2.5 7.5 9.5 7.5 9.5 10.5"],
};

export function kindIcon(kind) {
  return s("g", { class: "kind-icon" }, (ICONS[kind] ?? ICONS.service).map((d) => s("path", { d, transform: "translate(-6 -6)" })));
}

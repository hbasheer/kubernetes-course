import { s } from "../dom.js";
import { t as uiText } from "../i18n.js";
import { UNIT, TILE, project, tile, tileAlert, tileFrontY, isoObject, objectShadow, kindIcon, OBJECT_TOP } from "./iso.js";
import { createScene, prefersReducedMotion } from "./scene.js";

const DATA_PER_UNIT = 160;
const TONES = ["request", "response", "failure", "warning"];
const KIND_NAMES = { browser: "browser", attacker: "attacker", server: "server", db: "database", service: "service", bot: "bot", pod: "pod", container: "container", image: "image", control: "control plane", person: "person" };
const MONO_ADVANCE = 0.6;
const NODE_FONT = 12;
const NODE_FONT_MIN = 8.5;
const NODE_PILL_MAX = 172;
const FLOW_FONT = 12;
const PILL_PAD = 10;
const PILL_H = 22;
const ICON_W = 15;
const NODE_PILL_Y = tileFrontY - 2;
const FIT_PAD = 28;
const MAX_SCALE = 1.3;
const GRID_REACH = 14;
const FLOW_OFFSET = 11;
const FLOW_CLEARANCE = TILE + 8;
const FLOW_LIFT = 2;

let instances = 0;

const floorOf = (node) => ({ u: (node.x / DATA_PER_UNIT) * UNIT, v: (node.y / DATA_PER_UNIT) * UNIT });

function pill(text, size, cls) {
  const textWidth = text.length * size * MONO_ADVANCE;
  const width = textWidth + PILL_PAD * 2;
  return {
    width,
    textWidth,
    el: s(
      "g",
      { class: cls },
      s("rect", { class: "pill-bg", x: -width / 2, y: -PILL_H / 2, width, height: PILL_H, rx: PILL_H / 2 }),
      s("text", { class: "pill-text", x: 0, y: size * 0.36, "text-anchor": "middle", style: `font-size:${size}px` }, text),
    ),
  };
}

function nodeLabelSize(label) {
  const room = NODE_PILL_MAX - PILL_PAD * 2 - ICON_W;
  const natural = label.length * NODE_FONT * MONO_ADVANCE;
  return natural <= room ? NODE_FONT : Math.max(NODE_FONT_MIN, (NODE_FONT * room) / natural);
}

function nodePill(label, kind) {
  const size = nodeLabelSize(label);
  const textWidth = label.length * size * MONO_ADVANCE;
  const width = textWidth + PILL_PAD * 2 + ICON_W;
  const left = -width / 2 + PILL_PAD;
  const icon = kindIcon(kind);
  icon.setAttribute("transform", `translate(${(left + 5).toFixed(2)} 0)`);
  return {
    width,
    el: s(
      "g",
      { class: "node-pill", transform: `translate(0 ${NODE_PILL_Y})` },
      s("rect", { class: "pill-bg", x: -width / 2, y: -PILL_H / 2, width, height: PILL_H, rx: PILL_H / 2 }),
      icon,
      s("text", { class: "pill-text", x: left + ICON_W, y: size * 0.36, style: `font-size:${size}px` }, label),
    ),
  };
}

function buildNode(node) {
  const { u, v } = floorOf(node);
  const [x, y] = project(u, v);
  const object = isoObject(node.kind);
  const kindName = KIND_NAMES[node.kind] ?? node.kind;
  const label = nodePill(node.label, node.kind);
  const ping = s("ellipse", { class: "node-ping", cx: 0, cy: 0, rx: TILE * 1.3, ry: TILE * 0.75 });
  const halo = s("ellipse", { class: "node-halo", cx: 0, cy: 0, rx: TILE * 1.15, ry: TILE * 0.64 });
  const alert = tileAlert();
  const body = s(
    "g",
    { class: "node-body" },
    tile(),
    alert,
    halo,
    ping,
    objectShadow(),
    s("g", { class: "node-object-lift" }, object.el),
    label.el,
    s("text", { class: "node-kind", x: 0, y: NODE_PILL_Y + PILL_H / 2 + 12, "text-anchor": "middle" }, kindName),
  );
  const el = s("g", { class: `node kind-${node.kind}`, transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})`, "data-node": node.id }, body);
  return {
    el,
    body,
    object: object.el,
    react: object.react,
    spin: object.spin,
    halo,
    ping,
    alert,
    x,
    y,
    top: OBJECT_TOP[node.kind] ?? OBJECT_TOP.service,
    pillWidth: label.width,
    halfWidth: Math.max(TILE * 2 * 0.866 + 10, label.width / 2 + 6),
  };
}

function offsetPoint(p, dir, amount) {
  return { u: p.u - dir.v * amount, v: p.v + dir.u * amount };
}

function floorRoute(a, b) {
  const du = b.u - a.u;
  const dv = b.v - a.v;
  const corner = du !== 0 && dv !== 0 ? [{ u: b.u, v: a.v }] : [];
  const raw = [a, ...corner, b];
  const segments = [];
  for (let i = 0; i < raw.length - 1; i++) {
    const p = raw[i];
    const q = raw[i + 1];
    const len = Math.hypot(q.u - p.u, q.v - p.v);
    const dir = { u: (q.u - p.u) / len, v: (q.v - p.v) / len };
    const start = i === 0 ? { u: p.u + dir.u * FLOW_CLEARANCE, v: p.v + dir.v * FLOW_CLEARANCE } : p;
    const end = i === raw.length - 2 ? { u: q.u - dir.u * FLOW_CLEARANCE, v: q.v - dir.v * FLOW_CLEARANCE } : q;
    segments.push({ start: offsetPoint(start, dir, FLOW_OFFSET), end: offsetPoint(end, dir, FLOW_OFFSET), dir });
  }
  const pts = [segments[0].start];
  for (let i = 0; i < segments.length - 1; i++) {
    const s1 = segments[i];
    const s2 = segments[i + 1];
    pts.push(s1.dir.u !== 0 ? { u: s2.start.u, v: s1.end.v } : { u: s1.end.u, v: s2.start.v });
  }
  pts.push(segments[segments.length - 1].end);
  return pts.map((p) => project(p.u, p.v, FLOW_LIFT));
}

function loopRoute(node) {
  const [x, y] = [node.x, node.y];
  const start = [x - 34, y - 84];
  const end = [x + 34, y - 84];
  const c1 = [x - 70, y - 170];
  const c2 = [x + 70, y - 170];
  const out = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const m = 1 - t;
    out.push([
      m * m * m * start[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t * t * t * end[0],
      m * m * m * start[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t * t * t * end[1],
    ]);
  }
  return out;
}

function measure(pts) {
  const cumulative = [0];
  for (let i = 1; i < pts.length; i++) {
    cumulative.push(cumulative[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  return cumulative;
}

function pointAt(pts, cumulative, distance) {
  for (let i = 1; i < pts.length; i++) {
    if (cumulative[i] >= distance) {
      const span = cumulative[i] - cumulative[i - 1] || 1;
      const t = (distance - cumulative[i - 1]) / span;
      return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t];
    }
  }
  return pts[pts.length - 1];
}

const SLAB_HALF_W = TILE * 2 * 0.866 + 2;
const SLAB_HALF_H = TILE + 6;
const OBJECT_HALF_W = 50;
const HIGHLIGHT_LIFT = 12;

function obstaclesOf(view) {
  const { x, y } = view;
  return {
    rects: [
      [x - OBJECT_HALF_W, y + view.top - HIGHLIGHT_LIFT, x + OBJECT_HALF_W, y],
      [x - view.pillWidth / 2, y + NODE_PILL_Y - PILL_H / 2, x + view.pillWidth / 2, y + NODE_PILL_Y + PILL_H / 2 + 16],
    ],
    slab: [x, y + 5],
  };
}

function hits(box, obstacle) {
  const [l, t, r, b] = box;
  for (const [ol, ot, or, ob] of obstacle.rects) if (l < or && r > ol && t < ob && b > ot) return true;
  const [cx, cy] = obstacle.slab;
  for (let px = l; px <= r; px += 8) {
    for (const py of [t, (t + b) / 2, b]) {
      if (Math.abs(px - cx) / SLAB_HALF_W + Math.abs(py - cy) / SLAB_HALF_H <= 1) return true;
    }
  }
  return false;
}

// The pill sits on the line when it fits there. Otherwise it slides along the line and steps out to
// either side, taking the cheapest spot that touches no visible node, and a leader ties it back.
function labelPosition(pts, cumulative, length, width, obstacles) {
  const box = (x, y) => [x - width / 2 - 4, y - PILL_H / 2 - 4, x + width / 2 + 4, y + PILL_H / 2 + 4];
  const candidates = [];
  for (const t of [0.5, 0.4, 0.6, 0.3, 0.7]) {
    const d = length * t;
    const [mx, my] = pointAt(pts, cumulative, d);
    const [ax, ay] = pointAt(pts, cumulative, Math.max(0, d - 1));
    const [bx, by] = pointAt(pts, cumulative, Math.min(length, d + 1));
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const nx = -(by - ay) / len;
    const ny = (bx - ax) / len;
    for (const offset of [0, 16, -16, 30, -30, 46, -46, 64, -64, 86, -86, 112, -112, 140, -140]) {
      candidates.push({ x: mx + nx * offset, y: my + ny * offset, at: [mx, my], cost: Math.abs(offset) + Math.abs(t - 0.5) * 120 });
    }
  }
  candidates.sort((p, q) => p.cost - q.cost);
  const free = candidates.find((c) => !obstacles.some((o) => hits(box(c.x, c.y), o)));
  return free ?? candidates[0];
}

function arrowHead(pts) {
  const [x2, y2] = pts[pts.length - 1];
  const [x1, y1] = pts[pts.length - 2];
  const len = Math.hypot(x2 - x1, y2 - y1) || 1;
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const back = [x2 - ux * 11, y2 - uy * 11];
  const left = [back[0] - uy * 6, back[1] + ux * 6];
  const right = [back[0] + uy * 6, back[1] - ux * 6];
  return [[x2 + ux * 2, y2 + uy * 2], left, right].map((p) => p.map((n) => n.toFixed(2)).join(",")).join(" ");
}

function buildPacket(tone) {
  const shape =
    tone === "failure"
      ? s("rect", { x: -5.5, y: -5.5, width: 11, height: 11, rx: 1.5, transform: "rotate(45)" })
      : tone === "warning"
        ? s("path", { d: "M 0,-7 L 6,0 L 0,7 L -6,0 Z" })
        : s("circle", { r: 5.5 });
  return s("g", { class: "flow-packet" }, shape);
}

function buildFlow(flow, a, b, uid, obstacles) {
  const tone = TONES.includes(flow.tone) ? flow.tone : "request";
  const pts = a === b ? loopRoute(a) : floorRoute(floorOf(a.node), floorOf(b.node));
  const cumulative = measure(pts);
  const length = cumulative[cumulative.length - 1];
  const d = `M ${pts.map((p) => p.map((n) => n.toFixed(2)).join(",")).join(" L ")}`;
  const maskId = `${uid}-draw`;
  const clipId = `${uid}-type`;
  const reveal = s("path", { class: "flow-reveal", d, "stroke-dasharray": `${length} ${length}`, "stroke-dashoffset": 0 });
  const mask = s("mask", { id: maskId, maskUnits: "userSpaceOnUse", x: -10000, y: -10000, width: 20000, height: 20000 }, reveal);

  const arrow = s("polygon", { class: "flow-arrow", points: arrowHead(pts) });
  const packet = buildPacket(tone);
  const group = s(
    "g",
    { class: `flow tone-${tone}` },
    s("defs", null, mask),
    s("g", { mask: `url(#${maskId})` }, s("path", { class: "flow-glow", d }), s("path", { class: "flow-line", d })),
    arrow,
    packet,
  );

  let label = null;
  if (flow.label) {
    const lp = pill(flow.label, FLOW_FONT, "flow-pill");
    const { x, y, at } = labelPosition(pts, cumulative, length, lp.width, obstacles);
    if (Math.hypot(at[0] - x, at[1] - y) > PILL_H / 2) {
      lp.el.prepend(s("line", { class: "flow-leader", x1: at[0] - x, y1: at[1] - y, x2: 0, y2: 0 }));
    }
    const textLeft = -lp.textWidth / 2;
    const cover = s("rect", { x: textLeft - 1, y: -PILL_H, width: lp.textWidth + 2, height: PILL_H * 2 });
    const clip = s("clipPath", { id: clipId }, cover);
    lp.el.querySelector("text").setAttribute("clip-path", `url(#${clipId})`);
    lp.el.prepend(s("defs", null, clip));
    const anchor = s("g", { class: `flow-pill-anchor tone-${tone}`, transform: `translate(${x.toFixed(2)} ${y.toFixed(2)})` }, lp.el);
    group.append(anchor);
    label = { el: lp.el, cover, chars: flow.label.length, textWidth: lp.textWidth, x, y, width: lp.width };
  }

  return { group, tone, pts, cumulative, length, reveal, arrow, packet, label };
}

function buildGrid(nodes) {
  const us = nodes.map((n) => floorOf(n).u);
  const vs = nodes.map((n) => floorOf(n).v);
  const reach = GRID_REACH * UNIT;
  const u0 = Math.floor((Math.min(...us) - reach) / UNIT) * UNIT + UNIT / 2;
  const u1 = Math.max(...us) + reach;
  const v0 = Math.floor((Math.min(...vs) - reach) / UNIT) * UNIT + UNIT / 2;
  const v1 = Math.max(...vs) + reach;
  const lines = [];
  for (let u = u0; u <= u1; u += UNIT) {
    const [x1, y1] = project(u, v0);
    const [x2, y2] = project(u, v1);
    lines.push(`M ${x1.toFixed(1)},${y1.toFixed(1)} L ${x2.toFixed(1)},${y2.toFixed(1)}`);
  }
  for (let v = v0; v <= v1; v += UNIT) {
    const [x1, y1] = project(u0, v);
    const [x2, y2] = project(u1, v);
    lines.push(`M ${x1.toFixed(1)},${y1.toFixed(1)} L ${x2.toFixed(1)},${y2.toFixed(1)}`);
  }
  return s("path", { class: "floor-grid", d: lines.join(" ") });
}

function describe(frame, byId) {
  const visible = frame.nodes.filter((n) => n.visible).map((n) => n.label);
  const parts = [uiText("diagramShows", visible.join(", ") || uiText("diagramEmpty"))];
  if (frame.flow) {
    const from = byId.get(frame.flow.from)?.label ?? frame.flow.from;
    const to = byId.get(frame.flow.to)?.label ?? frame.flow.to;
    parts.push(uiText("diagramFlow", frame.flow.tone, from, to, frame.flow.label));
  }
  return parts.join(" ");
}

export function createDiagram(container, diagram, { onPlayState, onArrival } = {}) {
  const uid = `dg${++instances}`;
  const byId = new Map(diagram.nodes.map((n) => [n.id, n]));
  const views = new Map(diagram.nodes.map((n) => [n.id, { ...buildNode(n), node: n }]));
  const flowLayer = s("g", { class: "flow-layer" });
  const nodeLayer = s("g", { class: "node-layer" });
  const labelLayer = s("g", { class: "label-layer" });
  nodeLayer.append(...[...views.values()].sort((p, q) => p.y - q.y).map((view) => view.el));
  const content = s("g", { class: "diagram-content" }, buildGrid(diagram.nodes), flowLayer, nodeLayer, labelLayer);
  const svg = s("svg", { class: "diagram", role: "img", xmlns: "http://www.w3.org/2000/svg" }, content);
  container.replaceChildren(svg);

  let visible = new Set();
  let current = null;
  let scene = null;
  let flowCount = 0;
  let fitted = false;

  function fit(animate = false) {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height || !current) return;
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    const boxes = current.frame.nodes
      .filter((n) => n.visible)
      .map((n) => {
        const view = views.get(n.id);
        return [view.x - view.halfWidth, view.y - 128, view.x + view.halfWidth, view.y + NODE_PILL_Y + PILL_H / 2 + 22];
      });
    const label = current.flow?.label;
    if (label) boxes.push([label.x - label.width / 2, label.y - PILL_H, label.x + label.width / 2, label.y + PILL_H]);
    if (current.flow) for (const [x, y] of current.flow.pts) boxes.push([x, y, x, y]);
    if (boxes.length === 0) return;
    const minX = Math.min(...boxes.map((b) => b[0])) - FIT_PAD;
    const minY = Math.min(...boxes.map((b) => b[1])) - FIT_PAD;
    const maxX = Math.max(...boxes.map((b) => b[2])) + FIT_PAD;
    const maxY = Math.max(...boxes.map((b) => b[3])) + FIT_PAD;
    const scale = Math.min(width / (maxX - minX), height / (maxY - minY), MAX_SCALE);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const transform = `translate(${width / 2}px, ${height / 2}px) scale(${scale.toFixed(4)}) translate(${(-cx).toFixed(2)}px, ${(-cy).toFixed(2)}px)`;
    if (!fitted || !animate) {
      content.style.transition = "none";
      content.style.transform = transform;
      content.getBoundingClientRect();
      content.style.transition = "";
      fitted = true;
      return;
    }
    content.style.transform = transform;
  }

  const observer = typeof ResizeObserver === "function" ? new ResizeObserver(() => fit()) : null;
  observer?.observe(container);

  function startScene() {
    scene?.cancel();
    onArrival?.(false);
    scene = createScene({
      entering: current.entering.map((id) => views.get(id)),
      leaving: current.leaving.map((id) => views.get(id)),
      highlighted: current.frame.nodes.filter((n) => n.visible && n.highlighted).map((n) => views.get(n.id)),
      flow: current.flow,
      target: current.flow ? views.get(current.frame.flow.to) : null,
      onPlayState: (paused) => {
        container.classList.toggle("is-paused", paused);
        onPlayState?.(paused);
      },
      onArrive: () => onArrival?.(true),
    });
  }

  return {
    render(frame) {
      const next = new Set(frame.nodes.filter((n) => n.visible).map((n) => n.id));
      const entering = [...next].filter((id) => !visible.has(id));
      const leaving = [...visible].filter((id) => !next.has(id));
      visible = next;

      for (const node of frame.nodes) {
        const view = views.get(node.id);
        if (!view) continue;
        view.el.classList.toggle("is-hidden", !node.visible);
        view.el.setAttribute("aria-hidden", String(!node.visible));
        view.el.classList.toggle("is-highlighted", node.visible && node.highlighted);
      }

      scene?.cancel();
      flowLayer.replaceChildren();
      labelLayer.replaceChildren();
      let flow = null;
      const a = frame.flow && views.get(frame.flow.from);
      const b = frame.flow && views.get(frame.flow.to);
      if (a && b) {
        const obstacles = frame.nodes.filter((n) => n.visible).map((n) => obstaclesOf(views.get(n.id)));
        flow = buildFlow(frame.flow, a, b, `${uid}-f${++flowCount}`, obstacles);
        flowLayer.append(flow.group);
        const anchor = flow.group.querySelector(".flow-pill-anchor");
        if (anchor) labelLayer.append(anchor);
      }

      current = { frame, entering, leaving, flow };
      svg.setAttribute("aria-label", describe(frame, byId));
      fit(true);
      startScene();
    },
    replay() {
      if (current) startScene();
    },
    togglePause() {
      scene?.togglePause();
    },
    seek(ms) {
      scene?.seek(ms);
    },
    get animated() {
      return !prefersReducedMotion();
    },
    destroy() {
      scene?.cancel();
      observer?.disconnect();
      container.replaceChildren();
    },
  };
}

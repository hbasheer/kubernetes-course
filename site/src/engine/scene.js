const ENTER_DELAY = 80;
const ENTER_STAGGER = 90;
const ENTER_DURATION = 520;
const LEAVE_DURATION = 320;
const FLOW_START_ALONE = 220;
const DRAW_DURATION = 600;
const PILL_AT = 260;
const TYPE_AT = 380;
const TYPE_PER_CHAR = 30;
const TYPE_MIN = 220;
const TYPE_MAX = 900;
const TRAVEL_PER_PX = 2.4;
const TRAVEL_MIN = 650;
const TRAVEL_MAX = 1300;
const PACKET_REST = 1500;
const REACT_DURATION = 640;
const HALO_PERIOD = 1600;
const EASE = "cubic-bezier(.65, 0, .35, 1)";

export const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const canAnimate = () => typeof Element.prototype.animate === "function" && !prefersReducedMotion();

const toneColor = (tone) => getComputedStyle(document.documentElement).getPropertyValue(`--tone-${tone}`).trim();

function packetFrames(flow, travel, period) {
  const end = travel / period;
  const frames = [{ offset: 0, opacity: 0, transform: `translate(${flow.pts[0][0]}px, ${flow.pts[0][1]}px)` }];
  flow.pts.forEach(([x, y], i) => {
    const t = flow.cumulative[i] / flow.length;
    frames.push({ offset: Math.max(0.0001, t * end), opacity: 1, transform: `translate(${x}px, ${y}px)` });
  });
  const [lx, ly] = flow.pts[flow.pts.length - 1];
  frames.push({ offset: Math.min(1, end + 0.04), opacity: 0, transform: `translate(${lx}px, ${ly}px)` });
  frames.push({ offset: 1, opacity: 0, transform: `translate(${lx}px, ${ly}px)` });
  return frames;
}

export function createScene({ entering, leaving, highlighted, flow, target, onPlayState, onArrive }) {
  const animations = [];
  let paused = false;
  let cancelled = false;
  let arrival = null;
  const setPaused = (value) => {
    paused = value;
    onPlayState?.(paused);
  };
  const touched = [];
  let held = [];

  const run = (el, keyframes, options) => {
    animations.push(el.animate(keyframes, { fill: "both", ...options }));
  };

  if (canAnimate()) {
    leaving.forEach((view) => {
      run(view.el, [{ opacity: 1 }, { opacity: 0 }], { duration: LEAVE_DURATION, easing: "ease-in" });
      run(view.body, [{ transform: "translateY(0px)" }, { transform: "translateY(14px)" }], { duration: LEAVE_DURATION, easing: "ease-in" });
    });

    entering.forEach((view, i) => {
      const delay = ENTER_DELAY + i * ENTER_STAGGER;
      run(view.el, [{ opacity: 0 }, { opacity: 1 }], { duration: ENTER_DURATION * 0.5, delay });
      run(
        view.body,
        [
          { transform: "translateY(-46px)", offset: 0 },
          { transform: "translateY(3px)", offset: 0.72 },
          { transform: "translateY(0px)", offset: 1 },
        ],
        { duration: ENTER_DURATION, delay, easing: "cubic-bezier(.45, 0, .7, 1)" },
      );
    });

    highlighted.forEach((view) => {
      run(view.halo, [{ opacity: 0.3 }, { opacity: 0.95 }, { opacity: 0.3 }], {
        duration: HALO_PERIOD,
        delay: 200,
        iterations: Infinity,
        easing: "ease-in-out",
        fill: "none",
      });
    });

    if (flow) {
      const start = entering.length ? ENTER_DELAY + (entering.length - 1) * ENTER_STAGGER + ENTER_DURATION * 0.8 : FLOW_START_ALONE;
      run(flow.reveal, [{ strokeDashoffset: flow.length }, { strokeDashoffset: 0 }], { duration: DRAW_DURATION, delay: start, easing: EASE });
      run(flow.arrow, [{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: start + DRAW_DURATION - 80 });

      if (flow.label) {
        run(
          flow.label.el,
          [
            { opacity: 0, transform: "scale(.4)" },
            { opacity: 1, transform: "scale(1.08)", offset: 0.7 },
            { opacity: 1, transform: "scale(1)" },
          ],
          { duration: 260, delay: start + PILL_AT, easing: "ease-out" },
        );
        const typing = Math.min(TYPE_MAX, Math.max(TYPE_MIN, flow.label.chars * TYPE_PER_CHAR));
        run(
          flow.label.cover,
          [{ transform: `translateX(${-(flow.label.textWidth + 2)}px)` }, { transform: "translateX(0px)" }],
          { duration: typing, delay: start + TYPE_AT, easing: `steps(${flow.label.chars}, end)` },
        );
      }

      const travel = Math.min(TRAVEL_MAX, Math.max(TRAVEL_MIN, flow.length * TRAVEL_PER_PX));
      const period = travel + PACKET_REST;
      const departs = start + DRAW_DURATION;
      run(flow.packet, packetFrames(flow, travel, period), { duration: period, delay: departs, iterations: Infinity });
      arrival = flow.group.animate([], { duration: departs + travel });
      animations.push(arrival);

      if (target) {
        const arrives = departs + travel;
        const color = toneColor(flow.tone);
        const alarming = flow.tone === "failure" || flow.tone === "warning";
        target.ping.style.setProperty("--ping", color);
        touched.push(target.ping);
        run(target.ping, [{ opacity: 0.9, transform: "scale(.45)" }, { opacity: 0, transform: "scale(1.35)" }], {
          duration: REACT_DURATION + 120,
          delay: arrives,
          easing: "ease-out",
          fill: "none",
        });
        target.react.forEach((el) => {
          run(
            el,
            [0, 1, 2, 3, 4].map((i) => ({ fill: color, stroke: color, opacity: i % 2 === 0 ? 1 : 0.25 })),
            { duration: REACT_DURATION, delay: arrives, fill: "none" },
          );
        });
        target.spin.forEach((el) => {
          run(el, [{ transform: "rotate(0deg)" }, { transform: "rotate(135deg)" }], { duration: REACT_DURATION, delay: arrives, easing: "ease-out", fill: "none" });
        });
        if (alarming) {
          run(target.alert, [{ opacity: 0 }, { opacity: 0.75, offset: 0.25 }, { opacity: 0 }], { duration: REACT_DURATION + 160, delay: arrives, fill: "none" });
          run(
            target.object,
            ["0", "-5px", "5px", "-4px", "3px", "-1px", "0"].map((x) => ({ transform: `translateX(${x})` })),
            { duration: 460, delay: arrives, fill: "none" },
          );
        }
      }
    }
  }

  if (arrival) {
    arrival.finished.then(
      () => {
        if (!cancelled) onArrive?.();
      },
      () => {},
    );
  } else {
    onArrive?.();
  }

  return {
    get paused() {
      return paused;
    },
    togglePause() {
      if (paused) {
        for (const a of held) a.play();
        held = [];
      } else {
        held = animations.filter((a) => a.playState === "running");
        for (const a of held) a.pause();
        if (held.length === 0) return;
      }
      setPaused(!paused);
    },
    seek(ms) {
      held = [];
      for (const a of animations) {
        a.currentTime = ms;
        const end = a.effect.getComputedTiming().endTime;
        if (Number.isFinite(end) && ms >= end) a.finish();
        else {
          a.pause();
          held.push(a);
        }
      }
      setPaused(true);
    },
    cancel() {
      cancelled = true;
      for (const a of animations) a.cancel();
      animations.length = 0;
      held = [];
      for (const el of touched) el.style.removeProperty("--ping");
      setPaused(false);
    },
  };
}

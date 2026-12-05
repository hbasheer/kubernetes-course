const KEY = "sidebar-width";
export const MIN_WIDTH = 200;
export const MAX_WIDTH = 520;
export const DEFAULT_WIDTH = 264;
const KEY_STEP = 20;

export function clampWidth(w) {
  if (!Number.isFinite(w)) return DEFAULT_WIDTH;
  return Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, w)));
}

export const widthFromPointer = ({ clientX, left, right, rtl }) => clampWidth(rtl ? right - clientX : clientX - left);

function load(storage) {
  try {
    return clampWidth(Number(storage.getItem(KEY)) || DEFAULT_WIDTH);
  } catch {
    return DEFAULT_WIDTH;
  }
}

function save(storage, w) {
  try {
    storage.setItem(KEY, String(w));
  } catch {
    // Storage can be blocked (private windows); the width still applies until the next load.
  }
}

export function mountResize(shell, { storage }) {
  const handle = document.createElement("div");
  handle.className = "sidebar-resize";
  handle.tabIndex = 0;
  handle.setAttribute("role", "separator");
  handle.setAttribute("aria-orientation", "vertical");
  handle.setAttribute("aria-valuemin", MIN_WIDTH);
  handle.setAttribute("aria-valuemax", MAX_WIDTH);
  shell.appendChild(handle);

  const rtl = () => getComputedStyle(shell).direction === "rtl";
  const current = () => Number(handle.getAttribute("aria-valuenow"));
  const apply = (w, persist = true) => {
    shell.style.setProperty("--side-w", `${w}px`);
    handle.setAttribute("aria-valuenow", w);
    if (persist) save(storage, w);
  };
  apply(load(storage), false);

  handle.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    handle.setPointerCapture?.(e.pointerId);
    shell.classList.add("resizing");
    const isRtl = rtl();
    const move = (ev) => {
      const { left, right } = shell.getBoundingClientRect();
      apply(widthFromPointer({ clientX: ev.clientX, left, right, rtl: isRtl }), false);
    };
    const up = () => {
      shell.classList.remove("resizing");
      handle.removeEventListener("pointermove", move);
      save(storage, current());
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up, { once: true });
    handle.addEventListener("pointercancel", up, { once: true });
  });

  handle.addEventListener("dblclick", () => apply(DEFAULT_WIDTH));
  handle.addEventListener("keydown", (e) => {
    const outward = rtl() ? "ArrowLeft" : "ArrowRight";
    const inward = rtl() ? "ArrowRight" : "ArrowLeft";
    const step = { [outward]: KEY_STEP, [inward]: -KEY_STEP }[e.key];
    if (!step) return;
    e.preventDefault();
    apply(clampWidth(current() + step));
  });

  return handle;
}

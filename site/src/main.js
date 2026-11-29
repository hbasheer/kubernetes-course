import "@fontsource-variable/bricolage-grotesque/opsz.css";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/400-italic.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/600.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-400.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-600.css";
import "@fontsource/ibm-plex-sans-arabic/arabic-700.css";
import { parseRoute } from "./router.js";
import { loadProgress } from "./progress.js";
import { lessons } from "./lessons/index.js";
import { localizeLesson } from "./lesson-overlay.js";
import { currentLang } from "./i18n.js";
import { renderHome, renderNotFound } from "./pages/home.js";
import { renderLesson } from "./pages/lesson.js";
import { createShell } from "./shell.js";

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

// Firefox with cookies blocked throws on the localStorage getter itself.
function pickStorage() {
  try {
    const probe = "k8sc-probe";
    window.localStorage.setItem(probe, probe);
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return memoryStorage();
  }
}

let arabicLessons = null;
const lessonsInCurrentLang = () => {
  if (currentLang() !== "ar") return lessons;
  arabicLessons ??= import("./lessons/ar/index.js").then(({ overlays }) =>
    lessons.map((lesson) => localizeLesson(lesson, overlays[lesson.id])),
  );
  return arabicLessons;
};

const storage = pickStorage();
let view = null;
let routeTicket = 0;
const shell = createShell(document.getElementById("app"), {
  storage,
  onLangChange: () => route(view?.snapshot(), { stage: shell.stage.scrollTop, page: window.scrollY }),
});

async function route(resume = null, scroll = { stage: 0, page: 0 }) {
  const ticket = ++routeTicket;
  const list = await lessonsInCurrentLang();
  if (ticket !== routeTicket) return;
  view?.destroy();
  view = null;
  shell.closeDrawer();
  const progress = loadProgress(storage);
  const target = parseRoute(window.location.hash);
  const lesson = target.name === "lesson" ? list.find((l) => l.id === target.id) : null;
  shell.renderNav({ lessons: list, progress, currentId: lesson?.id ?? null });

  if (target.name === "home") renderHome(shell, { lessons: list, progress });
  else if (lesson) view = renderLesson(shell, { lesson, progress, storage, resume, onProgress: shell.refreshProgress });
  else renderNotFound(shell);
  shell.stage.scrollTo?.(0, scroll.stage);
  window.scrollTo(0, scroll.page);
}

window.addEventListener("hashchange", () => route());
route();

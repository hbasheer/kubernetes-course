import { h, s } from "./dom.js";
import { isLessonComplete, progressUnit } from "./progress.js";
import { currentLang, initLang, prose, proseAttrs, setLang, t } from "./i18n.js";
import { mountResize } from "./resize.js";

const THEME_KEY = "k8sc-theme";
const THEMES = ["dark", "light"];

function initialTheme(storage) {
  const forced = new URLSearchParams(window.location.search).get("theme");
  if (THEMES.includes(forced)) return forced;
  const saved = storage.getItem(THEME_KEY);
  if (THEMES.includes(saved)) return saved;
  const prefersLight = typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: light)").matches;
  return prefersLight ? "light" : "dark";
}

function logoMark() {
  return s(
    "svg",
    { class: "logo-mark", viewBox: "0 0 32 32", "aria-hidden": "true" },
    s("path", { class: "logo-top", d: "M16 3 L28 10 L16 17 L4 10 Z" }),
    s("path", { class: "logo-side", d: "M4 10 L16 17 L16 29 L4 22 Z" }),
    s("path", { class: "logo-side logo-side-dark", d: "M28 10 L28 16 L23 19 L25 22 L16 29 L16 17 Z" }),
    s("path", { class: "logo-crack", d: "M28 16 L23 19 L25 22" }),
  );
}

function themeIcon(theme) {
  if (theme === "dark") {
    return s("svg", { viewBox: "0 0 20 20", "aria-hidden": "true" }, s("path", { d: "M14.5 12.8A6 6 0 0 1 7.2 5.5a6 6 0 1 0 7.3 7.3Z" }));
  }
  return s(
    "svg",
    { viewBox: "0 0 20 20", "aria-hidden": "true" },
    s("circle", { cx: 10, cy: 10, r: 3.6 }),
    [0, 45, 90, 135, 180, 225, 270, 315].map((a) =>
      s("line", { x1: 10, y1: 2.5, x2: 10, y2: 4.5, transform: `rotate(${a} 10 10)` }),
    ),
  );
}

export const GITHUB_PROFILE = "https://github.com/hbasheer";

function githubIcon() {
  return s("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "github-mark" }, s("path", { d: "M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.7 5.38-5.27 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" }));
}

export function groupByTrack(lessons) {
  const tracks = new Map();
  for (const lesson of lessons) {
    if (!tracks.has(lesson.track)) tracks.set(lesson.track, []);
    tracks.get(lesson.track).push(lesson);
  }
  return [...tracks];
}

export const progressCount = (lesson, progress) => {
  const state = progress.lessons[lesson.id];
  const unit = progressUnit(lesson);
  if (unit === "checklist") {
    const checked = state?.checked ?? [];
    return { done: lesson.checklist.filter((item) => checked.includes(item.id)).length, total: lesson.checklist.length, unit: "checklist" };
  }
  if (unit === "steps") {
    const seen = state?.seenSteps ?? [];
    return { done: lesson.steps.filter((_, i) => seen.includes(i)).length, total: lesson.steps.length, unit: "steps" };
  }
  const solved = state?.solvedFlags ?? [];
  return { done: lesson.lab.flags.filter((f) => solved.includes(f.id)).length, total: lesson.lab.flags.length, unit: "flags" };
};

export function createShell(root, { storage, onLangChange }) {
  let theme = initialTheme(storage);
  initLang(storage);
  const collapsed = new Set();

  const themeButton = h("button", { type: "button", class: "icon-button theme-toggle" });
  const applyTheme = () => {
    document.documentElement.dataset.theme = theme;
    const other = theme === "dark" ? "light" : "dark";
    themeButton.setAttribute("aria-label", t("themeSwitch", other));
    themeButton.title = t("themeSwitch", other);
    themeButton.replaceChildren(themeIcon(theme));
  };
  themeButton.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    storage.setItem(THEME_KEY, theme);
    applyTheme();
  });
  applyTheme();

  const setDrawer = (open) => {
    shell.classList.toggle("drawer-open", open);
    menuButton.setAttribute("aria-expanded", String(open));
  };
  const menuButton = h(
    "button",
    { type: "button", class: "icon-button menu-button", "aria-controls": "course-nav", "aria-expanded": "false" },
    s("svg", { viewBox: "0 0 20 20", "aria-hidden": "true" }, [5, 10, 15].map((y) => s("line", { x1: 3, y1: y, x2: 17, y2: y }))),
  );
  menuButton.addEventListener("click", () => setDrawer(!shell.classList.contains("drawer-open")));

  const brandName = h("span", { class: "brand-name" });
  const langMark = h("span", { class: "lang-mark" });
  const langButton = h("button", { type: "button", class: "icon-button lang-toggle" }, langMark);
  const githubLink = h("a", { class: "icon-button github-link", href: GITHUB_PROFILE, rel: "noopener" }, githubIcon());

  const topbar = h(
    "header",
    { class: "topbar" },
    menuButton,
    h("a", { class: "brand", href: "#/" }, logoMark(), brandName),
    h("div", { class: "topbar-spacer" }),
    githubLink,
    langButton,
    themeButton,
  );

  const nav = h("nav", { class: "sidebar", id: "course-nav" });
  const scrim = h("button", { type: "button", class: "scrim", tabindex: "-1", onclick: () => setDrawer(false) });
  const stage = h("main", { class: "stage", id: "main" });
  const panel = h("aside", { class: "panel" });
  const shell = h("div", { class: "shell" }, topbar, nav, scrim, stage, panel);
  root.replaceChildren(shell);
  const resizeHandle = mountResize(shell, { storage });

  const applyLang = () => {
    brandName.textContent = t("brand");
    langMark.textContent = t("langSwitchMark");
    langMark.lang = t("langSwitchMarkLang");
    langButton.setAttribute("aria-label", t("langSwitch"));
    langButton.title = t("langSwitch");
    githubLink.setAttribute("aria-label", t("githubProfile"));
    githubLink.title = t("githubProfile");
    menuButton.setAttribute("aria-label", t("courseMenu"));
    nav.setAttribute("aria-label", t("courseNav"));
    resizeHandle.setAttribute("aria-label", t("resizeSidebar"));
    resizeHandle.title = t("resizeSidebarHint");
    scrim.setAttribute("aria-label", t("closeMenu"));
    panel.setAttribute("aria-label", t("stepPanel"));
    applyTheme();
  };
  langButton.addEventListener("click", () => {
    setLang(storage, currentLang() === "ar" ? "en" : "ar");
    applyLang();
    onLangChange?.();
  });
  applyLang();

  let last = null;

  function renderNav({ lessons, progress, currentId }) {
    last = { lessons, progress, currentId };
    const done = lessons.filter((l) => isLessonComplete(l, progress)).length;
    const tracks = groupByTrack(lessons).map(([track, items]) => {
      const open = !collapsed.has(track);
      const listId = `track-${track.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      const trackDone = items.filter((l) => isLessonComplete(l, progress)).length;
      return h(
        "section",
        { class: `track${open ? "" : " is-collapsed"}` },
        h(
          "button",
          {
            type: "button",
            class: "track-toggle",
            "aria-expanded": String(open),
            "aria-controls": listId,
            onclick: () => {
              if (collapsed.has(track)) collapsed.delete(track);
              else collapsed.add(track);
              renderNav(last);
            },
          },
          s("svg", { class: "chevron", viewBox: "0 0 12 12", "aria-hidden": "true" }, s("path", { d: "M4 2.5 L7.5 6 L4 9.5" })),
          h("span", { class: "track-name" }, t("track", track)),
          h("span", { class: "track-count" }, `${trackDone}/${items.length}`),
        ),
        h(
          "ol",
          { class: "track-lessons", id: listId, hidden: !open },
          items.map((lesson) => {
            const { done, total, unit } = progressCount(lesson, progress);
            const complete = isLessonComplete(lesson, progress);
            const current = lesson.id === currentId;
            return h(
              "li",
              null,
              h(
                "a",
                {
                  class: `nav-lesson${current ? " is-current" : ""}${complete ? " is-complete" : ""}`,
                  href: `#/lesson/${lesson.id}`,
                  "aria-current": current ? "page" : null,
                },
                h("span", { class: "nav-number" }, complete ? "✓" : String(lesson.number)),
                h("span", { class: "nav-title", ...proseAttrs(lesson.title) }, prose(lesson.title), complete ? h("span", { class: "sr-only", lang: currentLang() }, t("completeSuffix")) : null),
                h("span", { class: "nav-flags", title: t("unitTitle", unit) }, `${done}/${total}`),
              ),
            );
          }),
        ),
      );
    });

    nav.replaceChildren(
      h(
        "div",
        { class: "sidebar-head" },
        h("span", { class: "sidebar-title" }, t("sidebarTitle")),
        h("span", { class: "sidebar-meta" }, t("lessonCount", lessons.length)),
      ),
      h("div", { class: "sidebar-tracks" }, lessons.length ? tracks : h("p", { class: "sidebar-empty" }, t("noLessonsYet"))),
      h(
        "div",
        { class: "sidebar-progress" },
        h("span", null, t("progress")),
        h("span", { class: "sidebar-progress-count" }, t("progressCount", done, lessons.length)),
        h("span", { class: "meter", "aria-hidden": "true" }, h("span", { style: `width:${lessons.length ? (done / lessons.length) * 100 : 0}%` })),
      ),
    );
  }

  return {
    stage,
    panel,
    renderNav,
    refreshProgress(progress) {
      if (last) renderNav({ ...last, progress });
    },
    setPanel(visible) {
      shell.classList.toggle("has-panel", visible);
      panel.hidden = !visible;
      if (!visible) panel.replaceChildren();
    },
    closeDrawer: () => setDrawer(false),
  };
}

import { h } from "../dom.js";
import { isLessonComplete, progressUnit } from "../progress.js";
import { groupByTrack, progressCount } from "../shell.js";
import { currentLang, prose, proseAttrs, t } from "../i18n.js";

function lessonState(lesson, progress) {
  if (isLessonComplete(lesson, progress)) return { text: t("stateComplete"), cls: "is-complete" };
  const { done, total, unit } = progressCount(lesson, progress);
  if (unit !== "steps" && done > 0) return { text: t("statePartial", done, total, unit), cls: "is-started" };
  if ((progress.lessons[lesson.id]?.seenSteps?.length ?? 0) > 0) return { text: t("stateStarted"), cls: "is-started" };
  return { text: t("stateNotStarted"), cls: "" };
}

const isStarted = (lesson, progress) => {
  const state = progress.lessons[lesson.id];
  return Boolean(state?.seenSteps?.length || state?.checked?.length || state?.solvedFlags?.length);
};

const lessonNumber = (lesson) => String(lesson.number).padStart(2, "0");

const KIND_BY_UNIT = { flags: "lab", checklist: "exercise", steps: "walkthrough" };

function lessonRow(lesson, progress) {
  const state = lessonState(lesson, progress);
  const kind = KIND_BY_UNIT[progressUnit(lesson)];
  return h(
    "li",
    null,
    h(
      "a",
      { class: `lesson-row ${state.cls}`.trim(), href: `#/lesson/${lesson.id}` },
      h("span", { class: "lesson-row-number", "aria-hidden": "true" }, lessonNumber(lesson)),
      h(
        "span",
        { class: "lesson-row-main" },
        h("span", { class: "lesson-row-title", ...proseAttrs(lesson.title) }, h("span", { class: "sr-only", lang: currentLang() }, t("lessonPrefix", lesson.number)), prose(lesson.title)),
        h("span", { class: "lesson-row-summary", ...proseAttrs(lesson.summary) }, prose(lesson.summary)),
      ),
      h("span", { class: `lesson-row-kind kind-${kind}` }, t("lessonKind", kind)),
      h("span", { class: "lesson-row-state", title: state.text }, h("span", { class: "sr-only" }, state.text)),
    ),
  );
}

function trackSection([track, lessons], progress, index) {
  const done = lessons.filter((l) => isLessonComplete(l, progress)).length;
  const headingId = `track-${index}`;
  return h(
    "section",
    { class: "home-track", "aria-labelledby": headingId },
    h(
      "header",
      { class: "home-track-head" },
      h("h2", { class: "home-track-name", id: headingId }, t("track", track)),
      h("span", { class: "home-track-count" }, t("trackProgress", done, lessons.length)),
    ),
    h("ol", { class: "lesson-rows" }, lessons.map((l) => lessonRow(l, progress))),
  );
}

function nextStep(lessons, progress) {
  const next = lessons.find((l) => !isLessonComplete(l, progress));
  if (!next) return null;
  const label = isStarted(next, progress) ? t("homeContinue") : t("homeStart");
  return h(
    "a",
    { class: "button button-primary home-next", href: `#/lesson/${next.id}` },
    h("span", null, label),
    h("span", { class: "home-next-lesson", ...proseAttrs(next.title) }, `${lessonNumber(next)} `, prose(next.title)),
  );
}

export function renderHome(shell, { lessons, progress }) {
  document.title = t("brand");
  shell.setPanel(false);
  const done = lessons.filter((l) => isLessonComplete(l, progress)).length;
  const percent = lessons.length ? Math.round((done / lessons.length) * 100) : 0;

  const intro = h(
    "header",
    { class: "home-head" },
    h("h1", { class: "home-title" }, t("homeTitle")),
    h("p", { class: "home-lede" }, t("homeLede")),
  );

  if (lessons.length === 0) {
    shell.stage.replaceChildren(
      h(
        "div",
        { class: "home" },
        intro,
        h(
          "section",
          { class: "empty" },
          h("h2", null, t("emptyTitle")),
          h("p", null, t("emptyBody", h("code", null, "site/src/lessons/index.js"))),
        ),
      ),
    );
    return;
  }

  shell.stage.replaceChildren(
    h(
      "div",
      { class: "home" },
      intro,
      h(
        "div",
        { class: "home-bar" },
        nextStep(lessons, progress),
        h(
          "div",
          { class: "home-progress" },
          h("span", { class: "home-progress-label" }, t("homeProgress", done, lessons.length)),
          h(
            "span",
            { class: "meter meter-wide", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": percent, "aria-label": t("courseProgress") },
            h("span", { style: `width:${percent}%` }),
          ),
        ),
      ),
      groupByTrack(lessons).map((group, i) => trackSection(group, progress, i)),
    ),
  );
}

export function renderNotFound(shell) {
  document.title = `${t("notFoundTitle")} | ${t("brand")}`;
  shell.setPanel(false);
  shell.stage.replaceChildren(
    h(
      "div",
      { class: "not-found" },
      h("h1", null, t("notFoundHeading")),
      h("p", null, t("notFoundBody")),
      h("a", { class: "button button-primary", href: "#/" }, t("backToLessons")),
    ),
  );
}

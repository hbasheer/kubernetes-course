const KEY = "k8sc-progress";
const VERSION = 1;

const emptyProgress = () => ({ version: VERSION, lessons: {} });
const emptyLesson = () => ({ seenSteps: [], solvedFlags: [], checked: [] });

export function loadProgress(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(KEY));
    if (parsed && parsed.version === VERSION && parsed.lessons && typeof parsed.lessons === "object") {
      return parsed;
    }
  } catch {
    return emptyProgress();
  }
  return emptyProgress();
}

export function saveProgress(storage, progress) {
  storage.setItem(KEY, JSON.stringify(progress));
}

function updateLesson(progress, lessonId, update) {
  const current = { ...emptyLesson(), ...progress.lessons[lessonId] };
  return {
    ...progress,
    lessons: { ...progress.lessons, [lessonId]: update(current) },
  };
}

const addOnce = (list, value) => (list.includes(value) ? list : [...list, value]);

export function markStepSeen(progress, lessonId, stepIndex) {
  return updateLesson(progress, lessonId, (l) => ({ ...l, seenSteps: addOnce(l.seenSteps, stepIndex) }));
}

export function markFlagSolved(progress, lessonId, flagId) {
  return updateLesson(progress, lessonId, (l) => ({ ...l, solvedFlags: addOnce(l.solvedFlags, flagId) }));
}

export function toggleChecked(progress, lessonId, itemId) {
  return updateLesson(progress, lessonId, (l) => ({
    ...l,
    checked: l.checked.includes(itemId) ? l.checked.filter((id) => id !== itemId) : [...l.checked, itemId],
  }));
}

export function progressUnit(lesson) {
  if (lesson.kind === "walkthrough") return "steps";
  return lesson.lab ? "flags" : "checklist";
}

export function isLessonComplete(lesson, progress) {
  const state = progress.lessons[lesson.id];
  if (!state) return false;
  const seen = state.seenSteps ?? [];
  const stepsSeen = () => lesson.steps.every((_, i) => seen.includes(i));
  const unit = progressUnit(lesson);
  if (unit === "steps") return stepsSeen();
  if (unit === "checklist") {
    const checked = state.checked ?? [];
    return stepsSeen() && lesson.checklist.every((item) => checked.includes(item.id));
  }
  const solved = state.solvedFlags ?? [];
  if (!lesson.lab.flags.every((f) => solved.includes(f.id))) return false;
  if (lesson.kind === "exercise" && lesson.checklist) {
    const checked = state.checked ?? [];
    return lesson.checklist.every((item) => checked.includes(item.id));
  }
  return true;
}

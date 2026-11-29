export function labNumber(lesson) {
  return lesson.id.split("-")[0];
}

export function labNamespace(lesson) {
  return `lab-${labNumber(lesson)}`;
}

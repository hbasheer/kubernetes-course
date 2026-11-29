import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { lessons } = await import(`${root}/site/src/lessons/index.js`);

let failed = false;
for (const lesson of lessons) {
  const issues = [];
  if (lesson.steps.length < 6 || lesson.steps.length > 10) issues.push(`${lesson.steps.length} steps (want 6 to 10)`);
  if (lesson.learn.length < 3 || lesson.learn.length > 5) issues.push(`${lesson.learn.length} learn items (want 3 to 5)`);
  if ((lesson.intro ?? []).length > 4) issues.push(`${lesson.intro.length} intro blocks (want at most 4)`);
  const labels = new Set(lesson.steps.flatMap((step) => (step.facts ?? []).map((fact) => fact.label)));
  if (labels.size > 4) issues.push(`${labels.size} fact labels (want at most 4)`);
  lesson.steps.forEach((step, i) => {
    const blocks = (step.detail ?? []).length;
    if (blocks < 2 || blocks > 4) issues.push(`step ${i} has ${blocks} detail blocks (want 2 to 4)`);
    if (step.flow && step.flow.label.length > 24) issues.push(`step ${i} flow label has ${step.flow.label.length} characters (want at most 24)`);
    if (step.flow && step.flow.from === step.flow.to) issues.push(`step ${i} flow goes from a node to itself`);
  });
  if (issues.length) failed = true;
  console.log(lesson.id.padEnd(30), issues.length ? issues.join("; ") : "ok");
}
process.exit(failed ? 1 : 0);

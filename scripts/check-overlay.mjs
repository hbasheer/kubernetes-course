import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { validateOverlay } = await import(`${root}/site/src/lesson-overlay.js`);
let failed = false;
for (const id of process.argv.slice(2)) {
  const lesson = (await import(`${root}/site/src/lessons/${id}.js`)).default;
  const overlay = (await import(`${root}/site/src/lessons/ar/${id}.js`)).default;
  const errors = validateOverlay(lesson, overlay);
  if (errors.length) failed = true;
  console.log(errors.length ? errors.join("\n") : `${id}: ok`);
}
process.exit(failed ? 1 : 0);

import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const id = process.argv[2];
if (!id) {
  console.error("Usage: node scripts/dump-prose.mjs <lesson-id>");
  process.exit(2);
}
const lesson = (await import(`${root}/site/src/lessons/${id}.js`)).default;
const block = (b) => {
  if (b.code !== undefined) return "  [code: null]";
  const kind = Object.keys(b).find((k) => ["p", "tip", "warn", "try"].includes(k));
  return `  ${kind}: ${b[kind]}`;
};
console.log(`TITLE: ${lesson.title}\nSUMMARY: ${lesson.summary}`);
lesson.learn.forEach((l) => console.log(`LEARN: ${l}`));
(lesson.intro ?? []).forEach((b) => console.log(`INTRO${block(b)}`));
const facts = lesson.steps.flatMap((s) => s.facts ?? []);
console.log(`FACT LABELS: ${[...new Set(facts.map((f) => f.label))].join(" | ")}`);
console.log(`FACT VALUES: ${[...new Set(facts.map((f) => f.value).filter((v) => typeof v === "string"))].join(" | ")}`);
lesson.steps.forEach((s, i) => {
  console.log(`STEP ${i}: ${s.title}\nCAPTION: ${s.caption}`);
  if (s.http?.note) console.log(`HTTP NOTE: ${s.http.note}`);
  (s.detail ?? []).forEach((b) => console.log(block(b)));
});
(lesson.checklist ?? []).forEach((c) => console.log(`CHECK: ${c.text}`));
if (lesson.code) console.log(`CODE LABELS: ${lesson.code.vulnerable.label ?? "-"} | ${lesson.code.fixed.label ?? "-"}\nCODE EXPLANATION: ${lesson.code.explanation}`);

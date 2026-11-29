const TEXT = "text";
const TITLE = "title";
const BLOCK = "block";
const TITLE_LIMIT = 14;
const PROSE_KINDS = ["p", "tip", "warn", "try"];

const SHAPE = {
  title: TEXT,
  summary: TEXT,
  learn: [TEXT],
  intro: [BLOCK],
  steps: [{ title: TITLE, caption: TEXT, detail: [BLOCK], http: { note: TEXT }, result: { title: TEXT } }],
  code: { explanation: TEXT, vulnerable: { label: TEXT }, fixed: { label: TEXT } },
  lab: { flags: [{ objective: TEXT, hints: [TEXT] }] },
  checklist: [{ text: TEXT }],
};

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const filled = (v) => typeof v === "string" && v.trim() !== "";
const proseKind = (block) => PROSE_KINDS.find((kind) => typeof block?.[kind] === "string");
const isText = (shape) => shape === TEXT || shape === TITLE;

function merge(shape, en, ar) {
  if (en === undefined || ar === undefined || ar === null) return en;
  if (isText(shape)) return filled(ar) ? ar : en;
  if (shape === BLOCK) {
    const kind = proseKind(en);
    return kind && isObject(ar) && filled(ar[kind]) ? { ...en, [kind]: ar[kind] } : en;
  }
  if (Array.isArray(shape)) return Array.isArray(en) && Array.isArray(ar) ? en.map((item, i) => merge(shape[0], item, ar[i])) : en;
  if (!isObject(en) || !isObject(ar)) return en;
  const out = { ...en };
  for (const key of Object.keys(shape)) {
    if (en[key] !== undefined) out[key] = merge(shape[key], en[key], ar[key]);
  }
  return out;
}

function relabelFacts(steps, labels) {
  if (!isObject(labels)) return steps;
  const relabel = (fact) => (Object.hasOwn(labels, fact.label) && filled(labels[fact.label]) ? { ...fact, label: labels[fact.label] } : fact);
  return steps.map((step) => (Array.isArray(step.facts) ? { ...step, facts: step.facts.map(relabel) } : step));
}

function translateFactValues(steps, values) {
  if (!isObject(values)) return steps;
  const translate = (fact) => (typeof fact.value === "string" && Object.hasOwn(values, fact.value) && filled(values[fact.value]) ? { ...fact, value: values[fact.value] } : fact);
  return steps.map((step) => (Array.isArray(step.facts) ? { ...step, facts: step.facts.map(translate) } : step));
}

export function localizeLesson(lesson, overlay) {
  if (!isObject(overlay)) return lesson;
  const merged = merge(SHAPE, lesson, overlay);
  return { ...merged, steps: translateFactValues(relabelFacts(merged.steps, overlay.factLabels), overlay.factValues) };
}

const codeSpans = (text) => [...text.matchAll(/`([^`]+)`/g)].map((match) => match[1]);

function textErrors(en, ar, shape) {
  if (typeof ar !== "string") return ["must be a string"];
  if (!filled(ar)) return [];
  const errors = [];
  if (shape === TITLE && ar.length > TITLE_LIMIT) errors.push(`must be ${TITLE_LIMIT} characters or fewer (has ${ar.length})`);
  if (/[\u2013\u2014]/.test(ar)) errors.push("contains an en or em dash");
  if ((ar.match(/`/g) ?? []).length % 2 !== 0) errors.push("has an unpaired backtick");
  const pool = codeSpans(ar);
  const dropped = codeSpans(en).filter((span) => {
    const i = pool.indexOf(span);
    if (i === -1) return true;
    pool.splice(i, 1);
    return false;
  });
  if (dropped.length) errors.push(`drops or changes the English code span${dropped.length > 1 ? "s" : ""} ${dropped.map((s) => `\`${s}\``).join(", ")}`);
  const invented = pool.filter((span) => !en.includes(span));
  if (invented.length) errors.push(`adds code span${invented.length > 1 ? "s" : ""} not found in the English text: ${invented.map((s) => `\`${s}\``).join(", ")}`);
  return errors;
}

function check(shape, en, ar, path, err) {
  if (ar === undefined || ar === null) return;
  if (en === undefined) {
    err(path, "does not exist in the English lesson");
    return;
  }
  if (isText(shape)) {
    for (const message of textErrors(en, ar, shape)) err(path, message);
    return;
  }
  if (shape === BLOCK) {
    const kind = proseKind(en);
    if (!kind) {
      err(path, "is a code block in English, code is never translated (use null)");
      return;
    }
    if (!isObject(ar) || Object.keys(ar).length !== 1 || !Object.hasOwn(ar, kind)) {
      err(path, `must be { ${kind}: "..." } to match the English block`);
      return;
    }
    check(TEXT, en[kind], ar[kind], `${path}.${kind}`, err);
    return;
  }
  if (Array.isArray(shape)) {
    if (!Array.isArray(ar)) {
      err(path, "must be a list");
      return;
    }
    if (ar.length !== en.length) err(path, `has ${ar.length} entries, the English lesson has ${en.length}`);
    ar.forEach((item, i) => check(shape[0], en[i], item, `${path}[${i}]`, err));
    return;
  }
  if (!isObject(ar)) {
    err(path, "must be an object");
    return;
  }
  for (const key of Object.keys(ar)) {
    const sub = path ? `${path}.${key}` : key;
    if (Object.hasOwn(shape, key)) check(shape[key], en[key], ar[key], sub, err);
    else err(sub, "is not a translatable field");
  }
}

function checkFactLabels(lesson, labels, err) {
  if (!isObject(labels)) {
    err("factLabels", "must be an object of { englishLabel: arabicLabel }");
    return;
  }
  const known = new Set(lesson.steps.flatMap((step) => (step.facts ?? []).map((fact) => fact.label)));
  for (const [label, value] of Object.entries(labels)) {
    if (value === null) continue;
    if (!known.has(label)) err(`factLabels["${label}"]`, "is not a fact label in the English lesson");
    else for (const message of textErrors(label, value, TEXT)) err(`factLabels["${label}"]`, message);
  }
  const shown = new Map();
  for (const label of known) {
    const value = Object.hasOwn(labels, label) && filled(labels[label]) ? labels[label] : label;
    if (shown.has(value)) err(`factLabels["${label}"]`, `shows the same label as "${shown.get(value)}", so one fact would be hidden`);
    else shown.set(value, label);
  }
}

function checkFactValues(lesson, values, err) {
  if (!isObject(values)) {
    err("factValues", "must be an object of { englishValue: arabicValue }");
    return;
  }
  const known = new Set(lesson.steps.flatMap((step) => (step.facts ?? []).map((fact) => fact.value)).filter((v) => typeof v === "string"));
  for (const [value, translated] of Object.entries(values)) {
    if (translated === null) continue;
    if (!known.has(value)) err(`factValues["${value}"]`, "is not a text fact value in the English lesson");
    else for (const message of textErrors(value, translated, TEXT)) err(`factValues["${value}"]`, message);
  }
}

export function validateOverlay(lesson, overlay) {
  const errors = [];
  const err = (path, message) => errors.push(`${lesson.id} (ar): ${path} ${message}`);
  if (!isObject(overlay)) {
    err("overlay", "must be an object");
    return errors;
  }
  const { factLabels, factValues, ...rest } = overlay;
  check(SHAPE, lesson, rest, "", err);
  if (factLabels !== undefined) checkFactLabels(lesson, factLabels, err);
  if (factValues !== undefined) checkFactValues(lesson, factValues, err);
  return errors;
}

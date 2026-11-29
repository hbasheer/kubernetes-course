const HEX64 = /^[0-9a-f]{64}$/;
const KINDS = ["lab", "exercise", "walkthrough"];

const blank = (v) => typeof v !== "string" || v.trim() === "";

const validFacts = (facts) =>
  Array.isArray(facts) &&
  facts.every((f) => f && !blank(f.label) && (typeof f.value === "number" || typeof f.value === "string"));

const BLOCK_KINDS = ["p", "code", "tip", "warn", "try"];
const CODE_LANGS = ["http", "sql", "js", "html", "bash", "yaml", "json", "dockerfile"];

const WHERE = /^(host|toolbox|container:[a-z0-9][a-z0-9_.-]{0,40})$/;
const validWhere = (v) => typeof v === "string" && WHERE.test(v);

const validBlock = (block, allowWhere = false) => {
  if (block === null || typeof block !== "object") return false;
  const kinds = BLOCK_KINDS.filter((kind) => block[kind] !== undefined);
  if (kinds.length !== 1 || typeof block[kinds[0]] !== "string") return false;
  if (block.lang !== undefined && (kinds[0] !== "code" || !CODE_LANGS.includes(block.lang))) return false;
  if (block.where !== undefined && !(allowWhere && kinds[0] === "code")) return false;
  return Object.keys(block).every((key) => key === kinds[0] || key === "lang" || key === "where");
};

const blockErrors = (blocks, where, err, allowWhere = false) => {
  if (!Array.isArray(blocks)) {
    err(`${where} must be a list of blocks`);
    return;
  }
  blocks.forEach((block, j) => {
    if (!validBlock(block, allowWhere)) err(`${where} block ${j} is invalid`);
  });
};

const HTTP_PARTS = ["request", "server", "response"];

const validHttp = (http) =>
  http !== null &&
  typeof http === "object" &&
  HTTP_PARTS.some((part) => typeof http[part] === "string") &&
  [...HTTP_PARTS, "note"].every((part) => http[part] === undefined || typeof http[part] === "string");

const isString = (v) => typeof v === "string";
const strings = (v) => Array.isArray(v) && v.every(isString);
const onlyKeys = (obj, keys) => Object.keys(obj).every((key) => keys.includes(key));
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

const RESULT_BLOCKS = {
  h: isString,
  p: isString,
  button: isString,
  alert: isString,
  img: isString,
  row: (v) => strings(v) && v.length === 2,
  table: (v) => isObject(v) && onlyKeys(v, ["head", "rows"]) && strings(v.head) && Array.isArray(v.rows) && v.rows.every((row) => strings(row) && row.length === v.head.length),
  field: (v) => isObject(v) && onlyKeys(v, ["label", "value"]) && isString(v.label) && isString(v.value),
};

const validResultBlock = (block) => {
  if (!isObject(block)) return false;
  const keys = Object.keys(block);
  return keys.length === 1 && Object.hasOwn(RESULT_BLOCKS, keys[0]) && RESULT_BLOCKS[keys[0]](block[keys[0]]);
};

const validResult = (result) => {
  if (!isObject(result)) return false;
  const optional = (key) => result[key] === undefined || isString(result[key]);
  if (result.view === "browser") {
    return onlyKeys(result, ["view", "url", "title", "blocks"]) && isString(result.url) && optional("title") && Array.isArray(result.blocks) && result.blocks.every(validResultBlock);
  }
  if (result.view === "terminal") {
    return onlyKeys(result, ["view", "title", "prompt", "lines", "where"]) && optional("title") && optional("prompt") && strings(result.lines);
  }
  return false;
};

export function validateLesson(lesson) {
  const id = lesson && typeof lesson.id === "string" && lesson.id !== "" ? lesson.id : "(no id)";
  const errors = [];
  const err = (message) => errors.push(`${id}: ${message}`);

  if (id === "(no id)") err("id is required");
  if (typeof lesson?.number !== "number") err("number is required");
  for (const field of ["title", "track", "summary"]) {
    if (blank(lesson?.[field])) err(`${field} is required`);
  }
  if (!KINDS.includes(lesson?.kind)) err("kind must be 'lab', 'exercise' or 'walkthrough'");

  const nodes = lesson?.diagram?.nodes;
  const nodeIds = new Set();
  if (!Array.isArray(nodes) || nodes.length === 0) {
    err("diagram.nodes is required");
  } else {
    for (const n of nodes) nodeIds.add(n.id);
  }

  const steps = lesson?.steps;
  if (!Array.isArray(steps) || steps.length === 0) {
    err("steps must not be empty");
  } else {
    steps.forEach((step, i) => {
      const check = (field, ref) => {
        if (!nodeIds.has(ref)) err(`step ${i} ${field} '${ref}' is not a node`);
      };
      if (step.title !== undefined && (typeof step.title !== "string" || step.title.length > 14)) {
        err(`step ${i} title must be 14 characters or fewer`);
      }
      if (step.facts !== undefined && !validFacts(step.facts)) {
        err(`step ${i} facts must be a list of { label, value }`);
      }
      if (step.detail !== undefined) {
        blockErrors(step.detail, `step ${i} detail`, err, true);
        const badWhere = Array.isArray(step.detail) && step.detail.some((b) => isObject(b) && b.where !== undefined && !validWhere(b.where));
        if (badWhere) err(`step ${i} where must be host, toolbox or container:<name>`);
      }
      if (step.http !== undefined && !validHttp(step.http)) {
        err(`step ${i} http must have request, server or response text`);
      }
      if (step.result !== undefined && !validResult(step.result)) err(`step ${i} result is invalid`);
      else if (step.result?.where !== undefined && !validWhere(step.result.where)) {
        err(`step ${i} where must be host, toolbox or container:<name>`);
      }
      for (const ref of step.show ?? []) check("show", ref);
      for (const ref of step.highlight ?? []) check("highlight", ref);
      if (step.flow) {
        check("flow.from", step.flow.from);
        check("flow.to", step.flow.to);
      }
    });
  }

  if (lesson?.learn !== undefined && (!Array.isArray(lesson.learn) || lesson.learn.some(blank))) {
    err("learn must be a list of strings");
  }

  if (lesson?.intro !== undefined) blockErrors(lesson.intro, "intro", err);

  if (lesson?.kind === "lab" && !lesson.code) err("kind 'lab' requires code");
  if (lesson?.kind === "walkthrough") {
    if (!lesson.code) err("kind 'walkthrough' requires code");
    if (lesson.lab !== undefined) err("kind 'walkthrough' must not have a lab");
  } else if (lesson?.kind === "exercise") {
    const hasChecklist = Array.isArray(lesson.checklist) && lesson.checklist.length > 0;
    if (lesson.lab?.flags !== undefined) validateFlags(lesson.lab.flags, err);
    else if (!hasChecklist) err("exercise needs lab flags or a checklist");
  } else {
    validateFlags(lesson?.lab?.flags, err);
  }

  const seenItems = new Set();
  for (const item of lesson?.checklist ?? []) {
    if (seenItems.has(item.id)) err(`duplicate checklist id '${item.id}'`);
    seenItems.add(item.id);
  }

  return errors;
}

function validateFlags(flags, err) {
  if (!Array.isArray(flags) || flags.length === 0) {
    err("lab.flags must not be empty");
    return;
  }
  const seen = new Set();
  for (const flag of flags) {
    if (seen.has(flag.id)) err(`duplicate flag id '${flag.id}'`);
    seen.add(flag.id);
    if (blank(flag.objective)) err(`flag '${flag.id}' objective is required`);
    if (!Array.isArray(flag.hints)) err(`flag '${flag.id}' hints is required`);
    if (typeof flag.hash !== "string" || !HEX64.test(flag.hash)) {
      err(`flag '${flag.id}' hash must be 64 hex chars`);
    }
  }
}

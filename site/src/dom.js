const SVG_NS = "http://www.w3.org/2000/svg";

function build(node, props, children) {
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? "" : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export const h = (tag, props, ...children) => build(document.createElement(tag), props, children);

export const s = (tag, props, ...children) => build(document.createElementNS(SVG_NS, tag), props, children);

const LATIN_LETTER = /\p{Script=Latin}/u;
const DIGIT = /[0-9]/;
const MARK = /\p{M}/u;
const GAP = /[ !"#$%&'*+,\-./:;<=>?@\\^_|~\u2019]/;
const LEADERS = "-/.:$~#@";
const BRACKETS = { "(": ")", "[": "]", "{": "}" };
const CLOSERS = new Set(Object.values(BRACKETS));

const isLetter = (c) => c !== undefined && LATIN_LETTER.test(c);
const isAlnum = (c) => isLetter(c) || (c !== undefined && DIGIT.test(c));
const isHardBreak = (c) => !(c.charCodeAt(0) < 128 || isLetter(c) || MARK.test(c) || c === "\u2019");

function bracketMatches(text) {
  const match = new Array(text.length).fill(-1);
  const open = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (Object.hasOwn(BRACKETS, c)) open.push(i);
    else if (CLOSERS.has(c) && open.length && BRACKETS[text[open.at(-1)]] === c) {
      const j = open.pop();
      match[i] = j;
      match[j] = i;
    }
  }
  return match;
}

function nextBreaks(text) {
  const next = new Array(text.length + 1).fill(text.length);
  for (let i = text.length - 1; i >= 0; i--) next[i] = isHardBreak(text[i]) ? i : next[i + 1];
  return next;
}

function latinRunEnd(text, start, match, nextBreak) {
  const closers = [];
  let end = start;
  let hasLetter = false;
  let i = start;
  while (i < text.length) {
    const c = text[i];
    if (isAlnum(c) || (MARK.test(c) && i > start)) {
      hasLetter ||= isLetter(c);
      i++;
      if (closers.length === 0) end = i;
    } else if (Object.hasOwn(BRACKETS, c)) {
      if (match[i] === -1 || nextBreak[i] < match[i]) break;
      closers.push(match[i]);
      i++;
    } else if (CLOSERS.has(c)) {
      if (closers.at(-1) !== i) break;
      closers.pop();
      i++;
      if (closers.length === 0) end = i;
    } else if (GAP.test(c)) {
      let j = i;
      while (j < text.length && GAP.test(text[j])) j++;
      const continues = isAlnum(text[j]) || Object.hasOwn(BRACKETS, text[j] ?? "") || j === closers.at(-1);
      if (!continues && c === "%" && DIGIT.test(text[i - 1])) {
        if (closers.length === 0) end = i + 1;
        break;
      }
      if (!continues || (text.slice(i, j).includes(" ") && !hasLetter)) break;
      i = j;
    } else {
      break;
    }
  }
  return end;
}

const canStartRun = (c) => isAlnum(c) || LEADERS.includes(c) || Object.hasOwn(BRACKETS, c);

export function latinRuns(text) {
  const match = bracketMatches(text);
  const nextBreak = nextBreaks(text);
  const runs = [];
  let plain = "";
  let i = 0;
  while (i < text.length) {
    const end = canStartRun(text[i]) ? latinRunEnd(text, i, match, nextBreak) : i;
    if (end > i) {
      if (plain) runs.push({ text: plain, latin: false });
      runs.push({ text: text.slice(i, end), latin: true });
      plain = "";
      i = end;
    } else {
      plain += text[i];
      i++;
    }
  }
  if (plain) runs.push({ text: plain, latin: false });
  return runs;
}

const isolated = (text) => latinRuns(text).map((run) => (run.latin ? h("bdi", { dir: "ltr" }, run.text) : run.text));

const plainText = (text, isolate) => (isolate ? isolated(text) : [text]);

const withBold = (text, isolate) =>
  text.split(/\*\*([^*]+)\*\*/).flatMap((part, i) => (i % 2 ? [h("strong", null, ...plainText(part, isolate))] : plainText(part, isolate)));

export const inlineCode = (text, isolate = false) =>
  text.split(/`([^`]+)`/).flatMap((part, i) => (i % 2 ? [h("code", null, part)] : withBold(part, isolate)));

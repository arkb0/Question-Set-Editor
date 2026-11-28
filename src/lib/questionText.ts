import type { ParsedOption, ParsedQuestion } from "../types";

/** `(83197): (A) option text` */
const OPTION_RE = /^\((\d+)\):\s*\(([^()\s]+)\)\s?([\s\S]*)$/;

export function parseQuestion(q: string): ParsedQuestion {
  const lines = q.split("\n");
  const first = lines.findIndex((l) => OPTION_RE.test(l));
  if (first === -1) {
    return { stem: q, options: [], trailingNewline: false, leadingBlank: false };
  }

  let body = lines;
  let trailingNewline = false;
  if (lines.length > 0 && lines[lines.length - 1] === "") {
    trailingNewline = true;
    body = lines.slice(0, -1);
  }

  const stem = lines.slice(0, first).join("\n");
  const options: ParsedOption[] = [];
  for (let i = first; i < body.length; i++) {
    const m = OPTION_RE.exec(body[i]);
    if (m) {
      options.push({ id: m[1], label: m[2], text: m[3] });
    } else {
      // Continuation line: keep it attached to the previous option so nothing is lost.
      options[options.length - 1].text += "\n" + body[i];
    }
  }

  return {
    stem,
    options,
    trailingNewline,
    leadingBlank: first > 0 && stem === "",
  };
}

export function formatOptionLine(o: ParsedOption): string {
  return `(${o.id}): (${o.label}) ${o.text}`;
}

export function serializeQuestion(p: ParsedQuestion): string {
  if (p.options.length === 0) return p.stem;
  const head = p.stem !== "" ? p.stem + "\n" : p.leadingBlank ? "\n" : "";
  return (
    head +
    p.options.map(formatOptionLine).join("\n") +
    (p.trailingNewline ? "\n" : "")
  );
}

/** The line a selected option contributes to ground_truth_answer. */
export function optionAnswerLine(o: ParsedOption): string {
  return `(${o.label}) ${o.text}`;
}

export function indexToLabel(i: number): string {
  let n = i;
  let s = "";
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

export function nextLabel(options: ParsedOption[]): string {
  const labels = options.map((o) => o.label);
  if (labels.length === 0) return "A";
  if (labels.every((l) => /^\d+$/.test(l))) {
    return String(Math.max(...labels.map(Number)) + 1);
  }
  const used = new Set(labels);
  const singles = labels.filter((l) => /^[A-Z]$/.test(l));
  if (singles.length > 0) {
    const max = Math.max(...singles.map((l) => l.charCodeAt(0)));
    if (max < 90) {
      const c = String.fromCharCode(max + 1);
      if (!used.has(c)) return c;
    }
  }
  for (let i = 0; ; i++) {
    const l = indexToLabel(i);
    if (!used.has(l)) return l;
  }
}

export function labelsAreSequential(options: ParsedOption[]): boolean {
  return options.every((o, i) => o.label === indexToLabel(i));
}

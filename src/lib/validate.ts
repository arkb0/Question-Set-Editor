import { QUESTION_KEYS, type Question } from "../types";

export interface ImportReport {
  questions: Question[];
  warnings: string[];
}

export type ParseResult =
  | { ok: true; report: ImportReport }
  | { ok: false; error: string };

const MAX_WARNINGS = 60;

function describe(v: unknown): string {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v;
}

/** Validate an already-parsed JSON value and coerce it to Question[]. */
export function normalizeQuestions(value: unknown): ParseResult {
  let list: unknown[];
  if (Array.isArray(value)) {
    list = value;
  } else if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    if (Array.isArray(obj.questions)) list = obj.questions;
    else if (QUESTION_KEYS.some((k) => k in obj)) list = [value];
    else
      return {
        ok: false,
        error:
          "Expected a JSON array of question objects (or a single question object).",
      };
  } else {
    return {
      ok: false,
      error: `Expected a JSON array of question objects, but found ${describe(value)}.`,
    };
  }

  const warnings: string[] = [];
  const warn = (m: string) => {
    if (warnings.length < MAX_WARNINGS) warnings.push(m);
    else if (warnings.length === MAX_WARNINGS) warnings.push("…further warnings omitted.");
  };

  const questions: Question[] = [];
  list.forEach((raw, i) => {
    const n = i + 1;
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      warn(`Item ${n}: expected an object but found ${describe(raw)}; item skipped.`);
      return;
    }
    const rec = raw as Record<string, unknown>;
    const out = {} as Question;
    for (const key of QUESTION_KEYS) {
      const v = rec[key];
      if (v === undefined) {
        warn(`Item ${n}: missing "${key}"; set to an empty string.`);
        out[key] = "";
      } else if (typeof v === "string") {
        out[key] = v;
      } else if (typeof v === "number" || typeof v === "boolean") {
        warn(`Item ${n}: "${key}" was a ${typeof v}; converted to text.`);
        out[key] = String(v);
      } else if (v === null) {
        warn(`Item ${n}: "${key}" was null; set to an empty string.`);
        out[key] = "";
      } else {
        warn(`Item ${n}: "${key}" was ${describe(v)}; stored as its JSON text.`);
        out[key] = JSON.stringify(v);
      }
    }
    const extra = Object.keys(rec).filter(
      (k) => !(QUESTION_KEYS as readonly string[]).includes(k)
    );
    if (extra.length) {
      warn(
        `Item ${n}: unknown field(s) ${extra.map((k) => `"${k}"`).join(", ")} are not part of the schema and will not be exported.`
      );
    }
    questions.push(out);
  });

  if (questions.length === 0 && list.length > 0) {
    return { ok: false, error: "No valid question objects were found in the file." };
  }
  return { ok: true, report: { questions, warnings } };
}

export function parseQuestionsJson(text: string): ParseResult {
  const src = text.replace(/^\uFEFF/, "");
  if (src.trim() === "") return { ok: false, error: "The input is empty." };
  let value: unknown;
  try {
    value = JSON.parse(src);
  } catch (e) {
    return {
      ok: false,
      error: `Invalid JSON: ${e instanceof Error ? e.message : String(e)}`,
    };
  }
  return normalizeQuestions(value);
}

/** Canonical export: exactly the four schema keys, in schema order. */
export function toExportObject(q: Question): Question {
  return {
    question_type: q.question_type,
    question: q.question,
    ground_truth_answer: q.ground_truth_answer,
    source: q.source,
  };
}

export function toExportJson(questions: Question[]): string {
  return JSON.stringify(questions.map(toExportObject), null, 2);
}

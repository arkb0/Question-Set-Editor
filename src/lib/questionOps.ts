import type { ParsedOption, ParsedQuestion, Question } from "../types";
import {
  TODO,
  buildAnswer,
  parseAnswer,
  resolveSelection,
  type Selection,
} from "./answerText";
import {
  indexToLabel,
  nextLabel,
  parseQuestion,
  serializeQuestion,
} from "./questionText";

export interface QuestionView {
  parsed: ParsedQuestion;
  selected: Set<number>;
  extras: string[];
  /** Raw explanation (null when marker missing). */
  explanation: string | null;
}

export function viewQuestion(q: Question): QuestionView {
  const parsed = parseQuestion(q.question);
  const ans = parseAnswer(q.ground_truth_answer);
  const sel = resolveSelection(parsed.options, ans.answerLines);
  return {
    parsed,
    selected: sel.selected,
    extras: sel.extras,
    explanation: ans.explanation,
  };
}

function withOptions(
  q: Question,
  parsed: ParsedQuestion,
  options: ParsedOption[],
  selection: Selection | null,
  explanation: string | null,
  extras: string[]
): Question {
  const next: ParsedQuestion = { ...parsed, options };
  const question = serializeQuestion(next);
  if (!selection) return { ...q, question };
  return {
    ...q,
    question,
    ground_truth_answer: buildAnswer(options, selection.selected, extras, explanation),
  };
}

export function setStem(q: Question, stem: string): Question {
  const v = parseQuestion(q.question);
  return { ...q, question: serializeQuestion({ ...v, stem }) };
}

export function toggleOption(q: Question, index: number): Question {
  const v = viewQuestion(q);
  if (index < 0 || index >= v.parsed.options.length) return q;
  const selected = new Set(v.selected);
  if (selected.has(index)) selected.delete(index);
  else selected.add(index);
  return {
    ...q,
    ground_truth_answer: buildAnswer(v.parsed.options, selected, v.extras, v.explanation),
  };
}

export function editOptionText(q: Question, index: number, text: string): Question {
  const v = viewQuestion(q);
  const old = v.parsed.options[index];
  if (!old || old.text === text) return q;
  const options = v.parsed.options.map((o, i) => (i === index ? { ...o, text } : o));
  // Only touch ground_truth_answer if the edited option is currently an answer.
  const sel = v.selected.has(index) ? { selected: v.selected, extras: v.extras } : null;
  return withOptions(q, v.parsed, options, sel, v.explanation, v.extras);
}

export function addOption(q: Question, id: string): Question {
  const v = viewQuestion(q);
  const option: ParsedOption = { id, label: nextLabel(v.parsed.options), text: "" };
  let parsed = v.parsed;
  if (parsed.options.length === 0) {
    // First option: the stem's own trailing newline becomes the separator.
    parsed = { ...parsed, stem: parsed.stem.replace(/\n$/, ""), trailingNewline: true };
  }
  return withOptions(q, parsed, [...parsed.options, option], null, v.explanation, v.extras);
}

export function deleteOption(q: Question, index: number): Question {
  const v = viewQuestion(q);
  if (index < 0 || index >= v.parsed.options.length) return q;
  const options = v.parsed.options.filter((_, i) => i !== index);
  const selected = new Set<number>();
  v.selected.forEach((i) => {
    if (i < index) selected.add(i);
    else if (i > index) selected.add(i - 1);
  });
  const touchesAnswer = v.selected.has(index);
  return withOptions(
    q,
    v.parsed,
    options,
    touchesAnswer ? { selected, extras: v.extras } : null,
    v.explanation,
    v.extras
  );
}

/** Re-letter options A, B, C… and keep the answer in sync. */
export function relabelOptions(q: Question): Question {
  const v = viewQuestion(q);
  const options = v.parsed.options.map((o, i) => ({ ...o, label: indexToLabel(i) }));
  return withOptions(
    q,
    v.parsed,
    options,
    { selected: v.selected, extras: v.extras },
    v.explanation,
    v.extras
  );
}

export function removeExtraAnswerLine(q: Question, index: number): Question {
  const v = viewQuestion(q);
  const extras = v.extras.filter((_, i) => i !== index);
  return {
    ...q,
    ground_truth_answer: buildAnswer(v.parsed.options, v.selected, extras, v.explanation),
  };
}

/** Any non-empty explanation replaces `[TODO]`; empty goes back to `[TODO]`. */
export function setExplanation(q: Question, text: string): Question {
  const exp = text.trimEnd() === "" ? TODO : text.trimEnd();
  const gt = q.ground_truth_answer;
  const m = /(^|\n)Explanation:[ \t]*/.exec(gt);
  // Only the explanation part is replaced; answer lines stay byte-for-byte intact.
  const next = m
    ? gt.slice(0, m.index + m[0].length) + exp
    : (gt === "" ? "" : gt.endsWith("\n") ? gt : gt + "\n") + "Explanation: " + exp;
  if (next === gt) return q;
  return { ...q, ground_truth_answer: next };
}

export function usedOptionIds(questions: Question[]): Set<string> {
  const s = new Set<string>();
  for (const q of questions) {
    for (const o of parseQuestion(q.question).options) s.add(o.id);
  }
  return s;
}

export function pickOptionId(used: Set<string>, seed: number): string {
  let n = 10000 + Math.floor(seed * 90000);
  while (used.has(String(n))) n = n >= 99999 ? 10000 : n + 1;
  return String(n);
}

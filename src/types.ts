/** Exact on-disk / export schema. Nothing else is ever exported. */
export interface Question {
  question_type: string;
  question: string;
  ground_truth_answer: string;
  source: string;
}

export const QUESTION_KEYS = [
  "question_type",
  "question",
  "ground_truth_answer",
  "source",
] as const;

export type QuestionKey = (typeof QUESTION_KEYS)[number];

/** In-memory wrapper: `uid` is a UI-only identity that is never exported. */
export interface Item {
  uid: string;
  data: Question;
}

/** Option as parsed out of the `question` string. */
export interface ParsedOption {
  id: string; // numeric ID, kept as the original string
  label: string; // e.g. "A"
  text: string;
}

export interface ParsedQuestion {
  stem: string;
  options: ParsedOption[];
  /** The original string ended with a newline after the last option. */
  trailingNewline: boolean;
  /** The original had an empty line before the first option. */
  leadingBlank: boolean;
}

export type SaveStatus =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; at: number }
  | { kind: "error"; message: string };

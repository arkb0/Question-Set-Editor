import type { ParsedOption } from "../types";
import { optionAnswerLine } from "./questionText";

export const TODO = "[TODO]";

const EXPLANATION_RE = /(^|\n)Explanation:[ \t]*/;

export interface ParsedAnswer {
  /** Non-blank lines before the `Explanation:` marker. */
  answerLines: string[];
  /** Raw text after `Explanation:`; null when the marker is absent. */
  explanation: string | null;
}

export function parseAnswer(gt: string): ParsedAnswer {
  const m = EXPLANATION_RE.exec(gt);
  let head = gt;
  let explanation: string | null = null;
  if (m) {
    head = gt.slice(0, m.index);
    explanation = gt.slice(m.index + m[0].length);
  }
  return {
    answerLines: head.split("\n").filter((l) => l.trim() !== ""),
    explanation,
  };
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

export interface Selection {
  /** Indices (into the options array) that are present in the answer. */
  selected: Set<number>;
  /** Answer lines that do not correspond to any option. Always preserved. */
  extras: string[];
}

export function resolveSelection(
  options: ParsedOption[],
  answerLines: string[]
): Selection {
  const used = new Array<boolean>(answerLines.length).fill(false);
  const selected = new Set<number>();
  options.forEach((o, idx) => {
    const seq = optionAnswerLine(o).split("\n").map(norm);
    for (let i = 0; i + seq.length <= answerLines.length; i++) {
      let ok = true;
      for (let k = 0; k < seq.length; k++) {
        if (used[i + k] || norm(answerLines[i + k]) !== seq[k]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        for (let k = 0; k < seq.length; k++) used[i + k] = true;
        selected.add(idx);
        break;
      }
    }
  });
  return { selected, extras: answerLines.filter((_, i) => !used[i]) };
}

/** Explanation as shown in the editor ("" when it is missing or [TODO]). */
export function explanationForEditor(explanation: string | null): string {
  if (explanation === null) return "";
  return explanation.trim() === TODO ? "" : explanation;
}

export function isExplanationTodo(explanation: string | null): boolean {
  return explanation === null || explanation.trim() === "" || explanation.trim() === TODO;
}

export function buildAnswer(
  options: ParsedOption[],
  selected: Set<number>,
  extras: string[],
  explanation: string | null
): string {
  const lines = [
    ...options.filter((_, i) => selected.has(i)).map(optionAnswerLine),
    ...extras,
  ];
  const exp = explanation === null || explanation.trim() === "" ? TODO : explanation;
  return (lines.length ? lines.join("\n") + "\n" : "") + "Explanation: " + exp;
}

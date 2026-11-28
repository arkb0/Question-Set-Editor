import type { Item, Question } from "../types";
import { normalizeQuestions } from "./validate";

const DATA_KEY = "examEditor.v1.data";
const CORRUPT_KEY = "examEditor.v1.unreadable";
const INDEX_KEY = "examEditor.v1.index";
const THEME_KEY = "examEditor.v1.theme";

let counter = 0;
export function newUid(): string {
  counter += 1;
  return `q${Date.now().toString(36)}${counter.toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

export function toItems(questions: Question[]): Item[] {
  return questions.map((data) => ({ uid: newUid(), data }));
}

export interface Boot {
  items: Item[];
  index: number;
  notice: string | null;
}

export function loadPersisted(): Boot {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    if (raw === null) return { items: [], index: 0, notice: null };
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      localStorage.setItem(CORRUPT_KEY, raw);
      return {
        items: [],
        index: 0,
        notice:
          "Saved data in this browser could not be read. A raw copy was kept in browser storage and will not be overwritten.",
      };
    }
    const result = normalizeQuestions(parsed);
    if (!result.ok) {
      localStorage.setItem(CORRUPT_KEY, raw);
      return {
        items: [],
        index: 0,
        notice: `Saved data was invalid (${result.error}) A raw copy was kept in browser storage.`,
      };
    }
    const idx = Number(localStorage.getItem(INDEX_KEY) ?? 0);
    return {
      items: toItems(result.report.questions),
      index: Number.isFinite(idx) ? idx : 0,
      notice: null,
    };
  } catch {
    return {
      items: [],
      index: 0,
      notice: "Browser storage is unavailable; changes cannot be autosaved. Use Export.",
    };
  }
}

/** Throws if storage is unavailable or full. */
export function persistQuestions(questions: Question[]): void {
  localStorage.setItem(DATA_KEY, JSON.stringify(questions));
}

export function persistIndex(index: number): void {
  try {
    localStorage.setItem(INDEX_KEY, String(index));
  } catch {
    /* non-critical */
  }
}

export type ThemePref = "system" | "light" | "dark";

export function loadTheme(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === "light" || v === "dark" || v === "system") return v;
  } catch {
    /* ignore */
  }
  return "system";
}

export function saveTheme(t: ThemePref): void {
  try {
    if (t === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, t);
  } catch {
    /* ignore */
  }
}

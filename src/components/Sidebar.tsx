import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { Item, Question } from "../types";
import { viewQuestion } from "../lib/questionOps";
import { isExplanationTodo } from "../lib/answerText";
import { Icon } from "./Icons";

interface Summary {
  preview: string;
  hay: string;
  todo: boolean;
  noAnswer: boolean;
}

const cache = new WeakMap<Question, Summary>();

function summarize(q: Question): Summary {
  let s = cache.get(q);
  if (s) return s;
  const v = viewQuestion(q);
  const flat = (t: string) => t.replace(/\s+/g, " ").trim();
  let preview = flat(v.parsed.stem) || flat(q.question);
  if (preview.length > 140) preview = preview.slice(0, 140).trimEnd() + "…";
  s = {
    preview,
    hay: `${q.question}\n${q.ground_truth_answer}\n${q.source}\n${q.question_type}`.toLowerCase(),
    todo: isExplanationTodo(v.explanation),
    noAnswer: v.selected.size === 0,
  };
  cache.set(q, s);
  return s;
}

interface Props {
  items: Item[];
  currentUid: string | null;
  onSelect: (uid: string) => void;
  onAdd: () => void;
}

export function Sidebar({ items, currentUid, onSelect, onAdd }: Props) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const listRef = useRef<HTMLUListElement>(null);

  const rows = useMemo(() => {
    const q = deferred.trim().toLowerCase();
    const all = items.map((it, i) => ({ it, n: i + 1, s: summarize(it.data) }));
    if (!q) return all;
    const terms = q.split(/\s+/);
    const num = /^#?(\d+)$/.exec(q);
    return all.filter(
      (r) =>
        (num && r.n === Number(num[1])) || terms.every((t) => r.s.hay.includes(t.replace(/^#/, "")))
    );
  }, [items, deferred]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>('[aria-current="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [currentUid, rows.length]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-line p-2">
        <div className="relative">
          <Icon
            name="search"
            size={14}
            className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            className="field !pl-7 !pr-7"
            placeholder="Search text, source, #number"
            aria-label="Search questions"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery("");
            }}
          />
          {query && (
            <button
              type="button"
              className="icon-btn absolute right-0.5 top-1/2 !size-6 -translate-y-1/2"
              aria-label="Clear search"
              onClick={() => setQuery("")}
            >
              <Icon name="x" size={13} />
            </button>
          )}
        </div>
        <p className="mt-1.5 px-0.5 text-xs text-muted" aria-live="polite">
          {deferred.trim()
            ? `${rows.length} of ${items.length} match`
            : `${items.length} question${items.length === 1 ? "" : "s"}`}
        </p>
      </div>

      <nav aria-label="Question index" className="min-h-0 flex-1 overflow-y-auto">
        {rows.length === 0 ? (
          <p className="p-3 text-sm text-muted">
            {items.length === 0 ? "No questions yet." : "No questions match."}
          </p>
        ) : (
          <ul ref={listRef}>
            {rows.map(({ it, n, s }) => {
              const active = it.uid === currentUid;
              return (
                <li key={it.uid} className="list-row border-b border-line/70">
                  <button
                    type="button"
                    onClick={() => onSelect(it.uid)}
                    aria-current={active ? "true" : undefined}
                    className={`flex w-full items-start gap-2 border-l-[3px] px-2 py-1.5 text-left hover:bg-surface-2 ${
                      active ? "border-gold bg-primary-soft" : "border-transparent"
                    }`}
                  >
                    <span className="w-8 shrink-0 pt-px text-right font-mono text-xs tabular-nums text-muted">
                      {n}
                    </span>
                    <span
                      className={`line-clamp-2 min-w-0 flex-1 break-words text-[13px] leading-snug ${
                        s.preview ? "" : "italic text-muted"
                      }`}
                    >
                      {s.preview || "(empty question)"}
                    </span>
                    <span className="flex shrink-0 items-center gap-1 pt-1">
                      {s.noAnswer && (
                        <span
                          className="size-2 rounded-full border border-muted"
                          title="No correct option selected"
                        >
                          <span className="sr-only">No correct option selected</span>
                        </span>
                      )}
                      {s.todo && (
                        <span className="size-2 rounded-full bg-gold" title="Explanation is [TODO]">
                          <span className="sr-only">Explanation is TODO</span>
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      <div className="flex items-center gap-2 border-t border-line p-2">
        <button type="button" className="btn flex-1" onClick={onAdd}>
          <Icon name="plus" /> New question
        </button>
      </div>
      <p className="flex items-center gap-3 border-t border-line px-3 py-1.5 text-[11px] text-muted">
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-gold" /> explanation TODO
        </span>
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-full border border-muted" /> no answer
        </span>
      </p>
    </div>
  );
}

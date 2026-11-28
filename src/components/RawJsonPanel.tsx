import { useEffect, useId, useMemo, useState } from "react";
import type { Item } from "../types";
import type { Actions } from "../state/store";
import { parseQuestionsJson, toExportJson, toExportObject } from "../lib/validate";
import { Icon } from "./Icons";
import { useConfirm } from "./ConfirmProvider";

type Scope = "current" | "all";

interface Props {
  items: Item[];
  current: Item | null;
  currentIndex: number;
  actions: Actions;
}

interface Message {
  kind: "error" | "ok";
  text: string;
  notes?: string[];
}

export function RawJsonPanel({ items, current, currentIndex, actions }: Props) {
  const confirm = useConfirm();
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<Scope>("current");
  const [draft, setDraft] = useState("");
  const [dirty, setDirty] = useState(false);
  const [target, setTarget] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  const effectiveScope: Scope = current ? scope : "all";

  const source = useMemo(() => {
    if (!open) return "";
    if (effectiveScope === "current" && current) {
      return JSON.stringify(toExportObject(current.data), null, 2);
    }
    return toExportJson(items.map((i) => i.data));
  }, [open, effectiveScope, current, items]);

  // Follow the live state until the user starts typing.
  useEffect(() => {
    if (!dirty) setDraft(source);
  }, [source, dirty]);

  const targetIndex = target ? items.findIndex((i) => i.uid === target) : -1;
  const foreignDraft =
    dirty && effectiveScope === "current" && target !== null && target !== current?.uid;

  const revert = () => {
    setDirty(false);
    setTarget(null);
    setMessage(null);
    setDraft(source);
  };

  const changeScope = async (next: Scope) => {
    if (next === scope) return;
    if (dirty) {
      const ok = await confirm({
        title: "Discard raw JSON edits?",
        danger: true,
        confirmLabel: "Discard edits",
        message: "Switching scope discards the unapplied changes in the raw JSON editor.",
      });
      if (!ok) return;
      setDirty(false);
      setTarget(null);
    }
    setMessage(null);
    setScope(next);
  };

  const apply = async () => {
    const res = parseQuestionsJson(draft);
    if (!res.ok) {
      setMessage({ kind: "error", text: res.error });
      return;
    }
    const { questions, warnings } = res.report;
    if (effectiveScope === "current") {
      if (questions.length !== 1) {
        setMessage({
          kind: "error",
          text: `This view edits one question, but ${questions.length} were found.`,
        });
        return;
      }
      const uid = target ?? current?.uid;
      if (!uid || !items.some((i) => i.uid === uid)) {
        setMessage({ kind: "error", text: "The question being edited no longer exists." });
        return;
      }
      actions.replaceOne(uid, questions[0]);
    } else {
      if (questions.length < items.length) {
        const ok = await confirm({
          title: "Apply raw JSON?",
          danger: true,
          confirmLabel: "Apply and remove",
          message: `The JSON has ${questions.length} question${
            questions.length === 1 ? "" : "s"
          } but ${items.length} exist. ${items.length - questions.length} will be removed.`,
        });
        if (!ok) return;
      }
      actions.replaceAll(questions, Math.max(0, currentIndex));
    }
    setDirty(false);
    setTarget(null);
    setMessage({
      kind: "ok",
      text: warnings.length ? "Applied, with notes:" : "Applied.",
      notes: warnings,
    });
  };

  // Used only to surface a precise syntax error before the user presses Apply.
  const liveError = useMemo(() => {
    if (!open || !dirty) return null;
    const r = parseQuestionsJson(draft);
    return r.ok ? null : r.error;
  }, [open, dirty, draft]);

  return (
    <section className="border-t border-line bg-surface">
      <div className="mx-auto max-w-3xl px-4">
        <button
          type="button"
          className="flex w-full items-center gap-1.5 py-2 text-left text-sm font-medium"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name={open ? "chevronDown" : "chevronRight"} />
          <Icon name="code" size={15} className="text-muted" />
          Raw JSON
          {dirty && <span className="text-xs font-normal text-muted">(unapplied edits)</span>}
        </button>

        {open && (
          <div id={panelId} className="pb-4">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <div role="radiogroup" aria-label="Raw JSON scope" className="flex overflow-hidden rounded-md border border-line-strong text-xs">
                {(["current", "all"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={effectiveScope === s}
                    disabled={s === "current" && !current}
                    onClick={() => changeScope(s)}
                    className={`h-7 px-2.5 ${
                      effectiveScope === s
                        ? "bg-primary text-on-primary"
                        : "bg-surface text-muted hover:bg-surface-2 hover:text-fg"
                    } disabled:opacity-40`}
                  >
                    {s === "current" ? "This question" : `All (${items.length})`}
                  </button>
                ))}
              </div>
              <div className="ml-auto flex gap-1.5">
                <button type="button" className="btn !h-7 text-xs" onClick={revert} disabled={!dirty}>
                  Revert
                </button>
                <button
                  type="button"
                  className="btn btn-primary !h-7 text-xs"
                  onClick={apply}
                  disabled={!dirty || !!liveError}
                >
                  Apply
                </button>
              </div>
            </div>

            {foreignDraft && (
              <p className="mb-2 rounded-md border border-gold/70 bg-gold-soft px-2 py-1 text-xs">
                These unapplied edits belong to question {targetIndex + 1}; Apply will update that question.
              </p>
            )}

            <textarea
              aria-label="Raw JSON"
              spellCheck={false}
              className="field h-80 resize-y font-mono text-xs leading-relaxed"
              value={draft}
              onChange={(e) => {
                if (!dirty) setTarget(effectiveScope === "current" ? current?.uid ?? null : null);
                setDirty(true);
                setMessage(null);
                setDraft(e.target.value);
              }}
            />

            <div aria-live="polite" className="mt-1.5 text-xs">
              {liveError && <p className="break-words text-danger">{liveError}</p>}
              {message && (
                <div className={message.kind === "error" ? "text-danger" : "text-ok"}>
                  <p className="break-words">{message.text}</p>
                  {message.notes && message.notes.length > 0 && (
                    <ul className="mt-1 list-disc pl-5 text-fg">
                      {message.notes.map((n, i) => (
                        <li key={i} className="break-words">
                          {n}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
            <p className="mt-1 text-xs text-muted">
              Edits here are applied only when you press Apply. The schema is exactly{" "}
              <code className="font-mono">question_type</code>, <code className="font-mono">question</code>,{" "}
              <code className="font-mono">ground_truth_answer</code>, <code className="font-mono">source</code>.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

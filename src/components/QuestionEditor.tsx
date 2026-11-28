import { useMemo } from "react";
import type { Item } from "../types";
import type { Actions } from "../state/store";
import { viewQuestion } from "../lib/questionOps";
import { explanationForEditor } from "../lib/answerText";
import { labelsAreSequential } from "../lib/questionText";
import { AutoTextarea } from "./AutoTextarea";
import { OptionRow } from "./OptionRow";
import { RichTextEditor } from "./RichTextEditor";
import { Icon } from "./Icons";
import { useConfirm } from "./ConfirmProvider";

interface Props {
  item: Item;
  index: number;
  total: number;
  questionTypes: string[];
  actions: Actions;
}

const clip = (s: string, n = 140) => (s.length > n ? s.slice(0, n).trimEnd() + "…" : s);

export function QuestionEditor({ item, index, total, questionTypes, actions }: Props) {
  const confirm = useConfirm();
  const { uid, data } = item;
  const view = useMemo(() => viewQuestion(data), [data]);
  const { parsed, selected, extras } = view;
  const correct = parsed.options.filter((_, i) => selected.has(i)).map((o) => o.label);

  const onDeleteQuestion = async () => {
    const ok = await confirm({
      title: `Delete question ${index + 1}?`,
      danger: true,
      confirmLabel: "Delete question",
      message: (
        <>
          <p className="break-words text-muted">
            “{clip(parsed.stem.trim() || data.question.trim() || "(empty question)")}”
          </p>
          <p className="mt-2">
            The whole question, including its {parsed.options.length} option
            {parsed.options.length === 1 ? "" : "s"}, answer and explanation, will be removed.
          </p>
        </>
      ),
    });
    if (ok) actions.deleteQuestion(uid);
  };

  const onDeleteOption = async (i: number) => {
    const o = parsed.options[i];
    const ok = await confirm({
      title: `Delete option (${o.label})?`,
      danger: true,
      confirmLabel: "Delete option",
      message: (
        <>
          <p className="break-words text-muted">“{clip(o.text || "(empty option)")}”</p>
          {selected.has(i) && (
            <p className="mt-2">
              This option is marked as correct; its line will also be removed from the answer.
            </p>
          )}
        </>
      ),
    });
    if (ok) actions.deleteOption(uid, i);
  };

  const onRemoveExtra = async (i: number) => {
    const ok = await confirm({
      title: "Remove answer line?",
      danger: true,
      confirmLabel: "Remove line",
      message: (
        <>
          <p className="break-words text-muted">“{clip(extras[i])}”</p>
          <p className="mt-2">
            This line does not match any option. It is kept in the answer until you remove it.
          </p>
        </>
      ),
    });
    if (ok) actions.removeExtra(uid, i);
  };

  const expId = `exp-${uid}`;
  const expLabelId = `exp-label-${uid}`;

  return (
    <div className="flex min-h-0 flex-col">
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b border-line bg-bg/95 px-4 py-2 backdrop-blur">
        <h2 className="mr-auto text-sm font-semibold tabular-nums" aria-live="polite">
          Question {index + 1}
          <span className="font-normal text-muted"> of {total}</span>
        </h2>
        <div className="flex items-center gap-1" role="group" aria-label="Navigate questions">
          <button
            type="button"
            className="btn"
            onClick={() => actions.step(-1)}
            disabled={index <= 0}
            title="Previous question"
          >
            <Icon name="chevronLeft" /> Prev
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => actions.step(1)}
            disabled={index >= total - 1}
            title="Next question"
          >
            Next <Icon name="chevronRight" />
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" className="btn" onClick={actions.addQuestion} title="Add a question after this one">
            <Icon name="plus" /> Add
          </button>
          <button type="button" className="btn btn-danger" onClick={onDeleteQuestion}>
            <Icon name="trash" /> Delete
          </button>
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor={`type-${uid}`}>
              question_type
            </label>
            <input
              id={`type-${uid}`}
              className="field"
              list="question-types"
              value={data.question_type}
              onChange={(e) => actions.setField(uid, "question_type", e.target.value)}
            />
            <datalist id="question-types">
              {questionTypes.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="label" htmlFor={`source-${uid}`}>
              source
            </label>
            <input
              id={`source-${uid}`}
              className="field"
              value={data.source}
              onChange={(e) => actions.setField(uid, "source", e.target.value)}
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor={`stem-${uid}`}>
            Question stem
          </label>
          <AutoTextarea
            id={`stem-${uid}`}
            className="field min-h-10 text-[15px]"
            value={parsed.stem}
            placeholder="Question text"
            onChange={(e) => actions.setStem(uid, e.target.value)}
          />
        </div>

        <section aria-labelledby={`opts-${uid}`}>
          <div className="mb-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <h3 id={`opts-${uid}`} className="label !mb-0">
              Options <span className="font-normal normal-case">({parsed.options.length})</span>
            </h3>
            <span className="text-xs text-muted" aria-live="polite">
              Correct: {correct.length ? correct.map((l) => `(${l})`).join(" ") : "none selected"}
            </span>
            {parsed.options.length > 0 && !labelsAreSequential(parsed.options) && (
              <button
                type="button"
                className="ml-auto text-xs text-accent underline underline-offset-2 hover:no-underline"
                onClick={() => actions.relabel(uid)}
                title="Rename labels to (A), (B), (C)… and update the answer text accordingly"
              >
                Re-letter A, B, C…
              </button>
            )}
          </div>

          {parsed.options.length === 0 ? (
            <p className="rounded-md border border-dashed border-line-strong px-3 py-3 text-sm text-muted">
              No options detected in this question. Options are lines of the form{" "}
              <code className="font-mono text-xs">(12345): (A) text</code>.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {parsed.options.map((o, i) => (
                <OptionRow
                  key={`${i}-${o.id}`}
                  option={o}
                  checked={selected.has(i)}
                  onToggle={() => actions.toggleOption(uid, i)}
                  onTextChange={(t) => actions.editOption(uid, i, t)}
                  onDelete={() => onDeleteOption(i)}
                />
              ))}
            </ul>
          )}

          <button type="button" className="btn mt-2" onClick={() => actions.addOption(uid)}>
            <Icon name="plus" /> Add option
          </button>

          {extras.length > 0 && (
            <div
              className="mt-3 rounded-md border border-gold/70 bg-gold-soft px-3 py-2"
              role="group"
              aria-label="Answer lines not matching any option"
            >
              <p className="flex items-center gap-1.5 text-xs font-medium">
                <Icon name="alert" size={14} /> Answer lines that match no option (kept as-is)
              </p>
              <ul className="mt-1 space-y-1">
                {extras.map((l, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="min-w-0 flex-1 whitespace-pre-wrap break-words">{l}</span>
                    <button
                      type="button"
                      className="icon-btn !size-6 !text-fg"
                      aria-label="Remove this answer line"
                      title="Remove this line"
                      onClick={() => onRemoveExtra(i)}
                    >
                      <Icon name="x" size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <div>
          <label className="label" id={expLabelId} htmlFor={expId}>
            Explanation
          </label>
          <RichTextEditor
            key={uid}
            id={expId}
            labelledBy={expLabelId}
            value={explanationForEditor(view.explanation)}
            placeholder="Empty — saved as [TODO]"
            onChange={(t) => actions.setExplanation(uid, t)}
          />
        </div>
      </div>
    </div>
  );
}

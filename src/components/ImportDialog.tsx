import type { ParseResult } from "../lib/validate";
import { Modal } from "./Modal";

interface Props {
  fileName: string;
  result: ParseResult;
  existingCount: number;
  onReplace: () => void;
  onAppend: () => void;
  onClose: () => void;
}

export function ImportDialog({ fileName, result, existingCount, onReplace, onAppend, onClose }: Props) {
  if (!result.ok) {
    return (
      <Modal
        title="Import failed"
        onClose={onClose}
        initialFocus="[data-close]"
        footer={
          <button type="button" data-close className="btn btn-primary" onClick={onClose}>
            Close
          </button>
        }
      >
        <p className="break-words">
          <span className="font-mono text-xs">{fileName}</span> could not be imported. Your current
          questions were not changed.
        </p>
        <p className="mt-2 break-words rounded-md border border-danger/50 bg-danger-soft px-2 py-1.5 text-danger">
          {result.error}
        </p>
      </Modal>
    );
  }

  const { questions, warnings } = result.report;
  return (
    <Modal
      title="Import JSON"
      wide
      onClose={onClose}
      initialFocus="[data-cancel]"
      footer={
        <>
          <button type="button" data-cancel className="btn" onClick={onClose}>
            Cancel
          </button>
          {existingCount > 0 && (
            <button type="button" className="btn" onClick={onAppend}>
              Append {questions.length} to existing
            </button>
          )}
          <button
            type="button"
            className={`btn ${existingCount > 0 ? "btn-danger-solid" : "btn-primary"}`}
            onClick={onReplace}
          >
            {existingCount > 0
              ? `Replace ${existingCount} existing question${existingCount === 1 ? "" : "s"}`
              : "Import"}
          </button>
        </>
      }
    >
      <p className="break-words">
        <span className="font-mono text-xs">{fileName}</span> contains{" "}
        <strong>
          {questions.length} question{questions.length === 1 ? "" : "s"}
        </strong>
        .
      </p>
      {existingCount > 0 && (
        <p className="mt-2 text-muted">
          You currently have {existingCount} question{existingCount === 1 ? "" : "s"}. Replacing
          discards them — export first if you need a copy.
        </p>
      )}
      {warnings.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            {warnings.length} note{warnings.length === 1 ? "" : "s"} on the file
          </p>
          <ul className="mt-1 max-h-48 list-disc space-y-0.5 overflow-y-auto rounded-md border border-gold/70 bg-gold-soft py-2 pl-6 pr-2 text-xs">
            {warnings.map((w, i) => (
              <li key={i} className="break-words">
                {w}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}

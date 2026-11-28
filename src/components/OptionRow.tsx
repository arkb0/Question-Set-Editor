import { AutoTextarea } from "./AutoTextarea";
import { Icon } from "./Icons";
import type { ParsedOption } from "../types";

interface Props {
  option: ParsedOption;
  checked: boolean;
  onToggle: () => void;
  onTextChange: (text: string) => void;
  onDelete: () => void;
}

export function OptionRow({ option, checked, onToggle, onTextChange, onDelete }: Props) {
  return (
    <li
      className={`group flex items-start gap-2 rounded-md border px-2 py-1.5 ${
        checked
          ? "border-ok/60 bg-ok-soft"
          : "border-line bg-surface hover:border-line-strong"
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        aria-label={`Option ${option.label} is a correct answer`}
        className="mt-1.5 size-4 shrink-0 cursor-pointer"
        style={{ accentColor: "var(--ok)" }}
      />
      <span
        className="mt-1 w-7 shrink-0 text-sm font-semibold tabular-nums"
        title={`Label ${option.label}`}
      >
        ({option.label})
      </span>
      <AutoTextarea
        aria-label={`Option ${option.label} text`}
        value={option.text}
        placeholder="Option text"
        onChange={(e) => onTextChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
        className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1.5 py-1 text-sm text-fg placeholder:text-muted/80 hover:border-line-strong focus:border-accent focus:bg-surface focus:outline-none"
      />
      <span
        className="mt-1.5 hidden shrink-0 font-mono text-xs text-muted sm:inline"
        title="Option ID (preserved)"
      >
        #{option.id}
      </span>
      <button
        type="button"
        className="icon-btn !size-7 shrink-0"
        aria-label={`Delete option ${option.label}`}
        title="Delete option"
        onClick={onDelete}
      >
        <Icon name="trash" size={15} />
      </button>
    </li>
  );
}

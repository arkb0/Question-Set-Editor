import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { htmlToMarkdown, markdownToHtml, roundTrips } from "../lib/richText";
import { Icon } from "./Icons";
import { AutoTextarea } from "./AutoTextarea";

interface Props {
  id: string;
  labelledBy: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}

function insertPlain(el: HTMLElement, text: string) {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  if (!el.contains(range.commonAncestorContainer)) return;
  range.deleteContents();
  const frag = document.createDocumentFragment();
  let last: Node | null = null;
  text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .forEach((part, i) => {
      if (i > 0) {
        last = document.createElement("br");
        frag.appendChild(last);
      }
      if (part) {
        last = document.createTextNode(part);
        frag.appendChild(last);
      }
    });
  range.insertNode(frag);
  if (last) {
    range.setStartAfter(last);
    range.collapse(true);
    sel.removeAllRanges();
    sel.addRange(range);
  }
  // Keep a caret placeholder after a trailing line break.
  const lc = el.lastChild;
  if (lc && lc.nodeName === "BR" && lc.previousSibling?.nodeName !== "BR") {
    el.appendChild(document.createElement("br"));
  }
}

/**
 * Minimal rich-text editor (bold / italic) whose value is the Markdown-subset text
 * stored in the explanation. Falls back to a plain textarea for text that cannot be
 * represented losslessly.
 */
export function RichTextEditor({ id, labelledBy, value, placeholder, onChange }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const emitted = useRef<string | null>(null);
  const [rich] = useState(() => roundTrips(value));
  const [empty, setEmpty] = useState(value === "");
  const [marks, setMarks] = useState({ bold: false, italic: false });

  const sync = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const md = htmlToMarkdown(el);
    emitted.current = md;
    setEmpty(md === "" && el.textContent === "");
    onChange(md);
  }, [onChange]);

  // Push external value changes (e.g. raw JSON edits) into the DOM, never while typing.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !rich) return;
    if (emitted.current !== null && value.trimEnd() === emitted.current.trimEnd()) return;
    if (emitted.current === null || value !== emitted.current) {
      el.innerHTML = markdownToHtml(value);
      emitted.current = value;
      setEmpty(value === "");
    }
  }, [value, rich]);

  useEffect(() => {
    if (!rich) return;
    const onSel = () => {
      const el = ref.current;
      const sel = window.getSelection();
      if (!el || !sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) return;
      setMarks({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
      });
    };
    document.addEventListener("selectionchange", onSel);
    return () => document.removeEventListener("selectionchange", onSel);
  }, [rich]);

  const exec = (cmd: "bold" | "italic") => {
    ref.current?.focus();
    document.execCommand(cmd);
    sync();
  };

  if (!rich) {
    return (
      <div>
        <AutoTextarea
          id={id}
          aria-labelledby={labelledBy}
          className="field min-h-20"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
        <p className="mt-1 text-xs text-muted">
          This explanation contains markup characters that cannot be shown as formatting without
          changing the text, so it is edited as plain text.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-md border border-line-strong bg-surface focus-within:border-accent focus-within:shadow-[0_0_0_2px_color-mix(in_srgb,var(--accent)_35%,transparent)]">
      <div
        role="toolbar"
        aria-label="Explanation formatting"
        className="flex items-center gap-0.5 border-b border-line px-1 py-0.5"
      >
        <button
          type="button"
          className="icon-btn !size-7"
          aria-label="Bold"
          title="Bold (Ctrl/Cmd+B)"
          aria-pressed={marks.bold}
          style={marks.bold ? { background: "var(--primary-soft)", color: "var(--fg)" } : undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec("bold")}
        >
          <Icon name="bold" size={14} />
        </button>
        <button
          type="button"
          className="icon-btn !size-7"
          aria-label="Italic"
          title="Italic (Ctrl/Cmd+I)"
          aria-pressed={marks.italic}
          style={marks.italic ? { background: "var(--primary-soft)", color: "var(--fg)" } : undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => exec("italic")}
        >
          <Icon name="italic" size={14} />
        </button>
        <span className="ml-auto pr-1.5 text-xs text-muted">
          Stored as text: **bold**, *italic*
        </span>
      </div>
      <div className="relative">
        {empty && placeholder && (
          <span className="pointer-events-none absolute left-2 top-1.5 text-sm text-muted/80">
            {placeholder}
          </span>
        )}
        <div
          id={id}
          ref={ref}
          role="textbox"
          aria-multiline="true"
          aria-labelledby={labelledBy}
          contentEditable
          suppressContentEditableWarning
          spellCheck
          className="rte min-h-24 px-2 py-1.5 text-sm"
          onInput={sync}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              if (ref.current) {
                insertPlain(ref.current, "\n");
                sync();
              }
            }
          }}
          onPaste={(e) => {
            e.preventDefault();
            const text = e.clipboardData.getData("text/plain");
            if (ref.current && text) {
              insertPlain(ref.current, text);
              sync();
            }
          }}
        />
      </div>
    </div>
  );
}

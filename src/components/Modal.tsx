import { useEffect, useId, useRef, type ReactNode } from "react";

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer: ReactNode;
  /** Query selector for the element to focus on open. Defaults to the dialog itself. */
  initialFocus?: string;
  wide?: boolean;
}

/** Accessible modal built on the native <dialog> (focus trap + Esc handling). */
export function Modal({ title, onClose, children, footer, initialFocus, wide }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (!d.open) d.showModal();
    if (initialFocus) d.querySelector<HTMLElement>(initialFocus)?.focus();
    return () => {
      if (d.open) d.close();
    };
  }, [initialFocus]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={`m-auto w-[calc(100%-2rem)] ${
        wide ? "max-w-2xl" : "max-w-md"
      } rounded-lg border border-line-strong bg-surface p-0 text-fg shadow-xl`}
    >
      <div className="p-4">
        <h2 id={titleId} className="text-base font-semibold">
          {title}
        </h2>
        <div className="mt-2 text-sm">{children}</div>
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-surface-2/60 px-4 py-3">
        {footer}
      </div>
    </dialog>
  );
}

import type { SaveStatus } from "../types";
import type { ThemePref } from "../lib/storage";
import { Icon, type IconName } from "./Icons";

interface Props {
  status: SaveStatus;
  hasData: boolean;
  theme: ThemePref;
  onTheme: (t: ThemePref) => void;
  onImportClick: () => void;
  onExport: () => void;
  onToggleSidebar: () => void;
  sidebarOpen: boolean;
}

const themes: { value: ThemePref; label: string; icon: IconName }[] = [
  { value: "system", label: "System", icon: "monitor" },
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
];

function SaveIndicator({ status }: { status: SaveStatus }) {
  let text = "Autosave on";
  let dot = "bg-muted/60";
  if (status.kind === "saving") {
    text = "Saving…";
    dot = "bg-gold";
  } else if (status.kind === "saved") {
    text = `Saved ${new Date(status.at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`;
    dot = "bg-ok";
  } else if (status.kind === "error") {
    text = "Not saved — storage error";
    dot = "bg-danger";
  }
  return (
    <span
      role="status"
      aria-live="polite"
      title={status.kind === "error" ? status.message : "Changes are saved automatically in this browser"}
      className={`flex items-center gap-1.5 whitespace-nowrap text-xs ${
        status.kind === "error" ? "font-medium text-danger" : "text-muted"
      }`}
    >
      <span className={`size-2 rounded-full ${dot}`} aria-hidden="true" />
      {text}
    </span>
  );
}

export function Header({
  status,
  hasData,
  theme,
  onTheme,
  onImportClick,
  onExport,
  onToggleSidebar,
  sidebarOpen,
}: Props) {
  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-surface px-2 sm:px-3">
      <button
        type="button"
        className="icon-btn md:hidden"
        aria-label={sidebarOpen ? "Hide question list" : "Show question list"}
        aria-expanded={sidebarOpen}
        onClick={onToggleSidebar}
      >
        <Icon name="menu" size={18} />
      </button>
      <h1 className="truncate text-sm font-semibold">Exam Question Editor</h1>

      <div className="ml-auto flex items-center gap-2">
        <SaveIndicator status={status} />
        <span className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden="true" />
        <button type="button" className="btn" onClick={onImportClick}>
          <Icon name="upload" />
          <span className="hidden sm:inline">Import</span>
        </button>
        <button type="button" className="btn" onClick={onExport} disabled={!hasData}>
          <Icon name="download" />
          <span className="hidden sm:inline">Export</span>
        </button>
        <div
          role="radiogroup"
          aria-label="Colour theme"
          className="flex overflow-hidden rounded-md border border-line-strong"
        >
          {themes.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={theme === t.value}
              aria-label={`${t.label} theme`}
              title={`${t.label} theme`}
              onClick={() => onTheme(t.value)}
              className={`inline-flex size-8 items-center justify-center ${
                theme === t.value
                  ? "bg-primary text-on-primary"
                  : "bg-surface text-muted hover:bg-surface-2 hover:text-fg"
              }`}
            >
              <Icon name={t.icon} size={15} />
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

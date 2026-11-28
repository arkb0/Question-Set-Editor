import { useEffect, useMemo, useRef, useState } from "react";
import { useQuestionStore } from "./state/store";
import { useAutosave } from "./hooks/useAutosave";
import { useTheme } from "./hooks/useTheme";
import { parseQuestionsJson, toExportJson, type ParseResult } from "./lib/validate";
import { ConfirmProvider } from "./components/ConfirmProvider";
import { Header } from "./components/Header";
import { Sidebar } from "./components/Sidebar";
import { QuestionEditor } from "./components/QuestionEditor";
import { RawJsonPanel } from "./components/RawJsonPanel";
import { ImportDialog } from "./components/ImportDialog";
import { Icon } from "./components/Icons";

interface PendingImport {
  fileName: string;
  result: ParseResult;
}

function exportFileName(sources: string[]): string {
  const uniq = Array.from(new Set(sources.filter((s) => s.trim() !== "")));
  if (uniq.length === 1 && /^[^\\/:*?"<>|]+\.json$/i.test(uniq[0])) return uniq[0];
  return "questions.json";
}

function Editor() {
  const { state, actions, current, currentIndex, bootNotice } = useQuestionStore();
  const status = useAutosave(state.items, currentIndex);
  const { pref, setPref } = useTheme();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pending, setPending] = useState<PendingImport | null>(null);
  const [notice, setNotice] = useState<string | null>(bootNotice);
  const fileRef = useRef<HTMLInputElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  const questionTypes = useMemo(
    () => Array.from(new Set(state.items.map((i) => i.data.question_type).filter(Boolean))),
    [state.items]
  );

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [state.currentUid]);

  const importFile = async (file: File) => {
    let text: string;
    try {
      text = await file.text();
    } catch {
      setPending({ fileName: file.name, result: { ok: false, error: "The file could not be read." } });
      return;
    }
    const result = parseQuestionsJson(text);
    if (result.ok && state.items.length === 0 && result.report.warnings.length === 0) {
      actions.replaceAll(result.report.questions);
      return;
    }
    setPending({ fileName: file.name, result });
  };

  const exportJson = () => {
    const json = toExportJson(state.items.map((i) => i.data));
    const url = URL.createObjectURL(new Blob([json + "\n"], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFileName(state.items.map((i) => i.data.source));
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const hasData = state.items.length > 0;

  return (
    <div
      className="flex h-dvh flex-col"
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) e.preventDefault();
      }}
      onDrop={(e) => {
        const f = e.dataTransfer.files?.[0];
        if (f) {
          e.preventDefault();
          void importFile(f);
        }
      }}
    >
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        tabIndex={-1}
        aria-label="Import JSON file"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void importFile(f);
          e.target.value = "";
        }}
      />
      <Header
        status={status}
        hasData={hasData}
        theme={pref}
        onTheme={setPref}
        onImportClick={() => fileRef.current?.click()}
        onExport={exportJson}
        onToggleSidebar={() => setSidebarOpen((o) => !o)}
        sidebarOpen={sidebarOpen}
      />

      {notice && (
        <div
          role="alert"
          className="flex items-start gap-2 border-b border-gold/70 bg-gold-soft px-3 py-1.5 text-sm"
        >
          <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
          <span className="min-w-0 flex-1 break-words">{notice}</span>
          <button type="button" className="icon-btn !size-6" aria-label="Dismiss" onClick={() => setNotice(null)}>
            <Icon name="x" size={14} />
          </button>
        </div>
      )}

      <div className="relative flex min-h-0 flex-1">
        {sidebarOpen && (
          <div
            className="absolute inset-0 z-20 bg-black/40 md:hidden"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}
        <aside
          className={`absolute inset-y-0 left-0 z-30 w-80 max-w-[85vw] border-r border-line bg-surface md:static md:z-auto md:block md:w-72 lg:w-80 md:max-w-none ${
            sidebarOpen ? "block" : "hidden"
          }`}
          aria-label="Questions"
        >
          <Sidebar
            items={state.items}
            currentUid={state.currentUid}
            onSelect={(uid) => {
              actions.select(uid);
              setSidebarOpen(false);
            }}
            onAdd={() => {
              actions.addQuestion();
              setSidebarOpen(false);
            }}
          />
        </aside>

        <main ref={mainRef} className="min-w-0 flex-1 overflow-y-auto">
          {current ? (
            <QuestionEditor
              item={current}
              index={currentIndex}
              total={state.items.length}
              questionTypes={questionTypes}
              actions={actions}
            />
          ) : (
            <div className="mx-auto max-w-3xl px-4 py-10">
              <h2 className="text-base font-semibold">No questions loaded</h2>
              <p className="mt-1 text-muted">
                Import a JSON file (or drop it on this window), paste JSON in the Raw JSON panel, or start from scratch.
              </p>
              <div className="mt-3 flex gap-2">
                <button type="button" className="btn btn-primary" onClick={() => fileRef.current?.click()}>
                  <Icon name="upload" /> Import JSON
                </button>
                <button type="button" className="btn" onClick={actions.addQuestion}>
                  <Icon name="plus" /> New question
                </button>
              </div>
            </div>
          )}
          <RawJsonPanel
            items={state.items}
            current={current}
            currentIndex={currentIndex}
            actions={actions}
          />
        </main>
      </div>

      {pending && (
        <ImportDialog
          fileName={pending.fileName}
          result={pending.result}
          existingCount={state.items.length}
          onClose={() => setPending(null)}
          onReplace={() => {
            if (pending.result.ok) actions.replaceAll(pending.result.report.questions);
            setPending(null);
          }}
          onAppend={() => {
            if (pending.result.ok) actions.append(pending.result.report.questions);
            setPending(null);
          }}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ConfirmProvider>
      <Editor />
    </ConfirmProvider>
  );
}

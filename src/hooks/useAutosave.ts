import { useCallback, useEffect, useRef, useState } from "react";
import type { Item, SaveStatus } from "../types";
import { persistIndex, persistQuestions } from "../lib/storage";

const DEBOUNCE_MS = 500;

/**
 * Debounced autosave of the question list to localStorage.
 * Saves immediately when the tab is hidden / closed.
 */
export function useAutosave(items: Item[], currentIndex: number): SaveStatus {
  const [status, setStatus] = useState<SaveStatus>({ kind: "idle" });
  const latest = useRef(items);
  const dirty = useRef(false);
  const first = useRef(true);
  const timer = useRef<number | undefined>(undefined);

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    if (!dirty.current) return;
    try {
      persistQuestions(latest.current.map((i) => i.data));
      dirty.current = false;
      setStatus({ kind: "saved", at: Date.now() });
    } catch (e) {
      setStatus({
        kind: "error",
        message:
          e instanceof Error ? e.message : "Could not write to browser storage.",
      });
    }
  }, []);

  useEffect(() => {
    latest.current = items;
    if (first.current) {
      first.current = false;
      return;
    }
    dirty.current = true;
    setStatus({ kind: "saving" });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, DEBOUNCE_MS);
  }, [items, flush]);

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [flush]);

  useEffect(() => {
    persistIndex(currentIndex);
  }, [currentIndex]);

  return status;
}

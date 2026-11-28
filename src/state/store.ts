import { useMemo, useReducer, useState } from "react";
import type { Item, Question } from "../types";
import { loadPersisted, newUid, toItems } from "../lib/storage";
import {
  addOption,
  deleteOption,
  editOptionText,
  pickOptionId,
  relabelOptions,
  removeExtraAnswerLine,
  setExplanation,
  setStem,
  toggleOption,
  usedOptionIds,
} from "../lib/questionOps";

export interface State {
  items: Item[];
  currentUid: string | null;
}

type Action =
  | { type: "replaceAll"; items: Item[]; keepIndex?: number }
  | { type: "append"; items: Item[] }
  | { type: "select"; uid: string }
  | { type: "step"; delta: number }
  | { type: "setField"; uid: string; field: "question_type" | "source"; value: string }
  | { type: "setStem"; uid: string; stem: string }
  | { type: "toggleOption"; uid: string; index: number }
  | { type: "editOption"; uid: string; index: number; text: string }
  | { type: "addOption"; uid: string; seed: number }
  | { type: "deleteOption"; uid: string; index: number }
  | { type: "relabel"; uid: string }
  | { type: "removeExtra"; uid: string; index: number }
  | { type: "setExplanation"; uid: string; text: string }
  | { type: "addQuestion"; newUid: string }
  | { type: "deleteQuestion"; uid: string }
  | { type: "replaceOne"; uid: string; data: Question };

function update(state: State, uid: string, fn: (q: Question) => Question): State {
  let changed = false;
  const items = state.items.map((it) => {
    if (it.uid !== uid) return it;
    const data = fn(it.data);
    if (data === it.data) return it;
    changed = true;
    return { uid: it.uid, data };
  });
  return changed ? { ...state, items } : state;
}

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case "replaceAll": {
      const i = Math.min(Math.max(0, a.keepIndex ?? 0), a.items.length - 1);
      return { items: a.items, currentUid: a.items[i]?.uid ?? null };
    }
    case "append": {
      const items = [...state.items, ...a.items];
      return { items, currentUid: state.currentUid ?? items[0]?.uid ?? null };
    }
    case "select":
      return state.items.some((i) => i.uid === a.uid) ? { ...state, currentUid: a.uid } : state;
    case "step": {
      if (state.items.length === 0) return state;
      const i = state.items.findIndex((it) => it.uid === state.currentUid);
      const n = Math.min(state.items.length - 1, Math.max(0, (i < 0 ? 0 : i) + a.delta));
      return { ...state, currentUid: state.items[n].uid };
    }
    case "setField":
      return update(state, a.uid, (q) =>
        q[a.field] === a.value ? q : { ...q, [a.field]: a.value }
      );
    case "setStem":
      return update(state, a.uid, (q) => setStem(q, a.stem));
    case "toggleOption":
      return update(state, a.uid, (q) => toggleOption(q, a.index));
    case "editOption":
      return update(state, a.uid, (q) => editOptionText(q, a.index, a.text));
    case "addOption": {
      const used = usedOptionIds(state.items.map((i) => i.data));
      const id = pickOptionId(used, a.seed);
      return update(state, a.uid, (q) => addOption(q, id));
    }
    case "deleteOption":
      return update(state, a.uid, (q) => deleteOption(q, a.index));
    case "relabel":
      return update(state, a.uid, relabelOptions);
    case "removeExtra":
      return update(state, a.uid, (q) => removeExtraAnswerLine(q, a.index));
    case "setExplanation":
      return update(state, a.uid, (q) => setExplanation(q, a.text));
    case "addQuestion": {
      const idx = state.items.findIndex((it) => it.uid === state.currentUid);
      const ref = idx >= 0 ? state.items[idx].data : null;
      const item: Item = {
        uid: a.newUid,
        data: {
          question_type: ref?.question_type ?? "exam-like",
          question: "",
          ground_truth_answer: "Explanation: [TODO]",
          source: ref?.source ?? "",
        },
      };
      const items = [...state.items];
      items.splice(idx >= 0 ? idx + 1 : items.length, 0, item);
      return { items, currentUid: item.uid };
    }
    case "deleteQuestion": {
      const idx = state.items.findIndex((it) => it.uid === a.uid);
      if (idx < 0) return state;
      const items = state.items.filter((it) => it.uid !== a.uid);
      let currentUid = state.currentUid;
      if (currentUid === a.uid) {
        currentUid = (items[idx] ?? items[idx - 1] ?? null)?.uid ?? null;
      }
      return { items, currentUid };
    }
    case "replaceOne":
      return update(state, a.uid, () => a.data);
  }
}

export function useQuestionStore() {
  const [boot] = useState(loadPersisted);
  const [state, dispatch] = useReducer(reducer, boot, (b): State => {
    const i = Math.min(Math.max(0, b.index), Math.max(0, b.items.length - 1));
    return { items: b.items, currentUid: b.items[i]?.uid ?? null };
  });

  const actions = useMemo(
    () => ({
      replaceAll: (qs: Question[], keepIndex?: number) =>
        dispatch({ type: "replaceAll", items: toItems(qs), keepIndex }),
      append: (qs: Question[]) => dispatch({ type: "append", items: toItems(qs) }),
      select: (uid: string) => dispatch({ type: "select", uid }),
      step: (delta: number) => dispatch({ type: "step", delta }),
      setField: (uid: string, field: "question_type" | "source", value: string) =>
        dispatch({ type: "setField", uid, field, value }),
      setStem: (uid: string, stem: string) => dispatch({ type: "setStem", uid, stem }),
      toggleOption: (uid: string, index: number) =>
        dispatch({ type: "toggleOption", uid, index }),
      editOption: (uid: string, index: number, text: string) =>
        dispatch({ type: "editOption", uid, index, text }),
      addOption: (uid: string) => dispatch({ type: "addOption", uid, seed: Math.random() }),
      deleteOption: (uid: string, index: number) =>
        dispatch({ type: "deleteOption", uid, index }),
      relabel: (uid: string) => dispatch({ type: "relabel", uid }),
      removeExtra: (uid: string, index: number) =>
        dispatch({ type: "removeExtra", uid, index }),
      setExplanation: (uid: string, text: string) =>
        dispatch({ type: "setExplanation", uid, text }),
      addQuestion: () => dispatch({ type: "addQuestion", newUid: newUid() }),
      deleteQuestion: (uid: string) => dispatch({ type: "deleteQuestion", uid }),
      replaceOne: (uid: string, data: Question) => dispatch({ type: "replaceOne", uid, data }),
    }),
    []
  );

  const currentIndex = state.items.findIndex((i) => i.uid === state.currentUid);
  return {
    state,
    actions,
    currentIndex,
    current: currentIndex >= 0 ? state.items[currentIndex] : null,
    bootNotice: boot.notice,
  };
}

export type Actions = ReturnType<typeof useQuestionStore>["actions"];

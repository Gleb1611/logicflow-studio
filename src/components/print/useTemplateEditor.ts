/*
 * ============================================================================
 *  СОСТОЯНИЕ РЕДАКТОРА ШАБЛОНА (useTemplateEditor.ts)
 * ============================================================================
 *  Хук хранит шаблон, выделение, инструмент и историю undo/redo.
 *  Жест мыши (перетаскивание, рисование) = ОДНА запись в истории:
 *  beginGesture() запоминает снимок, live() применяет изменения,
 *  а запись в историю появляется лишь при первом реальном изменении —
 *  простой клик по элементу не засоряет undo.
 * ============================================================================
 */
import { useCallback, useRef, useState } from 'react';
import {
  addElement, duplicateElement, removeElement, reorderElement, updateElement,
} from '../../export/print/templateModel';
import { Orientation, PaperFormat, PrintTemplate, TemplateElement } from '../../export/print/types';

export type Tool = 'select' | 'rect' | 'line' | 'text' | 'scheme';
const HISTORY_LIMIT = 60;

export function useTemplateEditor(initial: PrintTemplate) {
  const [template, setTemplate] = useState<PrintTemplate>(initial);
  // История — в ref-ах (не в state): изменения стеков не должны вызываться
  // из updater-функций setState (StrictMode запускает их дважды).
  const pastRef = useRef<PrintTemplate[]>([]);
  const futureRef = useRef<PrintTemplate[]>([]);
  const [, setVersion] = useState(0);
  const bump = useCallback(() => setVersion((v) => v + 1), []);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>('select');
  const [dirty, setDirty] = useState(false);

  const ref = useRef(template);
  const snapshotRef = useRef<PrintTemplate | null>(null);
  const pushedRef = useRef(false);

  const beginGesture = useCallback(() => {
    snapshotRef.current = ref.current;
    pushedRef.current = false;
  }, []);

  /** Применить изменение внутри жеста (история — при первом изменении). */
  const live = useCallback((fn: (t: PrintTemplate) => PrintTemplate) => {
    const cur = ref.current;
    const next = fn(cur);
    if (next === cur) return;
    if (!pushedRef.current) {
      pushedRef.current = true;
      pastRef.current = [...pastRef.current.slice(-(HISTORY_LIMIT - 1)), snapshotRef.current ?? cur];
      futureRef.current = [];
    }
    ref.current = next;
    setTemplate(next);
    setDirty(true);
  }, []);

  /** Одноразовое изменение (кнопка, поле инспектора). */
  const commit = useCallback(
    (fn: (t: PrintTemplate) => PrintTemplate) => {
      beginGesture();
      live(fn);
    },
    [beginGesture, live]
  );

  /** Отменить жест целиком (например, «клик» вместо рисования). */
  const cancelGesture = useCallback(() => {
    if (!pushedRef.current || !snapshotRef.current) return;
    ref.current = snapshotRef.current;
    setTemplate(snapshotRef.current);
    pastRef.current = pastRef.current.slice(0, -1);
    pushedRef.current = false;
    bump();
  }, [bump]);

  const undo = useCallback(() => {
    const prev = pastRef.current[pastRef.current.length - 1];
    if (!prev) return;
    pastRef.current = pastRef.current.slice(0, -1);
    futureRef.current = [...futureRef.current, ref.current];
    ref.current = prev;
    setTemplate(prev);
    setDirty(true);
    bump();
  }, [bump]);

  const redo = useCallback(() => {
    const next = futureRef.current[futureRef.current.length - 1];
    if (!next) return;
    futureRef.current = futureRef.current.slice(0, -1);
    pastRef.current = [...pastRef.current, ref.current];
    ref.current = next;
    setTemplate(next);
    setDirty(true);
    bump();
  }, [bump]);

  const setElements = useCallback(
    (fn: (els: TemplateElement[]) => TemplateElement[]) =>
      commit((t) => ({ ...t, elements: fn(t.elements) })),
    [commit]
  );

  const patchSelected = useCallback(
    (patch: Partial<TemplateElement>) => {
      if (selectedId) setElements((els) => updateElement(els, selectedId, patch));
    },
    [selectedId, setElements]
  );

  const removeSelected = useCallback(() => {
    if (!selectedId) return;
    setElements((els) => removeElement(els, selectedId));
    setSelectedId(null);
  }, [selectedId, setElements]);

  const duplicateSelected = useCallback(() => {
    const el = ref.current.elements.find((e) => e.id === selectedId);
    const copy = el ? duplicateElement(el) : null;
    if (!copy) return;
    setElements((els) => addElement(els, copy));
    setSelectedId(copy.id);
  }, [selectedId, setElements]);

  const reorderSelected = useCallback(
    (where: 'front' | 'back') => {
      if (selectedId) setElements((els) => reorderElement(els, selectedId, where));
    },
    [selectedId, setElements]
  );

  const setMeta = useCallback(
    (patch: { name?: string; format?: PaperFormat; orientation?: Orientation }) =>
      commit((t) => ({ ...t, ...patch })),
    [commit]
  );

  const markSaved = useCallback((saved: PrintTemplate) => {
    ref.current = saved;
    setTemplate(saved);
    setDirty(false);
  }, []);

  const selected = template.elements.find((e) => e.id === selectedId) ?? null;

  return {
    template, selected, selectedId, setSelectedId, tool, setTool, dirty,
    canUndo: pastRef.current.length > 0, canRedo: futureRef.current.length > 0,
    undo, redo, beginGesture, live, commit, cancelGesture,
    patchSelected, removeSelected, duplicateSelected, reorderSelected,
    setMeta, markSaved,
  };
}

export type TemplateEditorApi = ReturnType<typeof useTemplateEditor>;

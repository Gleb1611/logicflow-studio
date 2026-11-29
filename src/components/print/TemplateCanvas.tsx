/*
 * ============================================================================
 *  ХОЛСТ РЕДАКТОРА ШАБЛОНА (TemplateCanvas.tsx)
 * ============================================================================
 *  SVG-лист в масштабе 1 единица = 1 мм. Инструменты:
 *    выбор — клик, перетаскивание, ручки изменения размера;
 *    прямоугольник / линия / текст / область схемы — протянуть мышью.
 *  Рисование самих элементов делает renderTemplate (тот же код, что и при
 *  экспорте), поэтому «что нарисовал — то и напечатается».
 * ============================================================================
 */
import React, { useRef } from 'react';
import { paperSizeMm } from '../../export/print/paper';
import { elementToSvg } from '../../export/print/renderTemplate';
import {
  addElement, createElement, elementBounds, MIN_SIZE_MM, moveElement,
  moveLineEnd, resizeToPoint, snap,
} from '../../export/print/templateModel';
import { TemplateElement } from '../../export/print/types';
import { TemplateEditorApi } from './useTemplateEditor';

type Drag =
  | { type: 'draw'; id: string; sx: number; sy: number }
  | { type: 'move'; id: string; sx: number; sy: number; orig: TemplateElement }
  | { type: 'resize'; id: string }
  | { type: 'lineEnd'; id: string; end: 1 | 2 };

interface Props {
  editor: TemplateEditorApi;
  snapStep: number;
  zoom: number;
  showGrid: boolean;
}

export const TemplateCanvas: React.FC<Props> = ({ editor, snapStep, zoom, showGrid }) => {
  const { template, tool } = editor;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const { w: W, h: H } = paperSizeMm(template.format, template.orientation);

  /** Координаты указателя в мм (с учётом масштаба и прокрутки). */
  const toMm = (e: React.PointerEvent): { x: number; y: number } => {
    const svg = svgRef.current;
    const ctm = svg?.getScreenCTM();
    if (!svg || !ctm) return { x: 0, y: 0 };
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(ctm.inverse());
    return { x: p.x, y: p.y };
  };

  const focusWrap = () => wrapRef.current?.focus();

  /* ---------- нажатие на пустое место / начало рисования ---------- */
  const onSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    focusWrap();
    if (e.button !== 0) return;
    if (tool === 'select') {
      editor.setSelectedId(null);
      return;
    }
    const p = toMm(e);
    const x = snap(p.x, snapStep);
    const y = snap(p.y, snapStep);
    const el = createElement(tool, x, y);
    editor.beginGesture();
    editor.live((t) => ({ ...t, elements: addElement(t.elements, el) }));
    editor.setSelectedId(el.id);
    dragRef.current = { type: 'draw', id: el.id, sx: x, sy: y };
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  /* ---------- нажатие на элемент (только в режиме выбора) ---------- */
  const onElementPointerDown = (e: React.PointerEvent, el: TemplateElement) => {
    if (tool !== 'select' || e.button !== 0) return;
    e.stopPropagation();
    focusWrap();
    editor.setSelectedId(el.id);
    editor.beginGesture();
    const p = toMm(e);
    dragRef.current = { type: 'move', id: el.id, sx: p.x, sy: p.y, orig: el };
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const onHandlePointerDown = (
    e: React.PointerEvent, drag: Extract<Drag, { type: 'resize' | 'lineEnd' }>
  ) => {
    e.stopPropagation();
    focusWrap();
    editor.beginGesture();
    dragRef.current = drag;
    svgRef.current?.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const p = toMm(e);

    if (d.type === 'draw') {
      const x = snap(p.x, snapStep);
      const y = snap(p.y, snapStep);
      editor.live((t) => ({
        ...t,
        elements: t.elements.map((el) => {
          if (el.id !== d.id) return el;
          if (el.kind === 'line') return { ...el, x2: x, y2: y };
          if (el.kind === 'rect' || el.kind === 'scheme' || el.kind === 'text') {
            return {
              ...el,
              x: Math.min(d.sx, x), y: Math.min(d.sy, y),
              w: Math.max(MIN_SIZE_MM, Math.abs(x - d.sx)),
              h: Math.max(MIN_SIZE_MM, Math.abs(y - d.sy)),
            };
          }
          return el;
        }),
      }));
    } else if (d.type === 'move') {
      // привязываем к сетке итоговую позицию, а не сам сдвиг
      const o = elementBounds(d.orig);
      const dx = snap(o.x + (p.x - d.sx), snapStep) - o.x;
      const dy = snap(o.y + (p.y - d.sy), snapStep) - o.y;
      editor.live((t) => ({
        ...t,
        elements: t.elements.map((el) => (el.id === d.id ? moveElement(d.orig, dx, dy) : el)),
      }));
    } else if (d.type === 'resize') {
      const x = snap(p.x, snapStep);
      const y = snap(p.y, snapStep);
      editor.live((t) => ({
        ...t,
        elements: t.elements.map((el) => (el.id === d.id ? resizeToPoint(el, x, y) : el)),
      }));
    } else {
      const x = snap(p.x, snapStep);
      const y = snap(p.y, snapStep);
      editor.live((t) => ({
        ...t,
        elements: t.elements.map((el) => (el.id === d.id ? moveLineEnd(el, d.end, x, y) : el)),
      }));
    }
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (svgRef.current?.hasPointerCapture(e.pointerId)) {
      svgRef.current.releasePointerCapture(e.pointerId);
    }
    if (d?.type !== 'draw') return;

    const el = editor.template.elements.find((x) => x.id === d.id);
    if (el) {
      const b = elementBounds(el);
      const tiny = b.w < 2 && b.h < 2;
      if (tiny && el.kind === 'text') {
        // простой клик текстом — ставим блок по умолчанию
        editor.live((t) => ({
          ...t,
          elements: t.elements.map((x) => (x.id === d.id ? { ...x, w: 40, h: 8 } : x)),
        }));
      } else if (tiny) {
        editor.cancelGesture(); // случайный клик — ничего не рисуем
        editor.setSelectedId(null);
      }
    }
    editor.setTool('select');
  };

  /* ---------- клавиатура ---------- */
  const onKeyDown = (e: React.KeyboardEvent) => {
    const ctrl = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    if (ctrl && key === 'z') {
      e.preventDefault();
      if (e.shiftKey) editor.redo(); else editor.undo();
    } else if (ctrl && key === 'y') {
      e.preventDefault();
      editor.redo();
    } else if (ctrl && key === 'd') {
      e.preventDefault();
      editor.duplicateSelected();
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      editor.removeSelected();
    } else if (e.key === 'Escape') {
      editor.setTool('select');
      editor.setSelectedId(null);
    } else if (editor.selected && e.key.startsWith('Arrow')) {
      e.preventDefault();
      const step = e.shiftKey ? 5 : snapStep > 0 ? snapStep : 1;
      const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
      const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
      const sel = editor.selected;
      editor.commit((t) => ({
        ...t,
        elements: t.elements.map((el) => (el.id === sel.id ? moveElement(el, dx, dy) : el)),
      }));
    }
  };

  /* ---------- отрисовка ---------- */
  const selected = editor.selected;
  const handleR = 3.2 / zoom; // радиус ручки ~3 px при любом масштабе
  const cursor = tool === 'select' ? 'default' : 'crosshair';

  return (
    <div className="tpl-canvas-wrap" ref={wrapRef} tabIndex={0} onKeyDown={onKeyDown}>
      <svg
        ref={svgRef}
        className="tpl-canvas"
        width={W * zoom}
        height={H * zoom}
        viewBox={`0 0 ${W} ${H}`}
        style={{ cursor, touchAction: 'none' }}
        onPointerDown={onSvgPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <defs>
          <pattern id="tplGrid" width="5" height="5" patternUnits="userSpaceOnUse">
            <path d="M 5 0 L 0 0 0 5" fill="none" stroke="#d6dde8" strokeWidth="0.12" />
          </pattern>
        </defs>
        <rect x="0" y="0" width={W} height={H} fill="#ffffff" />
        {showGrid && <rect x="0" y="0" width={W} height={H} fill="url(#tplGrid)" pointerEvents="none" />}

        {template.elements.map((el) => (
          <g key={el.id} onPointerDown={(e) => onElementPointerDown(e, el)}>
            {/* сам элемент — тот же рендер, что и при экспорте */}
            <g
              pointerEvents="none"
              dangerouslySetInnerHTML={{ __html: elementToSvg(el, null, { showSchemeArea: true }) }}
            />
            {/* невидимая «зона попадания», чтобы тонкие линии легко ловились */}
            <HitArea el={el} />
          </g>
        ))}

        {selected && (
          <g pointerEvents="none">
            {(() => {
              const b = elementBounds(selected);
              return (
                <rect
                  x={b.x - 0.6} y={b.y - 0.6} width={b.w + 1.2} height={b.h + 1.2}
                  fill="none" stroke="#f59e0b" strokeWidth={1.2 / zoom} strokeDasharray={`${4 / zoom} ${3 / zoom}`}
                />
              );
            })()}
          </g>
        )}

        {selected && selected.kind === 'line' && (
          <>
            <circle
              cx={selected.x} cy={selected.y} r={handleR} className="tpl-handle"
              onPointerDown={(e) => onHandlePointerDown(e, { type: 'lineEnd', id: selected.id, end: 1 })}
            />
            <circle
              cx={selected.x2} cy={selected.y2} r={handleR} className="tpl-handle"
              onPointerDown={(e) => onHandlePointerDown(e, { type: 'lineEnd', id: selected.id, end: 2 })}
            />
          </>
        )}
        {selected && selected.kind !== 'line' && (
          <circle
            cx={selected.x + selected.w} cy={selected.y + selected.h} r={handleR} className="tpl-handle"
            style={{ cursor: 'nwse-resize' }}
            onPointerDown={(e) => onHandlePointerDown(e, { type: 'resize', id: selected.id })}
          />
        )}
      </svg>
    </div>
  );
};

/** Прозрачная область для попадания мышью по элементу. */
const HitArea: React.FC<{ el: TemplateElement }> = ({ el }) => {
  switch (el.kind) {
    case 'line':
      return (
        <line
          x1={el.x} y1={el.y} x2={el.x2} y2={el.y2}
          stroke="transparent" strokeWidth={3} pointerEvents="stroke"
        />
      );
    case 'rect':
      return el.fill === 'none' ? (
        // пустой прямоугольник ловится только за контур — иначе большая
        // рамка перекрыла бы всё, что лежит внутри неё
        <rect
          x={el.x} y={el.y} width={el.w} height={el.h}
          fill="none" stroke="transparent" strokeWidth={3} pointerEvents="stroke"
        />
      ) : (
        <rect x={el.x} y={el.y} width={el.w} height={el.h} fill="transparent" pointerEvents="all" />
      );
    case 'text': {
      const inset = Math.min(1.5, el.w / 4, el.h / 4); // не перекрываем линии по краям ячейки
      return (
        <rect
          x={el.x + inset} y={el.y + inset}
          width={Math.max(0.5, el.w - inset * 2)} height={Math.max(0.5, el.h - inset * 2)}
          fill="transparent" pointerEvents="all"
        />
      );
    }
    case 'scheme':
      return <rect x={el.x} y={el.y} width={el.w} height={el.h} fill="transparent" pointerEvents="all" />;
  }
};

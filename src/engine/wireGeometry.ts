/*
 * ============================================================================
 *  ГЕОМЕТРИЯ ПРОВОДОВ (engine/wireGeometry.ts)
 * ============================================================================
 *  Чистые функции без React: кривая провода, точка на кривой, поиск ближайшей
 *  точки и вычисление концов провода с учётом ОТВОДОВ (Wire.tapOf).
 *  Этим кодом пользуются и холст, и экспорт схемы — поэтому провода на
 *  листе выглядят так же, как в рабочей области.
 * ============================================================================
 */
import { Wire } from '../types/circuit';

export interface Pt {
  x: number;
  y: number;
}

/** Опорные точки кубической кривой Безье провода (P0, C1, C2, P3). */
function controls(x1: number, y1: number, x2: number, y2: number): [Pt, Pt, Pt, Pt] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  if (dx >= 10) {
    const offset = Math.max(44, Math.min(200, dx * 0.5));
    return [
      { x: x1, y: y1 },
      { x: x1 + offset, y: y1 },
      { x: x2 - offset, y: y2 },
      { x: x2, y: y2 },
    ];
  }
  // Обратная связь (провод идёт «назад»): петля с вертикальным смещением
  const loopOut = Math.max(64, Math.min(160, Math.abs(dx) * 0.35 + 60));
  const nudge = Math.abs(dy) < 50 ? (y1 <= y2 ? -55 : 55) : 0;
  return [
    { x: x1, y: y1 },
    { x: x1 + loopOut, y: y1 + nudge },
    { x: x2 - loopOut, y: y2 + nudge },
    { x: x2, y: y2 },
  ];
}

/** SVG-путь провода от (x1,y1) до (x2,y2). */
export function buildBezierPath(x1: number, y1: number, x2: number, y2: number): string {
  const [p0, c1, c2, p3] = controls(x1, y1, x2, y2);
  return `M ${p0.x} ${p0.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${p3.x} ${p3.y}`;
}

/** Точка на кривой провода при параметре t (0..1). */
export function bezierPoint(
  x1: number, y1: number, x2: number, y2: number, t: number
): Pt {
  const [p0, c1, c2, p3] = controls(x1, y1, x2, y2);
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return {
    x: a * p0.x + b * c1.x + c * c2.x + d * p3.x,
    y: a * p0.y + b * c1.y + c * c2.y + d * p3.y,
  };
}

/** Параметр t ближайшей к (px,py) точки кривой (перебор по 64 отрезкам). */
export function nearestT(
  x1: number, y1: number, x2: number, y2: number, px: number, py: number
): number {
  let bestT = 0.5;
  let best = Infinity;
  const N = 64;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = bezierPoint(x1, y1, x2, y2, t);
    const dist = (p.x - px) ** 2 + (p.y - py) ** 2;
    if (dist < best) {
      best = dist;
      bestT = t;
    }
  }
  return bestT;
}

/** Отвод нельзя ставить у самых концов — иначе он сольётся с пином. */
export const TAP_T_MIN = 0.08;
export const TAP_T_MAX = 0.92;
export const clampTapT = (t: number): number => Math.min(TAP_T_MAX, Math.max(TAP_T_MIN, t));

export interface WireEnds {
  start: Pt;
  end: Pt;
  /** true — провод начинается в точке отвода на другом проводе. */
  tapped: boolean;
}

/**
 * Концы провода. Для отвода начало лежит на кривой родительского провода
 * (рекурсивно — можно отводить и от отвода). Если родитель удалён или
 * источник не совпадает, отвод аккуратно рисуется от выходного пина.
 */
export function resolveWireEnds(
  wire: Wire,
  wiresById: Map<string, Wire>,
  pinPos: (nodeId: string, pinId: string) => Pt | undefined,
  depth = 0
): WireEnds | null {
  const end = pinPos(wire.toNodeId, wire.toPinId);
  if (!end) return null;

  if (wire.tapOf && typeof wire.tapT === 'number' && depth < 8) {
    const parent = wiresById.get(wire.tapOf);
    if (
      parent &&
      parent.id !== wire.id &&
      parent.fromNodeId === wire.fromNodeId &&
      parent.fromPinId === wire.fromPinId
    ) {
      const pe = resolveWireEnds(parent, wiresById, pinPos, depth + 1);
      if (pe) {
        const start = bezierPoint(pe.start.x, pe.start.y, pe.end.x, pe.end.y, wire.tapT);
        return { start, end, tapped: true };
      }
    }
  }

  const start = pinPos(wire.fromNodeId, wire.fromPinId);
  if (!start) return null;
  return { start, end, tapped: false };
}

/**
 * Копия набора проводов с новыми id и новыми узлами (копирование/вставка).
 * Связи отводов (tapOf) переносятся на новые id, если родитель тоже скопирован.
 */
export function remapWires(
  wires: Wire[],
  nodeIdMap: Map<string, string>,
  makeWireId: () => string
): Wire[] {
  const kept = wires.filter((w) => nodeIdMap.has(w.fromNodeId) && nodeIdMap.has(w.toNodeId));
  const wireIdMap = new Map<string, string>();
  for (const w of kept) wireIdMap.set(w.id, makeWireId());
  return kept.map((w) => {
    const copy: Wire = {
      id: wireIdMap.get(w.id)!,
      fromNodeId: nodeIdMap.get(w.fromNodeId)!,
      fromPinId: w.fromPinId,
      toNodeId: nodeIdMap.get(w.toNodeId)!,
      toPinId: w.toPinId,
    };
    if (w.tapOf && wireIdMap.has(w.tapOf) && typeof w.tapT === 'number') {
      copy.tapOf = wireIdMap.get(w.tapOf);
      copy.tapT = w.tapT;
    }
    return copy;
  });
}

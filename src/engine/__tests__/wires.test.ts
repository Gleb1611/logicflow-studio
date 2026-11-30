/*
 * Тесты отводов от проводов (Wire.tapOf): геометрия, копирование,
 * электрическое поведение и экспорт. Отвод — обычный провод от того же
 * выходного пина, поэтому симулятор обязан вести себя как при ветвлении.
 */
import { describe, expect, it } from 'vitest';
import {
  bezierPoint, buildBezierPath, clampTapT, nearestT, remapWires, resolveWireEnds,
} from '../wireGeometry';
import { simulateCircuit } from '../simulator';
import { buildSchemeSvg } from '../../export/schemeSvg';
import { CircuitGraph, CircuitNode, Wire } from '../../types/circuit';

const node = (id: string, type: CircuitNode['type'], x: number, y: number, value = false): CircuitNode => ({
  id, type, x, y, properties: {}, state: { value, prevClk: false, invalid: false },
});

/** Переключатель -> LED1 (обычный провод) и LED2 (отвод от провода w1). */
function makeGraph(switchOn: boolean): CircuitGraph {
  const w1: Wire = { id: 'w1', fromNodeId: 'sw', fromPinId: 'out', toNodeId: 'led1', toPinId: 'in' };
  const w2: Wire = {
    id: 'w2', fromNodeId: 'sw', fromPinId: 'out', toNodeId: 'led2', toPinId: 'in',
    tapOf: 'w1', tapT: 0.5,
  };
  return {
    nodes: [
      node('sw', 'SWITCH', 0, 100, switchOn),
      node('led1', 'LED', 400, 0),
      node('led2', 'LED', 400, 200),
    ],
    wires: [w1, w2],
  };
}

const pos: Record<string, { x: number; y: number }> = {
  'sw:out': { x: 100, y: 120 },
  'led1:in': { x: 400, y: 20 },
  'led2:in': { x: 400, y: 220 },
};
const pinPos = (n: string, p: string) => pos[`${n}:${p}`];

describe('Геометрия проводов', () => {
  it('кривая проходит через концы; путь совпадает с bezierPoint', () => {
    const a = bezierPoint(0, 0, 300, 100, 0);
    const b = bezierPoint(0, 0, 300, 100, 1);
    expect([a.x, a.y, b.x, b.y]).toEqual([0, 0, 300, 100]);
    expect(buildBezierPath(0, 0, 300, 100)).toContain('M 0 0 C');
  });

  it('nearestT находит параметр точки, лежащей на кривой', () => {
    for (const t of [0.2, 0.5, 0.8]) {
      const p = bezierPoint(0, 0, 300, 100, t);
      expect(nearestT(0, 0, 300, 100, p.x, p.y)).toBeCloseTo(t, 1);
    }
    expect(clampTapT(0)).toBe(0.08);
    expect(clampTapT(1)).toBe(0.92);
  });
});

describe('Концы отвода', () => {
  const g = makeGraph(true);
  const byId = new Map(g.wires.map((w) => [w.id, w]));

  it('отвод начинается на родительском проводе, а не на пине', () => {
    const ends = resolveWireEnds(byId.get('w2')!, byId, pinPos)!;
    const mid = bezierPoint(100, 120, 400, 20, 0.5);
    expect(ends.tapped).toBe(true);
    expect(ends.start.x).toBeCloseTo(mid.x, 6);
    expect(ends.start.y).toBeCloseTo(mid.y, 6);
    expect(ends.end).toEqual({ x: 400, y: 220 });
  });

  it('обычный провод — от пина', () => {
    const ends = resolveWireEnds(byId.get('w1')!, byId, pinPos)!;
    expect(ends.tapped).toBe(false);
    expect(ends.start).toEqual({ x: 100, y: 120 });
  });

  it('родитель удалён или источник другой — рисуется от пина', () => {
    const orphan = new Map([['w2', byId.get('w2')!]]);
    expect(resolveWireEnds(byId.get('w2')!, orphan, pinPos)!.tapped).toBe(false);
    const other = { ...byId.get('w1')!, fromPinId: 'zzz' };
    const m2 = new Map([['w1', other], ['w2', byId.get('w2')!]]);
    expect(resolveWireEnds(byId.get('w2')!, m2, pinPos)!.tapped).toBe(false);
  });

  it('отвод от отвода и защита от циклов', () => {
    const w3: Wire = { id: 'w3', fromNodeId: 'sw', fromPinId: 'out', toNodeId: 'led1', toPinId: 'in', tapOf: 'w2', tapT: 0.5 };
    const m = new Map([...byId, ['w3', w3]]);
    expect(resolveWireEnds(w3, m, pinPos)!.tapped).toBe(true);
    // цикл w1 <-> w2 не должен зависнуть
    const a: Wire = { ...byId.get('w1')!, tapOf: 'w2', tapT: 0.5 };
    const cyc = new Map([['w1', a], ['w2', byId.get('w2')!]]);
    expect(resolveWireEnds(a, cyc, pinPos)).toBeTruthy();
  });
});

describe('Электрическое поведение', () => {
  it('сигнал через отвод доходит до второго элемента', () => {
    const on = simulateCircuit(makeGraph(true));
    expect(on.pinValues.led1?.in).toBe(true);
    expect(on.pinValues.led2?.in).toBe(true);
    expect(on.wireValues.w2).toBe(true);
    const off = simulateCircuit(makeGraph(false));
    expect(off.pinValues.led2?.in).toBe(false);
  });
});

describe('Копирование', () => {
  it('связь отвода переносится на новые id', () => {
    const g = makeGraph(true);
    const nodeMap = new Map([['sw', 'sw2'], ['led1', 'a1'], ['led2', 'a2']]);
    let n = 0;
    const copies = remapWires(g.wires, nodeMap, () => `n${++n}`);
    expect(copies).toHaveLength(2);
    const child = copies.find((w) => w.toNodeId === 'a2')!;
    const parent = copies.find((w) => w.toNodeId === 'a1')!;
    expect(child.tapOf).toBe(parent.id);
    expect(child.tapT).toBe(0.5);
    expect(parent.tapOf).toBe(undefined);
  });

  it('если родитель не скопирован — отвод становится обычным проводом', () => {
    const g = makeGraph(true);
    const nodeMap = new Map([['sw', 'sw2'], ['led2', 'a2']]);
    const copies = remapWires(g.wires, nodeMap, () => 'x');
    expect(copies).toHaveLength(1);
    expect(copies[0].tapOf).toBe(undefined);
  });
});

describe('Экспорт схемы', () => {
  it('узел-точка рисуется только у отвода (на один круг больше)', () => {
    const count = (svg: string) => (svg.match(/<circle /g) ?? []).length;
    const withTap = buildSchemeSvg(makeGraph(true), {}, { bare: true, autoLayout: false });
    const g = makeGraph(true);
    g.wires = g.wires.map((w) => ({ ...w, tapOf: undefined, tapT: undefined }));
    const plain = buildSchemeSvg(g, {}, { bare: true, autoLayout: false });
    expect(count(withTap) - count(plain)).toBe(1);
  });
});

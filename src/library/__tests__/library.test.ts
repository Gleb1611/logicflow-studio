/*
 * ============================================================================
 *  ТЕСТЫ МОДУЛЬНОЙ БИБЛИОТЕКИ
 * ============================================================================
 *  Проверяют главное обещание архитектуры:
 *   1) каждый элемент библиотеки — самодостаточный (есть геометрия,
 *      рендер, а логика — либо есть, либо элемент «наблюдатель»);
 *   2) новые сумматоры считают правильно (полусумматор 4 строки,
 *      полный 8 строк таблицы истинности);
 *   3) таблица истинности полного сумматора через analyzeCircuit
 *      выдаёт ДВА выхода (S и Cout) — обобщение на пины работает;
 *   4) движок не падает на неизвестном типе (файл проекта из будущего).
 * ============================================================================
 */
import { describe, expect, it } from 'vitest';
import { LIBRARY, getDefinition, getObservedPins } from '../index';
import { analyzeCircuit } from '../../engine/analyzer';
import { simulateCircuit } from '../../engine/simulator';
import {
  CircuitGraph,
  CircuitNode,
  NodeProperties,
} from '../../types/circuit';

/** Собрать узел для теста: минимальные поля + свойства + состояние. */
function makeNode(
  id: string,
  type: string,
  properties: NodeProperties = {}
): CircuitNode {
  return {
    id,
    type: type as CircuitNode['type'],
    x: 0,
    y: 0,
    properties,
    state: { value: false, prevClk: false, invalid: false },
  };
}

/* Подать на входы узла заданную комбинацию и снять значения пинов. */
function evalNodeDirect(
  type: string,
  inputs: Record<string, boolean>
): Record<string, boolean> {
  const def = getDefinition(type);
  expect(def, `элемент ${type} должен быть в библиотеке`).toBeDefined();
  const node = makeNode('t', type);
  const sim = simulateCircuit(
    { nodes: [node], wires: [] },
    {},
    undefined,
    8
  );
  // Симулятор принимает входы через провода; для одиночного узла подадим
  // значения напрямую в evaluate — так тест читается проще.
  const state = sim.nodeStates.t;
  return def!.evaluate!(node, inputs, state, {
    icMap: {},
    depth: 0,
    isColdStart: false,
    simulateSubgraph: () => {
      throw new Error('не ожидается в этих тестах');
    },
  });
}

describe('Модульная библиотека элементов', () => {
  it('все элементы библиотеки самодостаточны (геометрия + рендер + уникальность)', () => {
    const seenTypes = new Set<string>();
    for (const def of LIBRARY) {
      // тип уникален
      expect(
        seenTypes.has(def.type as string),
        `дубликат типа ${def.type}`
      ).toBe(false);
      seenTypes.add(def.type as string);

      // есть геометрия
      expect(typeof def.getGeometry).toBe('function');
      const geom = def.getGeometry(makeNode('g', def.type));
      expect(geom.width).toBeGreaterThan(0);
      expect(geom.height).toBeGreaterThan(0);
      expect(Array.isArray(geom.pins)).toBe(true);

      // есть лицо (рендер) — кроме LABEL, у которого оно тоже есть
      expect(def.RenderBody, `${def.type}: нет RenderBody`).toBeDefined();

      // логика либо есть, либо элемент — наблюдатель/индикатор/оформление
      const hasEvaluate = typeof def.evaluate === 'function';
      const isObserver =
        def.observedPins !== undefined ||
        def.category === 'outputs' ||
        def.type === 'LABEL';
      expect(hasEvaluate || isObserver, `${def.type}: ни логики, ни роли`).toBe(true);

      // ключевые старые типы на месте (совместимость сохранённых проектов)
      expect(LIBRARY.find((d) => d.type === 'SWITCH')).toBeDefined();
      expect(LIBRARY.find((d) => d.type === 'D_FF')).toBeDefined();
      expect(LIBRARY.find((d) => d.type === 'CUSTOM_IC')).toBeDefined();
    }
  });

  it('полусумматор: S = A XOR B, Cout = A AND B (вся таблица истинности)', () => {
    expect(evalNodeDirect('HALF_ADDER', { a: false, b: false })).toEqual({ s: false, cout: false });
    expect(evalNodeDirect('HALF_ADDER', { a: false, b: true })).toEqual({ s: true, cout: false });
    expect(evalNodeDirect('HALF_ADDER', { a: true, b: false })).toEqual({ s: true, cout: false });
    expect(evalNodeDirect('HALF_ADDER', { a: true, b: true })).toEqual({ s: false, cout: true });
  });

  it('полный сумматор: S = чётность, Cout = большинство единиц (8 строк)', () => {
    const rows: [boolean, boolean, boolean, boolean, boolean][] = [
      // [A, B, Cin, ожидаемый S, ожидаемый Cout]
      [false, false, false, false, false],
      [false, false, true, true, false],
      [false, true, false, true, false],
      [false, true, true, false, true],
      [true, false, false, true, false],
      [true, false, true, false, true],
      [true, true, false, false, true],
      [true, true, true, true, true],
    ];
    for (const [a, b, cin, s, cout] of rows) {
      expect(evalNodeDirect('FULL_ADDER', { a, b, cin })).toEqual({ s, cout });
    }
  });

  it('анализатор строит таблицу истинности сумматора с двумя выходами S и Cout', () => {
    // Схема: три тумблера → полный сумматор (наблюдаемые пины S, Cout)
    const graph: CircuitGraph = {
      nodes: [
        makeNode('sw_a', 'SWITCH', { label: 'A' }),
        makeNode('sw_b', 'SWITCH', { label: 'B' }),
        makeNode('sw_cin', 'SWITCH', { label: 'Cin' }),
        makeNode('fa', 'FULL_ADDER'),
      ],
      wires: [
        { id: 'w1', fromNodeId: 'sw_a', fromPinId: 'out', toNodeId: 'fa', toPinId: 'a' },
        { id: 'w2', fromNodeId: 'sw_b', fromPinId: 'out', toNodeId: 'fa', toPinId: 'b' },
        { id: 'w3', fromNodeId: 'sw_cin', fromPinId: 'out', toNodeId: 'fa', toPinId: 'cin' },
      ],
    };

    const analysis = analyzeCircuit(graph);
    expect(analysis.canBuildTable).toBe(true);
    expect(analysis.inputs.map((i) => i.label)).toEqual(['A', 'B', 'Cin']);
    // ДВА наблюдаемых выхода сумматора: S и Cout
    expect(analysis.outputs.map((o) => o.label)).toEqual(['S', 'Cout']);
    expect(analysis.rows).toHaveLength(8);

    for (const row of analysis.rows) {
      const ones = row.inputs.filter(Boolean).length;
      expect(row.outputs[0]).toBe(ones % 2 === 1); // S — чётность
      expect(row.outputs[1]).toBe(ones >= 2); // Cout — большинство
    }
  });

  it('наблюдаемые пины: у LED это его вход, у сумматора — S и Cout', () => {
    expect(getObservedPins(makeNode('l', 'LED', { label: 'Y' }))).toEqual([
      { pinId: 'in', label: 'Y' },
    ]);
    const faPins = getObservedPins(makeNode('f', 'FULL_ADDER'));
    expect(faPins.map((p) => p.pinId)).toEqual(['s', 'cout']);
    expect(faPins.map((p) => p.label)).toEqual(['S', 'Cout']);
    // у вентиля нет наблюдаемых пинов
    expect(getObservedPins(makeNode('a', 'AND'))).toEqual([]);
  });

  it('движок не падает на неизвестном типе (проект из более новой версии)', () => {
    const graph: CircuitGraph = {
      nodes: [
        makeNode('sw', 'SWITCH', { label: 'A' }),
        { ...makeNode('mystery', 'SOME_FUTURE_ELEMENT' as CircuitNode['type']) },
      ],
      wires: [],
    };
    // неизвестный элемент просто отдаёт пустые выходы — без исключений
    const sim = simulateCircuit(graph);
    expect(sim.oscillating).toBe(false);
    expect(sim.pinValues.mystery).toEqual({});
  });
});

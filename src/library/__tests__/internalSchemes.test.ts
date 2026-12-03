/*
 * ============================================================================
 *  ТЕСТЫ ВНУТРЕННИХ СХЕМ («Развернуть схему»)
 * ============================================================================
 *  Проверяют, что развёртка на базовые вентили — это ТОТ ЖЕ элемент:
 *   1) для каждой комбинации входов схема из вентилей даёт те же выходы,
 *      что и сам «чёрный ящик» (полусумматор, сумматор, шифратор, дешифратор);
 *   2) при замене элемента на холсте внешние провода перекидываются
 *      на вентили группы и не теряются.
 * ============================================================================
 */
import { describe, expect, it } from 'vitest';
import { INTERNAL_SCHEMES, getDefinition, simulateInternalScheme } from '../index';
import {
  buildExpandedGroup,
  collapseExpandedGroup,
  replaceNodeWithExpandedGroup,
  seedPinsForExpandedGroup,
} from '../../engine/expand';
import { applySimulationStates, simulateCircuit } from '../../engine/simulator';
import { CircuitGraph, CircuitNode } from '../../types/circuit';

/** Все комбинации 0/1 для списка входов (для 3 входов — 8 строк). */
function allCombinations(pinIds: string[]): Record<string, boolean>[] {
  return Array.from({ length: 1 << pinIds.length }, (_, mask) =>
    Object.fromEntries(pinIds.map((pinId, bit) => [pinId, Boolean(mask & (1 << bit))]))
  );
}

/** Собрать узел для теста. */
function makeNode(id: string, type: string, x = 0, y = 0): CircuitNode {
  return { id, type: type as CircuitNode['type'], x, y, properties: {} };
}

/** Простой генератор уникальных id для развёртки. */
function makeTestIdFactory(prefix: string): (p: string) => string {
  let counter = 0;
  return (p) => `${prefix}_${p}_${counter++}`;
}

/** id вентилей, полученных при развёртке (узлы с меткой expandGroup). */
function expandedGateIds(graph: CircuitGraph): string[] {
  return graph.nodes.filter((n) => n.expandGroup).map((n) => n.id);
}

describe('Внутренние схемы на вентилях', () => {
  const cases: [type: string, inputs: string[]][] = [
    ['HALF_ADDER', ['a', 'b']],
    ['FULL_ADDER', ['a', 'b', 'cin']],
    ['ENCODER', ['i0', 'i1', 'i2', 'i3']],
    ['DECODER', ['a1', 'a0']],
  ];

  for (const [type, inputPins] of cases) {
    it(`${type}: схема из вентилей совпадает с самим элементом`, () => {
      const scheme = INTERNAL_SCHEMES[type];
      const def = getDefinition(type);
      expect(scheme, 'у элемента должна быть внутренняя схема').toBeDefined();
      expect(def?.evaluate).toBeDefined();

      // Схему считаем дважды: нашей моделью и настоящим симулятором холста
      const group = buildExpandedGroup(scheme, 0, 0, makeTestIdFactory(type));

      for (const combo of allCombinations(inputPins)) {
        const own = simulateInternalScheme(scheme, combo).outputs;
        expect(own, `модель, входы ${JSON.stringify(combo)}`).toEqual(
          def!.evaluate!(makeNode('t', type), combo, {}, {
            icMap: {},
            depth: 0,
            isColdStart: false,
            simulateSubgraph: () => {
              throw new Error('не ожидается в этих тестах');
            },
          })
        );

        // На холст к группе добавляем источники 0/1 и соединяем с вентилями
        const sourceNodes: CircuitNode[] = inputPins.map((pinId, index) =>
          makeNode(`src_${pinId}`, combo[pinId] ? 'CONST_1' : 'CONST_0', index * 40, -200)
        );
        const sourceWires = scheme.inputs.map((inp, index) => ({
          id: `src_wire_${index}`,
          fromNodeId: `src_${inp.pinId}`,
          fromPinId: 'out',
          toNodeId: group.gateNodeId.get(inp.nodeId)!,
          toPinId: inp.pin,
        }));
        const graph: CircuitGraph = {
          nodes: [...sourceNodes, ...group.nodes],
          wires: [...sourceWires, ...group.wires],
        };
        const sim = simulateCircuit(graph, {}, undefined, 8);
        const fromCanvas = Object.fromEntries(
          scheme.outputs.map((out) => [
            out.pinId,
            sim.pinValues[group.gateNodeId.get(out.nodeId)!]?.out,
          ])
        );
        expect(fromCanvas, `симулятор, входы ${JSON.stringify(combo)}`).toEqual(own);
      }
    });
  }

  it('Замена элемента сохраняет внешние провода', () => {
    const scheme = INTERNAL_SCHEMES.HALF_ADDER;
    const target = makeNode('ha', 'HALF_ADDER', 300, 200);
    const graph: CircuitGraph = {
      nodes: [makeNode('sw_a', 'SWITCH', 0, 0), makeNode('led_s', 'LED', 900, 0), target],
      wires: [
        { id: 'w_in', fromNodeId: 'sw_a', fromPinId: 'out', toNodeId: 'ha', toPinId: 'a' },
        { id: 'w_out', fromNodeId: 'ha', fromPinId: 's', toNodeId: 'led_s', toPinId: 'in' },
      ],
    };

    const result = replaceNodeWithExpandedGroup(graph, target, scheme, makeTestIdFactory('x'));

    expect(result.nodes.some((n) => n.id === 'ha')).toBe(false);
    expect(result.nodes.filter((n) => n.type === 'XOR' || n.type === 'AND')).toHaveLength(2);

    // Вход A идёт на два вентиля → внешний провод размножился
    // (первый сохраняет id, второй получает новый — ищем по источнику)
    const groupIds = new Set(expandedGateIds(result));
    const inputWires = result.wires.filter(
      (w) => w.fromNodeId === 'sw_a' && groupIds.has(w.toNodeId)
    );
    expect(inputWires).toHaveLength(2);
    expect(inputWires[0].id).toBe('w_in');
    expect(result.wires.filter((w) => w.id === 'w_in')).toHaveLength(1);
    // Выход S теперь снимается с вентиля XOR
    const outWire = result.wires.find((w) => w.id === 'w_out')!;
    expect(outWire.toNodeId).toBe('led_s');
    expect(result.nodes.find((n) => n.id === outWire.fromNodeId)?.type).toBe('XOR');
  });

  it('Развёрнутую схему можно свернуть обратно в элемент', () => {
    const scheme = INTERNAL_SCHEMES.FULL_ADDER;
    const target: CircuitNode = { ...makeNode('fa', 'FULL_ADDER', 300, 200), properties: { label: 'Мой сумматор' } };
    const graph: CircuitGraph = {
      nodes: [makeNode('led', 'LED', 900, 0), target],
      wires: [
        { id: 'w_a', fromNodeId: 'ext_a', fromPinId: 'out', toNodeId: 'fa', toPinId: 'a' },
        { id: 'w_s', fromNodeId: 'fa', fromPinId: 's', toNodeId: 'led', toPinId: 'in' },
      ],
    };
    const expanded = replaceNodeWithExpandedGroup(graph, target, scheme, makeTestIdFactory('e'));

    // Свёртка по ЛЮБОМУ вентилю группы
    const anyGate = expanded.nodes.find((n) => n.expandGroup)!;
    const collapsed = collapseExpandedGroup(expanded, anyGate.id)!;

    const restored = collapsed.nodes.find((n) => n.id === 'fa')!;
    expect(restored.type).toBe('FULL_ADDER');
    expect(restored.properties.label).toBe('Мой сумматор');
    expect(collapsed.nodes.some((n) => n.expandGroup)).toBe(false);

    // Внешние провода вернулись на ножки элемента, размноженные копии убраны
    const inWires = collapsed.wires.filter((w) => w.toNodeId === 'fa');
    expect(inWires).toHaveLength(1);
    expect(inWires[0]).toMatchObject({ id: 'w_a', fromNodeId: 'ext_a', toPinId: 'a' });
    expect(collapsed.wires).toContainEqual({ id: 'w_s', fromNodeId: 'fa', fromPinId: 's', toNodeId: 'led', toPinId: 'in' });
    // внутренних проводов группы не осталось
    expect(collapsed.wires).toHaveLength(2);
  });
});

/* ============================================================================
 *  ТРИГГЕРЫ
 *  У триггеров нет «таблицы за один шаг» — их проверяют последовательностями:
 *  подаём подряд случайные наборы входов и на каждом шаге сравниваем Q и ¬Q
 *    а) у самого элемента (evaluate с состоянием);
 *    б) у модели внутренней схемы;
 *    в) у группы вентилей на холсте (настоящий simulateCircuit).
 *  Все три должны идти «в ногу».
 * ============================================================================
 */
const EVAL_CTX = {
  icMap: {},
  depth: 0,
  isColdStart: false,
  simulateSubgraph: () => {
    throw new Error('не ожидается в этих тестах');
  },
};

/** Детерминированный генератор псевдослучайных чисел (тесты воспроизводимы). */
function makeRandom(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface FlipFlopCase {
  type: string;
  /** Входы элемента в порядке битов комбинации. */
  inputPins: string[];
  /** Разрешённые наборы (у SR комбинация S = R = C = 1 запрещена). */
  allowed?: (combo: Record<string, boolean>) => boolean;
}

const FLIP_FLOP_CASES: FlipFlopCase[] = [
  { type: 'SR_FF', inputPins: ['s', 'clk', 'r'], allowed: (c) => !(c.s && c.r && c.clk) },
  { type: 'D_FF', inputPins: ['d', 'clk', 'rst'] },
  { type: 'JK_FF', inputPins: ['j', 'clk', 'k', 'rst'] },
];

describe('Триггеры: развёртка на вентилях ведёт себя как элемент', () => {
  for (const { type, inputPins, allowed } of FLIP_FLOP_CASES) {
    const scheme = INTERNAL_SCHEMES[type];
    const def = getDefinition(type)!;
    const STEPS = 10;
    const SEQUENCES = 300;

    /** Прогнать одну последовательность входов тремя способами; вернуть список [q, nq]. */
    const runThree = (combos: Record<string, boolean>[]) => {
      // а) сам элемент
      const elementNode: CircuitNode = {
        ...makeNode('ff', type),
        state: { value: false, prevClk: false, invalid: false },
      };
      // в) группа на холсте: элемент + переключатели на каждом входе
      const switches = inputPins.map((pin) => ({
        ...makeNode(`sw_${pin}`, 'SWITCH'),
        state: { value: false, prevClk: false, invalid: false },
      }));
      const before: CircuitGraph = {
        nodes: [...switches, elementNode],
        wires: inputPins.map((pin) => ({
          id: `w_${pin}`,
          fromNodeId: `sw_${pin}`,
          fromPinId: 'out',
          toNodeId: 'ff',
          toPinId: pin,
        })),
      };
      let canvas = replaceNodeWithExpandedGroup(before, elementNode, scheme, makeTestIdFactory(type));
      // как в приложении: состояние элемента переходит к вентилям группы
      let prevPins: Record<string, Record<string, boolean>> = seedPinsForExpandedGroup(canvas, scheme, {
        q: false,
        nq: true,
      });
      const qGateId = canvas.nodes.find((n) => n.expandGroup?.gateId === 'q')!.id;
      const nqGateId = canvas.nodes.find((n) => n.expandGroup?.gateId === 'nq')!.id;

      // б) модель — стартует с выходов «элемента»
      let modelState: Record<string, boolean> = { q: false, nq: true };

      const elementResult: boolean[][] = [];
      const modelResult: boolean[][] = [];
      const canvasResult: boolean[][] = [];
      const elementState = { ...elementNode.state! };

      for (const combo of combos) {
        const own = def.evaluate!({ ...elementNode, state: { ...elementState } }, combo, elementState, EVAL_CTX);
        elementResult.push([own.q, own.nq]);

        const model = simulateInternalScheme(scheme, combo, modelState);
        modelState = model.gateOutputs;
        modelResult.push([model.outputs.q, model.outputs.nq]);

        canvas = {
          // переключатели — источники входных сигналов группы
          nodes: canvas.nodes.map((n) =>
            n.id.startsWith('sw_') ? { ...n, state: { ...n.state!, value: combo[n.id.slice(3)] } } : n
          ),
          wires: canvas.wires,
        };
        const sim = simulateCircuit(canvas, {}, prevPins);
        prevPins = sim.pinValues;
        canvas = { nodes: applySimulationStates(canvas.nodes, sim.nodeStates), wires: canvas.wires };
        canvasResult.push([Boolean(sim.pinValues[qGateId]?.out), Boolean(sim.pinValues[nqGateId]?.out)]);
      }
      return { elementResult, modelResult, canvasResult };
    };

    it(`${type}: модель и холст совпадают с элементом на случайных последовательностях`, () => {
      const random = makeRandom(type.length * 7919);
      const allowedCombos = allCombinations(inputPins).filter((c) => !allowed || allowed(c));
      for (let seq = 0; seq < SEQUENCES; seq++) {
        let previous: Record<string, boolean> = { clk: false };
        const combos = Array.from({ length: STEPS }, () => {
          const combo = allowedCombos[Math.floor(random() * allowedCombos.length)];
          // время подготовки: если C идёт 0 → 1, информационные входы не меняются
          // (в реальной схеме D успевает установиться до фронта)
          if (combo.clk && !previous.clk) for (const pin of inputPins) if (pin !== 'clk') combo[pin] = previous[pin];
          // после подстановки мог получиться запрещённый набор (S = R = 1 при C = 1)
          if (allowed && !allowed(combo)) combo.clk = false;
          previous = { ...combo };
          return { ...combo };
        });
        const { elementResult, modelResult, canvasResult } = runThree(combos);
        const steps = combos.map((c, i) => `${i}: ${JSON.stringify(c)} → элем ${elementResult[i]} мод ${modelResult[i]} холст ${canvasResult[i]}`);
        expect(modelResult, `модель, шаги:\n${steps.join('\n')}`).toEqual(elementResult);
        expect(canvasResult, `холст, шаги:\n${steps.join('\n')}`).toEqual(elementResult);
      }
    });

    it(`${type}: типовые режимы — сброс, запись по фронту, хранение`, () => {
      // С = 0 → 1 → 0: один тактовый импульс
      const tick = (inputs: Record<string, boolean>) => [
        { ...inputs, clk: false },
        { ...inputs, clk: true },
        { ...inputs, clk: false },
      ];
      const scenarios: Record<string, Record<string, boolean>[]> = {
        // сброс, затем тактов без изменения входов — хранение
        'сброс и хранение': [{ rst: true }, { rst: false }, ...tick({ rst: false })],
        // сигнал на входе + фронт → записан; смена сигнала без фронта → не записан
        'запись по фронту': [
          { rst: false, s: true, d: true, j: true, k: false },
          ...tick({ rst: false, s: true, d: true, j: true, k: false }),
          { rst: false, s: false, r: true, d: false, j: false, k: true },
          { rst: false, s: true, r: false, d: true, j: true, k: false },
          ...tick({ rst: false, s: true, r: false, d: true, j: true, k: false }),
        ],
      };
      for (const [name, raw] of Object.entries(scenarios)) {
        // берём только ножки этого элемента
        const combos = raw.map((c) => Object.fromEntries(inputPins.map((p) => [p, Boolean(c[p])])));
        const { elementResult, canvasResult } = runThree(combos);
        expect(canvasResult, name).toEqual(elementResult);
      }
    });
  }

  it('JK: счётный режим J = K = 1 переключает выход на каждом фронте', () => {
    const scheme = INTERNAL_SCHEMES.JK_FF;
    let state: Record<string, boolean> = { q: false, nq: true };
    const seen: boolean[] = [];
    for (let i = 0; i < 6; i++) {
      state = simulateInternalScheme(scheme, { j: true, clk: i % 2 === 1, k: true, rst: false }, state).gateOutputs;
      seen.push(state.q);
    }
    // фронты на шагах 1, 3, 5 → Q чередуется
    expect(seen).toEqual([false, true, true, false, false, true]);
  });

  it('Развёртка триггера сохраняет его состояние Q (посев пинов группы)', () => {
    const scheme = INTERNAL_SCHEMES.D_FF;
    const target: CircuitNode = { ...makeNode('d', 'D_FF'), state: { value: true, prevClk: true, invalid: false } };
    const graph: CircuitGraph = { nodes: [target], wires: [] };
    const expanded = replaceNodeWithExpandedGroup(graph, target, scheme, makeTestIdFactory('seed'));
    const seeds = seedPinsForExpandedGroup(expanded, scheme, { q: true, nq: false, clk: true, d: false, rst: false });

    const qGate = expanded.nodes.find((n) => n.expandGroup?.gateId === 'q')!;
    expect(seeds[qGate.id].out).toBe(true);
    // и после расчёта холста с этими посевами Q остаётся единицей
    const sim = simulateCircuit(expanded, {}, seeds);
    expect(sim.pinValues[qGate.id]?.out).toBe(true);
    expect(sim.oscillating).toBe(false);
  });
});

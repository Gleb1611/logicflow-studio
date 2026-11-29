/*
 * ============================================================================
 *  СПРАВКА: ТАБЛИЦА ИСТИННОСТИ ЭЛЕМЕНТА (helpUtils.ts)
 * ============================================================================
 *  Для окна «Справочник». Принцип — один источник истины:
 *   - у триггеров и сумматоров таблица переходов написана вручную
 *     в их файле (help.table) — там есть символы ↑, ×, Q(n);
 *   - у вентилей таблица НЕ хранится: она ГЕНЕРИРУЕТСЯ перебором
 *     всех комбинаций входов через их же evaluate() — та же функция,
 *     что работает в симуляторе. Значит, справка никогда не разойдётся
 *     с поведением элемента.
 * ============================================================================
 */
import { CircuitNode, NodeProperties, NodeRuntimeState } from '../types/circuit';
import { ComponentDefinition, EvaluateContext } from './types';

export interface HelpTable {
  columns: string[];
  rows: string[][];
  /** true — сгенерирована из evaluate (в справке показывается пометка). */
  generated: boolean;
}

/** Заглушка контекста: вентилям он не нужен (комбинационная логика). */
const STUB_CTX: EvaluateContext = {
  icMap: {},
  depth: 0,
  isColdStart: false,
  simulateSubgraph: () => {
    throw new Error('вентиль не использует внутренние схемы');
  },
};

/**
 * Таблица для справочника: ручная (help.table) или сгенерированная
 * из evaluate() для вентилей (2 входа по умолчанию). null — таблицы нет
 * (источники, индикаторы: там состояние, а не функция входов).
 */
export function getHelpTable(
  def: ComponentDefinition
): HelpTable | null {
  // 1) Ручная таблица приоритетна (триггеры, сумматоры)
  if (def.help?.table) {
    return { ...def.help.table, generated: false };
  }

  // 2) Вентили: перебираем комбинации и зовём их собственный evaluate
  if (!def.evaluate || !def.ast) {
    return null;
  }

  const fakeNode: CircuitNode = {
    id: 'help',
    type: def.type,
    x: 0,
    y: 0,
    properties: (def.defaultProps ?? {}) as NodeProperties,
    state: { value: false, prevClk: false, invalid: false } as NodeRuntimeState,
  };
  const geom = def.getGeometry(fakeNode);
  const inPins = geom.pins.filter((p) => p.direction === 'input');
  const outPins = geom.pins.filter((p) => p.direction === 'output');
  if (inPins.length === 0 || outPins.length === 0) {
    return null;
  }

  const count = inPins.length;
  const total = 1 << count;
  const rows: string[][] = [];

  for (let mask = 0; mask < total; mask++) {
    const inputs: Record<string, boolean> = {};
    const inBits: string[] = [];
    for (let i = 0; i < count; i++) {
      const bit = Boolean((mask >> (count - 1 - i)) & 1);
      inputs[inPins[i].id] = bit;
      inBits.push(bit ? '1' : '0');
    }
    const state: NodeRuntimeState = {
      value: false,
      prevClk: false,
      invalid: false,
    };
    const outs = def.evaluate(fakeNode, inputs, state, STUB_CTX);
    rows.push([...inBits, ...outPins.map((p) => (outs[p.id] ? '1' : '0'))]);
  }

  return {
    columns: [...inPins.map((p) => p.label), ...outPins.map((p) => p.label)],
    rows,
    generated: true,
  };
}

/*
 * ============================================================================
 *  РЕЕСТР БИБЛИОТЕКИ — СПИСОК ВСЕХ ЭЛЕМЕНТОВ
 * ============================================================================
 *  ЭТОТ ФАЙЛ — «сердце» модульной системы и всё, что нужно знать для
 *  добавления нового элемента:
 *
 *    ШАГ 1. Создать файл src/library/components/<имя>.tsx — скопировать
 *            любой существующий как шаблон и заполнить 6 разделов
 *            (метаданные, геометрия, логика, рендер, настройки, флаги).
 *    ШАГ 2. Добавить строку типа в union ComponentType
 *            (src/types/circuit.ts) — это нужно TypeScript, чтобы
 *            компилятор знал новое имя.
 *    ШАГ 3. Дописать одну строку в список LIBRARY ниже.
 *
 *  После этого элемент сам появится в палитре, начнёт считаться
 *  движком, рисоваться на холсте, настраиваться в инспекторе и
 *  попадать в таблицу истинности — ни один другой файл править не надо.
 *
 *  Ниже — простые функции-справки: остальной код приложения НЕ ходит
 *  по списку сам, а спрашивает здесь: «это вход схемы?», «дай
 *  наблюдаемые пины», «какая категория у элемента?» и т.д.
 * ============================================================================
 */
import { CircuitNode } from '../types/circuit';
import { ComponentDefinition } from './types';

/* --- Все элементы (порядок = порядок в палитре внутри категории) --- */
import { switchDef } from './components/switch';
import { buttonDef } from './components/button';
import { clockDef } from './components/clock';
import { const0Def, const1Def } from './components/constants';
import { bufferDef } from './components/buffer';
import { notDef } from './components/not';
import { andDef } from './components/and';
import { nandDef } from './components/nand';
import { orDef } from './components/or';
import { norDef } from './components/nor';
import { xorDef } from './components/xor';
import { xnorDef } from './components/xnor';
import { halfAdderDef } from './components/half_adder';
import { fullAdderDef } from './components/full_adder';
import { encoderDef } from './components/encoder';
import { decoderDef } from './components/decoder';
import { srFfDef } from './components/sr_ff';
import { dFfDef } from './components/d_ff';
import { jkFfDef } from './components/jk_ff';
import { ledDef } from './components/led';
import { hexDisplayDef } from './components/hex_display';
import { seg7Def } from './components/seg7';
import { labelDef } from './components/label';
import { customIcDef } from './components/custom_ic';

/**
 * ПОЛНЫЙ СПИСОК ЭЛЕМЕНТОВ БИБЛИОТЕКИ.
 * Новые элементы дописываются сюда одной строкой (см. инструкцию вверху).
 */
export const LIBRARY: ComponentDefinition[] = [
  // Источники сигнала
  switchDef,
  buttonDef,
  clockDef,
  const1Def,
  const0Def,

  // Логические вентили
  bufferDef,
  notDef,
  andDef,
  nandDef,
  orDef,
  norDef,
  xorDef,
  xnorDef,

  // Арифметика
  halfAdderDef,
  fullAdderDef,
  encoderDef,
  decoderDef,

  // Триггеры и память
  srFfDef,
  dFfDef,
  jkFfDef,

  // Индикаторы и вывод
  ledDef,
  hexDisplayDef,
  seg7Def,

  // Пользовательские микросхемы и оформление
  customIcDef,
  labelDef,
];

/* --- Быстрый поиск по строке типа (например 'D_FF') --- */
const BY_TYPE = new Map(LIBRARY.map((def) => [def.type as string, def]));

/** Определение элемента по его строке типа. undefined — тип неизвестен. */
export function getDefinition(type: string): ComponentDefinition | undefined {
  return BY_TYPE.get(type);
}

/* --- Множества флагов (собираются один раз при старте) --- */
const INPUT_SOURCES = new Set(
  LIBRARY.filter((d) => d.isInputSource).map((d) => d.type as string)
);
const SEQUENTIAL = new Set(
  LIBRARY.filter((d) => d.sequential).map((d) => d.type as string)
);
const TICKABLE = new Set(
  LIBRARY.filter((d) => d.tickable).map((d) => d.type as string)
);

/** Элемент является источником сигнала — входом всей схемы? */
export function isInputSourceType(type: string): boolean {
  return INPUT_SOURCES.has(type);
}

/** Элемент последовательностный (с памятью / тактируемый)? */
export function isSequentialType(type: string): boolean {
  return SEQUENTIAL.has(type);
}

/** Элемент тикает сам (Clock — планировщик в App переключает его)? */
export function isTickableType(type: string): boolean {
  return TICKABLE.has(type);
}

/** Какую автоподпись давать элементу при добавлении на холст? */
export function getAutoLabelKind(
  type: string
): 'input' | 'output' | undefined {
  return getDefinition(type)?.autoLabel;
}

/**
 * Наблюдаемые пины узла — те, что считаются выходами ВСЕЙ схемы:
 * по ним строятся колонки таблицы истинности и выходные пины микросхем.
 * Возвращает список { pinId, label }.
 */
export function getObservedPins(
  node: Pick<CircuitNode, 'type' | 'properties' | 'icId'>
): { pinId: string; label: string }[] {
  const def = getDefinition(node.type);
  if (!def?.observedPins?.length) return [];
  const fromNodeLabel = def.observedLabelFrom !== 'pin';
  const geomPins = def.getGeometry(node);
  return def.observedPins.map((pinId) => ({
    pinId,
    label: fromNodeLabel
      ? // LED: подпись = метка самого элемента (может быть пустой —
        // тогда анализатор присвоит Y, Y1... как раньше)
        (node.properties.label || '').trim()
      : // сумматор: подпись = имя пина из геометрии (S, Cout)
        (geomPins.pins.find((p) => p.id === pinId)?.label ?? pinId),
  }));
}

/* Переэкспорт типов и подписей категорий: остальной код импортирует
 * всё, что касается библиотеки, из этого файла. */
export * from './types';
export * from './internalSchemes';

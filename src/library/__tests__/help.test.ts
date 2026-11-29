/*
 * ============================================================================
 *  ТЕСТЫ СПРАВОЧНИКА ПО ЭЛЕМЕНТАМ
 * ============================================================================
 *  Требование научрука: «таблица истинности, справка, ссылки на ютуб
 *  по каждой теме». Проверяем, что это НЕ декорация:
 *   1) у КАЖДОГО элемента библиотеки есть принцип и хотя бы одно видео;
 *   2) у вентилей таблица истинности сгенерирована из evaluate и она
 *      СОВПАДАЕТ с известными таблицами (AND, XOR, NOT — эталоны);
 *   3) у сумматоров и триггеров ручные таблицы переходов на месте;
 *   4) все видео-ссылки ведут на поиск YouTube (валидный URL).
 * ============================================================================
 */
import { describe, expect, it } from 'vitest';
import { LIBRARY, getDefinition } from '../index';
import { getHelpTable } from '../helpUtils';

describe('Справочник по элементам (help)', () => {
  it('у каждого элемента есть принцип работы и видео по теме', () => {
    expect(LIBRARY.length).toBeGreaterThanOrEqual(20);
    for (const def of LIBRARY) {
      expect(def.help, `${def.type}: нет help`).toBeDefined();
      expect(def.help!.principle.length, `${def.type}: пустой принцип`).toBeGreaterThan(40);
      expect(def.help!.videos.length, `${def.type}: нет видео`).toBeGreaterThanOrEqual(1);
      for (const v of def.help!.videos) {
        expect(v.url.startsWith('https://www.youtube.com/results?search_query='), `${def.type}: ссылка не на поиск YouTube`).toBe(true);
      }
    }
  });

  it('таблица вентиля генерируется из evaluate и совпадает с эталонами', () => {
    // AND: 1 только на 11
    const and = getHelpTable(getDefinition('AND')!);
    expect(and?.generated).toBe(true);
    expect(and?.columns).toEqual(['IN1', 'IN2', 'OUT']);
    expect(and?.rows).toEqual([
      ['0', '0', '0'],
      ['0', '1', '0'],
      ['1', '0', '0'],
      ['1', '1', '1'],
    ]);

    // XOR: нечётность
    const xor = getHelpTable(getDefinition('XOR')!);
    expect(xor?.rows.map((r) => r[2])).toEqual(['0', '1', '1', '0']);

    // NOT: инверсия
    const not = getHelpTable(getDefinition('NOT')!);
    expect(not?.columns).toEqual(['IN', 'OUT']);
    expect(not?.rows).toEqual([
      ['0', '1'],
      ['1', '0'],
    ]);

    // NAND: инвертированный AND
    const nand = getHelpTable(getDefinition('NAND')!);
    expect(nand?.rows.map((r) => r[2])).toEqual(['1', '1', '1', '0']);
  });

  it('у сумматоров и триггеров — ручные таблицы переходов', () => {
    const fa = getHelpTable(getDefinition('FULL_ADDER')!);
    expect(fa?.generated).toBe(false);
    expect(fa?.columns).toEqual(['A', 'B', 'Cin', 'S', 'Cout']);
    expect(fa?.rows).toHaveLength(8); // вся таблица истинности
    // строка 111: S=1, Cout=1
    expect(fa?.rows[7]).toEqual(['1', '1', '1', '1', '1']);
    // строка 011: S=0, Cout=1 (перенос)
    expect(fa?.rows[3]).toEqual(['0', '1', '1', '0', '1']);

    const ha = getHelpTable(getDefinition('HALF_ADDER')!);
    expect(ha?.rows).toHaveLength(4);
    expect(ha?.rows[3]).toEqual(['1', '1', '0', '1']); // 1+1 = S=0, C=1

    const dff = getHelpTable(getDefinition('D_FF')!);
    expect(dff?.generated).toBe(false);
    expect(dff?.columns).toEqual(['CLK', 'D', 'RST', 'Q(n+1)']);
    expect(dff?.rows[0][0]).toBe('↑'); // запись по фронту

    const jk = getHelpTable(getDefinition('JK_FF')!);
    // счётный режим J=K=1: в таблице есть строка переключения ¬Q(n).
    // Сравниваем по коду символа (U+00AC «¬»), чтобы не зависеть от
    // вариантов юникод-негатива при копировании литерала.
    expect(
      jk?.rows.some((r) =>
        r.some((cell) => cell.includes(`\u00acQ(n)`))
      )
    ).toBe(true);
  });

  it('справка сумматора объясняет связь с темой курсовой', () => {
    const fa = getDefinition('FULL_ADDER')!;
    expect(fa.help!.principle).toContain('переполнени'); // мостик к накопителю суммы
    const dff = getDefinition('D_FF')!;
    expect(dff.help!.principle).toContain('регистр');
  });
});

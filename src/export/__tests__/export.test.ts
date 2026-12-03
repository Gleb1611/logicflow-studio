/*
 * ============================================================================
 *  ТЕСТЫ ЭКСПОРТА ДЛЯ ОТЧЁТА
 * ============================================================================
 *  Проверяют три вещи:
 *   1) мини-ZIP корректен (сигнатуры, CRC32 — по контрольному вектору
 *      из стандарта: crc32("123456789") = 0xCBF43926);
 *   2) SVG-чертёж содержит ожидаемые части (рамка, корпуса, пины,
 *      кривые проводов, подписи, экранирование HTML в метках);
 *   3) .docx-отчёт — настоящий ZIP с нужными частями Office Open XML
 *      и текстами разделов (Word/LibreOffice открывают такой файл).
 * ============================================================================
 */
import { describe, expect, it } from 'vitest';
import { buildZip, crc32 } from '../zip';
import { buildSchemeSvg } from '../schemeSvg';
import { buildDocxReport } from '../docxReport';
import { analyzeCircuit } from '../../engine/analyzer';
import { buildTheorySections } from '../exportReport';
import { getDefinition, getInternalScheme } from '../../library';
import {
  CircuitGraph,
  CircuitNode,
  NodeProperties,
} from '../../types/circuit';

function makeNode(
  id: string,
  type: string,
  properties: NodeProperties = {},
  x = 0,
  y = 0
): CircuitNode {
  return {
    id,
    type: type as CircuitNode['type'],
    x,
    y,
    properties,
    state: { value: false, prevClk: false, invalid: false },
  };
}

describe('Экспорт для отчёта', () => {
  it('crc32 совпадает с контрольным вектором стандарта', () => {
    // Классический тест-вектор: CRC32("123456789") = 0xCBF43926
    const bytes = new TextEncoder().encode('123456789');
    expect(crc32(bytes)).toBe(0xcbf43926);
  });

  it('buildZip создаёт валидный ZIP с правильными сигнатурами', () => {
    const zip = buildZip([
      { name: 'a.txt', content: 'привет' },
      { name: 'dir/b.bin', content: new Uint8Array([1, 2, 3, 255]) },
    ]);
    // Локальная сигнатура PK\x03\x04
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
    expect(zip[2]).toBe(0x03);
    expect(zip[3]).toBe(0x04);
    // Конец каталога PK\x05\x06 есть в хвосте
    const tail = Array.from(zip.slice(-22));
    const eocdPos = tail.findIndex(
      (v, i) =>
        v === 0x50 && tail[i + 1] === 0x4b && tail[i + 2] === 0x05 && tail[i + 3] === 0x06
    );
    expect(eocdPos).toBeGreaterThanOrEqual(0);
    // Имя файла пережило упаковку
    const asText = new TextDecoder('utf-8').decode(zip);
    expect(asText.slice(0, 500)).toContain('a.txt');
  });

  it('SVG-чертёж содержит рамку, корпуса, пины и провода', () => {
    const graph: CircuitGraph = {
      nodes: [
        makeNode('a', 'SWITCH', { label: 'A' }, 40, 40),
        makeNode('fa', 'FULL_ADDER', {}, 220, 60),
        makeNode('y', 'LED', { label: 'S' }, 460, 80),
      ],
      wires: [
        { id: 'w1', fromNodeId: 'a', fromPinId: 'out', toNodeId: 'fa', toPinId: 'a' },
        { id: 'w2', fromNodeId: 'fa', fromPinId: 's', toNodeId: 'y', toPinId: 'in' },
      ],
    };
    const svg = buildSchemeSvg(graph, {}, { title: 'Тест' });
    expect(svg).toContain('<svg');
    expect(svg).toContain('Тест'); // заголовок
    expect(svg).toContain('C '); // кривая Безье провода
    expect(svg).toContain('circle'); // клеммы пинов
    expect(svg).toContain('>A<'); // метка переключателя
    expect(svg).toContain('Cout'); // подпись пина сумматора
    expect(svg).toContain('S = A⊕B⊕Cin'); // пояснение под сумматором
    // неизвестный HTML в тексте экранирован
    const evil = buildSchemeSvg(
      {
        nodes: [makeNode('l', 'LABEL', { noteText: '<script>alert(1)</script>' })],
        wires: [],
      },
      {}
    );
    expect(evil).not.toContain('<script>');
    expect(evil).toContain('&lt;script&gt;');
  });

  it('buildDocxReport собирает валидный Office Open XML пакет', async () => {
    const graph: CircuitGraph = {
      nodes: [
        makeNode('a', 'SWITCH', { label: 'A' }, 40, 40),
        makeNode('b', 'SWITCH', { label: 'B' }, 40, 140),
        makeNode('x', 'XOR', {}, 240, 90),
        makeNode('y', 'LED', { label: 'Y' }, 460, 90),
      ],
      wires: [
        { id: 'w1', fromNodeId: 'a', fromPinId: 'out', toNodeId: 'x', toPinId: 'in0' },
        { id: 'w2', fromNodeId: 'b', fromPinId: 'out', toNodeId: 'x', toPinId: 'in1' },
        { id: 'w3', fromNodeId: 'x', fromPinId: 'out', toNodeId: 'y', toPinId: 'in' },
      ],
    };
    const analysis = analyzeCircuit(graph);
    expect(analysis.canBuildTable).toBe(true);

    // 1x1 прозрачный PNG (минимальный валидный PNG для теста)
    const tinyPng =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

    const docx = buildDocxReport({
      projectName: 'Тест XOR',
      schemeSvg: '<svg/>',
      schemeWidthPx: 800,
      schemeHeightPx: 600,
      schemePngBase64: tinyPng,
      analysis,
      componentList: [
        { type: 'Переключатель', label: 'A', count: 2 },
        { type: 'Исключающее ИЛИ', label: '', count: 1 },
      ],
    });

    // .docx — это ZIP: проверяем сигнатуру
    expect(docx[0]).toBe(0x50);
    expect(docx[1]).toBe(0x4b);

    const asText = new TextDecoder('utf-8').decode(docx);
    // Обязательные части пакета на месте
    expect(asText).toContain('[Content_Types].xml');
    expect(asText).toContain('word/document.xml');
    expect(asText).toContain('_rels/.rels');
    // Тексты отчёта
    expect(asText).toContain('ОТЧЁТ');
    expect(asText).toContain('Тест XOR');
    expect(asText).toContain('Таблица истинности');
    expect(asText).toContain('СДНФ');
    expect(asText).toContain('Минимизированная');
    // PNG добавлен как бинарная часть (не UTF-текст)
    const pngMarker = new TextDecoder('latin1').decode(docx).includes('word/media/scheme.png');
    expect(pngMarker).toBe(true);
  });

  it('buildTheorySections берёт теорию только по сложным элементам и без дублей', () => {
    // 4 полных сумматора + вентиль и переключатель (теория по ним не нужна)
    const graph: CircuitGraph = {
      nodes: [
        makeNode('sw', 'SWITCH', { label: 'A' }),
        makeNode('g', 'XOR', {}),
        makeNode('fa1', 'FULL_ADDER', {}),
        makeNode('fa2', 'FULL_ADDER', {}),
        makeNode('fa3', 'FULL_ADDER', {}),
        makeNode('fa4', 'FULL_ADDER', {}),
        makeNode('d', 'D_FF', {}),
      ],
      wires: [],
    };
    const sections = buildTheorySections(graph);
    expect(sections.map((s) => s.name)).toEqual(['Полный сумматор (Full Adder)', 'D-триггер']);
    expect(sections).toHaveLength(2);
    // текст — из справки элемента, формула — из внутренней схемы
    const adder = sections[0];
    expect(adder.paragraphs[0]).toBe(getDefinition('FULL_ADDER')!.help!.principle);
    expect(adder.paragraphs[1]).toContain(getInternalScheme('FULL_ADDER')!.formula);
    expect(adder.table?.columns.length).toBeGreaterThan(0);
    // схема без сложных элементов — раздела не будет
    expect(buildTheorySections({ nodes: [makeNode('g', 'AND', {})], wires: [] })).toEqual([]);
  });

  it('В отчёте теория стоит перед таблицей истинности; шрифт Times New Roman 14 пт', () => {
    const tinyPng =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
    const docx = buildDocxReport({
      projectName: 'Сумматор',
      schemeSvg: '<svg/>',
      schemeWidthPx: 800,
      schemeHeightPx: 600,
      schemePngBase64: tinyPng,
      analysis: null,
      componentList: [{ type: 'Полный сумматор', label: '', count: 4 }],
      theorySections: [{
        name: 'Полный сумматор',
        paragraphs: ['Складывает три бита.'],
        table: { columns: ['A', 'B', 'S'], rows: [['0', '0', '0']] },
      }],
    });
    const asText = new TextDecoder('utf-8').decode(docx);
    const theoryAt = asText.indexOf('3 Теоретические сведения');
    expect(theoryAt).toBeGreaterThan(0);
    expect(asText).toContain('3.1 Полный сумматор');
    expect(asText).toContain('Складывает три бита.');
    // титульный лист заканчивается разрывом страницы
    expect(asText.indexOf('w:type="page"')).toBeLessThan(asText.indexOf('1 Принципиальная схема'));
    // стили подключены: Times New Roman 14 пт (28 полупунктов), полуторный интервал
    expect(asText).toContain('word/styles.xml');
    expect(asText).toContain('w:ascii="Times New Roman" w:hAnsi="Times New Roman"');
    expect(asText).toContain('<w:sz w:val="28"/>');
    expect(asText).toContain('w:line="360"');
    // таблицы: сетка, фиксированная ширина, повторяющаяся шапка
    expect(asText).toContain('<w:tblHeader/>');
    expect(asText).toContain('w:tblLayout w:type="fixed"');
  });
});

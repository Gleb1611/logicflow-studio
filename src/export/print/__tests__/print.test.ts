/*
 * ============================================================================
 *  ТЕСТЫ ЭКСПОРТА ЛИСТА ПО ШАБЛОНУ
 * ============================================================================
 *  Проверяют чистую логику без браузера: размеры листов, подстановку полей,
 *  сборку SVG, редакторную модель, хранилище шаблонов, защиту от «грязного»
 *  импорта и структуру .vsdx. Растеризация (canvas) — только в браузере.
 * ============================================================================
 */
import { describe, expect, it } from 'vitest';
import { BUILTIN_TEMPLATES } from '../builtinTemplates';
import { buildSheetSvg, fitScheme, getSchemeArea, parseSvgSize } from '../composeSheet';
import { defaultFields, paperSizeMm } from '../paper';
import { esc, fitText, substituteFields } from '../renderTemplate';
import {
  addElement, cloneTemplate, createBlankTemplate, createElement, moveElement,
  resizeToPoint, sanitizeTemplate, snap, usedFieldKeys,
} from '../templateModel';
import {
  deleteTemplate, loadCustomTemplates, loadExportPrefs, parseTemplateFile,
  saveCustomTemplates, upsertTemplate,
} from '../templateStore';
import { buildVsdx } from '../vsdx';
import { buildSchemeSvg } from '../../schemeSvg';
import { composeSheet } from '../exportSheet';
import { CircuitGraph, CircuitNode } from '../../../types/circuit';

/** Хранилище в памяти вместо localStorage. */
function memStorage() {
  const m: Record<string, string> = {};
  return {
    getItem: (k: string) => (k in m ? m[k] : null),
    setItem: (k: string, v: string) => { m[k] = v; },
    raw: m,
  };
}

const SCHEME = '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300" viewBox="0 0 600 300"><rect width="600" height="300" fill="#eee"/></svg>';

describe('Бумага и поля', () => {
  it('А3 альбомный — 420×297 мм, книжный — 297×420', () => {
    expect(paperSizeMm('A3', 'landscape')).toEqual({ w: 420, h: 297 });
    expect(paperSizeMm('A3', 'portrait')).toEqual({ w: 297, h: 420 });
  });

  it('подстановка полей и экранирование', () => {
    expect(substituteFields('Автор: {{author}}', { author: 'Иванов' })).toBe('Автор: Иванов');
    expect(substituteFields('{{нет}} {{x}}', { x: '1' })).toBe('{{нет}} 1');
    expect(substituteFields('{{x}}', null)).toBe('{{x}}');
    expect(esc('<a & "b">')).toBe('&lt;a &amp; &quot;b&quot;&gt;');
  });

  it('defaultFields берёт название из проекта и ставит дату', () => {
    const f = defaultFields('Сумматор');
    expect(f.title).toBe('Сумматор');
    expect(f.date).toBeTruthy();
  });
});

describe('Встроенные шаблоны', () => {
  it('у каждого ровно одна область схемы, внутри листа, формат А3', () => {
    for (const t of BUILTIN_TEMPLATES) {
      const { w, h } = paperSizeMm(t.format, t.orientation);
      const schemes = t.elements.filter((e) => e.kind === 'scheme');
      expect(schemes).toHaveLength(1);
      const a = getSchemeArea(t);
      expect(a.x).toBeGreaterThan(-0.001);
      expect(a.x + a.w).toBeLessThan(w + 0.001);
      expect(a.y + a.h).toBeLessThan(h + 0.001);
      expect(t.format).toBe('A3');
      expect(t.builtIn).toBe(true);
    }
  });

  it('id элементов уникальны внутри шаблона', () => {
    for (const t of BUILTIN_TEMPLATES) {
      expect(new Set(t.elements.map((e) => e.id)).size).toBe(t.elements.length);
    }
  });
});

describe('Сборка листа', () => {
  it('размер листа в мм, поля подставлены и экранированы, чертёж вложен', () => {
    const t = BUILTIN_TEMPLATES[0];
    const res = buildSheetSvg({
      template: t,
      schemeSvg: SCHEME,
      fields: { ...defaultFields('A & B <x>'), author: 'Иванов' },
    });
    expect(res.widthMm).toBe(420);
    expect(res.heightMm).toBe(297);
    expect(res.svg).toContain('width="420mm"');
    expect(res.svg).toContain('A &amp; B &lt;x&gt;');
    expect(res.svg).toContain('Иванов');
    expect(res.svg).toContain('viewBox="0 0 600 300"'); // вложенный чертёж
    expect(res.svg).not.toContain('{{title}}');
  });

  it('чертёж вписан в область по центру и не вылезает', () => {
    const area = { x: 10, y: 10, w: 400, h: 200 };
    const r = fitScheme(area, 600, 300);
    expect(r.x).toBeGreaterThan(area.x - 0.001);
    expect(r.y + r.h).toBeLessThan(area.y + area.h + 0.001);
    expect(r.x + r.w / 2).toBeCloseTo(area.x + area.w / 2, 5);
    expect(r.w / r.h).toBeCloseTo(2, 5); // пропорции сохранены
  });

  it('маленькая схема не растягивается на весь лист', () => {
    const r = fitScheme({ x: 0, y: 0, w: 400, h: 280 }, 100, 50);
    expect(r.w).toBeLessThan(60); // ограничение увеличения
  });

  it('без области схемы чертёж идёт на весь лист с полями', () => {
    const t = { ...createBlankTemplate(), elements: [] };
    const a = getSchemeArea(t);
    expect(a).toEqual({ x: 10, y: 10, w: 400, h: 277 });
  });

  it('parseSvgSize читает размеры, в том числе дробные', () => {
    expect(parseSvgSize('<svg width="120.5" height="80">')).toEqual({ w: 120.5, h: 80 });
  });
});

describe('Модель шаблона (редактор)', () => {
  it('область схемы только одна: новая заменяет старую', () => {
    const t = createBlankTemplate();
    const els = addElement(t.elements, createElement('scheme', 1, 1));
    expect(els.filter((e) => e.kind === 'scheme')).toHaveLength(1);
    expect(addElement(els, createElement('rect', 0, 0))).toHaveLength(2);
  });

  it('привязка к сетке, сдвиг линии, минимальный размер', () => {
    expect(snap(12.4, 5)).toBe(10);
    expect(snap(12.4, 0)).toBe(12.4);
    const line = createElement('line', 0, 0);
    const moved = moveElement({ ...line, x2: 10, y2: 5 } as typeof line, 3, 4);
    expect(moved).toEqual(expect.objectContaining({ x: 3, y: 4, x2: 13, y2: 9 }));
    const r = resizeToPoint(createElement('rect', 10, 10), 5, 5);
    expect(r.kind === 'rect' && r.w).toBe(1);
  });

  it('копия шаблона получает новые id и становится пользовательской', () => {
    const src = BUILTIN_TEMPLATES[0];
    const c = cloneTemplate(src);
    expect(c.id).not.toBe(src.id);
    expect(c.builtIn).toBe(false);
    expect(c.elements).toHaveLength(src.elements.length);
    expect(c.elements[0].id).not.toBe(src.elements[0].id);
  });

  it('usedFieldKeys находит поля в тексте', () => {
    const keys = usedFieldKeys(BUILTIN_TEMPLATES[1]);
    expect(keys).toContain('title');
    expect(keys).toContain('author');
  });
});

describe('Защита импорта шаблона', () => {
  it('мусор отбрасывается, числа и цвета ограничиваются', () => {
    const t = sanitizeTemplate({
      name: 'x'.repeat(500),
      format: 'A9',
      builtIn: true,
      elements: [
        { kind: 'rect', x: 1e9, y: 'a', w: -5, h: NaN, fill: 'url(javascript:1)' },
        { kind: 'evil' },
        null,
        { kind: 'scheme', x: 0, y: 0, w: 10, h: 10 },
        { kind: 'scheme', x: 5, y: 5, w: 50, h: 50 },
      ],
    });
    expect(t.name.length).toBe(80);
    expect(t.format).toBe('A3');
    expect(t.builtIn).toBe(false);
    expect(t.elements).toHaveLength(2); // rect + одна область схемы
    const rect = t.elements[0];
    expect(rect.kind === 'rect' && rect.fill).toBe('none');
    expect(rect.x).toBeLessThan(1e4);
  });

  it('файл без элементов — ошибка', () => {
    expect(() => parseTemplateFile('{"a":1}')).toThrow();
    expect(() => sanitizeTemplate(42)).toThrow();
  });
});

describe('Хранилище шаблонов', () => {
  it('сохранение, чтение, замена по id, удаление', () => {
    const st = memStorage();
    let list = loadCustomTemplates(st);
    expect(list).toEqual([]);
    const a = cloneTemplate(BUILTIN_TEMPLATES[0], 'Мой');
    list = upsertTemplate(list, a, st);
    expect(loadCustomTemplates(st)).toHaveLength(1);
    list = upsertTemplate(list, { ...a, name: 'Переименован' }, st);
    expect(loadCustomTemplates(st)).toHaveLength(1);
    expect(loadCustomTemplates(st)[0].name).toBe('Переименован');
    list = deleteTemplate(list, a.id, st);
    expect(loadCustomTemplates(st)).toHaveLength(0);
  });

  it('встроенные шаблоны не попадают в localStorage', () => {
    const st = memStorage();
    saveCustomTemplates([...BUILTIN_TEMPLATES], st);
    expect(loadCustomTemplates(st)).toHaveLength(0);
  });

  it('битый JSON не ломает приложение', () => {
    const st = memStorage();
    st.setItem('logicflow_print_templates_v1', '{не json');
    expect(loadCustomTemplates(st)).toEqual([]);
    st.setItem('logicflow_export_prefs_v1', '###');
    expect(loadExportPrefs(st).format).toBe('png');
  });
});

describe('Visio (.vsdx)', () => {
  it('это ZIP с нужными частями Open Packaging', () => {
    const t = BUILTIN_TEMPLATES[0];
    const sheet = buildSheetSvg({ template: t, schemeSvg: SCHEME, fields: defaultFields('Тест') });
    const bytes = buildVsdx({
      template: t,
      fields: { ...defaultFields('Тест & <проверка>') },
      widthMm: sheet.widthMm,
      heightMm: sheet.heightMm,
      schemePng: new Uint8Array([137, 80, 78, 71]),
      schemeRect: sheet.schemeRect,
    });
    expect(bytes[0]).toBe(0x50); // 'P'
    expect(bytes[1]).toBe(0x4b); // 'K'
    const text = new TextDecoder('latin1').decode(bytes);
    for (const part of [
      '[Content_Types].xml', 'visio/document.xml', 'visio/pages/pages.xml',
      'visio/pages/page1.xml', 'visio/media/image1.png',
    ]) {
      expect(text).toContain(part);
    }
    expect(text).toContain('application/vnd.ms-visio.drawing.main+xml');
    // чертёж — фигура-картинка, а пользовательский текст экранирован
    expect(text).toContain('ForeignType="Bitmap"');
    expect(text).toContain('&amp;');
    expect(text).toContain('&lt;');
    expect(text).not.toMatch(/<Text>[^<]*[&](?!amp;|lt;|gt;|quot;)/);
  });
});

describe('Регрессия: чертёж схемы — валидный XML', () => {
  it('символ & внутри вентилей AND/NAND экранируется', () => {
    const mk = (id: string, type: string): CircuitNode => ({
      id, type: type as CircuitNode['type'], x: 0, y: 0, properties: {},
      state: { value: false, prevClk: false, invalid: false },
    });
    const graph: CircuitGraph = { nodes: [mk('a', 'AND'), mk('b', 'NAND')], wires: [] };
    const svg = buildSchemeSvg(graph, {}, { bare: true });
    expect(svg).toContain('>&amp;</text>');
    expect(svg).not.toMatch(/>&</);
    // bare: без собственной белой подложки и рамки
    expect(svg).not.toContain('fill="#ffffff"/>\n<rect x="8"');
  });
});

describe('Расположение элементов на листе', () => {
  const mk = (id: string, x: number, y: number): CircuitNode => ({
    id, type: 'SWITCH', x, y, properties: {},
    state: { value: false, prevClk: false, invalid: false },
  });
  const graph: CircuitGraph = { nodes: [mk('a', 100, 100), mk('b', 400, 250)], wires: [] };
  const base = {
    graph, icMap: {}, template: BUILTIN_TEMPLATES[2], fields: defaultFields('t'),
  };
  /** Позиции корпусов (rect с rx="6") в чертеже схемы. */
  const boxes = (svg: string) =>
    [...svg.matchAll(/<rect x="([\d.-]+)" y="([\d.-]+)"[^>]*rx="6"/g)].map((m) => [Number(m[1]), Number(m[2])]);

  it('«как на холсте»: относительные расстояния равны координатам на холсте', () => {
    const [a, b] = boxes(composeSheet({ ...base, autoLayout: false }).schemeSvg);
    expect(b[0] - a[0]).toBe(300);
    expect(b[1] - a[1]).toBe(150);
  });

  it('автокомпоновка раскладывает иначе', () => {
    const [a, b] = boxes(composeSheet({ ...base, autoLayout: true }).schemeSvg);
    expect(b[0] - a[0] === 300 && b[1] - a[1] === 150).toBe(false);
  });
});

describe('Подгонка текста под ячейку', () => {
  const cell = (text: string, w = 60, h = 40, fontMm = 5, bold = true) =>
    ({ id: 't', kind: 'text', x: 0, y: 0, w, h, text, fontMm, bold, italic: false, align: 'center' } as const);

  it('короткий текст не меняется', () => {
    const r = fitText(cell('Схема'), { title: '' });
    expect(r.lines).toEqual(['Схема']);
    expect(r.fontMm).toBe(5);
  });

  it('длинное название переносится по словам и помещается в ячейку', () => {
    const r = fitText(cell('Одноразрядный полный сумматор'), {});
    expect(r.lines.length).toBeGreaterThan(1);
    for (const l of r.lines) expect(l.length * r.fontMm * 0.58).toBeLessThan(60);
    expect(r.lines.length * r.fontMm * 1.2).toBeLessThan(40.01);
  });

  it('очень длинное слово уменьшает кегль, но не ниже минимума', () => {
    const r = fitText(cell('Н'.repeat(200), 30, 10), {});
    expect(r.fontMm).toBeLessThan(5);
    expect(r.fontMm).toBeGreaterThanOrEqual(1.8);
  });

  it('в редакторе (без полей) текст не трогается', () => {
    const r = fitText(cell('{{title}} очень длинный текст токена'), null);
    expect(r.fontMm).toBe(5);
  });
});

describe('Шаблон А3 по ГОСТ 2.104', () => {
  it('обозначение документа в углу повёрнуто на 180°, личных данных в шаблоне нет', () => {
    const t = BUILTIN_TEMPLATES[0];
    const res = buildSheetSvg({ template: t, schemeSvg: SCHEME, fields: defaultFields('') });
    expect(res.svg).toContain('rotate(180');
    const texts = t.elements.filter((e) => e.kind === 'text').map((e) => (e as { text: string }).text);
    // все надписи, зависящие от человека, — только поля {{...}}
    expect(texts.filter((s) => /[А-ЯЁ][а-яё]+ [А-ЯЁ]\./.test(s))).toHaveLength(0);
  });
});

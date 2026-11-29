/*
 * ============================================================================
 *  ЭЛЕМЕНТ: HEX-ИНДИКАТОР (4 бита, 0..F)
 * ============================================================================
 *  Семисегментный индикатор со ВСТРОЕННЫМ дешифратором: подаёшь тетраду
 *  (биты с весами 8-4-2-1) — на экране загорается шестнадцатеричная цифра
 *  от 0 до F. Аналог DCD_HEX из Multisim. Логики не вычисляет — только
 *  показывает, поэтому и сам не является «выходом» таблицы истинности.
 * ============================================================================
 */
import { ComponentDefinition } from '../types';
import { SevenSegFace } from '../shared';

/* Дешифратор тетрады → сегменты A..G (true = сегмент горит) */
const HEX_SEGMENTS: Record<
  number,
  [boolean, boolean, boolean, boolean, boolean, boolean, boolean]
> = {
  0: [true, true, true, true, true, true, false],
  1: [false, true, true, false, false, false, false],
  2: [true, true, false, true, true, false, true],
  3: [true, true, true, true, false, false, true],
  4: [false, true, true, false, false, true, true],
  5: [true, false, true, true, false, true, true],
  6: [true, false, true, true, true, true, true],
  7: [true, true, true, false, false, false, false],
  8: [true, true, true, true, true, true, true],
  9: [true, true, true, true, false, true, true],
  10: [true, true, true, false, true, true, true], // A
  11: [false, false, true, true, true, true, true], // b
  12: [true, false, false, true, true, true, false], // C
  13: [false, true, true, true, true, false, true], // d
  14: [true, false, false, true, true, true, true], // E
  15: [true, false, false, false, true, true, true], // F
};

export const hexDisplayDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'HEX_DISPLAY',
  name: 'HEX-индикатор (4 бита)',
  shortLabel: 'HEX',
  category: 'outputs',
  description:
    'Семисегментный индикатор со встроенным дешифратором 0..F (входы 8-4-2-1)',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'HEX-индикатор со встроенным дешифратором: подайте на входы тетраду',
      'с весами 8-4-2-1 — на экране загорится шестнадцатеричная цифра 0..F.',
      'Аналог DCD_HEX из Multisim. Удобен для показа содержимого регистров',
      'и счётчиков.'
    ].join(' '),
    videos: [
      { title: 'Поиск: семисегментный индикатор', url: 'https://www.youtube.com/results?search_query=%D1%81%D0%B5%D0%BC%D0%B8%D1%81%D0%B5%D0%B3%D0%BC%D0%B5%D0%BD%D1%82%D0%BD%D1%8B%D0%B9+%D0%B8%D0%BD%D0%B4%D0%B8%D0%BA%D0%B0%D1%82%D0%BE%D1%80+%D0%B4%D0%B5%D1%88%D0%B8%D1%84%D1%80%D0%B0%D1%82%D0%BE%D1%80' },
      { title: 'Поиск: DCD_HEX и индикаторы Multisim', url: 'https://www.youtube.com/results?search_query=HEX+%D0%B8%D0%BD%D0%B4%D0%B8%D0%BA%D0%B0%D1%82%D0%BE%D1%80+Multisim' },
    ],
  },

  /* 2. ГЕОМЕТРИЯ: четыре входа слева, подписи — веса разрядов */
  getGeometry: () => ({
    width: 92,
    height: 112,
    pins: [
      { id: 'd3', label: '8', direction: 'input', x: 0, y: 20 },
      { id: 'd2', label: '4', direction: 'input', x: 0, y: 44 },
      { id: 'd1', label: '2', direction: 'input', x: 0, y: 68 },
      { id: 'd0', label: '1', direction: 'input', x: 0, y: 92 },
    ],
  }),

  /* 4. РЕНДЕР: собрать из входов число и показать нужную цифру */
  RenderBody: ({ pinValues, pins }) => {
    const val =
      (pinValues.d3 ? 8 : 0) +
      (pinValues.d2 ? 4 : 0) +
      (pinValues.d1 ? 2 : 0) +
      (pinValues.d0 ? 1 : 0);
    const segs = HEX_SEGMENTS[val] ?? HEX_SEGMENTS[0];
    return (
      <div className="node-card hex-card">
        {pins.map((p) => (
          <span
            key={p.id}
            className="internal-pin-lbl input"
            style={{ top: p.y - 7, left: 7 }}
          >
            {p.label}
          </span>
        ))}
        <div className="hex-screen-wrap">
          <SevenSegFace segments={segs} />
        </div>
      </div>
    );
  },
};

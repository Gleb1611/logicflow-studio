/*
 * ============================================================================
 *  ЭЛЕМЕНТ: 7-СЕГМЕНТНЫЙ ИНДИКАТОР (прямое управление)
 * ============================================================================
 *  В отличие от HEX-индикатора дешифратора НЕТ: каждый сегмент A..G
 *  (и точка DP) подключается отдельным проводом. Удобно для проверки
 *  самодельного дешифратора из вентилей.
 * ============================================================================
 */
import { ComponentDefinition } from '../types';
import { SevenSegFace } from '../shared';

export const seg7Def: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'SEG7',
  name: '7-сегментный индикатор',
  shortLabel: '7-SEG',
  category: 'outputs',
  description: 'Прямое управление сегментами A..G и точкой DP',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Семисегментный индикатор с ПРЯМЫМ управлением: каждый сегмент A..G',
      'и десятичная точка DP подключаются отдельным проводом.',
      'Нужен, когда собираете свой дешифратор из вентилей и хотите',
      'проверить его «вживую».'
    ].join(' '),
    videos: [
      { title: 'Поиск: управление 7-сегментным индикатором', url: 'https://www.youtube.com/results?search_query=%D1%81%D0%B5%D0%BC%D0%B8%D1%81%D0%B5%D0%B3%D0%BC%D0%B5%D0%BD%D1%82%D0%BD%D1%8B%D0%B9+%D0%B8%D0%BD%D0%B4%D0%B8%D0%BA%D0%B0%D1%82%D0%BE%D1%80+%D1%83%D0%BF%D1%80%D0%B0%D0%B2%D0%BB%D0%B5%D0%BD%D0%B8%D0%B5' },
      { title: 'Поиск: дешифратор на вентилях', url: 'https://www.youtube.com/results?search_query=%D0%B4%D0%B5%D1%88%D0%B8%D1%84%D1%80%D0%B0%D1%82%D0%BE%D1%80+%D0%BD%D0%B0+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D1%85+%D1%8D%D0%BB%D0%B5%D0%BC%D0%B5%D0%BD%D1%82%D0%B0%D1%85' },
    ],
  },

  /* 2. ГЕОМЕТРИЯ: восемь входов слева — по одному на сегмент */
  getGeometry: () => ({
    width: 104,
    height: 176,
    pins: [
      { id: 'a', label: 'A', direction: 'input', x: 0, y: 18 },
      { id: 'b', label: 'B', direction: 'input', x: 0, y: 38 },
      { id: 'c', label: 'C', direction: 'input', x: 0, y: 58 },
      { id: 'd', label: 'D', direction: 'input', x: 0, y: 78 },
      { id: 'e', label: 'E', direction: 'input', x: 0, y: 98 },
      { id: 'f', label: 'F', direction: 'input', x: 0, y: 118 },
      { id: 'g', label: 'G', direction: 'input', x: 0, y: 138 },
      { id: 'dp', label: 'DP', direction: 'input', x: 0, y: 158 },
    ],
  }),

  /* 4. РЕНДЕР: состояние сегментов читается прямо с пинов */
  RenderBody: ({ pinValues, pins }) => {
    const segs: [
      boolean,
      boolean,
      boolean,
      boolean,
      boolean,
      boolean,
      boolean
    ] = [
      Boolean(pinValues.a),
      Boolean(pinValues.b),
      Boolean(pinValues.c),
      Boolean(pinValues.d),
      Boolean(pinValues.e),
      Boolean(pinValues.f),
      Boolean(pinValues.g),
    ];
    return (
      <div className="node-card seg7-card">
        {pins.map((p) => (
          <span
            key={p.id}
            className="internal-pin-lbl input"
            style={{ top: p.y - 7, left: 8 }}
          >
            {p.label}
          </span>
        ))}
        <div className="seg7-screen-wrap">
          <SevenSegFace segments={segs} dp={Boolean(pinValues.dp)} />
        </div>
      </div>
    );
  },
};

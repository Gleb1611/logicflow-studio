/*
 * ============================================================================
 *  ЭЛЕМЕНТ: ШИФРАТОР 4→2 (Encoder)
 * ============================================================================
 *  «Шифратор» превращает номер активного входа в его двоичный код:
 *    Y0 = I1 ∨ I3        (младший разряд кода)
 *    Y1 = I2 ∨ I3        (старший разряд кода)
 *
 *  Таблица (по одному активному входу):
 *    вход  | Y1 Y0
 *    I0    |  0  0
 *    I1    |  0  1
 *    I2    |  1  0
 *    I3    |  1  1
 *  Если активных входов несколько, код получается поразрядным ИЛИ
 *  (это простой, не приоритетный шифратор).
 *
 *  Внутренняя схема на вентилях OR описана в library/internalSchemes.ts —
 *  её открывает кнопка «Показать внутреннюю схему» в инспекторе.
 * ============================================================================
 */
import { ComponentDefinition } from '../types';

export const encoderDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'ENCODER',
  name: 'Шифратор 4→2 (Encoder)',
  shortLabel: 'CD',
  category: 'arithmetic',
  description:
    'Номер активного входа I0–I3 превращает в двоичный код: Y0 = I1∨I3, Y1 = I2∨I3',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Шифратор кодирует номер активного входа в двоичный код:',
      'входу I1 соответствует код 01, I2 — 10, I3 — 11, когда входов нет — 00.',
      'Внутри — два вентиля ИЛИ: Y0 = I1∨I3, Y1 = I2∨I3.',
      'Кнопка «Показать внутреннюю схему» раскрывает его на базовые вентили.'
    ].join(' '),
    table: {
      columns: ['Активный вход', 'Y1', 'Y0'],
      rows: [
        ['нет', '0', '0'],
        ['I1', '0', '1'],
        ['I2', '1', '0'],
        ['I3', '1', '1'],
      ],
    },
    videos: [
      { title: 'Поиск: шифратор', url: 'https://www.youtube.com/results?search_query=%D1%88%D0%B8%D1%84%D1%80%D0%B0%D1%82%D0%BE%D1%80+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B0%D1%8F+%D1%81%D1%85%D0%B5%D0%BC%D0%B0' },
      { title: 'Поиск: шифраторы и дешифраторы', url: 'https://www.youtube.com/results?search_query=%D1%88%D0%B8%D1%84%D1%80%D0%B0%D1%82%D0%BE%D1%80%D1%8B+%D0%B8+%D0%B4%D0%B5%D1%88%D0%B8%D1%84%D1%80%D0%B0%D1%82%D0%BE%D1%80%D1%8B+%D0%BD%D0%B0+%D0%B2%D0%B5%D0%BD%D1%82%D0%B8%D0%BB%D1%8F%D1%85' },
    ],
  },

  /* 2. ГЕОМЕТРИЯ: I0–I3 слева; Y0, Y1 справа */
  getGeometry: () => ({
    width: 96,
    height: 100,
    pins: [
      { id: 'i0', label: 'I0', direction: 'input', x: 0, y: 18 },
      { id: 'i1', label: 'I1', direction: 'input', x: 0, y: 40 },
      { id: 'i2', label: 'I2', direction: 'input', x: 0, y: 62 },
      { id: 'i3', label: 'I3', direction: 'input', x: 0, y: 84 },
      { id: 'y0', label: 'Y0', direction: 'output', x: 96, y: 40 },
      { id: 'y1', label: 'Y1', direction: 'output', x: 96, y: 62 },
    ],
  }),

  /* 3. ЛОГИКА — два вентиля ИЛИ, записанные напрямую */
  evaluate: (_node, inputs) => ({
    y0: Boolean(inputs.i1) || Boolean(inputs.i3),
    y1: Boolean(inputs.i2) || Boolean(inputs.i3),
  }),

  /* 6. ФЛАГИ: Y0 и Y1 — наблюдаемые выходы (колонки таблицы истинности) */
  observedPins: ['y0', 'y1'],
  observedLabelFrom: 'pin',
  inspector: ['label'],


  /* 4. РЕНДЕР: корпус в стиле триггера, бейдж показывает текущий код */
  RenderBody: ({ pinValues, pins }) => {
    const y0 = Boolean(pinValues.y0);
    const y1 = Boolean(pinValues.y1);
    return (
      <div className={`node-card ff-card adder-card ${y0 || y1 ? 'is-high' : ''}`}>
        <div className="ff-header">
          <span>CD</span>
          <span className={`ff-badge ${y0 || y1 ? 'on' : ''}`}>
            {`Y=${y1 ? 1 : 0}${y0 ? 1 : 0}`}
          </span>
        </div>
        {pins.map((p) => (
          <span
            key={p.id}
            className={`internal-pin-lbl ${p.direction}`}
            style={{
              top: p.y - 7,
              left: p.direction === 'input' ? 9 : undefined,
              right: p.direction === 'output' ? 9 : undefined,
            }}
          >
            {p.label}
          </span>
        ))}
      </div>
    );
  },
};

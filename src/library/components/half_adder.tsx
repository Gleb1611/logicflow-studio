/*
 * ============================================================================
 *  ЭЛЕМЕНТ: ПОЛУСУММАТОР (Half Adder) — НОВЫЙ, добавлен по требованию
 * ============================================================================
 *  Складывает два бита A и B. Выдаёт:
 *    S    = A ⊕ B          (сумма по модулю 2 — «разряд суммы»)
 *    Cout = A · B          (перенос: единица, только когда оба слагаемых 1)
 *
 *  Таблица истинности:
 *    A B | S Cout
 *    0 0 | 0  0
 *    0 1 | 1  0
 *    1 0 | 1  0
 *    1 1 | 0  1
 *
 *  «Полу» — потому что НЕ учитывает перенос из предыдущего разряда (Cin).
 *  Именно из-за этого понадобился полный сумматор (full_adder.tsx).
 *
 *  ЭТОТ ФАЙЛ — образец «как докинуть новый элемент»:
 *  1) написать файл здесь;  2) добавить тип в types/circuit.ts;
 *  3) добавить строку в library/index.ts. Всё.
 * ============================================================================
 */
import { ComponentDefinition } from '../types';

export const halfAdderDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'HALF_ADDER',
  name: 'Полусумматор (Half Adder)',
  shortLabel: 'HA',
  category: 'arithmetic',
  description:
    'Складывает два бита A и B: S = A⊕B, Cout = A·B (без входного переноса)',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Полусумматор складывает два бита A и B:',
      'выдаёт разряд суммы S = A⊕B и перенос Cout = A·B.',
      '«Полу» — потому что он не учитывает перенос из соседнего разряда,',
      'поэтому для многобитного сложения нужен полный сумматор.'
    ].join(' '),
    table: {
      columns: ['A', 'B', 'S', 'Cout'],
      rows: [
        ['0', '0', '0', '0'],
        ['0', '1', '1', '0'],
        ['1', '0', '1', '0'],
        ['1', '1', '0', '1'],
      ],
    },
    videos: [
      { title: 'Поиск: полусумматор', url: 'https://www.youtube.com/results?search_query=%D0%BF%D0%BE%D0%BB%D1%83%D1%81%D1%83%D0%BC%D0%BC%D0%B0%D1%82%D0%BE%D1%80+%D1%82%D0%B0%D0%B1%D0%BB%D0%B8%D1%86%D0%B0+%D0%B8%D1%81%D1%82%D0%B8%D0%BD%D0%BD%D0%BE%D1%81%D1%82%D0%B8' },
      { title: 'Поиск: двоичное сложение', url: 'https://www.youtube.com/results?search_query=%D0%B4%D0%B2%D0%BE%D0%B8%D1%87%D0%BD%D0%BE%D0%B5+%D1%81%D0%BB%D0%BE%D0%B6%D0%B5%D0%BD%D0%B8%D0%B5+%D0%BE%D0%B4%D0%BD%D0%BE%D1%80%D0%B0%D0%B7%D1%80%D1%8F%D0%B4%D0%BD%D0%BE%D0%B5' },
    ],
  },

  /* 2. ГЕОМЕТРИЯ: A, B слева; S и Cout справа */
  getGeometry: () => ({
    width: 96,
    height: 84,
    pins: [
      { id: 'a', label: 'A', direction: 'input', x: 0, y: 18 },
      { id: 'b', label: 'B', direction: 'input', x: 0, y: 54 },
      { id: 's', label: 'S', direction: 'output', x: 96, y: 18 },
      { id: 'cout', label: 'Cout', direction: 'output', x: 96, y: 54 },
    ],
  }),

  /* 3. ЛОГИКА — два XOR и одно И, записанные напрямую:
   *  это те же формулы, что собираются из вентилей, но «в одном корпусе». */
  evaluate: (_node, inputs) => {
    const a = Boolean(inputs.a);
    const b = Boolean(inputs.b);
    return {
      s: a !== b, // XOR: сумма
      cout: a && b, // И: перенос
    };
  },

  /* 6. ФЛАГИ: S и Cout — наблюдаемые выходы схемы (в таблице истинности
   *  будут две колонки выхода); подписи берём с пинов геометрии. */
  observedPins: ['s', 'cout'],
  observedLabelFrom: 'pin',

  /* 4. РЕНДЕР: корпус в стиле триггера, бейдж показывает текущую сумму */
  RenderBody: ({ pinValues, pins }) => {
    const s = Boolean(pinValues.s);
    const cout = Boolean(pinValues.cout);
    return (
      <div className={`node-card ff-card adder-card ${s ? 'is-high' : ''}`}>
        <div className="ff-header">
          <span>½SM</span>
          <span className={`ff-badge ${cout ? 'on' : ''}`}>
            {`S=${s ? 1 : 0} C=${cout ? 1 : 0}`}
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

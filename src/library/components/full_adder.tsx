/*
 * ============================================================================
 *  ЭЛЕМЕНТ: ПОЛНЫЙ СУММАТОР (Full Adder) — НОВЫЙ, добавлен по требованию
 * ============================================================================
 *  Складывает три бита: два слагаемых A, B и перенос из предыдущего
 *  разряда Cin. Выдаёт:
 *    S    = A ⊕ B ⊕ Cin              (разряд суммы)
 *    Cout = A·B + A·Cin + B·Cin      (перенос — «большинство единиц»:
 *                                     две или три единицы из трёх)
 *
 *  Таблица истинности (8 строк):
 *    A B Cin | S Cout
 *    0 0  0  | 0  0
 *    0 0  1  | 1  0
 *    0 1  0  | 1  0
 *    0 1  1  | 0  1
 *    1 0  0  | 1  0
 *    1 0  1  | 0  1
 *    1 1  0  | 0  1
 *    1 1  1  | 1  1
 *
 *  Каскад из полных сумматоров (Cout → Cin следующего) складывает
 *  многоразрядные числа. Флаг переноса С4/Cout старшего разряда —
 *  это и есть «флаг переполнения» из темы накопителя суммы.
 * ============================================================================
 */
import { ComponentDefinition } from '../types';

export const fullAdderDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'FULL_ADDER',
  name: 'Полный сумматор (Full Adder)',
  shortLabel: 'FA',
  category: 'arithmetic',
  description:
    'Складывает A, B и перенос Cin: S = A⊕B⊕Cin, Cout — перенос в старший разряд',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Полный сумматор складывает три бита: два слагаемых A, B и перенос Cin',
      'из младшего разряда. Разряд суммы S = A⊕B⊕Cin (нечётность),',
      'перенос Cout = AB∨AC∨BC — «большинство единиц».',
      'Каскад из полных сумматоров (Cout → Cin следующего) складывает',
      'многобитные числа; Cout старшего разряда — признак переполнения.'
    ].join(' '),
    table: {
      columns: ['A', 'B', 'Cin', 'S', 'Cout'],
      rows: [
        ['0', '0', '0', '0', '0'],
        ['0', '0', '1', '1', '0'],
        ['0', '1', '0', '1', '0'],
        ['0', '1', '1', '0', '1'],
        ['1', '0', '0', '1', '0'],
        ['1', '0', '1', '0', '1'],
        ['1', '1', '0', '0', '1'],
        ['1', '1', '1', '1', '1'],
      ],
    },
    videos: [
      { title: 'Поиск: полный сумматор', url: 'https://www.youtube.com/results?search_query=%D0%BF%D0%BE%D0%BB%D0%BD%D1%8B%D0%B9+%D1%81%D1%83%D0%BC%D0%BC%D0%B0%D1%82%D0%BE%D1%80+%D0%BF%D1%80%D0%B8%D0%BD%D1%86%D0%B8%D0%BF+%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D1%8B' },
      { title: 'Поиск: двоичные сумматоры', url: 'https://www.youtube.com/results?search_query=%D0%B4%D0%B2%D0%BE%D0%B8%D1%87%D0%BD%D1%8B%D0%B9+%D1%81%D1%83%D0%BC%D0%BC%D0%B0%D1%82%D0%BE%D1%80+%D1%81%D1%85%D0%B5%D0%BC%D0%B0' },
    ],
  },

  /* 2. ГЕОМЕТРИЯ: A, B, Cin слева; S и Cout справа */
  getGeometry: () => ({
    width: 96,
    height: 96,
    pins: [
      { id: 'a', label: 'A', direction: 'input', x: 0, y: 14 },
      { id: 'b', label: 'B', direction: 'input', x: 0, y: 38 },
      { id: 'cin', label: 'Cin', direction: 'input', x: 0, y: 62 },
      { id: 's', label: 'S', direction: 'output', x: 96, y: 22 },
      { id: 'cout', label: 'Cout', direction: 'output', x: 96, y: 66 },
    ],
  }),

  /* 3. ЛОГИКА — те же формулы, что у каскада из двух полусумматоров
   *  и вентиля ИЛИ, но «в одном корпусе». */
  evaluate: (_node, inputs) => {
    const a = Boolean(inputs.a);
    const b = Boolean(inputs.b);
    const cin = Boolean(inputs.cin);
    const ones = (a ? 1 : 0) + (b ? 1 : 0) + (cin ? 1 : 0); // сколько единиц
    return {
      s: ones % 2 === 1, // нечётное число единиц → разряд суммы 1
      cout: ones >= 2, // две и больше единиц → перенос 1
    };
  },

  /* 6. ФЛАГИ: наблюдаемые выходы схемы — S и Cout (две колонки в таблице
   *  истинности), подписи берём с пинов геометрии. */
  observedPins: ['s', 'cout'],
  observedLabelFrom: 'pin',

  /* 4. РЕНДЕР: корпус в стиле триггера, бейдж показывает текущую сумму */
  RenderBody: ({ pinValues, pins }) => {
    const s = Boolean(pinValues.s);
    const cout = Boolean(pinValues.cout);
    return (
      <div className={`node-card ff-card adder-card ${s ? 'is-high' : ''}`}>
        <div className="ff-header">
          <span>SM</span>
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

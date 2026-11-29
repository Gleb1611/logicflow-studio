/*
 * ЭЛЕМЕНТ: ИСКЛЮЧАЮЩЕЕ ИЛИ (XOR) — сумма по модулю 2.
 * Единица, когда на входах НЕЧЁТНОЕ число единиц. Это «разряд суммы»
 * без переноса — основа сумматоров.
 */
import { createGateDefinition } from '../shared';

export const xorDef = createGateDefinition({
  type: 'XOR',
  name: 'Исключающее ИЛИ (XOR)',
  shortLabel: 'XOR',
  description: 'Сумма по модулю 2: нечётное количество единиц на входах',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Сумма по модулю 2: на выходе 1, когда на входах НЕЧЁТНОЕ число единиц.',
      'Это разряд двоичной суммы без переноса — «сердце» всех сумматоров.',
      'При двух входах работает как проверка «сигналы не равны».'
    ].join(' '),
    videos: [
      { title: 'Поиск: исключающее ИЛИ (XOR)', url: 'https://www.youtube.com/results?search_query=%D0%B8%D1%81%D0%BA%D0%BB%D1%8E%D1%87%D0%B0%D1%8E%D1%89%D0%B5%D0%B5+%D0%98%D0%9B%D0%98+XOR' },
      { title: 'Поиск: сложение по модулю 2', url: 'https://www.youtube.com/results?search_query=%D1%81%D0%BB%D0%BE%D0%B6%D0%B5%D0%BD%D0%B8%D0%B5+%D0%BF%D0%BE+%D0%BC%D0%BE%D0%B4%D1%83%D0%BB%D1%8E+2' },
    ],
  },
  op: 'xor',
  shape: 'or',
  doubleCurve: true, // вторая дуга слева — отличительный знак XOR
  multiInput: true,
  symbol: 'XOR',
});

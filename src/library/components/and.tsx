/*
 * ЭЛЕМЕНТ: И (AND) — конъюнкция.
 * Единица на выходе только когда ВСЕ входы равны 1.
 */
import { createGateDefinition } from '../shared';

export const andDef = createGateDefinition({
  type: 'AND',
  name: 'И (AND)',
  shortLabel: 'AND',
  description: 'Конъюнкция: выход равен 1 только если все входы равны 1',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Конъюнкция (логическое умножение): на выходе 1 только тогда,',
      'когда ВСЕ входы равны 1. Уже один ноль на входе гасит выход.',
      'Число входов (2–4) выбирается в инспекторе.'
    ].join(' '),
    videos: [
      { title: 'Поиск: вентиль И (AND)', url: 'https://www.youtube.com/results?search_query=%D0%B2%D0%B5%D0%BD%D1%82%D0%B8%D0%BB%D1%8C+%D0%98+AND+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%BE%D0%B5+%D1%83%D0%BC%D0%BD%D0%BE%D0%B6%D0%B5%D0%BD%D0%B8%D0%B5' },
      { title: 'Поиск: логическое умножение', url: 'https://www.youtube.com/results?search_query=%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%BE%D0%B5+%D1%83%D0%BC%D0%BD%D0%BE%D0%B6%D0%B5%D0%BD%D0%B8%D0%B5+%D1%82%D0%B0%D0%B1%D0%BB%D0%B8%D1%86%D0%B0+%D0%B8%D1%81%D1%82%D0%B8%D0%BD%D0%BD%D0%BE%D1%81%D1%82%D0%B8' },
    ],
  },
  op: 'and',
  shape: 'and',
  multiInput: true,
  symbol: 'AND',
});

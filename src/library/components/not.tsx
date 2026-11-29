/*
 * ЭЛЕМЕНТ: НЕ (NOT) — инвертор.
 * Собран по общему шаблону вентилей (createGateDefinition в shared.tsx):
 * отличается только операцией и формой корпуса.
 */
import { createGateDefinition } from '../shared';

export const notDef = createGateDefinition({
  type: 'NOT',
  name: 'НЕ (NOT)',
  shortLabel: 'NOT',
  description: 'Инвертор: меняет логический сигнал на противоположный',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Инвертор: меняет сигнал на противоположный — 0 превращает в 1,',
      'а 1 в 0. Один вход. В формулах обозначается чертой сверху или ¬x.'
    ].join(' '),
    videos: [
      { title: 'Поиск: инвертор (НЕ) — как работает', url: 'https://www.youtube.com/results?search_query=%D0%B8%D0%BD%D0%B2%D0%B5%D1%80%D1%82%D0%BE%D1%80+%D0%9D%D0%95+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B9+%D1%8D%D0%BB%D0%B5%D0%BC%D0%B5%D0%BD%D1%82' },
      { title: 'Поиск: базовые логические элементы', url: 'https://www.youtube.com/results?search_query=%D0%B1%D0%B0%D0%B7%D0%BE%D0%B2%D1%8B%D0%B5+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B5+%D1%8D%D0%BB%D0%B5%D0%BC%D0%B5%D0%BD%D1%82%D1%8B' },
    ],
  },
  op: 'buffer', // «прозрачно подставить вход»...
  inverted: true, // ...и инвертировать — так анализатор строит ¬x
  shape: 'triangle',
  symbol: 'NOT',
});

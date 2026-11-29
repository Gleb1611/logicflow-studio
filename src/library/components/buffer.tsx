/*
 * ЭЛЕМЕНТ: БУФЕР (BUFFER) — повторитель сигнала без инверсии.
 * Собран по общему шаблону вентилей (createGateDefinition в shared.tsx).
 */
import { createGateDefinition } from '../shared';

export const bufferDef = createGateDefinition({
  type: 'BUFFER',
  name: 'Буфер (BUFFER)',
  shortLabel: 'BUF',
  description: 'Повторитель логического сигнала без инверсии',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Повторитель: сигнал проходит насквозь без изменений.',
      'Нужен для усиления линии, разветвления сигнала на много входов',
      'или как явная «пауза» в цепочке элементов.'
    ].join(' '),
    videos: [
      { title: 'Поиск: буфер в цифровой схеме', url: 'https://www.youtube.com/results?search_query=%D0%B1%D1%83%D1%84%D0%B5%D1%80%D0%BD%D1%8B%D0%B9+%D1%83%D1%81%D0%B8%D0%BB%D0%B8%D1%82%D0%B5%D0%BB%D1%8C+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B9+%D1%8D%D0%BB%D0%B5%D0%BC%D0%B5%D0%BD%D1%82' },
      { title: 'Поиск: базовые логические элементы', url: 'https://www.youtube.com/results?search_query=%D0%B1%D0%B0%D0%B7%D0%BE%D0%B2%D1%8B%D0%B5+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B5+%D1%8D%D0%BB%D0%B5%D0%BC%D0%B5%D0%BD%D1%82%D1%8B' },
    ],
  },
  op: 'buffer', // подставить вход как есть
  shape: 'triangle',
  symbol: 'BUF',
});

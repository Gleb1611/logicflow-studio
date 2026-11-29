/*
 * ЭЛЕМЕНТ: ИЛИ (OR) — дизъюнкция.
 * Единица на выходе, если ХОТЯ БЫ один вход равен 1.
 */
import { createGateDefinition } from '../shared';

export const orDef = createGateDefinition({
  type: 'OR',
  name: 'ИЛИ (OR)',
  shortLabel: 'OR',
  description: 'Дизъюнкция: выход равен 1 если хотя бы один вход равен 1',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Дизъюнкция (логическое сложение): на выходе 1, если ХОТЯ БЫ ОДИН',
      'вход равен 1. Ноль получается только когда все входы нулевые.'
    ].join(' '),
    videos: [
      { title: 'Поиск: вентиль ИЛИ (OR)', url: 'https://www.youtube.com/results?search_query=%D0%B2%D0%B5%D0%BD%D1%82%D0%B8%D0%BB%D1%8C+%D0%98%D0%9B%D0%98+OR+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%BE%D0%B5+%D1%81%D0%BB%D0%BE%D0%B6%D0%B5%D0%BD%D0%B8%D0%B5' },
      { title: 'Поиск: логическое сложение', url: 'https://www.youtube.com/results?search_query=%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%BE%D0%B5+%D1%81%D0%BB%D0%BE%D0%B6%D0%B5%D0%BD%D0%B8%D0%B5+%D1%82%D0%B0%D0%B1%D0%BB%D0%B8%D1%86%D0%B0+%D0%B8%D1%81%D1%82%D0%B8%D0%BD%D0%BD%D0%BE%D1%81%D1%82%D0%B8' },
    ],
  },
  op: 'or',
  shape: 'or',
  multiInput: true,
  symbol: 'OR',
});

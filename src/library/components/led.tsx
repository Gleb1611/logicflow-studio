/*
 * ============================================================================
 *  ЭЛЕМЕНТ: СВЕТОДИОД (LED)
 * ============================================================================
 *  Индикатор логического выхода. У него НЕТ своей логики (evaluate) —
 *  он лишь «наблюдатель»: флаг observedPins говорит анализатору и
 *  конструктору микросхем, что пин 'in' этого элемента является выходом
 *  ВСЕЙ схемы. В таблице истинности колонка выхода — это сигнал,
 *  приходящий на ножку светодиода.
 * ============================================================================
 */
import { LedColor } from '../../types/circuit';
import { ComponentDefinition } from '../types';

/* цвета свечения: on — контур, glow — свечение вокруг, core — светлый центр */
const LED_PALETTE: Record<LedColor, { on: string; glow: string; core: string }> = {
  blue: { on: '#38bdf8', glow: 'rgba(56, 189, 248, 0.65)', core: '#e0f2fe' },
  emerald: { on: '#34d399', glow: 'rgba(52, 211, 153, 0.65)', core: '#d1fae5' },
  rose: { on: '#fb7185', glow: 'rgba(251, 113, 133, 0.65)', core: '#ffe4e6' },
  amber: { on: '#fbbf24', glow: 'rgba(251, 191, 36, 0.65)', core: '#fef3c7' },
  violet: { on: '#a78bfa', glow: 'rgba(167, 139, 250, 0.65)', core: '#ede9fe' },
};

export const ledDef: ComponentDefinition = {
  /* 1. МЕТАДАННЫЕ */
  type: 'LED',
  name: 'Светодиод (LED)',
  shortLabel: 'LED',
  category: 'outputs',
  description: 'Световой индикатор логического выхода с выбором цвета',
  help: {
    // «Справочник»: как работает + видео по теме
    principle: [
      'Светодиод — индикатор логического уровня: горит, когда на входе 1,',
      'и погашен при 0. Цвет выбирается в инспекторе.',
      'В таблице истинности всей схемы каждый LED — отдельная колонка выхода.'
    ].join(' '),
    videos: [
      { title: 'Поиск: индикация логических уровней', url: 'https://www.youtube.com/results?search_query=%D1%81%D0%B2%D0%B5%D1%82%D0%BE%D0%B4%D0%B8%D0%BE%D0%B4+%D0%BB%D0%BE%D0%B3%D0%B8%D1%87%D0%B5%D1%81%D0%BA%D0%B8%D0%B9+%D0%B8%D0%BD%D0%B4%D0%B8%D0%BA%D0%B0%D1%82%D0%BE%D1%80' },
      { title: 'Поиск: цифровая схемотехника с нуля', url: 'https://www.youtube.com/results?search_query=%D1%86%D0%B8%D1%84%D1%80%D0%BE%D0%B2%D0%B0%D1%8F+%D1%81%D1%85%D0%B5%D0%BC%D0%BE%D1%82%D0%B5%D1%85%D0%BD%D0%B8%D0%BA%D0%B0+%D1%81+%D0%BD%D1%83%D0%BB%D1%8F' },
    ],
  },
  defaultProps: { label: 'Y', ledColor: 'blue' },

  /* 2. ГЕОМЕТРИЯ: один вход слева */
  getGeometry: () => ({
    width: 76,
    height: 48,
    pins: [{ id: 'in', label: 'IN', direction: 'input', x: 0, y: 24 }],
  }),

  /* 3. ЛОГИКИ НЕТ: светодиод ничего не вычисляет — только показывает */

  /* 6. ФЛАГИ: наблюдаемый выход схемы; автоподпись Y, Y1, Y2... */
  observedPins: ['in'],
  observedLabelFrom: 'node', // в таблице истинности колонка называется меткой LED
  autoLabel: 'output',
  inspector: ['label', 'ledColor'],

  /* 4. РЕНДЕР: лампа, светящаяся когда на входе 1 */
  RenderBody: ({ node, pinValues }) => {
    const isOn = Boolean(pinValues.in);
    const colorKey = node.properties.ledColor ?? 'blue';
    const palette = LED_PALETTE[colorKey];
    return (
      <div className="node-card led-card">
        <div
          className="led-bulb"
          style={{
            background: isOn
              ? `radial-gradient(circle at 38% 35%, ${palette.core}, ${palette.on} 65%)`
              : 'var(--node-card-bg)',
            boxShadow: isOn
              ? `0 0 18px ${palette.glow}, inset 0 0 6px #ffffff`
              : 'inset 0 2px 4px rgba(0,0,0,0.35)',
            borderColor: isOn ? palette.on : 'var(--node-card-border)',
          }}
        />
        <span className="led-label">{node.properties.label || 'LED'}</span>
      </div>
    );
  },
};

/*
 * ============================================================================
 *  ОБЩИЕ ФИГУРЫ И ШАБЛОН ВЕНТИЛЕЙ (shared.tsx)
 * ============================================================================
 *  Здесь живёт то, что НЕ относится к конкретному элементу:
 *    - GateShapeSvg   — ANSI-обводка вентиля (D-шка, кривая ИЛИ, пузырёк);
 *    - SevenSegFace   — семисегментное «лицо» индикаторов;
 *    - FlipFlopCard   — корпус для всех триггеров (заголовок + бейдж Q);
 *    - createGateDefinition — ШАБЛОН, по которому собираются все вентили.
 *
 *  ЗАЧЕМ ШАБЛОН: все вентили устроены одинаково — различаются только
 *  логической операцией (И / ИЛИ / исключающее ИЛИ) и наличием инверсии.
 *  Поэтому вентиль описывается 5–6 строками конфигурации, а вся общая
 *  механика (геометрия, таблица входов, отрисовка) — здесь, один раз.
 *  Если нужен НЕСТАНДАРТНЫЙ элемент — пишешь свой файл целиком,
 *  как это сделано, например, у триггеров (d_ff.tsx).
 * ============================================================================
 */
import React from 'react';
import {
  CircuitNode,
  NodeProperties,
  NodeRuntimeState,
  PinDef,
} from '../types/circuit';
import {
  ComponentDefinition,
  HelpDoc,
  NodeGeometry,
  RenderContext,
} from './types';

/* ============================================================================
 *  ANSI-обводка вентиля. Форма корпуса задаётся параметром shape:
 *    'triangle' — треугольник (буфер и инвертор НЕ)
 *    'and'      — полукруглая D-шка (И, И-НЕ)
 *    'or'       — изогнутая (ИЛИ, ИЛИ-НЕ, XOR, XNOR)
 *  doubleCurve — вторая входная дуга (XOR/XNOR), inverted — пузырёк инверсии.
 * ==========================================================================*/
interface GateShapeProps {
  width: number;
  height: number;
  pins: PinDef[];
  shape: 'triangle' | 'and' | 'or';
  doubleCurve?: boolean;
  inverted?: boolean;
  symbol: string;
  isOutHigh: boolean;
}

const GateShapeSvg: React.FC<GateShapeProps> = ({
  width,
  height,
  pins,
  shape,
  doubleCurve,
  inverted,
  symbol,
  isOutHigh,
}) => {
  // Цвета берём из CSS-переменных — так вентиль автоматически перекрашивается
  // при переключении светлой/тёмной темы (см. :root и body.light в styles.css)
  const strokeColor = isOutHigh ? '#38bdf8' : 'var(--svg-stroke-idle)';
  const bodyFillCss = isOutHigh
    ? 'var(--svg-body-high)'
    : 'var(--svg-body-idle)';
  const midY = height / 2;
  const topY = 6;
  const botY = height - 6;
  const rightBodyX = inverted ? width - 20 : width - 12;
  const leftBodyX = shape === 'or' ? 18 : 12;

  const inputPins = pins.filter((p) => p.direction === 'input');

  return (
    <svg width={width} height={height} className="gate-svg">
      {/* Входные «хвостики» выводов */}
      {inputPins.map((p) => (
        <line
          key={p.id}
          x1={0}
          y1={p.y}
          x2={leftBodyX + (shape === 'or' ? 4 : 0)}
          y2={p.y}
          style={{ stroke: 'var(--svg-line)' }}
          strokeWidth="2.2"
        />
      ))}

      {/* Выходной «хвостик» — цвет подкрашивается, когда на нём единица */}
      <line
        x1={inverted ? rightBodyX + 9 : rightBodyX}
        y1={midY}
        x2={width}
        y2={midY}
        style={{ stroke: strokeColor }}
        strokeWidth="2.4"
      />

      {/* Корпус по форме */}
      {shape === 'triangle' && (
        <polygon
          points={`${leftBodyX},${topY} ${rightBodyX},${midY} ${leftBodyX},${botY}`}
          style={{ fill: bodyFillCss, stroke: strokeColor }}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {shape === 'and' && (
        <path
          d={`M ${leftBodyX} ${topY} L ${(leftBodyX + rightBodyX) / 2} ${topY} A ${
            (rightBodyX - leftBodyX) / 2
          } ${(botY - topY) / 2} 0 0 1 ${(leftBodyX + rightBodyX) / 2} ${botY} L ${leftBodyX} ${botY} Z`}
          style={{ fill: bodyFillCss, stroke: strokeColor }}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}

      {shape === 'or' && (
        <>
          {/* Дополнительная дуга слева — признак исключающего ИЛИ */}
          {doubleCurve && (
            <path
              d={`M ${leftBodyX - 7} ${topY} Q ${leftBodyX + 4} ${midY} ${leftBodyX - 7} ${botY}`}
              fill="none"
              style={{ stroke: strokeColor }}
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          )}
          <path
            d={`M ${leftBodyX} ${topY} C ${leftBodyX + 24} ${topY}, ${rightBodyX - 14} ${
              topY + 4
            }, ${rightBodyX} ${midY} C ${rightBodyX - 14} ${botY - 4}, ${
              leftBodyX + 24
            } ${botY}, ${leftBodyX} ${botY} Q ${leftBodyX + 11} ${midY} ${leftBodyX} ${topY} Z`}
            style={{ fill: bodyFillCss, stroke: strokeColor }}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </>
      )}

      {/* Пузырёк инверсии на выходе (НЕ, И-НЕ, ИЛИ-НЕ, XNOR) */}
      {inverted && (
        <circle
          cx={rightBodyX + 4.5}
          cy={midY}
          r="4.2"
          style={{ fill: 'var(--svg-inv-bubble)', stroke: strokeColor }}
          strokeWidth="2.2"
        />
      )}

      {/* Короткая подпись вентиля */}
      <text
        x={(leftBodyX + rightBodyX) / 2 - (shape === 'triangle' ? 6 : 0)}
        y={midY + 3.5}
        textAnchor="middle"
        style={{ fill: 'var(--svg-label)' }}
        fontSize="10"
        fontWeight="700"
        pointerEvents="none"
      >
        {symbol}
      </text>
    </svg>
  );
};

/* ============================================================================
 *  Семисегментное «лицо» индикаторов (используется HEX и 7-SEG).
 *  segments — состояние сегментов A..G, dp — десятичная точка.
 * ==========================================================================*/
interface SevenSegFaceProps {
  segments: [boolean, boolean, boolean, boolean, boolean, boolean, boolean];
  dp?: boolean;
}

export const SevenSegFace: React.FC<SevenSegFaceProps> = ({
  segments,
  dp = false,
}) => {
  const [a, b, c, d, e, f, g] = segments;
  const activeFill = '#38bdf8';
  const inactiveFill = '#1e293b';

  return (
    <svg viewBox="0 0 60 96" className="seg7-svg">
      <rect x="2" y="2" width="56" height="92" rx="7" fill="#090d16" stroke="#334155" strokeWidth="1.5" />
      <polygon points="14,10 44,10 40,16 18,16" fill={a ? activeFill : inactiveFill} style={a ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined} />
      <polygon points="46,12 46,44 40,41 40,17" fill={b ? activeFill : inactiveFill} style={b ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined} />
      <polygon points="46,50 46,82 40,77 40,53" fill={c ? activeFill : inactiveFill} style={c ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined} />
      <polygon points="18,78 40,78 44,84 14,84" fill={d ? activeFill : inactiveFill} style={d ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined} />
      <polygon points="12,50 18,53 18,77 12,82" fill={e ? activeFill : inactiveFill} style={e ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined} />
      <polygon points="12,12 18,17 18,41 12,44" fill={f ? activeFill : inactiveFill} style={f ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined} />
      <polygon points="15,47 19,44 39,44 43,47 39,50 19,50" fill={g ? activeFill : inactiveFill} style={g ? { filter: 'drop-shadow(0 0 4px #38bdf8)' } : undefined} />
      <circle cx="51" cy="83" r="3.2" fill={dp ? '#fbbf24' : inactiveFill} style={dp ? { filter: 'drop-shadow(0 0 4px #fbbf24)' } : undefined} />
    </svg>
  );
};

/* ============================================================================
 *  Корпус триггера (общий для SR, D и JK): заголовок с названием и бейджем
 *  состояния Q, плюс подписи пинов из геометрии.
 * ==========================================================================*/
interface FlipFlopCardProps {
  title: string; // SR-FF, D-FF, JK-FF
  qVal: boolean; // текущее состояние Q
  invalid: boolean; // запрещённое состояние S=R=1 (только у SR)
  pins: PinDef[];
}

export const FlipFlopCard: React.FC<FlipFlopCardProps> = ({
  title,
  qVal,
  invalid,
  pins,
}) => (
  <div className={`node-card ff-card ${qVal ? 'is-high' : ''}`}>
    <div className="ff-header">
      <span>{title}</span>
      <span className={`ff-badge ${invalid ? 'err' : qVal ? 'on' : ''}`}>
        {invalid ? 'ERR' : `Q=${qVal ? 1 : 0}`}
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
        {p.isClock ? `▸${p.label}` : p.label}
      </span>
    ))}
  </div>
);

/* ============================================================================
 *  Начальные значения пинов триггера при расчёте «с нуля»:
 *  выход Q берётся из сохранённого состояния, Q̄ — его инверсия
 *  (для SR в запрещённом состоянии Q̄ приравнен нулю).
 * ==========================================================================*/
export function flipFlopColdStartPins(
  _node: Pick<CircuitNode, 'type' | 'properties' | 'state'>,
  state: NodeRuntimeState
): Record<string, boolean> {
  const q = Boolean(state.value);
  return {
    q,
    nq: state.invalid ? false : !q,
  };
}

/* ============================================================================
 *  ШАБЛОН ВЕНТИЛЕЙ. Конфигурация → готовое ComponentDefinition.
 *  op — логическая операция, shape — форма корпуса, inverted — инверсия
 *  выхода, multiInput — есть ли выбор 2/3/4 входа в инспекторе.
 * ==========================================================================*/
export interface GateConfig {
  type: ComponentDefinition['type'];
  name: string;
  shortLabel: string;
  description: string;
  /** логическая операция над входами */
  op: 'and' | 'or' | 'xor' | 'buffer';
  /** форма корпуса: triangle (НЕ/буфер), and, or (включая XOR) */
  shape: 'triangle' | 'and' | 'or';
  /** пузырёк инверсии и отрицание результата */
  inverted?: boolean;
  /** вторая дуга слева (только XOR/XNOR) */
  doubleCurve?: boolean;
  /** вентиль с несколькими входами (2/3/4) и выбором их числа */
  multiInput?: boolean;
  /** надпись на корпусе (BUF, NOT, AND...) */
  symbol: string;
  /** справка для «Справочника» (таблица истинности генерируется сама) */
  help?: HelpDoc;
}

export function createGateDefinition(config: GateConfig): ComponentDefinition {
  const {
    type,
    name,
    shortLabel,
    description,
    op,
    shape,
    inverted,
    doubleCurve,
    multiInput,
    symbol,
    help,
  } = config;

  /* --- ГЕОМЕТРИЯ: пины по числу входов --- */
  const getGeometry = (
    node: Pick<CircuitNode, 'type' | 'properties' | 'icId'>
  ): NodeGeometry => {
    // одно-входовые (буфер/НЕ)
    if (!multiInput) {
      return {
        width: 88,
        height: 52,
        pins: [
          { id: 'in0', label: 'IN', direction: 'input', x: 0, y: 26 },
          { id: 'out', label: 'OUT', direction: 'output', x: 88, y: 26, inverted },
        ],
      };
    }
    const count = node.properties.inputCount ?? 2;
    if (count === 3) {
      return {
        width: 88,
        height: 68,
        pins: [
          { id: 'in0', label: 'IN1', direction: 'input', x: 0, y: 14 },
          { id: 'in1', label: 'IN2', direction: 'input', x: 0, y: 34 },
          { id: 'in2', label: 'IN3', direction: 'input', x: 0, y: 54 },
          { id: 'out', label: 'OUT', direction: 'output', x: 88, y: 34, inverted },
        ],
      };
    }
    if (count === 4) {
      return {
        width: 88,
        height: 84,
        pins: [
          { id: 'in0', label: 'IN1', direction: 'input', x: 0, y: 14 },
          { id: 'in1', label: 'IN2', direction: 'input', x: 0, y: 32 },
          { id: 'in2', label: 'IN3', direction: 'input', x: 0, y: 52 },
          { id: 'in3', label: 'IN4', direction: 'input', x: 0, y: 70 },
          { id: 'out', label: 'OUT', direction: 'output', x: 88, y: 42, inverted },
        ],
      };
    }
    return {
      width: 88,
      height: 56,
      pins: [
        { id: 'in0', label: 'IN1', direction: 'input', x: 0, y: 16 },
        { id: 'in1', label: 'IN2', direction: 'input', x: 0, y: 40 },
        { id: 'out', label: 'OUT', direction: 'output', x: 88, y: 28, inverted },
      ],
    };
  };

  /* --- ЛОГИКА: применяем операцию к входам (таблица истинности «в коде») --- */
  const evaluate = (
    node: CircuitNode,
    inputs: Record<string, boolean>
  ): Record<string, boolean> => {
    if (!multiInput) {
      // буфер: передать вход; НЕ: инвертировать его
      return { out: inverted ? !inputs.in0 : Boolean(inputs.in0) };
    }
    const count = node.properties.inputCount ?? 2;
    if (op === 'and') {
      let acc = true;
      for (let i = 0; i < count; i++) acc = acc && Boolean(inputs[`in${i}`]);
      return { out: inverted ? !acc : acc };
    }
    if (op === 'or') {
      let acc = false;
      for (let i = 0; i < count; i++) acc = acc || Boolean(inputs[`in${i}`]);
      return { out: inverted ? !acc : acc };
    }
    // xor: нечётное число единиц на входах
    let ones = 0;
    for (let i = 0; i < count; i++) if (inputs[`in${i}`]) ones++;
    const odd = ones % 2 === 1;
    return { out: inverted ? !odd : odd };
  };

  /* --- РЕНДЕР: общий SVG-корпус для всех вентилей --- */
  const RenderBody: React.FC<RenderContext> = ({ pins, width, height, pinValues }) => (
    <GateShapeSvg
      width={width}
      height={height}
      pins={pins}
      shape={shape}
      doubleCurve={doubleCurve}
      inverted={inverted}
      symbol={symbol}
      isOutHigh={Boolean(pinValues.out)}
    />
  );

  /* --- ФОРМУЛА для анализатора: операция + возможное отрицание --- */
  const ast = op === 'buffer' ? { kind: 'buffer' as const, inverted } : { kind: op, inverted };

  const def: ComponentDefinition = {
    type,
    name,
    shortLabel,
    category: 'gates',
    description,
    defaultProps: multiInput ? ({ inputCount: 2 } as NodeProperties) : undefined,
    help,
    getGeometry,
    evaluate: (
      node: CircuitNode,
      inputs: Record<string, boolean>,
      _state: NodeRuntimeState
    ) => evaluate(node, inputs),
    wrapperClass: 'gate-node',
    inspector: multiInput ? ['inputCount'] : undefined,
    ast,
    RenderBody,
  };
  return def;
}

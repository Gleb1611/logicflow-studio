/*
 * ============================================================================
 *  ВНУТРЕННЯЯ СХЕМА ЭЛЕМЕНТА (InternalSchemeModal)
 * ============================================================================
 *  Показывает, из каких базовых вентилей собран «чёрный ящик»
 *  (полусумматор, полный сумматор, шифратор, дешифратор).
 *
 *  Описание схемы берётся из src/library/internalSchemes.ts (один источник
 *  с развёрткой на холсте), здесь оно только рисуется:
 *    - входные ножки слева, выходные справа;
 *    - вентили по сетке (col, row), ГОСТ-обозначения: & , ≥1 , =1 , 1○ ;
 *    - провода, по которым сейчас идёт 1, подсвечены цветом.
 *
 *  Кнопка «Заменить на холсте вентилями» превращает элемент в эту же
 *  схему из обычных вентилей прямо на холсте (провода сохраняются).
 * ============================================================================
 */
import React from 'react';
import { Network, X } from 'lucide-react';
import {
  getDefinition,
  getInternalScheme,
  InternalScheme,
  simulateInternalScheme,
} from '../library';

export interface InternalSchemeModalProps {
  /** Тип элемента (HALF_ADDER, ENCODER, ...). */
  type: string;
  /** Текущие значения на ножках элемента (для подсветки сигналов). */
  pinValues?: Record<string, boolean>;
  /** Заменить элемент на холсте группой вентилей. */
  onExpand: () => void;
  onClose: () => void;
}

/* --- Размеры картинки: сетка, вентили, отступы под подписи --- */
const GATE_W = 88;
const GATE_H = 56;
const COL_STEP = 190;
const ROW_STEP = 96;
const LEFT_PAD = 100;
const TOP_PAD = 24;
const RIGHT_PAD = 90;
/** Радиус кружка инверсии на выходе НЕ / И-НЕ / ИЛИ-НЕ. */
const BUBBLE_R = 5;

/** Есть ли у вентиля кружок инверсии на выходе. */
function hasBubble(type: string): boolean {
  return type === 'NOT' || type === 'NAND' || type === 'NOR';
}

/** Положение входа/выхода вентиля на картинке (как у вентилей на холсте). */
function gatePinPoint(
  gate: InternalScheme['gates'][number],
  pin: string
): { x: number; y: number } {
  const x = LEFT_PAD + gate.col * COL_STEP;
  const y = TOP_PAD + gate.row * ROW_STEP;
  if (pin === 'out') return { x: x + GATE_W + (hasBubble(gate.type) ? BUBBLE_R * 2 : 0), y: y + GATE_H / 2 };
  // входы равномерно от 16 до 40 от верха корпуса; единственный вход (НЕ) — по центру
  const inputIndex = Number(pin.replace('in', ''));
  const count = gate.type === 'NOT' ? 1 : gate.inputCount ?? 2;
  const offset = count === 1 ? GATE_H / 2 : 16 + (inputIndex * 24) / (count - 1);
  return { x, y: y + offset };
}

/** Обозначение вентиля по ГОСТ внутри корпуса. */
function gateSymbol(type: string): string {
  switch (type) {
    case 'AND': return '&';
    case 'NAND': return '&';
    case 'OR': return '≥1';
    case 'NOR': return '≥1';
    case 'XOR': return '=1';
    case 'NOT': return '1';
    default: return type;
  }
}

/** Плавный провод (кубическая кривая) из точки в точку — как на холсте. */
function wirePath(from: { x: number; y: number }, to: { x: number; y: number }): string {
  const bend = Math.max(40, (to.x - from.x) / 2);
  return `M ${from.x} ${from.y} C ${from.x + bend} ${from.y}, ${to.x - bend} ${to.y}, ${to.x} ${to.y}`;
}

export const InternalSchemeModal: React.FC<InternalSchemeModalProps> = ({
  type,
  pinValues,
  onExpand,
  onClose,
}) => {
  const def = getDefinition(type);
  const scheme: InternalScheme | undefined = getInternalScheme(type);

  // Размеры картинки по крайним вентилям
  const maxCol = scheme ? Math.max(...scheme.gates.map((g) => g.col)) : 0;
  const maxRow = scheme ? Math.max(...scheme.gates.map((g) => g.row)) : 0;
  const svgWidth = LEFT_PAD + maxCol * COL_STEP + GATE_W + RIGHT_PAD;
  const svgHeight = TOP_PAD + maxRow * ROW_STEP + GATE_H + 24;

  // Текущие сигналы: если значения на ножках известны — считаем схему.
  // Для триггера запоминаем состояние вентилей между расчётами (useRef),
  // иначе между фронтами тактового сигнала защёлка «забывает» записанное.
  const pinKey = pinValues ? JSON.stringify(pinValues) : '';
  const memoryRef = React.useRef<{ pinKey: string; state: Record<string, boolean> }>({ pinKey: '', state: {} });
  const signals = scheme && pinValues
    ? simulateInternalScheme(scheme, pinValues, memoryRef.current.pinKey === pinKey ? memoryRef.current.state : {})
    : null;
  if (signals) memoryRef.current = { pinKey, state: signals.gateOutputs };
  const highColor = '#0ea5e9';
  const lowColor = '#64748b';
  const wireColor = (high: boolean | undefined) =>
    high === undefined ? lowColor : high ? highColor : lowColor;

  if (!scheme || !def) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-window modal-xl"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: Math.min(svgWidth + 64, 1180) }}
      >
        <div className="modal-header">
          <div className="modal-title-row">
            <Network size={18} className="accent-icon" />
            <h2>Внутренняя схема: {def.name}</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ padding: '16px 20px', overflow: 'auto' }}>
          <p style={{ margin: '0 0 6px', fontWeight: 600 }}>{scheme.formula}</p>
          <p style={{ margin: '0 0 12px', opacity: 0.85, fontSize: 14 }}>{scheme.principle}</p>

          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            width="100%"
            style={{ background: 'var(--bg-canvas, transparent)', borderRadius: 10 }}
          >
            {/* Входные ножки: подпись слева и линии к вентилям */}
            {scheme.inputs.map((inp, index) => {
              const to = gatePinPoint(scheme.gates.find((g) => g.id === inp.nodeId)!, inp.pin);
              const high = pinValues ? Boolean(pinValues[inp.pinId]) : undefined;
              return (
                <g key={`in-${index}`}>
                  <line
                    x1={LEFT_PAD - 56}
                    y1={to.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={wireColor(high)}
                    strokeWidth={2.2}
                  />
                  <text
                    x={LEFT_PAD - 64}
                    y={to.y + 4}
                    textAnchor="end"
                    fontSize={13}
                    fontWeight={700}
                    fill="currentColor"
                  >
                    {inp.pinId.toUpperCase()}
                  </text>
                </g>
              );
            })}

            {/* Внутренние провода между вентилями */}
            {scheme.wires.map((w) => {
              const fromGate = scheme.gates.find((g) => g.id === w.from)!;
              const toGate = scheme.gates.find((g) => g.id === w.to)!;
              const high = signals ? signals.gateOutputs[w.from] : undefined;
              return (
                <path
                  key={`${w.from}-${w.to}-${w.toPin}`}
                  d={wirePath(gatePinPoint(fromGate, 'out'), gatePinPoint(toGate, w.toPin))}
                  fill="none"
                  stroke={wireColor(high)}
                  strokeWidth={2.2}
                />
              );
            })}

            {/* Выходные ножки: линия от вентиля вправо и подпись */}
            {scheme.outputs.map((out) => {
              const fromGate = scheme.gates.find((g) => g.id === out.nodeId)!;
              const from = gatePinPoint(fromGate, 'out');
              const high = signals ? signals.outputs[out.pinId] : undefined;
              return (
                <g key={`out-${out.pinId}`}>
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={svgWidth - 34}
                    y2={from.y}
                    stroke={wireColor(high)}
                    strokeWidth={2.2}
                  />
                  <text
                    x={svgWidth - 26}
                    y={from.y + 4}
                    fontSize={13}
                    fontWeight={700}
                    fill="currentColor"
                  >
                    {out.pinId.toUpperCase()}
                  </text>
                </g>
              );
            })}

            {/* Вентили: корпус + ГОСТ-символ; активный вентиль подсвечен */}
            {scheme.gates.map((gate) => {
              const x = LEFT_PAD + gate.col * COL_STEP;
              const y = TOP_PAD + gate.row * ROW_STEP;
              const isHigh = signals ? signals.gateOutputs[gate.id] : false;
              return (
                <g key={gate.id}>
                  <rect
                    x={x}
                    y={y}
                    width={GATE_W}
                    height={GATE_H}
                    rx={4}
                    fill="var(--bg-panel, #1e293b)"
                    fillOpacity={0.6}
                    stroke={isHigh ? highColor : 'currentColor'}
                    strokeWidth={isHigh ? 2.4 : 1.4}
                  />
                  {hasBubble(gate.type) && (
                    <circle cx={x + GATE_W + BUBBLE_R} cy={y + GATE_H / 2} r={BUBBLE_R} fill="var(--bg-panel, #1e293b)" stroke="currentColor" strokeWidth={1.4} />
                  )}
                  <text
                    x={x + GATE_W / 2}
                    y={y + GATE_H / 2 + 6}
                    textAnchor="middle"
                    fontSize={18}
                    fontWeight={700}
                    fill="currentColor"
                  >
                    {gateSymbol(gate.type)}
                  </text>
                  <text
                    x={x + GATE_W / 2}
                    y={y - 6}
                    textAnchor="middle"
                    fontSize={11}
                    fill="currentColor"
                    opacity={0.7}
                  >
                    {gate.type}
                  </text>
                </g>
              );
            })}
          </svg>

          {pinValues && (
            <p style={{ margin: '8px 0 0', fontSize: 13, opacity: 0.7 }}>
              Синим выделены провода и вентили, на которых сейчас логическая 1.
            </p>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            gap: 10,
            padding: '14px 20px',
            borderTop: '1px solid var(--border, #1e293b)',
          }}
        >
          <button type="button" className="btn-secondary" onClick={onClose}>
            Закрыть
          </button>
          <button type="button" className="btn-primary" onClick={onExpand}>
            Заменить на холсте вентилями
          </button>
        </div>
      </div>
    </div>
  );
};

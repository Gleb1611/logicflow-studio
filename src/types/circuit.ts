export type GateType =
  | 'BUFFER'
  | 'NOT'
  | 'AND'
  | 'NAND'
  | 'OR'
  | 'NOR'
  | 'XOR'
  | 'XNOR';

export type FlipFlopType = 'SR_FF' | 'D_FF' | 'JK_FF';

export type ComponentType =
  | 'SWITCH'
  | 'BUTTON'
  | 'CLOCK'
  | 'CONST_1'
  | 'CONST_0'
  | GateType
  | FlipFlopType
  | 'HALF_ADDER'
  | 'FULL_ADDER'
  | 'ENCODER'
  | 'DECODER'
  | 'LED'
  | 'SEG7'
  | 'HEX_DISPLAY'
  | 'LABEL'
  | 'CUSTOM_IC';

export type ComponentCategory =
  | 'inputs'
  | 'gates'
  | 'arithmetic'
  | 'memory'
  | 'outputs'
  | 'misc'
  | 'custom';

export type LedColor = 'blue' | 'emerald' | 'rose' | 'amber' | 'violet';

export interface PinDef {
  id: string;
  label: string;
  direction: 'input' | 'output';
  x: number;
  y: number;
  isClock?: boolean;
  inverted?: boolean;
}

export interface NodeProperties {
  label?: string;
  inputCount?: 2 | 3 | 4;
  ledColor?: LedColor;
  frequencyHz?: number;
  noteText?: string;
  icColor?: string;
}

export interface SubcircuitRuntimeState {
  nodeStates: Record<string, NodeRuntimeState>;
  pinOutputs: Record<string, Record<string, boolean>>;
}

export interface NodeRuntimeState {
  /** Current boolean state for SWITCH, BUTTON, CLOCK, or Flip-Flop Q */
  value?: boolean;
  /** Previous clock input state for edge-triggered flip-flops */
  prevClk?: boolean;
  /** True when SR flip-flop receives S=1, R=1 */
  invalid?: boolean;
  /** Nested runtime state for CUSTOM_IC instances */
  subcircuit?: SubcircuitRuntimeState;
}

/**
 * Метка на вентилях, которые получились кнопкой «Заменить на холсте
 * вентилями». Хранит исходный элемент, чтобы группу можно было свернуть
 * обратно в «чёрный ящик».
 */
export interface ExpandedGroupRef {
  /** Общий id группы (одинаковый у всех её вентилей). */
  id: string;
  /** Каким элемент был до развёртки (тип, свойства, подпись). */
  origin: CircuitNode;
  /** Внутренний id вентиля в схеме (какой именно это вентиль элемента). */
  gateId: string;
}

export interface CircuitNode {
  id: string;
  type: ComponentType;
  x: number;
  y: number;
  icId?: string;
  /** Вентиль входит в развёрнутую схему элемента (см. collapseExpandedGroup). */
  expandGroup?: ExpandedGroupRef;
  properties: NodeProperties;
  state?: NodeRuntimeState;
}

export interface Wire {
  id: string;
  fromNodeId: string;
  fromPinId: string;
  toNodeId: string;
  toPinId: string;
  /**
   * Отвод от провода. Если задано, провод визуально начинается не на выходном
   * пине, а в точке t (0..1) на кривой провода tapOf, где рисуется узел-точка.
   * Электрически ничего не меняется: источник по-прежнему fromNodeId/fromPinId,
   * поэтому симулятор и анализатор работают как раньше.
   */
  tapOf?: string;
  tapT?: number;
}

/** Параметры отвода при создании провода (холст -> App). */
export interface WireTap {
  wireId: string;
  t: number;
}

export interface CircuitGraph {
  nodes: CircuitNode[];
  wires: Wire[];
}

export interface ICPinMap {
  pinId: string;
  label: string;
  sourceNodeId: string;
  /** С какого пина внутреннего узла снимается сигнал. По умолчанию 'in'
   *  (индикатор LED); для пиновых выходов (например, S сумматора) — 's' и т.п. */
  sourcePinId?: string;
}

export interface ICDefinition {
  id: string;
  name: string;
  shortName: string;
  description?: string;
  color: string;
  inputs: ICPinMap[];
  outputs: ICPinMap[];
  graph: CircuitGraph;
  createdAt: string;
}

export interface SimulationResult {
  /** nodeId -> pinId -> logic value */
  pinValues: Record<string, Record<string, boolean>>;
  /** wireId -> logic value */
  wireValues: Record<string, boolean>;
  /** Updated runtime state per nodeId */
  nodeStates: Record<string, NodeRuntimeState>;
  /** True if combinational feedback did not stabilize within max micro-steps */
  oscillating: boolean;
  /** Wire IDs that changed on the final micro-step (oscillating wires) */
  oscillatingWires: Set<string>;
}

export interface SavedProject {
  id: string;
  name: string;
  description?: string;
  updatedAt: string;
  graph: CircuitGraph;
  customICs: ICDefinition[];
}

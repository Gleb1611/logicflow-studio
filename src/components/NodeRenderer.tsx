/*
 * ============================================================================
 *  ОТРИСОВКА УЗЛА НА ХОЛСТЕ (NodeRenderer)
 * ============================================================================
 *  РАНЬШЕ здесь была if-цепочка на 18 типов («если SWITCH — рисуй кнопку,
 *  если LED — рисуй лампочку...») и все SVG-фигуры элементов.
 *
 *  ТЕПЕРЬ этот файл отвечает только за ОБЩУЮ рамку узла:
 *    - позиция и размеры из геометрии;
 *    - круглые клеммы пинов (и протягивание проводов от них);
 *  а «лицо» элемента рисует его собственный RenderBody из библиотеки
 *  (src/library/components/*.tsx). Новый элемент рисуется сам — этот
 *  файл менять не нужно.
 * ============================================================================
 */
import React from 'react';
import { getNodeGeometry } from '../engine/catalog';
import { CircuitNode, ICDefinition, PinDef } from '../types/circuit';
import { getDefinition, getInternalScheme, RenderContext } from '../library';

export interface NodeRendererProps {
  node: CircuitNode;
  selected: boolean;
  pinValues: Record<string, boolean>;
  icMap: Record<string, ICDefinition>;
  hoveredPinKey: string | null;
  activeWireStart: { nodeId: string; pinId: string; direction: 'input' | 'output' } | null;
  onNodePointerDown: (e: React.PointerEvent, nodeId: string) => void;
  onToggleSwitch: (nodeId: string) => void;
  onButtonPress: (nodeId: string, pressed: boolean) => void;
  onPinPointerDown: (
    e: React.PointerEvent,
    nodeId: string,
    pin: PinDef
  ) => void;
  onPinPointerUp: (
    e: React.PointerEvent,
    nodeId: string,
    pin: PinDef
  ) => void;
  onPinHover: (key: string | null) => void;
  onInspectIC?: (icId: string) => void;
  /** Двойной клик по элементу, у которого есть внутренняя схема на вентилях. */
  onInspectInternal?: (nodeId: string) => void;
}

export const NodeRenderer: React.FC<NodeRendererProps> = React.memo(
  ({
    node,
    selected,
    pinValues,
    icMap,
    hoveredPinKey,
    activeWireStart,
    onNodePointerDown,
    onToggleSwitch,
    onButtonPress,
    onPinPointerDown,
    onPinPointerUp,
    onPinHover,
    onInspectIC,
    onInspectInternal,
  }) => {
    const geom = getNodeGeometry(node, icMap);
    const { width, height, pins } = geom;

    // Определение элемента из библиотеки; неизвестный тип — заглушка
    const def = getDefinition(node.type);

    // Всё, что нужно «лицу» элемента для отрисовки
    const renderCtx: RenderContext = {
      node,
      pinValues,
      pins,
      width,
      height,
      selected,
      icMap,
      onToggleSwitch,
      onButtonPress,
      onInspectIC,
    };

    const Body = def?.RenderBody;
    const freeSize = def?.freeSize ?? false;

    return (
      <div
        className={`circuit-node ${def?.wrapperClass ?? ''} ${
          selected ? 'selected' : ''
        }`}
        style={{
          left: node.x,
          top: node.y,
          width: freeSize ? 'auto' : width,
          minWidth: freeSize ? 160 : undefined,
          maxWidth: freeSize ? 460 : undefined,
          height: freeSize ? 'auto' : height,
        }}
        onPointerDown={(e) => onNodePointerDown(e, node.id)}
        // Подсказка: вентиль получен развёрткой элемента (можно свернуть обратно)
        title={
          node.expandGroup
            ? `Развёрнут из элемента «${getDefinition(node.expandGroup.origin.type)?.name ?? node.expandGroup.origin.type}». Чтобы свернуть обратно — выделите и нажмите «Свернуть в элемент» в инспекторе.`
            : undefined
        }
        // Двойной клик по «чёрному ящику» (сумматор, шифратор…) — показать его внутреннюю схему
        onDoubleClick={(e) => {
          e.stopPropagation();
          if (onInspectInternal && getInternalScheme(node.type)) onInspectInternal(node.id);
        }}
      >
        {/* Лицо элемента — из его файла в библиотеке */}
        {Body ? <Body {...renderCtx} /> : (
          <div className="node-card ff-card" title={`Неизвестный элемент: ${node.type}`}>
            <div className="ff-header">
              <span>?</span>
              <span className="ff-badge err">{node.type}</span>
            </div>
          </div>
        )}

        {/* Клеммы пинов (общие для всех элементов) */}
        {pins.map((pin) => {
          const pinKey = `${node.id}:${pin.id}`;
          const isHigh = Boolean(pinValues[pin.id]);
          const isHovered = hoveredPinKey === pinKey;
          const isCompatibleTarget =
            activeWireStart !== null &&
            activeWireStart.nodeId !== node.id &&
            activeWireStart.direction !== pin.direction;

          return (
            <div
              key={pin.id}
              className={`pin-terminal ${pin.direction} ${isHigh ? 'high' : 'low'} ${
                isHovered ? 'hovered' : ''
              } ${isCompatibleTarget ? 'compatible' : ''}`}
              style={{
                left: pin.x,
                top: pin.y,
              }}
              title={`${pin.label} (${pin.direction === 'input' ? 'Вход' : 'Выход'}: ${
                isHigh ? '1' : '0'
              })`}
              onPointerDown={(e) => onPinPointerDown(e, node.id, pin)}
              onPointerUp={(e) => onPinPointerUp(e, node.id, pin)}
              onPointerEnter={() => onPinHover(pinKey)}
              onPointerLeave={() => onPinHover(null)}
            >
              <span className="pin-dot" />
            </div>
          );
        })}
      </div>
    );
  }
);

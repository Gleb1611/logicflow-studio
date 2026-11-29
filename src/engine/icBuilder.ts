import { CircuitGraph, CircuitNode, ICDefinition, ICPinMap } from '../types/circuit';
import { getObservedPins, isInputSourceType } from '../library';

export interface CreateICParams {
  name: string;
  shortName: string;
  description?: string;
  color: string;
  graph: CircuitGraph;
  selectedNodeIds?: Set<string>;
}

export interface CreateICValidation {
  ok: boolean;
  error?: string;
  inputNodes: CircuitNode[];
  outputNodes: CircuitNode[];
  subgraph: CircuitGraph;
}

export function validateICCandidate(
  graph: CircuitGraph,
  selectedNodeIds?: Set<string>
): CreateICValidation {
  const useSelection = Boolean(selectedNodeIds && selectedNodeIds.size >= 2);
  const nodes = useSelection
    ? graph.nodes.filter((n) => selectedNodeIds!.has(n.id))
    : graph.nodes;

  const nodeIdSet = new Set(nodes.map((n) => n.id));
  const wires = graph.wires.filter(
    (w) => nodeIdSet.has(w.fromNodeId) && nodeIdSet.has(w.toNodeId)
  );

  /* Входы и выходы микросхемы — по флагам библиотеки:
   * источники сигнала (Switch/кнопка) становятся пинами входов,
   * наблюдаемые пины (LED 'in', у сумматоров 's'/'cout') — пинами выходов. */
  const inputNodes = nodes
    .filter((n) => isInputSourceType(n.type))
    .sort((a, b) => a.y - b.y || a.x - b.x);

  const outputNodes = nodes
    .filter((n) => getObservedPins(n).length > 0)
    .sort((a, b) => a.y - b.y || a.x - b.x);

  if (inputNodes.length === 0) {
    return {
      ok: false,
      error:
        'Для создания микросхемы добавьте хотя бы один входной элемент («Переключатель» или «Кнопка»).',
      inputNodes,
      outputNodes,
      subgraph: { nodes, wires },
    };
  }

  if (outputNodes.length === 0) {
    return {
      ok: false,
      error:
        'Для создания микросхемы добавьте хотя бы один выходной элемент («Светодиод» или сумматор).',
      inputNodes,
      outputNodes,
      subgraph: { nodes, wires },
    };
  }

  return {
    ok: true,
    inputNodes,
    outputNodes,
    subgraph: { nodes, wires },
  };
}

export function buildICDefinition(params: CreateICParams): ICDefinition {
  const validation = validateICCandidate(params.graph, params.selectedNodeIds);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  const inputs: ICPinMap[] = validation.inputNodes.map((node, index) => ({
    pinId: `in_${index}`,
    label: (node.properties.label?.trim() || `IN${index + 1}`).slice(0, 8),
    sourceNodeId: node.id,
  }));

  /* Выходы: у элемента может быть несколько наблюдаемых пинов
   * (у сумматора — S и Cout), каждый станет отдельной ножкой корпуса. */
  const outputs: ICPinMap[] = [];
  for (const node of validation.outputNodes) {
    const observed = getObservedPins(node);
    for (const p of observed) {
      outputs.push({
        pinId: `out_${outputs.length}`,
        label: (p.label.trim() || `OUT${outputs.length + 1}`).slice(0, 8),
        sourceNodeId: node.id,
        sourcePinId: p.pinId,
      });
    }
  }

  // Cleanly reset volatile runtime states inside packaged subcircuit definition
  const cleanNodes: CircuitNode[] = validation.subgraph.nodes.map((n) => ({
    ...n,
    properties: { ...n.properties },
    state: { value: false, prevClk: false, invalid: false },
  }));

  const cleanWires = validation.subgraph.wires.map((w) => ({ ...w }));

  const id = `ic_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    name: params.name.trim() || 'Пользовательская ИС',
    shortName:
      params.shortName.trim().toUpperCase().slice(0, 8) ||
      params.name.trim().toUpperCase().slice(0, 6) ||
      'IC',
    description: params.description?.trim(),
    color: params.color || '#0ea5e9',
    inputs,
    outputs,
    graph: {
      nodes: cleanNodes,
      wires: cleanWires,
    },
    createdAt: new Date().toISOString(),
  };
}

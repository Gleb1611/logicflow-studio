import { describe, expect, it } from 'vitest';
import { analyzeCircuit, minimizeQuineMcCluskey } from '../analyzer';
import { buildICDefinition } from '../icBuilder';
import { applySimulationStates, simulateCircuit } from '../simulator';
import { DEMO_PRESETS, FULL_ADDER_IC, HALF_ADDER_IC } from '../../presets/demoCircuits';
import { CircuitGraph } from '../../types/circuit';

describe('LogicFlow Simulation & Analysis Engine', () => {
  it('accurately analyzes the Full Adder truth table and minimizes Carry-Out', () => {
    const fullAdder = DEMO_PRESETS.find((p) => p.id === 'preset_full_adder')!;
    const analysis = analyzeCircuit(fullAdder.graph);

    expect(analysis.canBuildTable).toBe(true);
    expect(analysis.inputs.map((i) => i.label)).toEqual(['A', 'B', 'Cin']);
    expect(analysis.outputs.map((o) => o.label)).toEqual(['S', 'Cout']);
    expect(analysis.rows).toHaveLength(8);

    // Check Sum = parity and Cout = majority
    for (const row of analysis.rows) {
      const ones = row.inputs.filter(Boolean).length;
      expect(row.outputs[0]).toBe(ones % 2 === 1);
      expect(row.outputs[1]).toBe(ones >= 2);
    }

    // Majority function minimized DNF has 3 prime implicants: AB + ACin + BCin
    const coutMin = analysis.formulas[1].minimizedDnf.eng;
    expect(coutMin.split('+')).toHaveLength(3);
  });

  it('counts 0..15 accurately on the 4-bit JK ripple counter preset', () => {
    const counterPreset = DEMO_PRESETS.find((p) => p.id === 'preset_counter_hex')!;
    let nodes = JSON.parse(JSON.stringify(counterPreset.graph.nodes));
    const wires = counterPreset.graph.wires;

    // Initial settle (CLK = 0)
    let sim = simulateCircuit({ nodes, wires });
    nodes = applySimulationStates(nodes, sim.nodeStates);
    let prevPins = sim.pinValues;

    const readCounterValue = (pinVals: typeof sim.pinValues): number => {
      const b0 = pinVals.ff0?.q ? 1 : 0;
      const b1 = pinVals.ff1?.q ? 2 : 0;
      const b2 = pinVals.ff2?.q ? 4 : 0;
      const b3 = pinVals.ff3?.q ? 8 : 0;
      return b3 + b2 + b1 + b0;
    };

    expect(readCounterValue(sim.pinValues)).toBe(0);

    for (let expected = 1; expected <= 16; expected++) {
      // Rising edge CLK = 1
      nodes = nodes.map((n: any) =>
        n.id === 'c_clk' ? { ...n, state: { ...n.state, value: true } } : n
      );
      sim = simulateCircuit({ nodes, wires }, {}, prevPins);
      nodes = applySimulationStates(nodes, sim.nodeStates);
      prevPins = sim.pinValues;

      expect(readCounterValue(sim.pinValues)).toBe(expected % 16);

      // Falling edge CLK = 0
      nodes = nodes.map((n: any) =>
        n.id === 'c_clk' ? { ...n, state: { ...n.state, value: false } } : n
      );
      sim = simulateCircuit({ nodes, wires }, {}, prevPins);
      nodes = applySimulationStates(nodes, sim.nodeStates);
      prevPins = sim.pinValues;

      expect(readCounterValue(sim.pinValues)).toBe(expected % 16);
    }
  });

  it('packages and evaluates nested Custom ICs (2-bit adder from two Full Adder ICs)', () => {
    const adder2Bit = DEMO_PRESETS.find((p) => p.id === 'preset_ic_2bit_adder')!;
    const icMap = {
      [HALF_ADDER_IC.id]: HALF_ADDER_IC,
      [FULL_ADDER_IC.id]: FULL_ADDER_IC,
    };

    // Preset has A = 11 (3), B = 01 (1) -> Sum = 0100 (4)
    const sim = simulateCircuit(adder2Bit.graph, icMap);
    const d3 = sim.pinValues.sum_hex?.d3 ? 8 : 0;
    const d2 = sim.pinValues.sum_hex?.d2 ? 4 : 0;
    const d1 = sim.pinValues.sum_hex?.d1 ? 2 : 0;
    const d0 = sim.pinValues.sum_hex?.d0 ? 1 : 0;
    expect(d3 + d2 + d1 + d0).toBe(4);

    // Also test buildICDefinition directly on MUX preset
    const mux = DEMO_PRESETS.find((p) => p.id === 'preset_mux_2to1')!;
    const muxIc = buildICDefinition({
      name: 'MUX 2:1',
      shortName: 'MUX2',
      color: '#f59e0b',
      graph: mux.graph,
    });
    expect(muxIc.inputs).toHaveLength(3);
    expect(muxIc.outputs).toHaveLength(1);
  });

  it('detects combinational oscillation (inverter loop) safely without hanging', () => {
    const loopGraph: CircuitGraph = {
      nodes: [{ id: 'n1', type: 'NOT', x: 0, y: 0, properties: {} }],
      wires: [{ id: 'w1', fromNodeId: 'n1', fromPinId: 'out', toNodeId: 'n1', toPinId: 'in0' }],
    };
    const sim = simulateCircuit(loopGraph);
    expect(sim.oscillating).toBe(true);
    expect(sim.oscillatingWires.has('w1')).toBe(true);
  });

  it('minimizes constant and redundant boolean expressions via Quine-McCluskey', () => {
    expect(minimizeQuineMcCluskey(3, [])).toBe('ZERO');
    expect(minimizeQuineMcCluskey(2, [0, 1, 2, 3])).toBe('ONE');
    // f(A,B) = A'B + AB = B -> mask "-1"
    expect(minimizeQuineMcCluskey(2, [1, 3])).toEqual(['-1']);
  });
});

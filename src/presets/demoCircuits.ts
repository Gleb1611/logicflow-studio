import { CircuitGraph, ICDefinition, SavedProject } from '../types/circuit';

export interface DemoPreset {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  graph: CircuitGraph;
  customICs?: ICDefinition[];
}

export const HALF_ADDER_IC: ICDefinition = {
  id: 'ic_builtin_half_adder',
  name: 'Полусумматор (Half Adder)',
  shortName: 'HA',
  description: 'Складывает два однобитных числа A и B, формируя сумму S и перенос C',
  color: '#0284c7',
  inputs: [
    { pinId: 'in_0', label: 'A', sourceNodeId: 'ha_a' },
    { pinId: 'in_1', label: 'B', sourceNodeId: 'ha_b' },
  ],
  outputs: [
    { pinId: 'out_0', label: 'S', sourceNodeId: 'ha_s' },
    { pinId: 'out_1', label: 'C', sourceNodeId: 'ha_c' },
  ],
  createdAt: '2026-11-26T12:00:00.000Z',
  graph: {
    nodes: [
      { id: 'ha_a', type: 'SWITCH', x: 80, y: 80, properties: { label: 'A' }, state: { value: false } },
      { id: 'ha_b', type: 'SWITCH', x: 80, y: 180, properties: { label: 'B' }, state: { value: false } },
      { id: 'ha_xor', type: 'XOR', x: 260, y: 80, properties: { inputCount: 2 } },
      { id: 'ha_and', type: 'AND', x: 260, y: 180, properties: { inputCount: 2 } },
      { id: 'ha_s', type: 'LED', x: 440, y: 84, properties: { label: 'S', ledColor: 'blue' } },
      { id: 'ha_c', type: 'LED', x: 440, y: 184, properties: { label: 'C', ledColor: 'emerald' } },
    ],
    wires: [
      { id: 'w1', fromNodeId: 'ha_a', fromPinId: 'out', toNodeId: 'ha_xor', toPinId: 'in0' },
      { id: 'w2', fromNodeId: 'ha_b', fromPinId: 'out', toNodeId: 'ha_xor', toPinId: 'in1' },
      { id: 'w3', fromNodeId: 'ha_a', fromPinId: 'out', toNodeId: 'ha_and', toPinId: 'in0' },
      { id: 'w4', fromNodeId: 'ha_b', fromPinId: 'out', toNodeId: 'ha_and', toPinId: 'in1' },
      { id: 'w5', fromNodeId: 'ha_xor', fromPinId: 'out', toNodeId: 'ha_s', toPinId: 'in' },
      { id: 'w6', fromNodeId: 'ha_and', fromPinId: 'out', toNodeId: 'ha_c', toPinId: 'in' },
    ],
  },
};

export const FULL_ADDER_IC: ICDefinition = {
  id: 'ic_builtin_full_adder',
  name: 'Полный сумматор (Full Adder)',
  shortName: 'FA-1B',
  description: 'Одноразрядный полный сумматор с входным и выходным переносом',
  color: '#7c3aed',
  inputs: [
    { pinId: 'in_0', label: 'A', sourceNodeId: 'fa_a' },
    { pinId: 'in_1', label: 'B', sourceNodeId: 'fa_b' },
    { pinId: 'in_2', label: 'Cin', sourceNodeId: 'fa_cin' },
  ],
  outputs: [
    { pinId: 'out_0', label: 'S', sourceNodeId: 'fa_s' },
    { pinId: 'out_1', label: 'Cout', sourceNodeId: 'fa_cout' },
  ],
  createdAt: '2026-11-26T12:00:00.000Z',
  graph: {
    nodes: [
      { id: 'fa_a', type: 'SWITCH', x: 80, y: 80, properties: { label: 'A' }, state: { value: false } },
      { id: 'fa_b', type: 'SWITCH', x: 80, y: 160, properties: { label: 'B' }, state: { value: false } },
      { id: 'fa_cin', type: 'SWITCH', x: 80, y: 260, properties: { label: 'Cin' }, state: { value: false } },
      { id: 'fa_xor1', type: 'XOR', x: 240, y: 100, properties: { inputCount: 2 } },
      { id: 'fa_xor2', type: 'XOR', x: 420, y: 120, properties: { inputCount: 2 } },
      { id: 'fa_and1', type: 'AND', x: 420, y: 220, properties: { inputCount: 2 } },
      { id: 'fa_and2', type: 'AND', x: 240, y: 300, properties: { inputCount: 2 } },
      { id: 'fa_or', type: 'OR', x: 580, y: 260, properties: { inputCount: 2 } },
      { id: 'fa_s', type: 'LED', x: 720, y: 124, properties: { label: 'S', ledColor: 'blue' } },
      { id: 'fa_cout', type: 'LED', x: 720, y: 264, properties: { label: 'Cout', ledColor: 'emerald' } },
    ],
    wires: [
      { id: 'fw1', fromNodeId: 'fa_a', fromPinId: 'out', toNodeId: 'fa_xor1', toPinId: 'in0' },
      { id: 'fw2', fromNodeId: 'fa_b', fromPinId: 'out', toNodeId: 'fa_xor1', toPinId: 'in1' },
      { id: 'fw3', fromNodeId: 'fa_xor1', fromPinId: 'out', toNodeId: 'fa_xor2', toPinId: 'in0' },
      { id: 'fw4', fromNodeId: 'fa_cin', fromPinId: 'out', toNodeId: 'fa_xor2', toPinId: 'in1' },
      { id: 'fw5', fromNodeId: 'fa_xor1', fromPinId: 'out', toNodeId: 'fa_and1', toPinId: 'in0' },
      { id: 'fw6', fromNodeId: 'fa_cin', fromPinId: 'out', toNodeId: 'fa_and1', toPinId: 'in1' },
      { id: 'fw7', fromNodeId: 'fa_a', fromPinId: 'out', toNodeId: 'fa_and2', toPinId: 'in0' },
      { id: 'fw8', fromNodeId: 'fa_b', fromPinId: 'out', toNodeId: 'fa_and2', toPinId: 'in1' },
      { id: 'fw9', fromNodeId: 'fa_and1', fromPinId: 'out', toNodeId: 'fa_or', toPinId: 'in0' },
      { id: 'fw10', fromNodeId: 'fa_and2', fromPinId: 'out', toNodeId: 'fa_or', toPinId: 'in1' },
      { id: 'fw11', fromNodeId: 'fa_xor2', fromPinId: 'out', toNodeId: 'fa_s', toPinId: 'in' },
      { id: 'fw12', fromNodeId: 'fa_or', fromPinId: 'out', toNodeId: 'fa_cout', toPinId: 'in' },
    ],
  },
};

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: 'preset_full_adder',
    title: 'Одноразрядный полный сумматор',
    subtitle: 'Классическая комбинационная схема на вентилях XOR, AND и OR (A + B + Cin)',
    badge: 'Комбинаторика',
    customICs: [HALF_ADDER_IC, FULL_ADDER_IC],
    graph: {
      nodes: [
        {
          id: 'lbl_title',
          type: 'LABEL',
          x: 100,
          y: 36,
          properties: { noteText: 'Полный сумматор 1 бит: переключайте A, B, Cin или откройте «Таблицу истинности»' },
        },
        { id: 'in_a', type: 'SWITCH', x: 100, y: 110, properties: { label: 'A' }, state: { value: true } },
        { id: 'in_b', type: 'SWITCH', x: 100, y: 200, properties: { label: 'B' }, state: { value: false } },
        { id: 'in_cin', type: 'SWITCH', x: 100, y: 310, properties: { label: 'Cin' }, state: { value: true } },
        { id: 'g_xor1', type: 'XOR', x: 290, y: 130, properties: { inputCount: 2 } },
        { id: 'g_xor2', type: 'XOR', x: 480, y: 150, properties: { inputCount: 2 } },
        { id: 'g_and1', type: 'AND', x: 480, y: 260, properties: { inputCount: 2 } },
        { id: 'g_and2', type: 'AND', x: 290, y: 340, properties: { inputCount: 2 } },
        { id: 'g_or', type: 'OR', x: 650, y: 300, properties: { inputCount: 2 } },
        { id: 'out_s', type: 'LED', x: 810, y: 154, properties: { label: 'S', ledColor: 'blue' } },
        { id: 'out_cout', type: 'LED', x: 810, y: 304, properties: { label: 'Cout', ledColor: 'emerald' } },
      ],
      wires: [
        { id: 'w_1', fromNodeId: 'in_a', fromPinId: 'out', toNodeId: 'g_xor1', toPinId: 'in0' },
        { id: 'w_2', fromNodeId: 'in_b', fromPinId: 'out', toNodeId: 'g_xor1', toPinId: 'in1' },
        { id: 'w_3', fromNodeId: 'g_xor1', fromPinId: 'out', toNodeId: 'g_xor2', toPinId: 'in0' },
        { id: 'w_4', fromNodeId: 'in_cin', fromPinId: 'out', toNodeId: 'g_xor2', toPinId: 'in1' },
        { id: 'w_5', fromNodeId: 'g_xor1', fromPinId: 'out', toNodeId: 'g_and1', toPinId: 'in0' },
        { id: 'w_6', fromNodeId: 'in_cin', fromPinId: 'out', toNodeId: 'g_and1', toPinId: 'in1' },
        { id: 'w_7', fromNodeId: 'in_a', fromPinId: 'out', toNodeId: 'g_and2', toPinId: 'in0' },
        { id: 'w_8', fromNodeId: 'in_b', fromPinId: 'out', toNodeId: 'g_and2', toPinId: 'in1' },
        { id: 'w_9', fromNodeId: 'g_and1', fromPinId: 'out', toNodeId: 'g_or', toPinId: 'in0' },
        { id: 'w_10', fromNodeId: 'g_and2', fromPinId: 'out', toNodeId: 'g_or', toPinId: 'in1' },
        { id: 'w_11', fromNodeId: 'g_xor2', fromPinId: 'out', toNodeId: 'out_s', toPinId: 'in' },
        { id: 'w_12', fromNodeId: 'g_or', fromPinId: 'out', toNodeId: 'out_cout', toPinId: 'in' },
      ],
    },
  },
  {
    id: 'preset_counter_hex',
    title: '4-битный счётчик с HEX-индикатором',
    subtitle: 'Четыре каскадных JK-триггера, тактовый генератор Clock и семисегментный дисплей 0..F',
    badge: 'Триггеры + Clock',
    customICs: [HALF_ADDER_IC, FULL_ADDER_IC],
    graph: {
      nodes: [
        {
          id: 'c_lbl',
          type: 'LABEL',
          x: 60,
          y: 30,
          properties: { noteText: 'Двоично-шестнадцатеричный счётчик 0..F на JK-триггерах' },
        },
        { id: 'c_vcc', type: 'CONST_1', x: 60, y: 100, properties: {} },
        { id: 'c_clk', type: 'CLOCK', x: 60, y: 190, properties: { label: 'CLK', frequencyHz: 2 }, state: { value: false } },
        { id: 'c_rst', type: 'BUTTON', x: 60, y: 290, properties: { label: 'RST' }, state: { value: false } },
        { id: 'ff0', type: 'JK_FF', x: 220, y: 150, properties: { label: 'Q0' }, state: { value: false } },
        { id: 'ff1', type: 'JK_FF', x: 380, y: 150, properties: { label: 'Q1' }, state: { value: false } },
        { id: 'ff2', type: 'JK_FF', x: 540, y: 150, properties: { label: 'Q2' }, state: { value: false } },
        { id: 'ff3', type: 'JK_FF', x: 700, y: 150, properties: { label: 'Q3' }, state: { value: false } },
        { id: 'hex', type: 'HEX_DISPLAY', x: 900, y: 140, properties: { label: 'HEX' } },
        { id: 'led0', type: 'LED', x: 900, y: 310, properties: { label: 'Q0 (1)', ledColor: 'blue' } },
        { id: 'led1', type: 'LED', x: 900, y: 370, properties: { label: 'Q1 (2)', ledColor: 'blue' } },
        { id: 'led2', type: 'LED', x: 900, y: 430, properties: { label: 'Q2 (4)', ledColor: 'blue' } },
        { id: 'led3', type: 'LED', x: 900, y: 490, properties: { label: 'Q3 (8)', ledColor: 'blue' } },
      ],
      wires: [
        // J=1, K=1 on all flip-flops
        { id: 'cw1', fromNodeId: 'c_vcc', fromPinId: 'out', toNodeId: 'ff0', toPinId: 'j' },
        { id: 'cw2', fromNodeId: 'c_vcc', fromPinId: 'out', toNodeId: 'ff0', toPinId: 'k' },
        { id: 'cw3', fromNodeId: 'c_vcc', fromPinId: 'out', toNodeId: 'ff1', toPinId: 'j' },
        { id: 'cw4', fromNodeId: 'c_vcc', fromPinId: 'out', toNodeId: 'ff1', toPinId: 'k' },
        { id: 'cw5', fromNodeId: 'c_vcc', fromPinId: 'out', toNodeId: 'ff2', toPinId: 'j' },
        { id: 'cw6', fromNodeId: 'c_vcc', fromPinId: 'out', toNodeId: 'ff2', toPinId: 'k' },
        { id: 'cw7', fromNodeId: 'c_vcc', fromPinId: 'out', toNodeId: 'ff3', toPinId: 'j' },
        { id: 'cw8', fromNodeId: 'c_vcc', fromPinId: 'out', toNodeId: 'ff3', toPinId: 'k' },
        // Reset line
        { id: 'cw9', fromNodeId: 'c_rst', fromPinId: 'out', toNodeId: 'ff0', toPinId: 'rst' },
        { id: 'cw10', fromNodeId: 'c_rst', fromPinId: 'out', toNodeId: 'ff1', toPinId: 'rst' },
        { id: 'cw11', fromNodeId: 'c_rst', fromPinId: 'out', toNodeId: 'ff2', toPinId: 'rst' },
        { id: 'cw12', fromNodeId: 'c_rst', fromPinId: 'out', toNodeId: 'ff3', toPinId: 'rst' },
        // Clock cascade (!Q -> next CLK for positive-edge up-counter)
        { id: 'cw13', fromNodeId: 'c_clk', fromPinId: 'out', toNodeId: 'ff0', toPinId: 'clk' },
        { id: 'cw14', fromNodeId: 'ff0', fromPinId: 'nq', toNodeId: 'ff1', toPinId: 'clk' },
        { id: 'cw15', fromNodeId: 'ff1', fromPinId: 'nq', toNodeId: 'ff2', toPinId: 'clk' },
        { id: 'cw16', fromNodeId: 'ff2', fromPinId: 'nq', toNodeId: 'ff3', toPinId: 'clk' },
        // HEX display (d3=8, d2=4, d1=2, d0=1)
        { id: 'cw17', fromNodeId: 'ff3', fromPinId: 'q', toNodeId: 'hex', toPinId: 'd3' },
        { id: 'cw18', fromNodeId: 'ff2', fromPinId: 'q', toNodeId: 'hex', toPinId: 'd2' },
        { id: 'cw19', fromNodeId: 'ff1', fromPinId: 'q', toNodeId: 'hex', toPinId: 'd1' },
        { id: 'cw20', fromNodeId: 'ff0', fromPinId: 'q', toNodeId: 'hex', toPinId: 'd0' },
        // Individual bit LEDs
        { id: 'cw21', fromNodeId: 'ff0', fromPinId: 'q', toNodeId: 'led0', toPinId: 'in' },
        { id: 'cw22', fromNodeId: 'ff1', fromPinId: 'q', toNodeId: 'led1', toPinId: 'in' },
        { id: 'cw23', fromNodeId: 'ff2', fromPinId: 'q', toNodeId: 'led2', toPinId: 'in' },
        { id: 'cw24', fromNodeId: 'ff3', fromPinId: 'q', toNodeId: 'led3', toPinId: 'in' },
      ],
    },
  },
  {
    id: 'preset_mux_2to1',
    title: 'Мультиплексор 2-в-1 (Минимизация)',
    subtitle: 'Отличный пример для проверки алгоритма Квайна — Мак-Класки: Y = !SEL·D0 + SEL·D1',
    badge: 'Булева алгебра',
    customICs: [HALF_ADDER_IC, FULL_ADDER_IC],
    graph: {
      nodes: [
        { id: 'm_d0', type: 'SWITCH', x: 100, y: 100, properties: { label: 'D0' }, state: { value: false } },
        { id: 'm_d1', type: 'SWITCH', x: 100, y: 210, properties: { label: 'D1' }, state: { value: true } },
        { id: 'm_sel', type: 'SWITCH', x: 100, y: 320, properties: { label: 'SEL' }, state: { value: true } },
        { id: 'm_not', type: 'NOT', x: 260, y: 260, properties: {} },
        { id: 'm_and0', type: 'AND', x: 420, y: 120, properties: { inputCount: 2 } },
        { id: 'm_and1', type: 'AND', x: 420, y: 240, properties: { inputCount: 2 } },
        { id: 'm_or', type: 'OR', x: 590, y: 180, properties: { inputCount: 2 } },
        { id: 'm_out', type: 'LED', x: 750, y: 184, properties: { label: 'Y', ledColor: 'amber' } },
      ],
      wires: [
        { id: 'mw1', fromNodeId: 'm_sel', fromPinId: 'out', toNodeId: 'm_not', toPinId: 'in0' },
        { id: 'mw2', fromNodeId: 'm_d0', fromPinId: 'out', toNodeId: 'm_and0', toPinId: 'in0' },
        { id: 'mw3', fromNodeId: 'm_not', fromPinId: 'out', toNodeId: 'm_and0', toPinId: 'in1' },
        { id: 'mw4', fromNodeId: 'm_d1', fromPinId: 'out', toNodeId: 'm_and1', toPinId: 'in0' },
        { id: 'mw5', fromNodeId: 'm_sel', fromPinId: 'out', toNodeId: 'm_and1', toPinId: 'in1' },
        { id: 'mw6', fromNodeId: 'm_and0', fromPinId: 'out', toNodeId: 'm_or', toPinId: 'in0' },
        { id: 'mw7', fromNodeId: 'm_and1', fromPinId: 'out', toNodeId: 'm_or', toPinId: 'in1' },
        { id: 'mw8', fromNodeId: 'm_or', fromPinId: 'out', toNodeId: 'm_out', toPinId: 'in' },
      ],
    },
  },
  {
    id: 'preset_ic_2bit_adder',
    title: '2-битный сумматор на микросхемах IC',
    subtitle: 'Демонстрация пользовательских подсхем (FA-1B) и отображения суммы 0..6 на HEX-дисплее',
    badge: 'Микросхемы IC',
    customICs: [HALF_ADDER_IC, FULL_ADDER_IC],
    graph: {
      nodes: [
        {
          id: 'ic_lbl',
          type: 'LABEL',
          x: 80,
          y: 36,
          properties: { noteText: 'Два каскадных блока FA-1B складывают двухразрядные числа A[1:0] + B[1:0]' },
        },
        { id: 'a0', type: 'SWITCH', x: 80, y: 100, properties: { label: 'A0' }, state: { value: true } },
        { id: 'b0', type: 'SWITCH', x: 80, y: 165, properties: { label: 'B0' }, state: { value: true } },
        { id: 'gnd', type: 'CONST_0', x: 100, y: 235, properties: {} },
        { id: 'a1', type: 'SWITCH', x: 80, y: 320, properties: { label: 'A1' }, state: { value: true } },
        { id: 'b1', type: 'SWITCH', x: 80, y: 385, properties: { label: 'B1' }, state: { value: false } },
        { id: 'ic_fa0', type: 'CUSTOM_IC', icId: 'ic_builtin_full_adder', x: 300, y: 120, properties: {} },
        { id: 'ic_fa1', type: 'CUSTOM_IC', icId: 'ic_builtin_full_adder', x: 520, y: 310, properties: {} },
        { id: 'gnd_msb', type: 'CONST_0', x: 560, y: 120, properties: {} },
        { id: 'sum_hex', type: 'HEX_DISPLAY', x: 760, y: 180, properties: {} },
      ],
      wires: [
        { id: 'iw1', fromNodeId: 'a0', fromPinId: 'out', toNodeId: 'ic_fa0', toPinId: 'in_0' },
        { id: 'iw2', fromNodeId: 'b0', fromPinId: 'out', toNodeId: 'ic_fa0', toPinId: 'in_1' },
        { id: 'iw3', fromNodeId: 'gnd', fromPinId: 'out', toNodeId: 'ic_fa0', toPinId: 'in_2' },
        { id: 'iw4', fromNodeId: 'a1', fromPinId: 'out', toNodeId: 'ic_fa1', toPinId: 'in_0' },
        { id: 'iw5', fromNodeId: 'b1', fromPinId: 'out', toNodeId: 'ic_fa1', toPinId: 'in_1' },
        { id: 'iw6', fromNodeId: 'ic_fa0', fromPinId: 'out_1', toNodeId: 'ic_fa1', toPinId: 'in_2' },
        { id: 'iw7', fromNodeId: 'gnd_msb', fromPinId: 'out', toNodeId: 'sum_hex', toPinId: 'd3' },
        { id: 'iw8', fromNodeId: 'ic_fa1', fromPinId: 'out_1', toNodeId: 'sum_hex', toPinId: 'd2' },
        { id: 'iw9', fromNodeId: 'ic_fa1', fromPinId: 'out_0', toNodeId: 'sum_hex', toPinId: 'd1' },
        { id: 'iw10', fromNodeId: 'ic_fa0', fromPinId: 'out_0', toNodeId: 'sum_hex', toPinId: 'd0' },
      ],
    },
  },
  {
    id: 'preset_nor_latch',
    title: 'Асинхронный RS-триггер на ИЛИ-НЕ',
    subtitle: 'Обратная связь между двумя вентилями NOR: хранение бита памяти без тактирования',
    badge: 'Обратная связь',
    customICs: [HALF_ADDER_IC, FULL_ADDER_IC],
    graph: {
      nodes: [
        { id: 'r_btn', type: 'BUTTON', x: 120, y: 120, properties: { label: 'R (Сброс)' }, state: { value: false } },
        { id: 's_btn', type: 'BUTTON', x: 120, y: 280, properties: { label: 'S (Уст.)' }, state: { value: false } },
        { id: 'nor_top', type: 'NOR', x: 340, y: 120, properties: { inputCount: 2 } },
        { id: 'nor_bot', type: 'NOR', x: 340, y: 280, properties: { inputCount: 2 } },
        { id: 'q_led', type: 'LED', x: 560, y: 124, properties: { label: 'Q', ledColor: 'emerald' } },
        { id: 'nq_led', type: 'LED', x: 560, y: 284, properties: { label: 'Q̄', ledColor: 'rose' } },
      ],
      wires: [
        { id: 'nw1', fromNodeId: 'r_btn', fromPinId: 'out', toNodeId: 'nor_top', toPinId: 'in0' },
        { id: 'nw2', fromNodeId: 'nor_bot', fromPinId: 'out', toNodeId: 'nor_top', toPinId: 'in1' },
        { id: 'nw3', fromNodeId: 'nor_top', fromPinId: 'out', toNodeId: 'nor_bot', toPinId: 'in0' },
        { id: 'nw4', fromNodeId: 's_btn', fromPinId: 'out', toNodeId: 'nor_bot', toPinId: 'in1' },
        { id: 'nw5', fromNodeId: 'nor_top', fromPinId: 'out', toNodeId: 'q_led', toPinId: 'in' },
        { id: 'nw6', fromNodeId: 'nor_bot', fromPinId: 'out', toNodeId: 'nq_led', toPinId: 'in' },
      ],
    },
  },
];

export function createInitialWorkspace(): SavedProject {
  const preset = DEMO_PRESETS[0];
  return {
    id: 'active_workspace',
    name: preset.title,
    description: preset.subtitle,
    updatedAt: new Date().toISOString(),
    graph: JSON.parse(JSON.stringify(preset.graph)),
    customICs: JSON.parse(JSON.stringify(preset.customICs ?? [])),
  };
}

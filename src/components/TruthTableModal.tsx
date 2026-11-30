import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Play, Table2, X } from 'lucide-react';
import { analyzeCircuit, FormulaNotation } from '../engine/analyzer';
import { CircuitGraph, ICDefinition } from '../types/circuit';

export interface TruthTableModalProps {
  graph: CircuitGraph;
  icMap: Record<string, ICDefinition>;
  onClose: () => void;
  onApplyInputRow: (valuesByNodeId: Record<string, boolean>) => void;
}

export const TruthTableModal: React.FC<TruthTableModalProps> = ({
  graph,
  icMap,
  onClose,
  onApplyInputRow,
}) => {
  const [notation, setNotation] = useState<FormulaNotation>('math');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const analysis = useMemo(() => analyzeCircuit(graph, icMap), [graph, icMap]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const buildMarkdownExport = (): string => {
    if (!analysis.canBuildTable) return '';
    const headers = [
      ...analysis.inputs.map((i) => i.label),
      ...analysis.outputs.map((o) => o.label),
    ];
    const sep = headers.map(() => '---');
    const lines = [
      `### Логические функции выходов`,
      ...analysis.formulas.map(
        (f) =>
          `- **${f.outputLabel}** (минимизированная ДНФ): \`${f.minimizedDnf[notation]}\`\n  - По схеме: \`${f.structural[notation]}\`\n  - СДНФ: \`${f.sdnf[notation]}\``
      ),
      '',
      `### Таблица истинности`,
      `| ${headers.join(' | ')} |`,
      `| ${sep.join(' | ')} |`,
      ...analysis.rows.map((r) => {
        const vals = [...r.inputs, ...r.outputs].map((v) => (v ? '1' : '0'));
        return `| ${vals.join(' | ')} |`;
      }),
    ];
    return lines.join('\n');
  };

  const downloadCsv = () => {
    if (!analysis.canBuildTable) return;
    const headers = [
      ...analysis.inputs.map((i) => i.label),
      ...analysis.outputs.map((o) => o.label),
    ];
    const rows = analysis.rows.map((r) =>
      [...r.inputs, ...r.outputs].map((v) => (v ? '1' : '0')).join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'truth_table.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-window modal-xl modal-truth"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-row">
            <Table2 size={18} className="accent-icon" />
            <h2>Таблица истинности и синтез булевых выражений</h2>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {!analysis.canBuildTable ? (
          <div className="modal-body">
            <div className="empty-analysis-box">
              <p>{analysis.reason}</p>
            </div>
          </div>
        ) : (
          <div className="modal-body truth-modal-body">
            {analysis.hasSequentialElements && (
              <div className="info-callout">
                Внимание: на схеме присутствуют тактовые или триггерные элементы.
                Таблица истинности построена относительно начального сброшенного
                состояния памяти (`Q = 0`).
              </div>
            )}

            {/* Top Controls: Notation + Export */}
            <div className="truth-toolbar">
              <div className="notation-tabs">
                <button
                  type="button"
                  className={notation === 'math' ? 'active' : ''}
                  onClick={() => setNotation('math')}
                >
                  Математическая <span className="op-glyph">(¬ ∧ ∨ ⊕)</span>
                </button>
                <button
                  type="button"
                  className={notation === 'eng' ? 'active' : ''}
                  onClick={() => setNotation('eng')}
                >
                  Инженерная <span className="op-glyph">(! · + ⊕)</span>
                </button>
                <button
                  type="button"
                  className={notation === 'code' ? 'active' : ''}
                  onClick={() => setNotation('code')}
                >
                  Программная <span className="op-glyph">(! &amp; | ^)</span>
                </button>
              </div>

              <div className="truth-export-btns">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => copyText('md', buildMarkdownExport())}
                >
                  {copiedKey === 'md' ? <Check size={14} /> : <Copy size={14} />}
                  <span>
                    {copiedKey === 'md'
                      ? 'Markdown скопирован!'
                      : 'Копировать Markdown'}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={downloadCsv}
                >
                  <Download size={14} /> CSV
                </button>
              </div>
            </div>

            <div className="truth-split">
              <div className="truth-col truth-col-table">
            {/* Truth Table */}
            <div className="truth-table-wrapper">
              <table className="truth-table">
                <thead>
                  <tr className="group-row">
                    <th rowSpan={2} className="col-idx">#</th>
                    <th colSpan={analysis.inputs.length} className="grp grp-in">Входы</th>
                    <th colSpan={analysis.outputs.length} className="grp grp-out">Выходы</th>
                    <th rowSpan={2} className="col-action">На схему</th>
                  </tr>
                  <tr>
                    {analysis.inputs.map((inp) => (
                      <th key={inp.nodeId} className="col-in">
                        {inp.label}
                      </th>
                    ))}
                    {analysis.outputs.map((out, idx) => (
                      <th key={out.nodeId} className={`col-out ${idx === 0 ? 'group-start' : ''}`}>
                        {out.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {analysis.rows.map((row) => (
                    <tr key={row.index}>
                      <td className="col-idx">{row.index}</td>
                      {row.inputs.map((val, idx) => (
                        <td key={idx}>
                          <span className={`bit-chip ${val ? 'one' : 'zero'}`}>
                            {val ? '1' : '0'}
                          </span>
                        </td>
                      ))}
                      {row.outputs.map((val, idx) => (
                        <td key={idx} className={`out-cell ${idx === 0 ? 'group-start' : ''}`}>
                          <span className={`bit-chip ${val ? 'one-out' : 'zero'}`}>
                            {val ? '1' : '0'}
                          </span>
                        </td>
                      ))}
                      <td className="col-action">
                        <button
                          type="button"
                          className="apply-row-btn"
                          title="Подать эту комбинацию на переключатели схемы"
                          onClick={() => {
                            const map: Record<string, boolean> = {};
                            analysis.inputs.forEach((inp, idx) => {
                              map[inp.nodeId] = row.inputs[idx];
                            });
                            onApplyInputRow(map);
                            onClose();
                          }}
                        >
                          <Play size={12} /> Подать
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
              </div>
              <div className="truth-col truth-col-formulas">
            {/* Boolean Expressions per Output */}
            <div className="formulas-grid">
              {analysis.formulas.map((f) => (
                <div key={f.outputNodeId} className="formula-card">
                  <div className="formula-card-header">
                    <span className="out-var-badge">{f.outputLabel}</span>
                    <span className="formula-subtitle">Аналитические формы выхода</span>
                  </div>

                  <div className="formula-row highlight">
                    <div className="formula-lbl">
                      Минимизированная ДНФ (Квайн — Мак-Класки):
                    </div>
                    <div className="formula-code-wrap">
                      <code>
                        {f.outputLabel} = {f.minimizedDnf[notation]}
                      </code>
                      <button
                        type="button"
                        className="copy-inline-btn"
                        onClick={() =>
                          copyText(
                            `min_${f.outputNodeId}`,
                            `${f.outputLabel} = ${f.minimizedDnf[notation]}`
                          )
                        }
                        title="Скопировать формулу"
                      >
                        {copiedKey === `min_${f.outputNodeId}` ? (
                          <Check size={13} />
                        ) : (
                          <Copy size={13} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="formula-row">
                    <div className="formula-lbl">Структурная формула по вентилям:</div>
                    <div className="formula-code-wrap">
                      <code>
                        {f.outputLabel} = {f.structural[notation]}
                      </code>
                    </div>
                  </div>

                  <details className="canonical-details">
                    <summary>Показать канонические формы (СДНФ и СКНФ)</summary>
                    <div className="canonical-inner">
                      <div>
                        <strong>СДНФ:</strong>{' '}
                        <code>
                          {f.outputLabel} = {f.sdnf[notation]}
                        </code>
                      </div>
                      <div>
                        <strong>СКНФ:</strong>{' '}
                        <code>
                          {f.outputLabel} = {f.sknf[notation]}
                        </code>
                      </div>
                    </div>
                  </details>
                </div>
              ))}
            </div>

              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

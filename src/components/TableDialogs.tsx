/**
 * v0.1.9 表格进阶对话框（形态对照 Word 截图）：
 * - TablePropertiesDialog：表格 / 行 / 列 / 单元格 / 替代文字 五页签；
 *   「上一行/下一行」「前一列/后一列」为对话框内导航；确定才写模型，取消不写。
 * - SplitCellDialog：列数 / 行数 / 拆分前合并单元格。
 * - DeleteCellsDialog：右移 / 下移 / 删除整行 / 删除整列。
 * - InsertTableDialogEx：列数 / 行数 / 自动调整三选一 / 为新表格记忆此尺寸。
 * - InsertTableGrid：插入 → 表格下拉的网格选择器（行列悬停高亮）。
 * 边框和底纹 / 定位 / 选项(O) 子对话框按规格禁用 + tooltip「暂未实现」（留 W3-2）。
 */
import { useState } from 'react';

export interface TableWidthValue {
  value: number;
  unit: 'px' | 'pt' | '%';
}

export interface TablePropsDraft {
  // 表格页签
  tableWidthEnabled: boolean;
  tableWidth: TableWidthValue;
  align: 'left' | 'center' | 'right';
  indentLeftPt: number;
  textWrap: 'none' | 'wrap';
  // 行页签（按行索引编辑）
  rows: {
    heightEnabled: boolean;
    heightPt: number;
    heightRule: 'min' | 'fixed';
    allowBreak: boolean;
    headerRepeat: boolean;
  }[];
  // 列页签（按列索引编辑，px）
  colWidths: (number | null)[];
  // 单元格页签（按行列索引编辑）
  cells: {
    verticalAlign: 'top' | 'middle' | 'bottom' | null;
    textDirection: 'ltr' | 'ttb' | null;
  }[][];
  // 替代文字（表级，Word 实际挂在表上）
  altTitle: string;
  altDescription: string;
}

const modalStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.35)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
};

function FieldRow({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="w-field-row" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '6px 0' }}>
      <label style={{ minWidth: 92, fontSize: 12 }}>{label}</label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flex: 1 }}>
        {children}
        {hint && <span style={{ fontSize: 11, color: 'var(--text-muted, #888)' }}>{hint}</span>}
      </div>
    </div>
  );
}

/** 三宫格按钮组（对齐方式 / 垂直对齐共用）。 */
function TriGrid({
  options,
  value,
  onChange,
  ariaBase,
}: {
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
  ariaBase: string;
}) {
  return (
    <div role="radiogroup" style={{ display: 'flex', gap: 4 }}>
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          role="radio"
          aria-checked={value === o.key}
          aria-label={`${ariaBase}：${o.label}`}
          className={`w-tri-btn${value === o.key ? ' active' : ''}`}
          onClick={() => onChange(o.key)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const TAB_KEYS = ['表格', '行', '列', '单元格', '替代文字'] as const;

export function TablePropertiesDialog({
  initial,
  initialRow,
  initialCol,
  initialTab,
  onApply,
  onClose,
}: {
  initial: TablePropsDraft;
  initialRow: number;
  initialCol: number;
  initialTab?: (typeof TAB_KEYS)[number];
  onApply: (draft: TablePropsDraft, editedRows: Set<number>, editedCols: Set<number>, editedCells: Set<string>) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<(typeof TAB_KEYS)[number]>(initialTab ?? '表格');
  const [draft, setDraft] = useState<TablePropsDraft>(JSON.parse(JSON.stringify(initial)));
  const [rowIdx, setRowIdx] = useState(Math.max(0, Math.min(initialRow, initial.rows.length - 1)));
  const [colIdx, setColIdx] = useState(Math.max(0, Math.min(initialCol, initial.colWidths.length - 1)));
  const [editedRows] = useState<Set<number>>(new Set());
  const [editedCols] = useState<Set<number>>(new Set());
  const [editedCells] = useState<Set<string>>(new Set());

  const row = draft.rows[Math.min(rowIdx, draft.rows.length - 1)];
  const cellRow = draft.cells[Math.min(rowIdx, draft.cells.length - 1)];
  const cell = cellRow?.[Math.min(colIdx, cellRow.length - 1)];
  const colWidth = draft.colWidths[Math.min(colIdx, draft.colWidths.length - 1)];

  const patchRow = (patch: Partial<TablePropsDraft['rows'][number]>) => {
    setDraft((d) => {
      const rows = d.rows.map((r, i) => (i === rowIdx ? { ...r, ...patch } : r));
      return { ...d, rows };
    });
    editedRows.add(rowIdx);
  };
  const patchCol = (w: number | null) => {
    setDraft((d) => {
      const colWidths = d.colWidths.map((v, i) => (i === colIdx ? w : v));
      return { ...d, colWidths };
    });
    editedCols.add(colIdx);
  };
  const patchCell = (patch: Partial<TablePropsDraft['cells'][number][number]>) => {
    setDraft((d) => {
      const cells = d.cells.map((rowCells, r) =>
        r === rowIdx ? rowCells.map((c, i) => (i === colIdx ? { ...c, ...patch } : c)) : rowCells,
      );
      return { ...d, cells };
    });
    editedCells.add(`${rowIdx}:${colIdx}`);
  };

  return (
    <div style={modalStyle} role="dialog" aria-modal="true" aria-label="表格属性" onClick={onClose}>
      <div
        className="w-dialog-panel"
        style={{ background: 'var(--surface, #fff)', borderRadius: 6, minWidth: 420, maxWidth: 480, padding: 0, boxShadow: '0 8px 32px rgba(0,0,0,0.25)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-dialog-tabs" role="tablist" style={{ display: 'flex', borderBottom: '1px solid var(--border, #ccc)' }}>
          {TAB_KEYS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              style={{
                padding: '8px 14px',
                border: 'none',
                background: tab === t ? 'var(--surface-alt, #eef)' : 'transparent',
                borderBottom: tab === t ? '2px solid var(--accent, #2b579a)' : '2px solid transparent',
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              {t}
            </button>
          ))}
        </div>

        <div style={{ padding: '12px 16px', minHeight: 220 }}>
          {tab === '表格' && (
            <>
              <FieldRow label="指定宽度">
                <input
                  type="checkbox"
                  aria-label="指定宽度"
                  checked={draft.tableWidthEnabled}
                  onChange={(e) => setDraft((d) => ({ ...d, tableWidthEnabled: e.target.checked }))}
                />
                <input
                  type="number"
                  aria-label="表格宽度值"
                  style={{ width: 90 }}
                  disabled={!draft.tableWidthEnabled}
                  value={draft.tableWidth.value}
                  min={0}
                  onChange={(e) => setDraft((d) => ({ ...d, tableWidth: { ...d.tableWidth, value: Number(e.target.value) } }))}
                />
                <select
                  aria-label="表格宽度度量单位"
                  disabled={!draft.tableWidthEnabled}
                  value={draft.tableWidth.unit}
                  onChange={(e) => setDraft((d) => ({ ...d, tableWidth: { ...d.tableWidth, unit: e.target.value as TableWidthValue['unit'] } }))}
                >
                  <option value="px">像素</option>
                  <option value="pt">磅</option>
                  <option value="%">百分比</option>
                </select>
              </FieldRow>
              <FieldRow label="对齐方式">
                <TriGrid
                  ariaBase="表格对齐方式"
                  options={[
                    { key: 'left', label: '左对齐' },
                    { key: 'center', label: '居中' },
                    { key: 'right', label: '右对齐' },
                  ]}
                  value={draft.align}
                  onChange={(k) => setDraft((d) => ({ ...d, align: k as TablePropsDraft['align'] }))}
                />
              </FieldRow>
              <FieldRow label="左缩进">
                <input
                  type="number"
                  aria-label="左缩进（磅）"
                  style={{ width: 90 }}
                  disabled={draft.align !== 'left'}
                  value={draft.indentLeftPt}
                  min={0}
                  onChange={(e) => setDraft((d) => ({ ...d, indentLeftPt: Math.max(0, Number(e.target.value)) }))}
                />
                <span style={{ fontSize: 12 }}>磅</span>
              </FieldRow>
              <FieldRow label="文字环绕" hint="Typst 无原生对应项：仅随 .typz 保存">
                <TriGrid
                  ariaBase="文字环绕"
                  options={[
                    { key: 'none', label: '无' },
                    { key: 'wrap', label: '环绕' },
                  ]}
                  value={draft.textWrap}
                  onChange={(k) => setDraft((d) => ({ ...d, textWrap: k as TablePropsDraft['textWrap'] }))}
                />
              </FieldRow>
              <FieldRow label="">
                <button type="button" disabled title="暂未实现：边框和底纹（留 W3-2 表格样式波次）">
                  边框和底纹(B)…
                </button>
              </FieldRow>
            </>
          )}

          {tab === '行' && row && (
            <>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 12 }}>
                  第 {rowIdx + 1} 行 / 共 {draft.rows.length} 行
                </span>
                <button type="button" aria-label="上一行" disabled={rowIdx === 0} onClick={() => setRowIdx((i) => Math.max(0, i - 1))}>
                  上一行
                </button>
                <button type="button" aria-label="下一行" disabled={rowIdx >= draft.rows.length - 1} onClick={() => setRowIdx((i) => Math.min(draft.rows.length - 1, i + 1))}>
                  下一行
                </button>
              </div>
              <FieldRow label="指定高度">
                <input
                  type="checkbox"
                  aria-label="指定高度"
                  checked={row.heightEnabled}
                  onChange={(e) => patchRow({ heightEnabled: e.target.checked })}
                />
                <input
                  type="number"
                  aria-label="行高值"
                  style={{ width: 90 }}
                  disabled={!row.heightEnabled}
                  value={row.heightPt}
                  min={0}
                  onChange={(e) => patchRow({ heightPt: Math.max(0, Number(e.target.value)) })}
                />
                <span style={{ fontSize: 12 }}>磅</span>
                <select
                  aria-label="行高值是"
                  disabled={!row.heightEnabled}
                  value={row.heightRule}
                  onChange={(e) => patchRow({ heightRule: e.target.value as 'min' | 'fixed' })}
                >
                  <option value="min">最小值</option>
                  <option value="fixed">固定值</option>
                </select>
              </FieldRow>
              <FieldRow label="">
                <label style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    aria-label="允许跨页断行"
                    checked={row.allowBreak}
                    onChange={(e) => patchRow({ allowBreak: e.target.checked })}
                  />
                  允许跨页断行（Typst 无对应项，仅随 .typz 保存）
                </label>
              </FieldRow>
              <FieldRow label="">
                <label style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="checkbox"
                    aria-label="在各页顶端以标题行形式重复出现"
                    checked={row.headerRepeat}
                    onChange={(e) => patchRow({ headerRepeat: e.target.checked })}
                  />
                  在各页顶端以标题行形式重复出现（表头行）
                </label>
              </FieldRow>
            </>
          )}

          {tab === '列' && (
            <>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 12 }}>
                  第 {colIdx + 1} 列 / 共 {draft.colWidths.length} 列
                </span>
                <button type="button" aria-label="前一列" disabled={colIdx === 0} onClick={() => setColIdx((i) => Math.max(0, i - 1))}>
                  前一列
                </button>
                <button type="button" aria-label="后一列" disabled={colIdx >= draft.colWidths.length - 1} onClick={() => setColIdx((i) => Math.min(draft.colWidths.length - 1, i + 1))}>
                  后一列
                </button>
              </div>
              <FieldRow label="指定宽度">
                <input
                  type="checkbox"
                  aria-label="列指定宽度"
                  checked={colWidth != null}
                  onChange={(e) => patchCol(e.target.checked ? 96 : null)}
                />
                <input
                  type="number"
                  aria-label="列宽度值"
                  style={{ width: 90 }}
                  disabled={colWidth == null}
                  value={colWidth ?? 96}
                  min={8}
                  onChange={(e) => patchCol(Math.max(8, Number(e.target.value)))}
                />
                <span style={{ fontSize: 12 }}>像素</span>
              </FieldRow>
            </>
          )}

          {tab === '单元格' && cell && (
            <>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: 12 }}>
                  第 {rowIdx + 1} 行 · 第 {colIdx + 1} 列
                </span>
              </div>
              <FieldRow label="垂直对齐">
                <TriGrid
                  ariaBase="单元格垂直对齐"
                  options={[
                    { key: 'top', label: '顶端' },
                    { key: 'middle', label: '居中' },
                    { key: 'bottom', label: '底端' },
                  ]}
                  value={cell.verticalAlign ?? 'top'}
                  onChange={(k) => patchCell({ verticalAlign: k === 'top' ? null : (k as 'middle' | 'bottom') })}
                />
              </FieldRow>
              <FieldRow label="文字方向" hint="编辑态竖排显示；Typst 无对应项，仅随 .typz 保存">
                <TriGrid
                  ariaBase="单元格文字方向"
                  options={[
                    { key: 'ltr', label: '水平' },
                    { key: 'ttb', label: '垂直' },
                  ]}
                  value={cell.textDirection ?? 'ltr'}
                  onChange={(k) => patchCell({ textDirection: k === 'ltr' ? null : 'ttb' })}
                />
              </FieldRow>
              <FieldRow label="">
                <button type="button" disabled title="暂未实现：单元格选项（边距/间距，留 W3-2）">
                  选项(O)…
                </button>
              </FieldRow>
            </>
          )}

          {tab === '替代文字' && (
            <>
              <FieldRow label="标题">
                <input
                  type="text"
                  aria-label="替代文字标题"
                  style={{ flex: 1 }}
                  value={draft.altTitle}
                  onChange={(e) => setDraft((d) => ({ ...d, altTitle: e.target.value }))}
                />
              </FieldRow>
              <FieldRow label="说明">
                <textarea
                  aria-label="替代文字说明"
                  style={{ flex: 1, minHeight: 60 }}
                  value={draft.altDescription}
                  onChange={(e) => setDraft((d) => ({ ...d, altDescription: e.target.value }))}
                />
              </FieldRow>
              <p style={{ fontSize: 11, color: 'var(--text-muted, #888)' }}>
                替代文字（无障碍）仅随 .typz 的 state.json 保存；Typst 无原生对应项，导出 .typ 时不写入。
              </p>
            </>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '10px 16px', borderTop: '1px solid var(--border, #ccc)' }}>
          <button type="button" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="w-primary-btn"
            onClick={() => onApply(draft, editedRows, editedCols, editedCells)}
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
}

export function SplitCellDialog({
  onApply,
  onClose,
}: {
  onApply: (cols: number, rows: number, mergeFirst: boolean) => void;
  onClose: () => void;
}) {
  const [cols, setCols] = useState(2);
  const [rows, setRows] = useState(1);
  const [mergeFirst, setMergeFirst] = useState(false);
  return (
    <div style={modalStyle} role="dialog" aria-modal="true" aria-label="拆分单元格" onClick={onClose}>
      <div
        style={{ background: 'var(--surface, #fff)', borderRadius: 6, minWidth: 320, padding: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.25)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ margin: '0 0 12px', fontSize: 14 }}>拆分单元格</h3>
        <FieldRow label="列数">
          <input type="number" aria-label="拆分列数" style={{ width: 90 }} min={1} max={30} value={cols} onChange={(e) => setCols(Math.max(1, Math.min(30, Number(e.target.value))))} />
        </FieldRow>
        <FieldRow label="行数">
          <input type="number" aria-label="拆分行数" style={{ width: 90 }} min={1} max={30} value={rows} onChange={(e) => setRows(Math.max(1, Math.min(30, Number(e.target.value))))} />
        </FieldRow>
        <FieldRow label="">
          <label style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
            <input type="checkbox" aria-label="拆分前合并单元格" checked={mergeFirst} onChange={(e) => setMergeFirst(e.target.checked)} />
            拆分前合并单元格
          </label>
        </FieldRow>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
          <button type="button" onClick={onClose}>
            取消
          </button>
          <button type="button" className="w-primary-btn" onClick={() => onApply(cols, rows, mergeFirst)}>
            确定
          </button>
        </div>
      </div>
    </div>
  );
}

export function DeleteCellsDialog({
  onApply,
  onClose,
}: {
  onApply: (mode: 'left' | 'up' | 'row' | 'column') => void;
  onClose: () => void;
}) {
  return (
    <div style={modalStyle} role="dialog" aria-modal="true" aria-label="删除单元格" onClick={onClose}>
      <div
        style={{ background: 'var(--surface, #fff)', borderRadius: 6, minWidth: 320, padding: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.25)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ margin: '0 0 12px', fontSize: 14 }}>删除单元格</h3>
        {(
          [
            ['left', '右侧单元格左移'],
            ['up', '下方单元格上移'],
            ['row', '删除整行'],
            ['column', '删除整列'],
          ] as const
        ).map(([mode, label]) => (
          <label key={mode} style={{ display: 'flex', gap: 8, alignItems: 'center', margin: '6px 0', fontSize: 12 }}>
            <input type="radio" name="del-cells-mode" aria-label={label} defaultChecked={mode === 'left'} onChange={() => {}} />
            <button type="button" onClick={() => { onApply(mode); }}>
              {label}
            </button>
          </label>
        ))}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <button type="button" onClick={onClose}>
            取消
          </button>
        </div>
      </div>
    </div>
  );
}

export function InsertTableDialogEx({
  defaultCols,
  defaultRows,
  rememberDefault,
  onInsert,
  onClose,
}: {
  defaultCols: number;
  defaultRows: number;
  rememberDefault: boolean;
  onInsert: (cols: number, rows: number, autofit: 'fixed-auto' | 'fixed-value' | 'content' | 'window', fixedWidthPx: number | null, remember: boolean) => void;
  onClose: () => void;
}) {
  const [cols, setCols] = useState(Math.max(1, defaultCols));
  const [rows, setRows] = useState(Math.max(1, defaultRows));
  const [autofit, setAutofit] = useState<'fixed-auto' | 'fixed-value' | 'content' | 'window'>('fixed-auto');
  const [fixedWidth, setFixedWidth] = useState(96);
  const [remember, setRemember] = useState(rememberDefault);
  return (
    <div style={modalStyle} role="dialog" aria-modal="true" aria-label="插入表格" onClick={onClose}>
      <div
        style={{ background: 'var(--surface, #fff)', borderRadius: 6, minWidth: 360, padding: 16, boxShadow: '0 8px 32px rgba(0,0,0,0.25)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ margin: '0 0 12px', fontSize: 14 }}>插入表格</h3>
        <FieldRow label="表格尺寸">
          <span style={{ fontSize: 12 }}>列数</span>
          <input type="number" aria-label="列数" style={{ width: 70 }} min={1} max={30} value={cols} onChange={(e) => setCols(Math.max(1, Math.min(30, Number(e.target.value))))} />
          <span style={{ fontSize: 12 }}>行数</span>
          <input type="number" aria-label="行数" style={{ width: 70 }} min={1} max={50} value={rows} onChange={(e) => setRows(Math.max(1, Math.min(50, Number(e.target.value))))} />
        </FieldRow>
        <FieldRow label="自动调整操作">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="radio" name="insert-autofit" aria-label="固定列宽" checked={autofit === 'fixed-auto' || autofit === 'fixed-value'} onChange={() => setAutofit('fixed-auto')} />
              固定列宽：
              <select aria-label="固定列宽方式" value={autofit === 'fixed-value' ? 'value' : 'auto'} onChange={(e) => setAutofit(e.target.value === 'value' ? 'fixed-value' : 'fixed-auto')} disabled={autofit !== 'fixed-auto' && autofit !== 'fixed-value'}>
                <option value="auto">自动</option>
                <option value="value">固定列宽（像素）</option>
              </select>
              {autofit === 'fixed-value' && (
                <input type="number" aria-label="初始列宽像素" style={{ width: 80 }} min={24} value={fixedWidth} onChange={(e) => setFixedWidth(Math.max(24, Number(e.target.value)))} />
              )}
            </label>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="radio" name="insert-autofit" aria-label="根据内容调整表格" checked={autofit === 'content'} onChange={() => setAutofit('content')} />
              根据内容调整表格
            </label>
            <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="radio" name="insert-autofit" aria-label="根据窗口调整表格" checked={autofit === 'window'} onChange={() => setAutofit('window')} />
              根据窗口调整表格
            </label>
          </div>
        </FieldRow>
        <FieldRow label="">
          <label style={{ fontSize: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
            <input type="checkbox" aria-label="为新表格记忆此尺寸" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            为新表格记忆此尺寸
          </label>
        </FieldRow>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
          <button type="button" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="w-primary-btn"
            onClick={() =>
              onInsert(cols, rows, autofit, autofit === 'fixed-value' ? fixedWidth : null, remember)
            }
          >
            确定
          </button>
        </div>
      </div>
    </div>
  );
}

/** 插入 → 表格下拉的网格选择器（8 行 × 10 列，悬停高亮）。 */
export function InsertTableGrid({ onPick }: { onPick: (rows: number, cols: number) => void }) {
  const [hover, setHover] = useState<{ r: number; c: number } | null>(null);
  const maxR = 8;
  const maxC = 10;
  return (
    <div role="menu" aria-label="插入表格网格" style={{ padding: 8 }}>
      <div
        style={{ display: 'grid', gridTemplateColumns: `repeat(${maxC}, 18px)`, gap: 2 }}
        onMouseLeave={() => setHover(null)}
      >
        {Array.from({ length: maxR * maxC }, (_, i) => {
          const r = Math.floor(i / maxC);
          const c = i % maxC;
          const active = hover && r < hover.r && c < hover.c;
          return (
            <button
              key={i}
              type="button"
              role="menuitem"
              aria-label={`插入 ${r + 1} 行 × ${c + 1} 列表格`}
              onMouseEnter={() => setHover({ r: r + 1, c: c + 1 })}
              onClick={() => onPick(r + 1, c + 1)}
              style={{
                width: 18,
                height: 18,
                border: `1px solid ${active ? 'var(--accent, #2b579a)' : 'var(--border, #bbb)'}`,
                background: active ? 'var(--accent-soft, rgba(43,87,154,0.25))' : 'transparent',
                padding: 0,
                cursor: 'pointer',
              }}
            />
          );
        })}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted, #888)', marginTop: 6, textAlign: 'center' }}>
        {hover ? `${hover.c} 列 × ${hover.r} 行` : '拖动选择表格尺寸'}
      </div>
    </div>
  );
}

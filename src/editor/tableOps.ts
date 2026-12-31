/**
 * v0.1.9 表格进阶：编辑器命令层。
 * 把 tableModel.ts 的纯模型变换接到 TipTap/ProseMirror：
 * - 选区矩形（CellSelection / 光标）→ 模型区域坐标；
 * - 变换后的模型 JSON 经 schema.nodeFromJSON 写回（默认进入撤销栈）；
 * - 行属性 / 单元格属性 / 表格属性 / 列宽 / 选择 / 自动调整 / 拆分表格。
 */
import type { Editor } from '@tiptap/core';
import { CellSelection, TableMap, findTable, selectedRect, selectionCell, isInTable } from '@tiptap/pm/tables';
import type { Node as PMNode } from '@tiptap/pm/model';
import {
  mergeTableRegion,
  splitTableCell,
  deleteTableCells,
  distributeTableColumns,
  distributeTableRows,
  collectTableFields,
  cellSpan,
} from './tableModel';
import type { DocNodeLite } from './tableModel';

export interface TableRectInfo {
  table: PMNode;
  tablePos: number;
  rowStart: number;
  rowEnd: number;
  colStart: number;
  colEnd: number;
}

/** 当前选区对应的表格区域（CellSelection → 矩形；光标 → 所在格）。 */
export function getTableRect(editor: Editor | null): TableRectInfo | null {
  if (!editor) return null;
  const { state } = editor;
  if (!isInTable(state)) return null;
  const tableInfo = findTable(state.selection.$from);
  if (!tableInfo) return null;
  const table = tableInfo.node;
  const tablePos = tableInfo.pos;
  const map = TableMap.get(table);
  let rect;
  if (state.selection instanceof CellSelection) {
    rect = selectedRect(state);
  } else {
    try {
      const cell = selectionCell(state);
      rect = map.findCell(cell.pos - tablePos - 1);
    } catch {
      return null;
    }
  }

  return {
    table,
    tablePos,
    rowStart: rect.top,
    rowEnd: rect.bottom - 1,
    colStart: rect.left,
    colEnd: rect.right - 1,
  };
}

const toModelJSON = (node: PMNode): DocNodeLite => node.toJSON() as DocNodeLite;

/** 通用：模型变换 → 写回表格节点（进入撤销栈）。 */
function applyTransform(
  editor: Editor,
  info: TableRectInfo,
  transform: (table: DocNodeLite) => { node: DocNodeLite; ok: boolean } | null,
): boolean {
  const model = toModelJSON(info.table);
  const result = transform(model);
  if (!result || !result.ok) return false;
  const nextNode = editor.state.schema.nodeFromJSON(result.node);
  const tr = editor.state.tr.replaceWith(info.tablePos, info.tablePos + info.table.nodeSize, nextNode);
  editor.view.dispatch(tr);
  return true;
}

/** 合并选区相邻单元格（Word：直接合并，无对话框）。 */
export function opMergeCells(editor: Editor): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  return applyTransform(editor, info, (table) =>
    mergeTableRegion(table, info.rowStart, info.colStart, info.rowEnd, info.colEnd),
  );
}

/** 拆分单元格（Word：弹对话框确定列数/行数/拆分前合并）。 */
export function opSplitCells(editor: Editor, cols: number, rows: number, mergeFirst: boolean): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  return applyTransform(editor, info, (table) =>
    splitTableCell(table, info.rowStart, info.colStart, info.rowEnd, info.colEnd, cols, rows, mergeFirst),
  );
}

/** 删除单元格（Word 对话框四选一：左移/上移/整行/整列）。 */
export function opDeleteCells(editor: Editor, mode: 'left' | 'up' | 'row' | 'column'): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  if (mode === 'row') {
    return editor.chain().focus().deleteRow().run();
  }
  if (mode === 'column') {
    return editor.chain().focus().deleteColumn().run();
  }
  return applyTransform(editor, info, (table) =>
    deleteTableCells(table, info.rowStart, info.colStart, info.rowEnd, info.colEnd, mode),
  );
}

/** 分布行 / 分布列（已知总尺寸则按总尺寸均分，否则按现有显式值之和均分）。 */
export function opDistributeColumns(editor: Editor, totalPx: number | null): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  return applyTransform(editor, info, (table) => distributeTableColumns(table, totalPx));
}

export function opDistributeRows(editor: Editor, totalPt: number | null): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  return applyTransform(editor, info, (table) => distributeTableRows(table, totalPt));
}

/** 设置行属性（选区覆盖的行逐行 setNodeMarkup）。 */
export function opSetRowAttrs(editor: Editor, patch: Record<string, unknown>): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  const tr = editor.state.tr;
  let touched = 0;
  const map = TableMap.get(info.table);
  const seenRows = new Set<number>();
  for (let r = info.rowStart; r <= info.rowEnd; r += 1) {
    const cell = map.positionAt(r, info.colStart, info.table);
    const abs = info.tablePos + 1 + cell;
    const $pos = editor.state.doc.resolve(abs);
    for (let d = $pos.depth; d > 0; d -= 1) {
      if ($pos.node(d).type.name === 'tableRow') {
        const rowPos = $pos.before(d);
        if (seenRows.has(rowPos)) continue;
        seenRows.add(rowPos);
        const rowNode = editor.state.doc.nodeAt(rowPos);
        if (rowNode) {
          tr.setNodeMarkup(rowPos, undefined, { ...rowNode.attrs, ...patch });
          touched += 1;
        }
        break;
      }
    }
  }
  if (touched === 0) return false;
  editor.view.dispatch(tr);
  return true;
}

/** 读取选区覆盖行的当前属性（取第一行）。 */
export function getSelectedRowAttrs(editor: Editor): Record<string, unknown> | null {
  const info = getTableRect(editor);
  if (!info) return null;
  const map = TableMap.get(info.table);
  const cell = map.positionAt(info.rowStart, info.colStart, info.table);
  const abs = info.tablePos + 1 + cell;
  const $pos = editor.state.doc.resolve(abs);
  for (let d = $pos.depth; d > 0; d -= 1) {
    if ($pos.node(d).type.name === 'tableRow') return { ...$pos.node(d).attrs };
  }
  return null;
}

/** 设置表格属性（宽度/对齐/缩进/环绕）。 */
export function opSetTableAttrs(editor: Editor, patch: Record<string, unknown>): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  return editor.chain().focus().updateAttributes('table', patch).run();
}

/** 设置选区单元格属性（垂直对齐/替代文字/文字方向等）。 */
export function opSetCellAttrs(editor: Editor, patch: Record<string, unknown>): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  const tr = editor.state.tr;
  let touched = 0;
  const map = TableMap.get(info.table);
  const seen = new Set<PMNode>();
  for (let r = info.rowStart; r <= info.rowEnd; r += 1) {
    for (let c = info.colStart; c <= info.colEnd; c += 1) {
      const cell = map.positionAt(r, c, info.table);
      const abs = info.tablePos + 1 + cell;
      const $pos = editor.state.doc.resolve(abs);
      for (let d = $pos.depth; d > 0; d -= 1) {
        const n = $pos.node(d);
        if ((n.type.name === 'tableCell' || n.type.name === 'tableHeader') && !seen.has(n)) {
          seen.add(n);
          tr.setNodeMarkup($pos.before(d), undefined, { ...n.attrs, ...patch });
          touched += 1;
          break;
        }
      }
    }
  }
  if (touched === 0) return false;
  editor.view.dispatch(tr);
  return true;
}

/** 读取选区所在单元格属性。 */
export function getSelectedCellAttrs(editor: Editor): Record<string, unknown> | null {
  const info = getTableRect(editor);
  if (!info) return null;
  const map = TableMap.get(info.table);
  const cell = map.positionAt(info.rowStart, info.colStart, info.table);
  const abs = info.tablePos + 1 + cell;
  const $pos = editor.state.doc.resolve(abs);
  for (let d = $pos.depth; d > 0; d -= 1) {
    const n = $pos.node(d);
    if (n.type.name === 'tableCell' || n.type.name === 'tableHeader') return { ...n.attrs };
  }
  return null;
}

/** 按列设置列宽（对话框「列」页签 / 插入表格固定列宽）。 */
export function opSetColumnWidth(editor: Editor, colIndex: number, widthPx: number | null): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  const tr = editor.state.tr;
  let touched = 0;
  info.table.descendants((node, pos) => {
    if (node.type.name !== 'tableCell' && node.type.name !== 'tableHeader') return true;
    const map = TableMap.get(info.table);
    const rel = pos - info.tablePos - 1;
    let rect;
    try {
      rect = map.findCell(rel);
    } catch {
      return false;
    }
    if (rect.left <= colIndex && colIndex < rect.left + cellSpan(toModelJSON(node), 'colspan')) {
      const span = Math.max(1, Math.floor(Number(node.attrs.colspan ?? 1)) || 1);
      const old: (number | null)[] = Array.isArray(node.attrs.colwidth) ? node.attrs.colwidth : [];
      const idx = colIndex - rect.left;
      const next = Array.from({ length: span }, (_, i) =>
        i === idx ? widthPx : old[i] ?? null,
      );
      tr.setNodeMarkup(info.tablePos + 1 + pos, undefined, { ...node.attrs, colwidth: next });
      touched += 1;
    }
    return true;
  });
  if (touched === 0) return false;
  editor.view.dispatch(tr);
  return true;
}

/** 选择：单元格 / 行 / 列 / 表格（CellSelection）。 */
export function opSelect(editor: Editor, kind: 'cell' | 'row' | 'column' | 'table'): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  const { state } = editor;
  const map = TableMap.get(info.table);
  const anchor = state.selection instanceof CellSelection ? state.selection.$anchorCell : selectionCell(state);
  const anchorRel = anchor.pos - info.tablePos - 1;
  const anchorRect = map.findCell(anchorRel);
  let headRect = anchorRect;
  if (kind === 'row') {
    headRect = map.findCell(map.positionAt(anchorRect.top, info.colEnd, info.table));
  } else if (kind === 'column') {
    headRect = map.findCell(map.positionAt(info.rowEnd, anchorRect.left, info.table));
  } else if (kind === 'table') {
    headRect = map.findCell(map.positionAt(info.rowEnd, info.colEnd, info.table));
  }
  const headPos = info.tablePos + 1 + headRect.left + headRect.top * (map.width + 1);
  const anchorPos = info.tablePos + 1 + anchorRect.left + anchorRect.top * (map.width + 1);
  editor.view.dispatch(
    state.tr.setSelection(CellSelection.create(state.doc, anchorPos, kind === 'cell' ? headPos : headPos)),
  );
  return true;
}

/** 自动调整：根据内容（清除列宽）/ 根据窗口（均分可用宽度）/ 固定列宽（均分指定总宽）。 */
export function opAutoFit(editor: Editor, mode: 'content' | 'window' | 'fixed', totalPx?: number): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  if (mode === 'content') {
    return applyTransform(editor, info, (table) => {
      const rows = (table.content ?? []).map((row) => ({
        ...row,
        content: (row.content ?? []).map((cell) => ({ ...cell, attrs: { ...(cell.attrs ?? {}), colwidth: undefined } })),
      }));
      return { node: { ...table, content: rows }, ok: true };
    });
  }
  const map = TableMap.get(info.table);
  const total = totalPx ?? 600;
  const each = Math.floor(total / map.width);
  return applyTransform(editor, info, (table) => ({
    node: {
      ...table,
      content: (table.content ?? []).map((row) => ({
        ...row,
        content: (row.content ?? []).map((cell) => {
          const span = cellSpan(cell, 'colspan');
          return { ...cell, attrs: { ...(cell.attrs ?? {}), colwidth: Array.from({ length: span }, () => each) } };
        }),
      })),
    },
    ok: true,
  }));
}

/** 拆分表格：光标所在行起拆成两张表。 */
export function opSplitTable(editor: Editor): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  const { state } = editor;
  const map = TableMap.get(info.table);
  const cursorRect =
    state.selection instanceof CellSelection ? selectedRect(state) : map.findCell(selectionCell(state).pos - info.tablePos - 1);
  const splitRowIndex = Math.max(1, Math.min(cursorRect.top, map.height - 1));
  if (splitRowIndex <= 0) return false;
  const model = toModelJSON(info.table);
  const rows = model.content ?? [];
  if (splitRowIndex >= rows.length) return false;
  const attrs = { ...(model.attrs ?? {}) };
  const first = editor.state.schema.nodeFromJSON({ ...model, content: rows.slice(0, splitRowIndex) });
  const second = editor.state.schema.nodeFromJSON({ type: 'table', attrs, content: rows.slice(splitRowIndex) });
  const tr = state.tr.replaceWith(
    info.tablePos,
    info.tablePos + info.table.nodeSize,
    [first, second] as unknown as PMNode,
  );
  editor.view.dispatch(tr);
  return true;
}

/** 表布局对话框快照：表格/行/列/单元格字段。 */
export function collectTablePropsSnapshot(editor: Editor): {
  table: Record<string, unknown>;
  fields: ReturnType<typeof collectTableFields>;
  rowIndex: number;
  colIndex: number;
} | null {
  const info = getTableRect(editor);
  if (!info) return null;
  return {
    table: { ...info.table.attrs },
    fields: collectTableFields(toModelJSON(info.table)),
    rowIndex: info.rowStart,
    colIndex: info.colStart,
  };
}

/** 应用表格属性对话框结果：表格属性 + 行/列/单元格逐项写回。 */
export function applyTableProps(
  editor: Editor,
  result: {
    table: Record<string, unknown>;
    rows: { index: number; patch: Record<string, unknown> }[];
    cols: { index: number; widthPx: number | null }[];
    cells: { row: number; col: number; patch: Record<string, unknown> }[];
  },
): boolean {
  const info = getTableRect(editor);
  if (!info) return false;
  const tr = editor.state.tr;
  const map = TableMap.get(info.table);
  // 表格属性
  tr.setNodeMarkup(info.tablePos, undefined, { ...info.table.attrs, ...result.table });
  // 行属性
  for (const { index, patch } of result.rows) {
    const cell = map.positionAt(Math.min(index, map.height - 1), 0, info.table);
    const abs = info.tablePos + 1 + cell;
    const $pos = editor.state.doc.resolve(abs);
    for (let d = $pos.depth; d > 0; d -= 1) {
      if ($pos.node(d).type.name === 'tableRow') {
        tr.setNodeMarkup($pos.before(d), undefined, { ...$pos.node(d).attrs, ...patch });
        break;
      }
    }
  }
  // 列宽
  for (const { index, widthPx } of result.cols) {
    info.table.descendants((node, pos) => {
      if (node.type.name !== 'tableCell' && node.type.name !== 'tableHeader') return true;
      let rect;
      try {
        rect = map.findCell(pos - info.tablePos - 1);
      } catch {
        return false;
      }
      if (rect.left <= index && index < rect.left + cellSpan(toModelJSON(node), 'colspan')) {
        const span = Math.max(1, Math.floor(Number(node.attrs.colspan ?? 1)) || 1);
        const old: (number | null)[] = Array.isArray(node.attrs.colwidth) ? node.attrs.colwidth : [];
        const idx = index - rect.left;
        const next = Array.from({ length: span }, (_, i) => (i === idx ? widthPx : old[i] ?? null));
        tr.setNodeMarkup(info.tablePos + 1 + pos, undefined, { ...node.attrs, colwidth: next });
      }
      return true;
    });
  }
  // 单元格属性
  const seen = new Set<PMNode>();
  for (const { row, col, patch } of result.cells) {
    if (row > map.height - 1 || col > map.width - 1) continue;
    const cell = map.positionAt(row, col, info.table);
    const abs = info.tablePos + 1 + cell;
    const $pos = editor.state.doc.resolve(abs);
    for (let d = $pos.depth; d > 0; d -= 1) {
      const n = $pos.node(d);
      if ((n.type.name === 'tableCell' || n.type.name === 'tableHeader') && !seen.has(n)) {
        seen.add(n);
        tr.setNodeMarkup($pos.before(d), undefined, { ...n.attrs, ...patch });
        break;
      }
    }
  }
  editor.view.dispatch(tr);
  return true;
}

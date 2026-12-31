/**
 * v0.1.9 表格进阶：纯模型变换层（字段真源的编辑语义）。
 *
 * 与 typstModel.ts 的序列化/反解析共用同一套 attrs 约定：
 * - 表格：tableWidth {value, unit} / tableAlign / indentLeftPt / textWrap（环绕，仅 sidecar）
 * - 行：rowHeightPt / rowHeightRule ('min'|'fixed') / allowBreakAcrossPages（仅 sidecar）/ headerRepeat
 * - 单元格：colwidth (px 数组，跨列时逐列) / verticalAlign / altTitle / altDescription / textDirection
 * - 结构：colspan / rowspan（TipTap table 原生 attrs，缺省 1）
 *
 * 所有函数均为纯函数（输入 DocNode，输出新 DocNode），verify-core 可在 Node 中直接断言；
 * 编辑器命令（EditorPage / 右键菜单 / 表布局选项卡）调用后再写回 TipTap。
 * 任何畸形输入不抛错：无法收敛时原样返回并标记 ok=false。
 */

export interface TableWidth {
  value: number;
  unit: 'px' | 'pt' | '%';
}

export interface DocNodeLite {
  type: string;
  attrs?: Record<string, unknown>;
  content?: DocNodeLite[];
  text?: string;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
}

const num = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) ? v : null;

/** 单元格的 colspan/rowspan（缺省 1；畸形值夹回 >=1）。 */
export function cellSpan(cell: DocNodeLite, kind: 'colspan' | 'rowspan'): number {
  const v = num(cell.attrs?.[kind]);
  return v && v >= 1 ? Math.floor(v) : 1;
}

/** 单元格跨列宽度数组（px，逐列）；无显式宽度返回 null（auto）。 */
export function cellColwidth(cell: DocNodeLite): number[] | null {
  const raw = cell.attrs?.colwidth;
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const out = raw.map((v) => num(v)).filter((v): v is number => v != null && v > 0);
  return out.length === raw.length ? out : null;
}

export interface GridCell {
  cell: DocNodeLite;
  row: number;
  col: number;
  rowSpan: number;
  colSpan: number;
}

export interface TableGrid {
  rows: DocNodeLite[];
  /** grid[r][c] = 占据该格的单元格（被跨行/跨列覆盖的格与 origin 相同引用）。 */
  grid: (GridCell | null)[][];
  colCount: number;
}

/** 把模型表格展开成虚拟网格（与 prosemirror-tables 的 TableMap 同构，纯模型实现）。 */
export function tableGrid(table: DocNodeLite): TableGrid {
  const rows = table.content ?? [];
  const placed: (GridCell | null)[][] = [];
  const origins: GridCell[] = [];
  rows.forEach((row, r) => {
    if (!Array.isArray(row.content)) return;
    let c = 0;
    for (const cell of row.content) {
      if (!cell || typeof cell !== 'object') continue;
      while (placed[r] && placed[r][c]) c += 1;
      const colSpan = cellSpan(cell, 'colspan');
      const rowSpan = cellSpan(cell, 'rowspan');
      const ref: GridCell = { cell, row: r, col: c, rowSpan, colSpan };
      for (let dr = 0; dr < rowSpan; dr += 1) {
        for (let dc = 0; dc < colSpan; dc += 1) {
          const rr = r + dr;
          const cc = c + dc;
          while (placed.length <= rr) placed.push([]);
          placed[rr][cc] = ref;
        }
      }
      origins.push(ref);
      c += colSpan;
    }
  });
  const colCount = placed.reduce((m, row) => Math.max(m, row.length), 0);
  for (const row of placed) {
    while (row.length < colCount) row.push(null);
  }
  return { rows, grid: placed, colCount };
}

/** 该格是否被跨行覆盖（r > origin.row）。 */
function isRowContinuation(g: TableGrid, r: number, c: number): boolean {
  const ref = g.grid[r]?.[c];
  return Boolean(ref && ref.row < r);
}

const cloneCell = (cell: DocNodeLite, patch?: Record<string, unknown>): DocNodeLite => ({
  ...cell,
  attrs: { ...(cell.attrs ?? {}), ...(patch ?? {}) },
});

const emptyParagraph = (): DocNodeLite => ({ type: 'paragraph', content: [] });

const makeCell = (
  kind: string,
  content: DocNodeLite[],
  patch?: Record<string, unknown>,
): DocNodeLite => ({ type: kind, attrs: { ...(patch ?? {}) }, content });

const rowKind = (row: DocNodeLite): string => row.type ?? 'tableRow';

/** 判断该行是否为表头行（含 tableHeader 单元格）。 */
export function isHeaderRow(row: DocNodeLite): boolean {
  return (row.content ?? []).some((c) => c?.type === 'tableHeader');
}

/**
 * 合并选中区域（Word 语义：相邻单元格直接合并、不弹对话框）。
 * 区域 [rowStart..rowEnd] × [colStart..colEnd] 内所有单元格合成一个：
 * - 单行 → colspan；单列跨行 → rowspan；多行多列 → colspan+rowspan；
 * - 各原单元格文字按 Word 语义拼成多段（逐格段落依次拼接，跳过重复空段）；
 * - 其余格移除，网格缺口由 colspan/rowspan 覆盖。
 */
export function mergeTableRegion(
  table: DocNodeLite,
  rowStart: number,
  colStart: number,
  rowEnd: number,
  colEnd: number,
): { node: DocNodeLite; ok: boolean; mergedText: string } {
  const g = tableGrid(table);
  const rs = Math.max(0, Math.min(rowStart, rowEnd));
  const re = Math.min(g.rows.length - 1, Math.max(rowStart, rowEnd));
  const cs = Math.max(0, Math.min(colStart, colEnd));
  const ce = Math.min(g.colCount - 1, Math.max(colStart, colEnd));
  if (rs > re || cs > ce) return { node: table, ok: false, mergedText: '' };

  // 收集区域内的 origin 单元格（去重：跨格引用同一 origin）
  const seen = new Set<GridCell>();
  const region: GridCell[] = [];
  for (let r = rs; r <= re; r += 1) {
    for (let c = cs; c <= ce; c += 1) {
      const ref = g.grid[r]?.[c];
      if (ref && !seen.has(ref)) {
        seen.add(ref);
        region.push(ref);
      }
    }
  }
  if (region.length <= 1) {
    // 单格（或空格）：把该格扩展为覆盖整个区域的 colspan/rowspan
    const target = region[0];
    if (!target) return { node: table, ok: false, mergedText: '' };
    const rows = g.rows.map((row) => {
      const cells = (row.content ?? []).map((cell) =>
        cell === target.cell
          ? cloneCell(cell, { colspan: ce - cs + 1, rowspan: re - rs + 1 })
          : cell,
      );
      return { ...row, content: cells };
    });
    return { node: { ...table, content: rows }, ok: true, mergedText: cellText(target.cell) };
  }

  // 区域必须完整对齐（不能只选中某合并格的一半），否则拒绝合并
  const colSpan = ce - cs + 1;
  const rowSpan = re - rs + 1;
  const covered = new Set<string>();
  for (const ref of region) {
    for (let dr = 0; dr < ref.rowSpan; dr += 1) {
      for (let dc = 0; dc < ref.colSpan; dc += 1) {
        covered.add(`${ref.row + dr}:${ref.col + dc}`);
      }
    }
  }
  for (let r = rs; r <= re; r += 1) {
    for (let c = cs; c <= ce; c += 1) {
      if (!covered.has(`${r}:${c}`) && !isRowContinuation(g, r, c)) {
        return { node: table, ok: false, mergedText: '' };
      }
    }
  }

  // Word 语义拼段：逐格段落依次拼接，相邻重复空段去重
  const paragraphs: DocNodeLite[] = [];
  const mergedTextParts: string[] = [];
  for (const ref of region) {
    const blocks = (ref.cell.content ?? []).filter((b) => b && typeof b === 'object');
    const text = cellText(ref.cell);
    if (text.trim()) {
      mergedTextParts.push(text);
      for (const b of blocks) paragraphs.push(cloneCell(b));
    } else if (paragraphs.length === 0) {
      paragraphs.push(emptyParagraph());
    }
  }
  if (paragraphs.length === 0) paragraphs.push(emptyParagraph());

  const anchor = region[0];
  const kind = anchor.cell.type === 'tableHeader' ? 'tableHeader' : 'tableCell';
  const mergedCell = makeCell(kind, paragraphs, {
    colspan: colSpan,
    rowspan: rowSpan,
    colwidth: undefined,
  });
  const byRow = new Map<number, DocNodeLite[]>();
  for (const row of g.rows) byRow.set(g.rows.indexOf(row), []);
  g.rows.forEach((row, r) => {
    const cells: DocNodeLite[] = [];
    for (const cell of row.content ?? []) {
      const ref = region.find((x) => x.cell === cell);
      if (ref) continue; // 区域内的原格全部移除
      cells.push(cell);
    }
    byRow.set(r, cells);
  });
  // 合并格插回锚点行锚点列位置（按列序插入）
  const anchorCells = byRow.get(anchor.row) ?? [];
  let insertAt = 0;
  let cc = 0;
  for (let i = 0; i < anchorCells.length; i += 1) {
    const span = cellSpan(anchorCells[i], 'colspan');
    if (cc >= cs) {
      insertAt = i;
      break;
    }
    cc += span;
    insertAt = i + 1;
  }
  anchorCells.splice(insertAt, 0, mergedCell);
  const rows = g.rows.map((row, r) => ({ ...row, content: byRow.get(r) ?? [] }));
  return { node: { ...table, content: rows }, ok: true, mergedText: mergedTextParts.join('\n') };
}

function cellText(cell: DocNodeLite): string {
  const out: string[] = [];
  const walk = (n: DocNodeLite) => {
    if (n.text) out.push(n.text);
    for (const c of n.content ?? []) walk(c);
  };
  for (const b of cell.content ?? []) walk(b);
  return out.join('');
}

/**
 * 拆分单元格（Word 语义：必须弹对话框确定列数/行数，可先合并再拆）。
 * - 目标格占据 w×h 网格面积；拆分为 cols×rows：
 *   - cols ≤ w 且 rows ≤ h：在原面积内重 partition（各新格 span 按面积均分）；
 *   - cols > w 或 rows > h：扩展网格（锚点右侧列/下方行平移，被跨越的
 *     跨行/跨列格延伸 span），空洞补空单元格保持矩形网格。
 * - mergeFirst=true：先把选中区域合并成单格再拆（对话框「拆分前合并单元格」）。
 * - 未勾选时对区域内每个 origin 单元格分别拆。
 *
 * 实现：虚拟网格重建 —— 先在扩展后的网格上重放旧 origin（覆盖区打标），
 * 再放置新格，最后逐行收集 origin 序列还原为 tableRow 列表。
 */
export function splitTableCell(
  table: DocNodeLite,
  rowStart: number,
  colStart: number,
  rowEnd: number,
  colEnd: number,
  cols: number,
  rows: number,
  mergeFirst: boolean,
): { node: DocNodeLite; ok: boolean } {
  const cCount = Math.max(1, Math.floor(cols));
  const rCount = Math.max(1, Math.floor(rows));
  if (cCount > 30 || rCount > 30) return { node: table, ok: false };
  let working = table;
  if (mergeFirst && (rowStart !== rowEnd || colStart !== colEnd)) {
    const merged = mergeTableRegion(working, rowStart, colStart, rowEnd, colEnd);
    if (!merged.ok) return { node: working, ok: false };
    working = merged.node;
  }
  const g = tableGrid(working);
  const rs = Math.max(0, Math.min(rowStart, rowEnd));
  const re = Math.min(g.grid.length - 1, Math.max(rowStart, rowEnd));
  const cs = Math.max(0, Math.min(colStart, colEnd));
  const ce = Math.min(g.colCount - 1, Math.max(colStart, colEnd));
  if (rs > re || cs > ce || !g.grid[rs]) return { node: working, ok: false };

  if (!mergeFirst && (rs !== re || cs !== ce)) {
    // 未勾选合并：对区域内每个 origin 单元格分别拆分（按对象引用快照，拆分后按引用重定位）
    const targets: DocNodeLite[] = [];
    const seenOrigins = new Set<DocNodeLite>();
    const gOrig = tableGrid(working);
    for (let r = rs; r <= re; r += 1) {
      for (let c = cs; c <= ce; c += 1) {
        const ref = gOrig.grid[r]?.[c];
        if (!ref || seenOrigins.has(ref.cell)) continue;
        seenOrigins.add(ref.cell);
        targets.push(ref.cell);
      }
    }
    let current = working;
    for (const target of targets) {
      const gCur = tableGrid(current);
      let found: { row: number; col: number } | null = null;
      for (let r = 0; r < gCur.grid.length && !found; r += 1) {
        for (let c = 0; c < gCur.colCount; c += 1) {
          const ref = gCur.grid[r][c];
          if (ref && ref.cell === target) {
            found = { row: r, col: c };
            break;
          }
        }
      }
      if (!found) continue;
      const single = splitTableCell(current, found.row, found.col, found.row, found.col, cCount, rCount, false);
      if (!single.ok) return { node: working, ok: false };
      current = single.node;
    }
    return { node: current, ok: true };
  }

  const anchor = g.grid[rs]?.[cs];
  if (!anchor) return { node: working, ok: false };
  const w = anchor.colSpan;
  const h = anchor.rowSpan;
  const expandCols = cCount > w;
  const expandRows = rCount > h;
  const colDelta = expandCols ? cCount - w : 0;
  const rowDelta = expandRows ? rCount - h : 0;
  const newColCount = g.colCount + colDelta;
  const newRowCount = g.grid.length + rowDelta;

  // 新网格矩阵 + 覆盖标（被 rowspan/colspan 延续覆盖的格不得再补空格）
  const matrix: (DocNodeLite | null)[][] = Array.from({ length: newRowCount }, () =>
    Array.from({ length: newColCount }, () => null),
  );
  const covered = new Set<string>();

  const placeOrigin = (r: number, c: number, cell: DocNodeLite, colSpan: number, rowSpan: number): boolean => {
    if (r < 0 || c < 0 || r + rowSpan > newRowCount || c + colSpan > newColCount) return false;
    if (matrix[r][c] != null) return false;
    matrix[r][c] = cell;
    for (let dr = 0; dr < rowSpan; dr += 1) {
      for (let dc = 0; dc < colSpan; dc += 1) {
        covered.add(`${r + dr}:${c + dc}`);
      }
    }
    return true;
  };

  // 旧 origin 重放：锚点覆盖区跳过（由新格接管）；
  // 锚点列右侧的 origin 右移 colDelta、锚点行下方的 origin 下移 rowDelta（新列/新行插在锚点区域之后）；
  // 跨越锚点行且与锚点列范围重叠的上方格会与拆分格冲突 → 拒绝拆分（ok=false，如实不收敛）。
  const origins = new Set(g.grid.flat().filter((x): x is NonNullable<typeof x> => Boolean(x)));
  for (const ref of origins) {
    const inAnchorArea =
      ref.col >= anchor.col &&
      ref.col < anchor.col + w &&
      ref.row >= anchor.row &&
      ref.row < anchor.row + h;
    if (inAnchorArea) continue;
    if (
      ref.row < anchor.row &&
      ref.row + ref.rowSpan > anchor.row &&
      ref.col < anchor.col + w &&
      ref.col + ref.colSpan > anchor.col
    ) {
      return { node: working, ok: false };
    }
    const newRow = ref.row > anchor.row ? ref.row + rowDelta : ref.row;
    const newCol = ref.col > anchor.col ? ref.col + colDelta : ref.col;
    const patched = cloneCell(ref.cell);
    if (!placeOrigin(newRow, newCol, patched, ref.colSpan, ref.rowSpan)) return { node: working, ok: false };
  }

  // 新格分布：面积 areaW×areaH 重 partition 成 cols×rows
  const spanDist = (total: number, parts: number): number[] => {
    const base = Math.floor(total / parts);
    const rem = total - base * parts;
    return Array.from({ length: parts }, (_, i) => base + (i < rem ? 1 : 0));
  };
  const areaW = expandCols ? cCount : w;
  const areaH = expandRows ? rCount : h;
  const colSpans = spanDist(areaW, cCount);
  const rowSpans = spanDist(areaH, rCount);
  const kind = anchor.cell.type === 'tableHeader' ? 'tableHeader' : 'tableCell';
  const srcContent = (anchor.cell.content ?? []).filter((b) => b && typeof b === 'object');
  const baseColwidth = cellColwidth(anchor.cell);
  const unitWidth =
    baseColwidth && baseColwidth.length > 0
      ? Math.round(baseColwidth.reduce((s, v) => s + v, 0) / Math.max(1, baseColwidth.length))
      : null;
  let contentIdx = 0;
  for (let r = 0; r < rCount; r += 1) {
    for (let c = 0; c < cCount; c += 1) {
      // Word 语义：原格内容按阅读顺序逐段分散到新格（拆分合并格可还原出原单元格内容）
      const content = contentIdx < srcContent.length ? [srcContent[contentIdx]] : [emptyParagraph()];
      contentIdx += 1;
      const colSpan = colSpans[c];
      const rowSpan = rowSpans[r];
      const widthPx = unitWidth != null ? unitWidth * colSpan : null;
      if (
        !placeOrigin(
          anchor.row + r,
          anchor.col + c,
          makeCell(kind, content, {
            ...(colSpan > 1 ? { colspan: colSpan } : {}),
            ...(rowSpan > 1 ? { rowspan: rowSpan } : {}),
            ...(widthPx != null ? { colwidth: [widthPx] } : {}),
          }),
          colSpan,
          rowSpan,
        )
      ) {
        return { node: working, ok: false };
      }
    }
  }

  // 空洞补空格；逐行收集 origin 还原行（被上方/左方 span 覆盖的格不重复出现）
  const padKind = isHeaderRow(g.rows[anchor.row] ?? { type: 'tableRow' }) ? 'tableHeader' : 'tableCell';
  const finalRows: DocNodeLite[] = [];
  const emitted = new Set<DocNodeLite>();
  for (let r = 0; r < newRowCount; r += 1) {
    const line: DocNodeLite[] = [];
    for (let c = 0; c < newColCount; c += 1) {
      const cell = matrix[r][c];
      if (cell) {
        if (!emitted.has(cell)) {
          emitted.add(cell);
          line.push(cell);
        }
      } else if (!covered.has(`${r}:${c}`)) {
        const pad = makeCell(padKind, [emptyParagraph()]);
        matrix[r][c] = pad;
        covered.add(`${r}:${c}`);
        emitted.add(pad);
        line.push(pad);
      }
    }
    if (line.length > 0) {
      finalRows.push({
        type: rowKind(g.rows[Math.min(r, g.rows.length - 1)] ?? { type: 'tableRow' }),
        content: line,
      });
    }
  }
  if (finalRows.length === 0) return { node: working, ok: false };
  return { node: { ...working, content: finalRows }, ok: true };
}

/**
 * 删除单元格（Word「删除单元格」对话框四选一）：
 * - 'row' / 'column'：删除整行 / 整列；
 * - 'left'：右侧单元格左移（删格后行尾补空格）；
 * - 'up'：下方单元格上移（删格后列尾补空格）。
 */
export function deleteTableCells(
  table: DocNodeLite,
  rowStart: number,
  colStart: number,
  rowEnd: number,
  colEnd: number,
  mode: 'left' | 'up' | 'row' | 'column',
): { node: DocNodeLite; ok: boolean } {
  const g = tableGrid(table);
  const rs = Math.max(0, Math.min(rowStart, rowEnd));
  const re = Math.min(g.rows.length - 1, Math.max(rowStart, rowEnd));
  const cs = Math.max(0, Math.min(colStart, colEnd));
  const ce = Math.min(g.colCount - 1, Math.max(colStart, colEnd));
  if (rs > re || cs > ce) return { node: table, ok: false };
  const emptyCell = (): DocNodeLite => makeCell('tableCell', [emptyParagraph()]);

  if (mode === 'row') {
    const rows = g.rows.filter((_, r) => r < rs || r > re);
    return { node: { ...table, content: rows }, ok: true };
  }
  if (mode === 'column') {
    // 按列删除：每个 origin 若其覆盖列全部落在删除区间则移除；部分重叠则缩 colspan
    const rows = g.rows.map((row) => {
      const cells: DocNodeLite[] = [];
      for (const cell of row.content ?? []) {
        const ref = g.grid
          .flat()
          .find((x) => x?.cell === cell);
        const c0 = ref?.col ?? 0;
        const c1 = c0 + cellSpan(cell, 'colspan') - 1;
        if (c0 >= cs && c1 <= ce) continue; // 完全在区间内 → 删除
        if (c1 < cs || c0 > ce) {
          cells.push(cell); // 不相交 → 保留
          continue;
        }
        // 部分重叠 → 缩窄
        const keepLeft = Math.max(0, cs - c0);
        const keepRight = Math.max(0, c1 - ce);
        const span = keepLeft + keepRight;
        const width = cellColwidth(cell);
        cells.push(
          cloneCell(cell, {
            ...(span > 1 ? { colspan: span } : { colspan: 1 }),
            ...(width ? { colwidth: width.slice(keepLeft, keepLeft + span) } : {}),
          }),
        );
      }
      return { ...row, content: cells };
    });
    return { node: { ...table, content: rows }, ok: true };
  }
  if (mode === 'left') {
    const rows = g.rows.map((row, r) => {
      if (r < rs || r > re) return row;
      const cells: DocNodeLite[] = [];
      for (const cell of row.content ?? []) {
        const ref = findOrigin(g, cell);
        const c0 = ref?.col ?? 0;
        const c1 = c0 + cellSpan(cell, 'colspan') - 1;
        if (c0 >= cs && c1 <= ce) continue; // 选中格删除
        if (c1 < cs || c0 > ce) {
          cells.push(cell);
          continue;
        }
        const keepLeft = Math.max(0, cs - c0);
        const keepRight = Math.max(0, c1 - ce);
        const span = keepLeft + keepRight;
        const width = cellColwidth(cell);
        cells.push(
          cloneCell(cell, {
            ...(span > 1 ? { colspan: span } : { colspan: 1 }),
            ...(width ? { colwidth: width.slice(keepLeft, keepLeft + span) } : {}),
          }),
        );
      }
      // 行尾补空格保持列数
      const removed = ce - cs + 1;
      for (let i = 0; i < removed; i += 1) cells.push(emptyCell());
      return { ...row, content: cells };
    });
    return { node: { ...table, content: rows }, ok: true };
  }
  // mode === 'up'：删格后同列下方补空格（逐行删除选中格，最后补行）
  const rows: DocNodeLite[] = [];
  g.rows.forEach((row, r) => {
    const cells: DocNodeLite[] = [];
    for (const cell of row.content ?? []) {
      const ref = findOrigin(g, cell);
      const c0 = ref?.col ?? 0;
      const c1 = c0 + cellSpan(cell, 'colspan') - 1;
      const inRowBand = ref ? ref.row >= rs && ref.row <= re : r >= rs && r <= re;
      if (inRowBand && c0 >= cs && c1 <= ce) continue;
      if (c1 < cs || c0 > ce || !inRowBand) {
        cells.push(cell);
        continue;
      }
      const keepLeft = Math.max(0, cs - c0);
      const keepRight = Math.max(0, c1 - ce);
      const span = keepLeft + keepRight;
      const width = cellColwidth(cell);
      cells.push(
        cloneCell(cell, {
          ...(span > 1 ? { colspan: span } : { colspan: 1 }),
          ...(width ? { colwidth: width.slice(keepLeft, keepLeft + span) } : {}),
        }),
      );
    }
    rows.push({ ...row, content: cells });
  });
  // 底部补一行空格，保持网格行数
  const padRow: DocNodeLite[] = [];
  for (let c = 0; c < g.colCount; c += 1) padRow.push(emptyCell());
  rows.push({ type: 'tableRow', content: padRow });
  return { node: { ...table, content: rows }, ok: true };
}

function findOrigin(g: TableGrid, cell: DocNodeLite): GridCell | null {
  for (const row of g.grid) {
    for (const ref of row) {
      if (ref && ref.cell === cell) return ref;
    }
  }
  return null;
}

/** 拆分表格（Word「拆分表格」：光标所在行起把表格拆成两张）。 */
export function splitTableAtRow(
  table: DocNodeLite,
  rowIndex: number,
): { first: DocNodeLite; second: DocNodeLite | null } {
  const rows = table.content ?? [];
  const idx = Math.max(1, Math.min(rowIndex, rows.length - 1));
  if (idx >= rows.length) return { first: table, second: null };
  const attrs = { ...(table.attrs ?? {}) };
  const first: DocNodeLite = { type: 'table', attrs: { ...attrs, textWrap: attrs.textWrap ?? null }, content: rows.slice(0, idx) };
  const second: DocNodeLite = { type: 'table', attrs: { ...attrs, textWrap: attrs.textWrap ?? null }, content: rows.slice(idx) };
  return { first, second };
}

/** 分布行：把各行高度均分（总高 = 已知高度之和或均设 value）。 */
export function distributeTableRows(table: DocNodeLite, totalPt: number | null): { node: DocNodeLite; ok: boolean } {
  const rows = table.content ?? [];
  if (rows.length === 0) return { node: table, ok: false };
  const heights = rows.map((row) => num(row.attrs?.rowHeightPt));
  const sum = heights.reduce<number>((s, v) => s + (v ?? 0), 0);
  const total = totalPt ?? (sum > 0 ? sum : null);
  if (total == null || total <= 0) return { node: table, ok: false };
  const each = Math.round((total / rows.length) * 100) / 100;
  return {
    node: {
      ...table,
      content: rows.map((row) => ({
        ...row,
        attrs: { ...(row.attrs ?? {}), rowHeightPt: each, rowHeightRule: 'fixed' },
      })),
    },
    ok: true,
  };
}

/** 分布列：把各列宽度均分（px）。跨列表按其覆盖列数摊分。 */
export function distributeTableColumns(table: DocNodeLite, totalPx: number | null): { node: DocNodeLite; ok: boolean } {
  const g = tableGrid(table);
  if (g.colCount === 0) return { node: table, ok: false };
  let sum = 0;
  let known = 0;
  for (let c = 0; c < g.colCount; c += 1) {
    const ref = g.grid[0]?.[c];
    const w = ref ? cellColwidth(ref.cell)?.[0] ?? null : null;
    if (w != null) {
      sum += w;
      known += 1;
    }
  }
  const total = totalPx ?? (known === g.colCount ? sum : null);
  if (total == null || total <= 0) return { node: table, ok: false };
  const each = Math.round(total / g.colCount);
  const rows = g.rows.map((row) => ({
    ...row,
    content: (row.content ?? []).map((cell) => {
      const span = cellSpan(cell, 'colspan');
      return cloneCell(cell, { colwidth: Array.from({ length: span }, () => each) });
    }),
  }));
  return { node: { ...table, content: rows }, ok: true };
}

/** 收集表格所有字段（对话框/序列化共用）。 */
export function collectTableFields(table: DocNodeLite): {
  tableWidth: TableWidth | null;
  tableAlign: 'left' | 'center' | 'right' | null;
  indentLeftPt: number | null;
  textWrap: 'none' | 'wrap' | null;
  rows: { rowHeightPt: number | null; rowHeightRule: 'min' | 'fixed' | null; allowBreakAcrossPages: boolean | null; headerRepeat: boolean | null }[];
  colWidths: (number | null)[];
  cells: {
    verticalAlign: 'top' | 'middle' | 'bottom' | null;
    altTitle: string | null;
    altDescription: string | null;
    textDirection: 'ltr' | 'ttb' | null;
  }[][];
} {
  const g = tableGrid(table);
  const rawW = table.attrs?.tableWidth;
  const tableWidth =
    rawW && typeof rawW === 'object'
      ? { value: num((rawW as TableWidth).value) ?? 0, unit: ((rawW as TableWidth).unit ?? 'px') as TableWidth['unit'] }
      : null;
  const rows = g.rows.map((row) => ({
    rowHeightPt: num(row.attrs?.rowHeightPt),
    rowHeightRule: (row.attrs?.rowHeightRule === 'fixed' ? 'fixed' : row.attrs?.rowHeightRule === 'min' ? 'min' : null) as
      | 'min'
      | 'fixed'
      | null,
    allowBreakAcrossPages:
      typeof row.attrs?.allowBreakAcrossPages === 'boolean' ? (row.attrs.allowBreakAcrossPages as boolean) : null,
    headerRepeat: typeof row.attrs?.headerRepeat === 'boolean' ? (row.attrs.headerRepeat as boolean) : null,
  }));
  const colWidths: (number | null)[] = [];
  for (let c = 0; c < g.colCount; c += 1) {
    const ref = g.grid[0]?.[c];
    colWidths.push(ref ? cellColwidth(ref.cell)?.[0] ?? null : null);
  }
  const cells = g.rows.map((row) =>
    (row.content ?? []).map((cell) => ({
      verticalAlign: (['top', 'middle', 'bottom'].includes(String(cell.attrs?.verticalAlign))
        ? cell.attrs?.verticalAlign
        : null) as 'top' | 'middle' | 'bottom' | null,
      altTitle: typeof cell.attrs?.altTitle === 'string' ? (cell.attrs.altTitle as string) : null,
      altDescription: typeof cell.attrs?.altDescription === 'string' ? (cell.attrs.altDescription as string) : null,
      textDirection: (['ltr', 'ttb'].includes(String(cell.attrs?.textDirection))
        ? cell.attrs?.textDirection
        : null) as 'ltr' | 'ttb' | null,
    })),
  );
  return {
    tableWidth,
    tableAlign: (['left', 'center', 'right'].includes(String(table.attrs?.tableAlign))
      ? table.attrs?.tableAlign
      : null) as 'left' | 'center' | 'right' | null,
    indentLeftPt: num(table.attrs?.indentLeftPt),
    textWrap: (['none', 'wrap'].includes(String(table.attrs?.textWrap))
      ? table.attrs?.textWrap
      : null) as 'none' | 'wrap' | null,
    rows,
    colWidths,
    cells,
  };
}

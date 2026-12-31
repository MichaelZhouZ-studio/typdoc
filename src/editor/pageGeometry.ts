/**
 * 阶段 B：真实 Typst 渲染校准的纯函数（可在 Node 中断言）。
 * - pt → px 换算、页面几何、分页帧列表；
 * - 从隐藏 preamble 解析纸张/边距/分栏/方向，供画布校准与布局页签使用。
 */
import type { PageMetrics, PageRender } from '../services/types';

export const PT_TO_PX = 96 / 72;

export function ptToPx(pt: number): number {
  return pt * PT_TO_PX;
}

export interface PageSizePt {
  widthPt: number;
  heightPt: number;
}

/** A4 纵向默认值（Typst A4 = 210mm × 297mm）。 */
export const A4_PT: PageSizePt = { widthPt: 595.28, heightPt: 841.89 };

export interface PageLayoutInfo {
  paper: string;
  marginXCm: number;
  marginYCm: number;
  columns: number;
  flipped: boolean;
}

const DEFAULT_LAYOUT: PageLayoutInfo = {
  paper: 'a4',
  marginXCm: 2.5,
  marginYCm: 2.5,
  columns: 1,
  flipped: false,
};

export function parsePageLayout(preamble: string[]): PageLayoutInfo {
  const lines = (preamble ?? []).filter((l) => /^\s*#set page\(/.test(l) && !/^\s*#set page\(header:/.test(l));
  const main = lines[0] ?? '';
  const pageLine = /#set page\(([^\n]*)\)/.exec(main)?.[1] ?? '';
  const paper = /paper:\s*"([^"]+)"/.exec(pageLine)?.[1] ?? DEFAULT_LAYOUT.paper;
  const marginPair = /margin:\s*\(\s*x:\s*([\d.]+)cm\s*,\s*y:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  const marginSingle = /margin:\s*([\d.]+)cm/.exec(pageLine);
  // v0.1.6 页面设置对话框写入四边独立页边距：画布按左右/上下平均值校准。
  const detailed = /margin:\s*\(\s*top:\s*([\d.]+)cm\s*,\s*bottom:\s*([\d.]+)cm\s*,\s*left:\s*([\d.]+)cm\s*,\s*right:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  const marginXCm = detailed
    ? (Number(detailed[3]) + Number(detailed[4])) / 2
    : marginPair
      ? Number(marginPair[1])
      : marginSingle
        ? Number(marginSingle[1])
        : DEFAULT_LAYOUT.marginXCm;
  const marginYCm = detailed
    ? (Number(detailed[1]) + Number(detailed[2])) / 2
    : marginPair
      ? Number(marginPair[2])
      : marginSingle
        ? Number(marginSingle[1])
        : DEFAULT_LAYOUT.marginYCm;
  const columns = Math.max(1, Math.min(4, Number(/columns:\s*(\d+)/.exec(pageLine)?.[1] ?? 1)));
  const flipped = /flipped:\s*true/.test(pageLine);
  return {
    paper,
    marginXCm: Number.isFinite(marginXCm) ? marginXCm : DEFAULT_LAYOUT.marginXCm,
    marginYCm: Number.isFinite(marginYCm) ? marginYCm : DEFAULT_LAYOUT.marginYCm,
    columns,
    flipped,
  };
}

export interface PaperGeometry {
  widthPx: number;
  heightPx: number;
  marginXPx: number;
  marginYPx: number;
  /** 是否来自真实 Typst 编译结果（false = 使用默认 A4 回退）。 */
  calibrated: boolean;
  pageCount: number;
}

/** 1cm = 96/2.54 px */
export function cmToPx(cm: number): number {
  return (cm * 96) / 2.54;
}

/**
 * 画布纸张几何：优先用真实编译返回的第 1 页尺寸（pt），否则回退 A4；
 * 页边距始终取 preamble 的 cm 设置。
 */
export function resolvePaperGeometry(
  pages: Pick<PageRender, 'widthPt' | 'heightPt'>[] | null | undefined,
  layout: PageLayoutInfo,
  pageCount = 1,
): PaperGeometry {
  const first = pages && pages.length > 0 ? pages[0] : null;
  const okFirst = first && first.widthPt > 0 && first.heightPt > 0 ? first : null;
  const size = okFirst ?? A4_PT;
  return {
    widthPx: Math.round(ptToPx(size.widthPt)),
    heightPx: Math.round(ptToPx(size.heightPt)),
    marginXPx: Math.round(cmToPx(layout.marginXCm)),
    marginYPx: Math.round(cmToPx(layout.marginYCm)),
    calibrated: Boolean(okFirst),
    pageCount: Math.max(1, pageCount || (pages?.length ?? 1)),
  };
}

export interface PageFrame {
  index: number;
  widthPx: number;
  heightPx: number;
  svg: string;
}

/** 把真实编译页按缩放换算成画布显示尺寸（保留原始 SVG 与 pt 几何）。 */
export function buildPageFrames(pages: PageRender[] | null | undefined, zoomPercent: number): PageFrame[] {
  const zoom = Math.max(10, Math.min(400, zoomPercent || 100)) / 100;
  return (pages ?? []).map((p) => ({
    index: p.index,
    widthPx: Math.round(ptToPx(p.widthPt) * zoom),
    heightPx: Math.round(ptToPx(p.heightPt) * zoom),
    svg: p.svg,
  }));
}

/**
 * 真实排版预览视图状态（v0.1.7）：
 * - 'pages'：只读分页预览（只显示 Typst 真实排版页面，隐藏编辑层，与编辑态互斥）
 * - 'off'：编辑态（单层 HTML 画布，不渲染任何真实排版层）
 * 早期「真实页面叠在编辑层下方」的底图方案因两套排版引擎不同源、无法对齐，已于 v0.1.7 移除。
 */
export type RenderStageMode = 'pages' | 'off';

/**
 * 阶段 B 原型：光标/选区 Y 偏移（内容区 px）→ 第几页（1 起）。
 * 降级方案：按真实页面帧高度做线性估算，不解析 Typst 断行与排版位置；
 * 完整 span/行盒映射（字级坐标）留待 v0.2.x 引入 Typst 布局查询后再做。
 */
export function caretPageFromOffset(offsetYPx: number, pageHeightPx: number, pageCount: number): number {
  if (!Number.isFinite(offsetYPx) || !Number.isFinite(pageHeightPx) || pageHeightPx <= 0) return 1;
  const total = Math.max(1, Math.floor(pageCount || 1));
  if (offsetYPx <= 0) return 1;
  return Math.max(1, Math.min(total, Math.floor(offsetYPx / pageHeightPx) + 1));
}


/* ============================================================================
 * v0.1.8 测量驱动布局：真实页面度量 → 结构化布局指标 → CSS 变量
 * 仅数值 + CSS 变量校准编辑态，不引入任何 SVG / canvas / 图片渲染层。
 * ========================================================================== */

/** 从 preamble 的 `#set page(...)` 解析四边页边距（pt）；缺省 2.5cm。 */
export function parsePageMarginsPt(preamble: string[]): {
  topPt: number;
  rightPt: number;
  bottomPt: number;
  leftPt: number;
} {
  const lines = (preamble ?? []).filter((l) => /^\s*#set page\(/.test(l) && !/^\s*#set page\(header:/.test(l));
  const main = lines[0] ?? '';
  const pageLine = /#set page\(([^\n]*)\)/.exec(main)?.[1] ?? '';
  let topCm = 2.5;
  let rightCm = 2.5;
  let bottomCm = 2.5;
  let leftCm = 2.5;
  const detailed = /margin:\s*\(\s*top:\s*([\d.]+)cm\s*,\s*bottom:\s*([\d.]+)cm\s*,\s*left:\s*([\d.]+)cm\s*,\s*right:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  const pair = /margin:\s*\(\s*x:\s*([\d.]+)cm\s*,\s*y:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  const single = /margin:\s*([\d.]+)cm/.exec(pageLine);
  if (detailed) {
    topCm = Number(detailed[1]);
    bottomCm = Number(detailed[2]);
    leftCm = Number(detailed[3]);
    rightCm = Number(detailed[4]);
  } else if (pair) {
    leftCm = rightCm = Number(pair[1]);
    topCm = bottomCm = Number(pair[2]);
  } else if (single) {
    topCm = bottomCm = leftCm = rightCm = Number(single[1]);
  }
  const cmToPt = (v: number) => (v * 72) / 2.54;
  const safe = (v: number) => (Number.isFinite(v) && v >= 0 ? v : 2.5);
  return {
    topPt: cmToPt(safe(topCm)),
    rightPt: cmToPt(safe(rightCm)),
    bottomPt: cmToPt(safe(bottomCm)),
    leftPt: cmToPt(safe(leftCm)),
  };
}

export interface LayoutMetrics {
  widthPt: number;
  heightPt: number;
  marginTopPt: number;
  marginRightPt: number;
  marginBottomPt: number;
  marginLeftPt: number;
  baselinesPt: number[];
  lineGapsPt: number[];
  /** 正文行距（相邻基线差，pt）；无法测量时为 0（调用方回退旧常量）。 */
  lineHeightPt: number;
  paraBeforePt: number;
  paraAfterPt: number;
  /** 每页可容纳正文行数（按可用高度 / 行距取整）。 */
  capacity: number;
  bodySizePt: number;
  fontSizesPt: number[];
  /** 各字号对应的行高（pt）：有同字号连续行实测值则用实测，否则按正文字号比例推导。 */
  sizeLineHeights: { sizePt: number; lineHeightPt: number }[];
  /** v0.1.9：标题字号层级（从大到小 = h1/h2/h3，最多 3 级），行高与段前/段后近似值。 */
  headingSizes: { sizePt: number; lineHeightPt: number; abovePt: number; belowPt: number }[];
  /** v0.1.9：列表项间距（pt）——相邻列表行基线差的中位数；无法测量时为 0。 */
  listItemGapPt: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
const medianOf = (values: number[]): number => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/**
 * 把 Rust `compile_pages` 返回的第 1 页基线/字号度量换算为结构化布局指标。
 * 规则（全部为纯函数，可单测）：
 * - 只保留正文区域内的基线（页眉/页脚在正文区域之外被过滤）；
 * - 同一基线上的多个 text run 合并为一行（字号取最大）；
 * - 行距 = 最小基线间隙邻域（<= min+1pt）的中位数；
 * - 段后距 = 大于行距 1.5pt 的间隙超出部分的中位数（Typst 段间距是段落之间的单值 spacing）；
 * - 页容量 = floor((页高 - 上下页边距) / 行距)。
 * 度量不足（无基线或无相邻基线）时返回 null，由调用方回退到 v0.1.7 常量。
 */
export function extractLayoutMetrics(
  pageMetrics: PageMetrics | null | undefined,
  preamble: string[],
  _pageCount = 1,
): LayoutMetrics | null {
  if (!pageMetrics || !Array.isArray(pageMetrics.baselines)) return null;
  const widthPt = Number(pageMetrics.widthPt);
  const heightPt = Number(pageMetrics.heightPt);
  if (!(widthPt > 0) || !(heightPt > 0)) return null;
  const margins = parsePageMarginsPt(preamble);
  let lines = pageMetrics.baselines
    .filter((b) => b && Number.isFinite(b.baselinePt) && Number.isFinite(b.sizePt) && b.baselinePt > 0 && b.sizePt > 0)
    .map((b) => ({ baselinePt: Number(b.baselinePt), sizePt: Number(b.sizePt) }))
    .sort((a, b) => a.baselinePt - b.baselinePt);
  if (lines.length === 0) return null;
  const inBody = lines.filter(
    (b) => b.baselinePt >= margins.topPt - 2 && b.baselinePt <= heightPt - margins.bottomPt + 6,
  );
  if (inBody.length >= 2) lines = inBody;
  const merged: { baselinePt: number; sizePt: number }[] = [];
  for (const l of lines) {
    const last = merged[merged.length - 1];
    if (last && Math.abs(last.baselinePt - l.baselinePt) <= 1) {
      last.sizePt = Math.max(last.sizePt, l.sizePt);
      continue;
    }
    merged.push({ ...l });
  }
  const baselinesPt = merged.map((m) => round2(m.baselinePt));
  if (merged.length < 2) return null;
  const lineGapsPt: number[] = [];
  for (let i = 1; i < merged.length; i += 1) {
    lineGapsPt.push(round2(merged[i].baselinePt - merged[i - 1].baselinePt));
  }
  const minGap = Math.min(...lineGapsPt);
  if (!(minGap > 0)) return null;
  const small = lineGapsPt.filter((g) => g <= minGap + 1.0);
  const lineHeightPt = round2(medianOf(small));
  if (!(lineHeightPt > 0)) return null;
  const counts = new Map<number, number>();
  for (const m of merged) counts.set(m.sizePt, (counts.get(m.sizePt) ?? 0) + 1);
  let bodySizePt = 10.5;
  let bestCount = -1;
  for (const [size, count] of counts) {
    if (count > bestCount || (count === bestCount && size < bodySizePt)) {
      bestCount = count;
      bodySizePt = size;
    }
  }
  // 段后距：只统计「正文-正文」行间隙，避免标题行距/列表紧排间隙污染中位数
  const extra: number[] = [];
  for (let i = 1; i < merged.length; i += 1) {
    if (
      Math.abs(merged[i].sizePt - bodySizePt) < 0.05 &&
      Math.abs(merged[i - 1].sizePt - bodySizePt) < 0.05 &&
      lineGapsPt[i - 1] > lineHeightPt + 1.5
    ) {
      extra.push(lineGapsPt[i - 1] - lineHeightPt);
    }
  }
  const paraAfterPt = extra.length > 0 ? round2(Math.max(0, medianOf(extra))) : 0;
  const availHeightPt = Math.max(0, heightPt - margins.topPt - margins.bottomPt);
  const capacity = Math.max(1, Math.floor(availHeightPt / lineHeightPt));
  const fontSizesPt = [...counts.keys()].sort((a, b) => a - b).map(round2);
  const sizeLineHeights = fontSizesPt.map((sizePt) => {
    if (Math.abs(sizePt - bodySizePt) < 0.05) return { sizePt, lineHeightPt };
    const same: number[] = [];
    for (let i = 1; i < merged.length; i += 1) {
      if (Math.abs(merged[i].sizePt - sizePt) < 0.05 && Math.abs(merged[i - 1].sizePt - sizePt) < 0.05) {
        same.push(lineGapsPt[i - 1]);
      }
    }
    const measured = same.length > 0 ? round2(medianOf(same)) : round2((sizePt / bodySizePt) * lineHeightPt);
    return { sizePt, lineHeightPt: measured };
  });
  // v0.1.9 标题层级：大于正文的字号（降序 = h1/h2/h3，最多 3 级）。
  // 段前/段后 = 相邻基线差 − 两行行高一半的结构项（半行高近似；残差如实进入 measure-layout 校准报告）。
  const headingSizes: LayoutMetrics['headingSizes'] = [];
  for (const sizePt of fontSizesPt.filter((s) => s > bodySizePt + 0.1).sort((a, b) => b - a).slice(0, 3)) {
    const headLh = sizeLineHeights.find((x) => Math.abs(x.sizePt - sizePt) < 0.05)?.lineHeightPt ?? 0;
    const gapsAbove: number[] = [];
    const gapsBelow: number[] = [];
    for (let i = 0; i < merged.length; i += 1) {
      if (Math.abs(merged[i].sizePt - sizePt) >= 0.05) continue;
      if (i > 0 && Math.abs(merged[i - 1].sizePt - bodySizePt) < 0.05) {
        gapsAbove.push(merged[i].baselinePt - merged[i - 1].baselinePt);
      }
      if (i + 1 < merged.length && Math.abs(merged[i + 1].sizePt - bodySizePt) < 0.05) {
        gapsBelow.push(merged[i + 1].baselinePt - merged[i].baselinePt);
      }
    }
    const structTerm = (lineHeightPt + headLh) / 2;
    const above = gapsAbove.length > 0 ? round2(Math.max(0, medianOf(gapsAbove) - structTerm)) : 0;
    const below = gapsBelow.length > 0 ? round2(Math.max(0, medianOf(gapsBelow) - structTerm)) : 0;
    headingSizes.push({ sizePt: round2(sizePt), lineHeightPt: round2(headLh), abovePt: above, belowPt: below });
  }
  // v0.1.9 列表项间距：仅统计「正文-正文」行间隙中不属于段距的部分（Typst 紧列表时为 0，
  // 松列表时为松排间距；标题行/标题-列表过渡间隙不得混入）。
  const paraGap = lineHeightPt + paraAfterPt;
  const itemGaps: number[] = [];
  for (let i = 1; i < merged.length; i += 1) {
    const g = lineGapsPt[i - 1];
    if (
      Math.abs(merged[i].sizePt - bodySizePt) < 0.05 &&
      Math.abs(merged[i - 1].sizePt - bodySizePt) < 0.05 &&
      g > lineHeightPt + 0.5 &&
      g < lineHeightPt * 3 &&
      Math.abs(g - paraGap) > 0.6
    ) {
      itemGaps.push(g);
    }
  }
  const listItemGapPt = itemGaps.length > 0 ? round2(Math.max(0, medianOf(itemGaps) - lineHeightPt)) : 0;
  return {
    widthPt: round2(widthPt),
    heightPt: round2(heightPt),
    marginTopPt: round2(margins.topPt),
    marginRightPt: round2(margins.rightPt),
    marginBottomPt: round2(margins.bottomPt),
    marginLeftPt: round2(margins.leftPt),
    baselinesPt,
    lineGapsPt,
    lineHeightPt,
    paraBeforePt: 0,
    paraAfterPt,
    capacity,
    bodySizePt: round2(bodySizePt),
    fontSizesPt,
    sizeLineHeights,
    headingSizes,
    listItemGapPt,
  };
}

/** 度量 → 编辑态 CSS 变量（pt → px 按 96dpi/72pt）；无度量时返回空对象，CSS 回退旧常量。 */
export function buildLayoutCssVars(metrics: LayoutMetrics | null | undefined): Record<string, string> {
  if (!metrics || !(metrics.lineHeightPt > 0)) return {};
  const px = (pt: number) => `${round2(ptToPx(pt))}px`;
  const vars: Record<string, string> = {
    '--td-line-height': px(metrics.lineHeightPt),
    '--td-para-before': px(metrics.paraBeforePt),
    '--td-para-after': px(metrics.paraAfterPt),
    '--td-page-width': px(metrics.widthPt),
    '--td-page-height': px(metrics.heightPt),
    '--td-margin-top': px(metrics.marginTopPt),
    '--td-margin-right': px(metrics.marginRightPt),
    '--td-margin-bottom': px(metrics.marginBottomPt),
    '--td-margin-left': px(metrics.marginLeftPt),
    '--td-page-capacity': String(metrics.capacity),
    '--td-baseline-grid': px(metrics.lineHeightPt),
  };
  // v0.1.9 标题层级与列表项间距（测量驱动；度量缺失时不输出，CSS 回退旧倍数常量）
  metrics.headingSizes.forEach((h, i) => {
    const level = i + 1;
    if (!(h.sizePt > 0)) return;
    vars[`--td-h${level}-size`] = px(h.sizePt);
    if (h.lineHeightPt > 0) vars[`--td-h${level}-line-height`] = px(h.lineHeightPt);
    vars[`--td-h${level}-above`] = px(h.abovePt);
    vars[`--td-h${level}-below`] = px(h.belowPt);
  });
  if (metrics.listItemGapPt > 0.1) {
    vars['--td-list-item-gap'] = px(metrics.listItemGapPt);
  }
  return vars;
}

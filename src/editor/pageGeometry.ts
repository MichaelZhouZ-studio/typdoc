/**
 * 阶段 B：真实 Typst 渲染校准的纯函数（可在 Node 中断言）。
 * - pt → px 换算、页面几何、分页帧列表；
 * - 从隐藏 preamble 解析纸张/边距/分栏/方向，供画布校准与布局页签使用。
 */
import type { PageRender } from '../services/types';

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

export type RenderStageMode = 'underlay' | 'pages' | 'off';

/** 真实渲染层透明度（百分数 10–90）：underlay 模式使用；pages/off 忽略。 */
export function clampRenderOpacity(value: number): number {
  if (!Number.isFinite(value)) return 45;
  return Math.max(10, Math.min(90, Math.round(value)));
}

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

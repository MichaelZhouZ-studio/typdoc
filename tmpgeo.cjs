"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/editor/pageGeometry.ts
var pageGeometry_exports = {};
__export(pageGeometry_exports, {
  A4_PT: () => A4_PT,
  PT_TO_PX: () => PT_TO_PX,
  buildLayoutCssVars: () => buildLayoutCssVars,
  buildPageFrames: () => buildPageFrames,
  caretPageFromOffset: () => caretPageFromOffset,
  cmToPx: () => cmToPx,
  extractLayoutMetrics: () => extractLayoutMetrics,
  parsePageLayout: () => parsePageLayout,
  parsePageMarginsPt: () => parsePageMarginsPt,
  ptToPx: () => ptToPx,
  resolvePaperGeometry: () => resolvePaperGeometry
});
module.exports = __toCommonJS(pageGeometry_exports);
var PT_TO_PX = 96 / 72;
function ptToPx(pt) {
  return pt * PT_TO_PX;
}
var A4_PT = { widthPt: 595.28, heightPt: 841.89 };
var DEFAULT_LAYOUT = {
  paper: "a4",
  marginXCm: 2.5,
  marginYCm: 2.5,
  columns: 1,
  flipped: false
};
function parsePageLayout(preamble) {
  const lines = (preamble ?? []).filter((l) => /^\s*#set page\(/.test(l) && !/^\s*#set page\(header:/.test(l));
  const main = lines[0] ?? "";
  const pageLine = /#set page\(([^\n]*)\)/.exec(main)?.[1] ?? "";
  const paper = /paper:\s*"([^"]+)"/.exec(pageLine)?.[1] ?? DEFAULT_LAYOUT.paper;
  const marginPair = /margin:\s*\(\s*x:\s*([\d.]+)cm\s*,\s*y:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  const marginSingle = /margin:\s*([\d.]+)cm/.exec(pageLine);
  const detailed = /margin:\s*\(\s*top:\s*([\d.]+)cm\s*,\s*bottom:\s*([\d.]+)cm\s*,\s*left:\s*([\d.]+)cm\s*,\s*right:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  const marginXCm = detailed ? (Number(detailed[3]) + Number(detailed[4])) / 2 : marginPair ? Number(marginPair[1]) : marginSingle ? Number(marginSingle[1]) : DEFAULT_LAYOUT.marginXCm;
  const marginYCm = detailed ? (Number(detailed[1]) + Number(detailed[2])) / 2 : marginPair ? Number(marginPair[2]) : marginSingle ? Number(marginSingle[1]) : DEFAULT_LAYOUT.marginYCm;
  const columns = Math.max(1, Math.min(4, Number(/columns:\s*(\d+)/.exec(pageLine)?.[1] ?? 1)));
  const flipped = /flipped:\s*true/.test(pageLine);
  return {
    paper,
    marginXCm: Number.isFinite(marginXCm) ? marginXCm : DEFAULT_LAYOUT.marginXCm,
    marginYCm: Number.isFinite(marginYCm) ? marginYCm : DEFAULT_LAYOUT.marginYCm,
    columns,
    flipped
  };
}
function cmToPx(cm) {
  return cm * 96 / 2.54;
}
function resolvePaperGeometry(pages, layout, pageCount = 1) {
  const first = pages && pages.length > 0 ? pages[0] : null;
  const okFirst = first && first.widthPt > 0 && first.heightPt > 0 ? first : null;
  const size = okFirst ?? A4_PT;
  return {
    widthPx: Math.round(ptToPx(size.widthPt)),
    heightPx: Math.round(ptToPx(size.heightPt)),
    marginXPx: Math.round(cmToPx(layout.marginXCm)),
    marginYPx: Math.round(cmToPx(layout.marginYCm)),
    calibrated: Boolean(okFirst),
    pageCount: Math.max(1, pageCount || (pages?.length ?? 1))
  };
}
function buildPageFrames(pages, zoomPercent) {
  const zoom = Math.max(10, Math.min(400, zoomPercent || 100)) / 100;
  return (pages ?? []).map((p) => ({
    index: p.index,
    widthPx: Math.round(ptToPx(p.widthPt) * zoom),
    heightPx: Math.round(ptToPx(p.heightPt) * zoom),
    svg: p.svg
  }));
}
function caretPageFromOffset(offsetYPx, pageHeightPx, pageCount) {
  if (!Number.isFinite(offsetYPx) || !Number.isFinite(pageHeightPx) || pageHeightPx <= 0) return 1;
  const total = Math.max(1, Math.floor(pageCount || 1));
  if (offsetYPx <= 0) return 1;
  return Math.max(1, Math.min(total, Math.floor(offsetYPx / pageHeightPx) + 1));
}
function parsePageMarginsPt(preamble) {
  const lines = (preamble ?? []).filter((l) => /^\s*#set page\(/.test(l) && !/^\s*#set page\(header:/.test(l));
  const main = lines[0] ?? "";
  const pageLine = /#set page\(([^\n]*)\)/.exec(main)?.[1] ?? "";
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
  const cmToPt = (v) => v * 72 / 2.54;
  const safe = (v) => Number.isFinite(v) && v >= 0 ? v : 2.5;
  return {
    topPt: cmToPt(safe(topCm)),
    rightPt: cmToPt(safe(rightCm)),
    bottomPt: cmToPt(safe(bottomCm)),
    leftPt: cmToPt(safe(leftCm))
  };
}
var round2 = (n) => Math.round(n * 100) / 100;
var medianOf = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
function extractLayoutMetrics(pageMetrics, preamble, _pageCount = 1) {
  if (!pageMetrics || !Array.isArray(pageMetrics.baselines)) return null;
  const widthPt = Number(pageMetrics.widthPt);
  const heightPt = Number(pageMetrics.heightPt);
  if (!(widthPt > 0) || !(heightPt > 0)) return null;
  const margins = parsePageMarginsPt(preamble);
  let lines = pageMetrics.baselines.filter((b) => b && Number.isFinite(b.baselinePt) && Number.isFinite(b.sizePt) && b.baselinePt > 0 && b.sizePt > 0).map((b) => ({ baselinePt: Number(b.baselinePt), sizePt: Number(b.sizePt) })).sort((a, b) => a.baselinePt - b.baselinePt);
  if (lines.length === 0) return null;
  const inBody = lines.filter(
    (b) => b.baselinePt >= margins.topPt - 2 && b.baselinePt <= heightPt - margins.bottomPt + 6
  );
  if (inBody.length >= 2) lines = inBody;
  const merged = [];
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
  const lineGapsPt = [];
  for (let i = 1; i < merged.length; i += 1) {
    lineGapsPt.push(round2(merged[i].baselinePt - merged[i - 1].baselinePt));
  }
  const minGap = Math.min(...lineGapsPt);
  if (!(minGap > 0)) return null;
  const small = lineGapsPt.filter((g) => g <= minGap + 1);
  const lineHeightPt = round2(medianOf(small));
  if (!(lineHeightPt > 0)) return null;
  const counts = /* @__PURE__ */ new Map();
  for (const m of merged) counts.set(m.sizePt, (counts.get(m.sizePt) ?? 0) + 1);
  let bodySizePt = 10.5;
  let bestCount = -1;
  for (const [size, count] of counts) {
    if (count > bestCount || count === bestCount && size < bodySizePt) {
      bestCount = count;
      bodySizePt = size;
    }
  }
  const extra = [];
  for (let i = 1; i < merged.length; i += 1) {
    if (Math.abs(merged[i].sizePt - bodySizePt) < 0.05 && Math.abs(merged[i - 1].sizePt - bodySizePt) < 0.05 && lineGapsPt[i - 1] > lineHeightPt + 1.5) {
      extra.push(lineGapsPt[i - 1] - lineHeightPt);
    }
  }
  const paraAfterPt = extra.length > 0 ? round2(Math.max(0, medianOf(extra))) : 0;
  const availHeightPt = Math.max(0, heightPt - margins.topPt - margins.bottomPt);
  const capacity = Math.max(1, Math.floor(availHeightPt / lineHeightPt));
  const fontSizesPt = [...counts.keys()].sort((a, b) => a - b).map(round2);
  const sizeLineHeights = fontSizesPt.map((sizePt) => {
    if (Math.abs(sizePt - bodySizePt) < 0.05) return { sizePt, lineHeightPt };
    const same = [];
    for (let i = 1; i < merged.length; i += 1) {
      if (Math.abs(merged[i].sizePt - sizePt) < 0.05 && Math.abs(merged[i - 1].sizePt - sizePt) < 0.05) {
        same.push(lineGapsPt[i - 1]);
      }
    }
    const measured = same.length > 0 ? round2(medianOf(same)) : round2(sizePt / bodySizePt * lineHeightPt);
    return { sizePt, lineHeightPt: measured };
  });
  const headingSizes = [];
  for (const sizePt of fontSizesPt.filter((s) => s > bodySizePt + 0.1).sort((a, b) => b - a).slice(0, 3)) {
    const headLh = sizeLineHeights.find((x) => Math.abs(x.sizePt - sizePt) < 0.05)?.lineHeightPt ?? 0;
    const gapsAbove = [];
    const gapsBelow = [];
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
  const paraGap = lineHeightPt + paraAfterPt;
  const itemGaps = lineGapsPt.filter(
    (g) => g > lineHeightPt + 0.5 && g < lineHeightPt * 3 && Math.abs(g - paraGap) > 0.6
  );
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
    listItemGapPt
  };
}
function buildLayoutCssVars(metrics) {
  if (!metrics || !(metrics.lineHeightPt > 0)) return {};
  const px = (pt) => `${round2(ptToPx(pt))}px`;
  const vars = {
    "--td-line-height": px(metrics.lineHeightPt),
    "--td-para-before": px(metrics.paraBeforePt),
    "--td-para-after": px(metrics.paraAfterPt),
    "--td-page-width": px(metrics.widthPt),
    "--td-page-height": px(metrics.heightPt),
    "--td-margin-top": px(metrics.marginTopPt),
    "--td-margin-right": px(metrics.marginRightPt),
    "--td-margin-bottom": px(metrics.marginBottomPt),
    "--td-margin-left": px(metrics.marginLeftPt),
    "--td-page-capacity": String(metrics.capacity),
    "--td-baseline-grid": px(metrics.lineHeightPt)
  };
  metrics.headingSizes.forEach((h, i) => {
    const level = i + 1;
    if (!(h.sizePt > 0)) return;
    vars[`--td-h${level}-size`] = px(h.sizePt);
    if (h.lineHeightPt > 0) vars[`--td-h${level}-line-height`] = px(h.lineHeightPt);
    vars[`--td-h${level}-above`] = px(h.abovePt);
    vars[`--td-h${level}-below`] = px(h.belowPt);
  });
  if (metrics.listItemGapPt > 0.1) {
    vars["--td-list-item-gap"] = px(metrics.listItemGapPt);
  }
  return vars;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  A4_PT,
  PT_TO_PX,
  buildLayoutCssVars,
  buildPageFrames,
  caretPageFromOffset,
  cmToPx,
  extractLayoutMetrics,
  parsePageLayout,
  parsePageMarginsPt,
  ptToPx,
  resolvePaperGeometry
});

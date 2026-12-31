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

// src/editor/typstModel.ts
var typstModel_exports = {};
__export(typstModel_exports, {
  DESIGN_PRESETS: () => DESIGN_PRESETS,
  PAPER_SIZES: () => PAPER_SIZES,
  applyDesignToPreamble: () => applyDesignToPreamble,
  applyHeaderFooterToPreamble: () => applyHeaderFooterToPreamble,
  applyLayoutToPreamble: () => applyLayoutToPreamble,
  applyPageSetupToPreamble: () => applyPageSetupToPreamble,
  applySettingsToPreamble: () => applySettingsToPreamble,
  applyStyleDefsToPreamble: () => applyStyleDefsToPreamble,
  buildHeaderFooterTypst: () => buildHeaderFooterTypst,
  buildPageSetupTypst: () => buildPageSetupTypst,
  buildSizeOptions: () => buildSizeOptions,
  defaultHeaderFooter: () => defaultHeaderFooter,
  defaultPageSetup: () => defaultPageSetup,
  designFromPreamble: () => designFromPreamble,
  documentTypographyFromPreamble: () => documentTypographyFromPreamble,
  effectiveMargins: () => effectiveMargins,
  escapeTypstText: () => escapeTypstText,
  hydrateImageNodes: () => hydrateImageNodes,
  isValidDocModel: () => isValidDocModel,
  normalizePaperId: () => normalizePaperId,
  pageSetupToSettingsPatch: () => pageSetupToSettingsPatch,
  parseHeaderFooterFromPreamble: () => parseHeaderFooterFromPreamble,
  parsePageSetupFromPreamble: () => parsePageSetupFromPreamble,
  parseStyleDefsFromPreamble: () => parseStyleDefsFromPreamble,
  parseTypstImage: () => parseTypstImage,
  parseTypstTextBox: () => parseTypstTextBox,
  parseTypstToModel: () => parseTypstToModel,
  preambleFromSettings: () => preambleFromSettings,
  readPreambleMarker: () => readPreambleMarker,
  restoreModelFromSidecar: () => restoreModelFromSidecar,
  sanitizePreambleFonts: () => sanitizePreambleFonts,
  serializeInline: () => serializeInline,
  serializeModelToTypst: () => serializeModelToTypst,
  serializeTextBox: () => serializeTextBox,
  setPreambleMarker: () => setPreambleMarker,
  toTypstPaper: () => toTypstPaper,
  validateGeneratedSource: () => validateGeneratedSource,
  validateTypstBalance: () => validateTypstBalance
});
module.exports = __toCommonJS(typstModel_exports);

// src/services/defaults.ts
var ZIHAO_OPTIONS = [
  { label: "\u521D\u53F7", arg: 0, pt: 42 },
  { label: "\u5C0F\u521D", arg: 0.5, pt: 36 },
  { label: "\u4E00\u53F7", arg: 1, pt: 26 },
  { label: "\u5C0F\u4E00", arg: 1.5, pt: 24 },
  { label: "\u4E8C\u53F7", arg: 2, pt: 22 },
  { label: "\u5C0F\u4E8C", arg: 2.5, pt: 18 },
  { label: "\u4E09\u53F7", arg: 3, pt: 16 },
  { label: "\u5C0F\u4E09", arg: 3.5, pt: 15 },
  { label: "\u56DB\u53F7", arg: 4, pt: 14 },
  { label: "\u5C0F\u56DB", arg: 4.5, pt: 12 },
  { label: "\u4E94\u53F7", arg: 5, pt: 10.5 },
  { label: "\u5C0F\u4E94", arg: 5.5, pt: 9 },
  { label: "\u516D\u53F7", arg: 6, pt: 7.5 },
  { label: "\u5C0F\u516D", arg: 6.5, pt: 6.5 },
  { label: "\u4E03\u53F7", arg: 7, pt: 5.5 },
  { label: "\u516B\u53F7", arg: 8, pt: 5 }
];

// src/services/fonts.ts
var CANONICAL_FALLBACK_CHAIN = ["DengXian", "SimSun", "Noto Serif CJK SC"];
var FONT_ALIASES = {
  dengxian: ["DengXian"],
  \u7B49\u7EBF: ["DengXian"],
  simsun: ["SimSun", "NSimSun"],
  \u5B8B\u4F53: ["SimSun"],
  "noto serif cjk sc": ["Noto Serif CJK SC", "Noto Serif SC"],
  "noto serif sc": ["Noto Serif SC", "Noto Serif CJK SC"],
  "microsoft yahei": ["Microsoft YaHei"],
  \u5FAE\u8F6F\u96C5\u9ED1: ["Microsoft YaHei"],
  simhei: ["SimHei"],
  \u9ED1\u4F53: ["SimHei"],
  kaiti: ["KaiTi"],
  \u6977\u4F53: ["KaiTi"]
};
function normalizeFontKey(name) {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}
function resolveFontFamily(name, installed) {
  const key = normalizeFontKey(name);
  if (!key) return null;
  const byKey = /* @__PURE__ */ new Map();
  for (const family of installed) byKey.set(normalizeFontKey(family), family);
  const direct = byKey.get(key);
  if (direct) return direct;
  for (const candidate of FONT_ALIASES[key] ?? []) {
    const hit = byKey.get(normalizeFontKey(candidate));
    if (hit) return hit;
  }
  return null;
}
function resolveFontChain(preferred, installed) {
  const out = [];
  const push = (family) => {
    if (family && !out.some((f) => normalizeFontKey(f) === normalizeFontKey(family))) out.push(family);
  };
  push(resolveFontFamily(preferred, installed));
  for (const fallback of CANONICAL_FALLBACK_CHAIN) {
    push(resolveFontFamily(fallback, installed));
  }
  return out;
}

// src/editor/tableModel.ts
var num = (v) => typeof v === "number" && Number.isFinite(v) ? v : null;
function cellSpan(cell, kind) {
  const v = num(cell.attrs?.[kind]);
  return v && v >= 1 ? Math.floor(v) : 1;
}
function cellColwidth(cell) {
  const raw = cell.attrs?.colwidth;
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const out = raw.map((v) => num(v)).filter((v) => v != null && v > 0);
  return out.length === raw.length ? out : null;
}
function tableGrid(table) {
  const rows = table.content ?? [];
  const placed = [];
  const origins = [];
  rows.forEach((row, r) => {
    if (!Array.isArray(row.content)) return;
    let c = 0;
    for (const cell of row.content) {
      if (!cell || typeof cell !== "object") continue;
      while (placed[r] && placed[r][c]) c += 1;
      const colSpan = cellSpan(cell, "colspan");
      const rowSpan = cellSpan(cell, "rowspan");
      const ref = { cell, row: r, col: c, rowSpan, colSpan };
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

// src/editor/typstModel.ts
function escapeTypstText(text) {
  return text.replace(/([\\#$*_`<>@~[\]=\-+\/])/g, "\\$1").replace(/^(\s*\d+)\.(?=\s|$)/, "$1\\.");
}
function escapeTypstString(text) {
  return text.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r\n?/g, "\n").replace(/\n/g, "\\n").replace(/\t/g, "\\t");
}
function toTypstPaper(paper) {
  const key = String(paper ?? "").trim().toLowerCase();
  if (key === "b5" || key === "iso-b5") return "iso-b5";
  if (key === "letter" || key === "us-letter") return "us-letter";
  if (key === "legal" || key === "us-legal") return "us-legal";
  if (key === "a5") return "a5";
  if (key === "a4") return "a4";
  return paper;
}
function preambleFromSettings(settings, title, installed) {
  const fonts = installed && installed.length > 0 ? resolveFontChain(settings.defaultFont, installed) : Array.from(/* @__PURE__ */ new Set([settings.defaultFont, ...CANONICAL_FALLBACK_CHAIN]));
  const arg = settings.defaultFontSizeArg;
  const argStr = Number.isInteger(arg) ? arg.toFixed(0) : arg.toFixed(1);
  const textLines = fonts.length > 0 ? [
    "#set text(",
    `  font: (${fonts.map((f) => `"${escapeTypstString(f)}"`).join(", ")}),`,
    '  lang: "zh",',
    '  region: "CN",',
    `  size: zh(${argStr}),`,
    ")"
  ] : [
    "#set text(",
    '  lang: "zh",',
    '  region: "CN",',
    `  size: zh(${argStr}),`,
    ")"
  ];
  return [
    '#import "@preview/pointless-size:0.1.3": zh, zihao',
    `#set document(title: "${escapeTypstString(title)}")`,
    `#set page(paper: "${toTypstPaper(settings.paper)}", margin: (x: ${settings.marginX}cm, y: ${settings.marginY}cm))`,
    ...textLines,
    "#set par(justify: true, first-line-indent: (amount: 2em, all: true))"
  ];
}
function sanitizePreambleFonts(preamble, installed) {
  if (!installed || installed.length === 0) return preamble;
  const joined = preamble.join("\n");
  const fontMatch = /font:\s*\(\s*"([^"]+)"/.exec(joined) ?? /font:\s*"([^"]+)"/.exec(joined);
  if (!fontMatch) return preamble;
  const preferred = fontMatch[1];
  const chain = resolveFontChain(preferred, installed);
  if (chain.length === 0) {
    return preamble.filter((line) => !/^\s*font:\s*/.test(line));
  }
  const tuple = chain.map((f) => `"${escapeTypstString(f)}"`).join(", ");
  return preamble.map(
    (line) => /^\s*font:\s*/.test(line) ? `  font: (${tuple}),` : line
  );
}
function applySettingsToPreamble(preamble, settings, title, installed) {
  const base = preambleFromSettings(settings, title, installed);
  const startText = base.findIndex((l) => l.trim() === "#set text(");
  const endText = base.findIndex((l) => l.trim() === ")");
  const newTextBlock = base.slice(startText, endText + 1);
  const newPageLine = base.find((l) => l.startsWith("#set page("));
  const out = [];
  let i = 0;
  while (i < preamble.length) {
    const line = preamble[i];
    if (line.trim() === "#set text(") {
      i += 1;
      while (i < preamble.length && preamble[i].trim() !== ")") i += 1;
      if (i < preamble.length) i += 1;
      out.push(...newTextBlock);
      continue;
    }
    if (/^\s*#set text\(/.test(line)) {
      out.push(...newTextBlock);
      i += 1;
      continue;
    }
    if (/^\s*#set page\(/.test(line)) {
      out.push(newPageLine);
      i += 1;
      continue;
    }
    out.push(line);
    i += 1;
  }
  if (!out.some((l) => l.trim() === "#set text(")) out.push(...newTextBlock);
  if (!out.some((l) => l.startsWith("#set page("))) out.push(newPageLine);
  return out;
}
function documentTypographyFromPreamble(preamble, settings, installed) {
  const joined = preamble.join("\n");
  const fontMatch = /font:\s*\(\s*"([^"]+)"/.exec(joined) ?? /font:\s*"([^"]+)"/.exec(joined);
  const zhMatch = /size:\s*zh\(([\d.]+)\)/.exec(joined);
  const ptMatch = /size:\s*([\d.]+)pt/.exec(joined);
  const rawFont = fontMatch?.[1] ?? settings.defaultFont;
  const font = installed && installed.length > 0 ? resolveFontFamily(rawFont, installed) ?? resolveFontFamily(settings.defaultFont, installed) ?? rawFont : rawFont;
  const zhArg = zhMatch ? Number(zhMatch[1]) : null;
  const pt = zhArg != null ? ZIHAO_OPTIONS.find((o) => o.arg === zhArg)?.pt ?? 10.5 : ptMatch ? Number(ptMatch[1]) : ZIHAO_OPTIONS.find((o) => o.arg === settings.defaultFontSizeArg)?.pt ?? 10.5;
  const sizeValue = zhArg != null ? `zh:${zhArg}` : ptMatch ? `pt:${pt}` : `zh:${settings.defaultFontSizeArg}`;
  return { font, sizeValue, sizePt: pt, zhArg };
}
var MARK_ORDER = {
  color: 0,
  highlight: 1,
  underline: 2,
  strike: 3,
  fontSize: 4,
  fontFamily: 5,
  bold: 6,
  italic: 7,
  link: 8,
  textStyle: 9
};
function normalizeTextStyleFontSize(raw) {
  const value = raw.trim();
  const zh = /^zh\s*:?\s*\(?\s*([\d.]+)\s*\)?$/.exec(value);
  if (zh) return `zh(${zh[1]})`;
  const pt = /^([\d.]+)\s*pt$/.exec(value);
  if (pt) return `${pt[1]}pt`;
  if (/^[\d.]+$/.test(value)) return `${value}pt`;
  return null;
}
function serializeInline(node) {
  if (node.type === "text") {
    if ((node.marks ?? []).some((m) => m.type === "typdocSuggestion" && m.attrs?.kind === "insert")) {
      return "";
    }
    let out = escapeTypstText(node.text ?? "");
    const marks = [...node.marks ?? []].sort(
      (a, b) => (MARK_ORDER[a.type] ?? 20) - (MARK_ORDER[b.type] ?? 20)
    );
    for (const mark of marks) {
      const attrs = mark.attrs ?? {};
      switch (mark.type) {
        case "bold":
          out = `#strong[${out}]`;
          break;
        case "italic":
          out = `#emph[${out}]`;
          break;
        case "strike":
          out = `#strike[${out}]`;
          break;
        case "underline":
          out = `#underline[${out}]`;
          break;
        case "highlight":
          out = `#highlight[${out}]`;
          break;
        case "color":
          if (typeof attrs.color === "string") {
            out = `#text(fill: rgb("${escapeTypstString(attrs.color)}"))[${out}]`;
          }
          break;
        case "fontSize":
          if (typeof attrs.pt === "number") {
            out = `#text(size: ${attrs.pt}pt)[${out}]`;
          } else if (typeof attrs.zhArg === "number") {
            out = `#text(size: zh(${attrs.zhArg}))[${out}]`;
          }
          break;
        case "fontFamily":
          if (typeof attrs.font === "string") {
            out = `#text(font: "${escapeTypstString(attrs.font)}")[${out}]`;
          }
          break;
        case "textStyle": {
          const color = typeof attrs.color === "string" ? attrs.color : null;
          const font = typeof attrs.fontFamily === "string" ? attrs.fontFamily : null;
          const fontSize = typeof attrs.fontSize === "string" ? attrs.fontSize.trim() : null;
          const zhArg = typeof attrs.zhArg === "number" ? attrs.zhArg : null;
          let inner = out;
          if (color) inner = `#text(fill: rgb("${escapeTypstString(color)}"))[${inner}]`;
          if (zhArg != null) {
            inner = `#text(size: zh(${zhArg}))[${inner}]`;
          } else if (fontSize) {
            const norm = normalizeTextStyleFontSize(fontSize);
            if (norm) inner = `#text(size: ${norm})[${inner}]`;
          }
          if (font) inner = `#text(font: "${escapeTypstString(font)}")[${inner}]`;
          out = inner;
          break;
        }
        case "link":
          if (typeof attrs.href === "string") {
            out = `#link("${escapeTypstString(attrs.href)}")[${out}]`;
          }
          break;
        // comment / suggestion 仅存 sidecar，绝不污染正式 .typ 正文
        default:
          break;
      }
    }
    return out;
  }
  if (node.type === "hardBreak") return "\\\n";
  if (node.type === "typstMath") {
    const formula = String(node.attrs?.formula ?? "").replace(/\$/g, "").replace(/\r?\n/g, " ").trim();
    return formula ? `$${formula}$` : "";
  }
  if (node.type === "typstFootnote") {
    const text = String(node.attrs?.text ?? "").replace(/\r?\n/g, " ").trim();
    return text ? `#footnote[${escapeTypstText(text)}]` : "";
  }
  if (node.type === "typstRef") {
    const target = String(node.attrs?.target ?? "").trim();
    if (!/^[A-Za-z0-9_-]+$/.test(target)) return "";
    const prefix = typeof node.attrs?.prefix === "string" ? node.attrs.prefix : "";
    return `${prefix ? escapeTypstText(prefix) : ""}@${target}`;
  }
  if (node.type === "image") {
    const rel = String(node.attrs?.relPath ?? node.attrs?.src ?? "");
    if (!rel) return "";
    const rawWidth = typeof node.attrs?.width === "string" ? node.attrs.width.trim() : "";
    const width = /^\d+(?:\.\d+)?%$/.test(rawWidth) ? `, width: ${rawWidth}` : "";
    return `#image("${escapeTypstString(rel)}"${width})`;
  }
  if (node.type === "textStyle" || node.type === "verbatimInline") {
    return node.text ?? "";
  }
  return (node.content ?? []).map(serializeInline).join("");
}
function serializeListItems(node, depth) {
  const ordered = node.type === "orderedList";
  const indent = "  ".repeat(Math.max(0, depth));
  const marker = ordered ? "+" : "-";
  const lines = [];
  for (const li of node.content ?? []) {
    const parts = [];
    for (const child of li.content ?? []) {
      if (child.type === "bulletList" || child.type === "orderedList") {
        const nested = serializeListItems(child, depth + 1);
        if (nested) parts.push(nested);
      } else if (child.type === "paragraph") {
        parts.push(`${indent}${marker} ${serializeInline({ type: "paragraph", content: child.content })}`);
      } else {
        const block = serializeBlock(child);
        if (block) {
          parts.push(block.split("\n").map((l) => `${indent}  ${l}`).join("\n"));
        }
      }
    }
    if (parts.length > 0) lines.push(parts.join("\n"));
  }
  return lines.join("\n");
}
function tableNeedsFullForm(node) {
  const ta = node.attrs ?? {};
  if (ta.tableWidth != null || ta.indentLeftPt != null) return true;
  if (ta.tableAlign === "center" || ta.tableAlign === "right") return true;
  if (ta.textWrap === "wrap") return true;
  for (const row of node.content ?? []) {
    const ra = row.attrs ?? {};
    if (ra.rowHeightPt != null || ra.rowHeightRule != null || ra.allowBreakAcrossPages != null) return true;
    if (ra.headerRepeat === false) return true;
    const cells = row.content ?? [];
    if (cells.some((c) => c?.type === "tableHeader")) return true;
    for (const cell of cells) {
      const ca = cell.attrs ?? {};
      if ((Number(ca.colspan) || 1) > 1 || (Number(ca.rowspan) || 1) > 1) return true;
      if (ca.verticalAlign != null || ca.altTitle != null || ca.altDescription != null || ca.textDirection != null) return true;
      if (cellColwidth(cell) != null) return true;
      const blocks = cell.content ?? [];
      if (blocks.length > 1 || blocks.some((b) => b?.type !== "paragraph")) return true;
    }
  }
  return false;
}
function serializeSimpleTable(node) {
  const rows = node.content ?? [];
  const cols = Math.max(0, ...rows.map((r) => (r.content ?? []).length));
  if (cols === 0) return "";
  const cells = rows.flatMap(
    (row) => Array.from({ length: cols }, (_, idx) => {
      const cell = (row.content ?? [])[idx];
      const text = (cell?.content ?? []).map((p) => serializeInline({ type: "paragraph", content: p.content })).filter(Boolean).join(" ");
      return `  [${text}],`;
    })
  );
  return `#table(
  columns: ${cols},
${cells.join("\n")}
)`;
}
function tableCellArg(cell, colWidthVals, col) {
  const args = [];
  const colspan = Math.max(1, Math.floor(Number(cell.attrs?.colspan ?? 1)) || 1);
  const rowspan = Math.max(1, Math.floor(Number(cell.attrs?.rowspan ?? 1)) || 1);
  if (colspan > 1) args.push(`colspan: ${colspan}`);
  if (rowspan > 1) args.push(`rowspan: ${rowspan}`);
  const cw = cellColwidth(cell);
  if (cw && cw.length > 0) {
    const covered = colWidthVals != null && colWidthVals.slice(col, col + cw.length).length === cw.length && colWidthVals.slice(col, col + cw.length).every((v) => v != null);
    if (!covered) args.push(`width: ${Math.round(cw.reduce((s, v) => s + v, 0))}px`);
  }
  const va = cell.attrs?.verticalAlign;
  if (va === "top") args.push("align: top");
  else if (va === "middle") args.push("align: horizon");
  else if (va === "bottom") args.push("align: bottom");
  return args.length > 0 ? `table.cell(${args.join(", ")})` : "";
}
function serializeCellBlocks(cell) {
  return (cell.content ?? []).map((b) => {
    try {
      return serializeBlock(b);
    } catch {
      try {
        const text = rawText(b);
        return text ? escapeTypstText(text) : "";
      } catch {
        return "";
      }
    }
  }).filter((s) => s.trim().length > 0).join("\n\n");
}
function serializeTypstTable(node) {
  const g = tableGrid(node);
  if (g.colCount === 0 || g.rows.length === 0) return "";
  const lines = [];
  const colWidthVals = Array.from({ length: g.colCount }, () => null);
  const seenOrigin = /* @__PURE__ */ new Set();
  for (const row of g.grid) {
    for (const ref of row) {
      if (!ref || seenOrigin.has(ref.cell)) continue;
      seenOrigin.add(ref.cell);
      const cw = cellColwidth(ref.cell);
      if (cw) {
        for (let i = 0; i < ref.colSpan; i += 1) {
          const c = ref.col + i;
          if (c < g.colCount && colWidthVals[c] == null && cw[i] != null) colWidthVals[c] = cw[i];
        }
      }
    }
  }
  const explicitCols = colWidthVals.some((v) => v != null);
  if (explicitCols) {
    lines.push(`  columns: (${colWidthVals.map((v) => v != null ? `${v}px` : "auto").join(", ")}),`);
  } else {
    lines.push(`  columns: ${g.colCount},`);
  }
  const tw = node.attrs?.tableWidth;
  if (tw && Number.isFinite(Number(tw.value)) && Number(tw.value) > 0) {
    lines.push(`  width: ${Number(tw.value)}${String(tw.unit)},`);
  }
  const heights = g.rows.map((row) => {
    const h = row.attrs?.rowHeightPt;
    return h != null && Number.isFinite(Number(h)) && Number(h) > 0 ? `${Number(h)}pt` : null;
  });
  if (heights.some((h) => h != null)) {
    lines.push(`  rows: (${heights.map((h) => h ?? "auto").join(", ")}),`);
  }
  for (let r = 0; r < g.grid.length; r += 1) {
    const refs = [];
    const seenRow = /* @__PURE__ */ new Set();
    for (const ref of g.grid[r]) {
      if (!ref || ref.row !== r || seenRow.has(ref.cell)) continue;
      seenRow.add(ref.cell);
      refs.push({ cell: ref.cell, col: ref.col });
    }
    if (refs.length === 0) continue;
    const rowAttrs = g.rows[r]?.attrs ?? {};
    if (refs.some((ref) => ref.cell.type === "tableHeader")) {
      const rep = rowAttrs.headerRepeat === false ? ", repeat: false" : "";
      const inner = refs.map((ref) => `[${serializeCellBlocks(ref.cell)}]`).join(", ");
      lines.push(`  table.header(${inner}${rep}),`);
    } else {
      for (const ref of refs) {
        const cellArg = tableCellArg(ref.cell, explicitCols ? colWidthVals : null, ref.col);
        const content = serializeCellBlocks(ref.cell);
        lines.push(cellArg ? `  ${cellArg}[${content}],` : `  [${content}],`);
      }
    }
  }
  let expr = `table(
${lines.join("\n")}
)`;
  const align = node.attrs?.tableAlign;
  if (align === "center") expr = `align(center, ${expr})`;
  else if (align === "right") expr = `align(right, ${expr})`;
  const indent = Number(node.attrs?.indentLeftPt);
  if (Number.isFinite(indent) && indent > 0) expr = `pad(left: ${indent}pt, ${expr})`;
  return `#${expr}`;
}
function serializeBlock(node, headingLabel, figureLabel) {
  switch (node.type) {
    case "paragraph":
      return serializeInline({ type: "paragraph", content: node.content });
    case "heading": {
      const level = Number(node.attrs?.level ?? 1);
      const text = serializeInline({ type: "heading", content: node.content });
      return `${"=".repeat(Math.max(1, Math.min(3, level)))} ${text}${headingLabel ? ` <${headingLabel}>` : ""}`;
    }
    case "blockquote":
      return `#quote[${(node.content ?? []).map((n) => serializeBlock(n)).join("\n\n")}]`;
    case "bulletList":
    case "orderedList":
      return serializeListItems(node, 0);
    case "codeBlock":
      return "```\n" + (node.content ?? []).map((c) => c.text ?? "").join("") + "\n```";
    case "image": {
      const imageExpr = serializeInline(node);
      if (!imageExpr) return "";
      const caption = typeof node.attrs?.caption === "string" ? node.attrs.caption.replace(/\r?\n/g, " ").trim() : "";
      if (!caption) return imageExpr;
      const label = figureLabel ? ` <${figureLabel}>` : "";
      return `#figure(${imageExpr.replace(/^#/, "")}, caption: [${escapeTypstText(caption)}])${label}`;
    }
    case "tocBlock": {
      const title = typeof node.attrs?.title === "string" ? node.attrs.title.trim() : "";
      const hideTitle = Boolean(node.attrs?.hideTitle);
      const depth = Math.max(0, Math.floor(Number(node.attrs?.depth ?? 0)));
      const indent = typeof node.attrs?.indent === "string" ? node.attrs.indent.trim() : "";
      if (!title && !hideTitle && !depth && !indent) return "#outline()";
      const args = [];
      if (title) args.push(`title: [${escapeTypstText(title)}]`);
      else if (hideTitle) args.push("title: none");
      if (depth > 0) args.push(`depth: ${Math.min(6, depth)}`);
      if (indent) args.push(`indent: ${indent}`);
      return `#outline(${args.join(", ")})`;
    }
    case "textBox":
      return serializeTextBox(node);
    case "pageBreak":
      return "#pagebreak()";
    case "bibliographyBlock": {
      const entries = Array.isArray(node.attrs?.entries) ? node.attrs.entries : [];
      const lines = entries.map((e, i) => `${i + 1}. ${escapeTypstText(String(e ?? ""))}`);
      return ["= \u53C2\u8003\u6587\u732E", ...lines].join("\n\n");
    }
    case "typstMath":
    case "typstFootnote":
    case "typstRef":
      return serializeInline(node);
    case "table":
      return tableNeedsFullForm(node) ? serializeTypstTable(node) : serializeSimpleTable(node);
    case "verbatimBlock":
      return String(node.attrs?.source ?? "");
    case "horizontalRule":
      return "#line()";
    default: {
      const kids = node.content ?? [];
      if (kids.length === 0) return node.text ? escapeTypstText(node.text) : "";
      if (kids.every((c) => c.type === "text")) {
        return kids.map((c) => escapeTypstText(c.text ?? "")).join("");
      }
      return kids.map((c) => serializeBlock(c)).join("\n\n");
    }
  }
}
function serializeModelToTypst(preamble, doc) {
  const blocks = doc.content ?? [];
  let hasHeadingRef = false;
  let hasFigureRef = false;
  const detectRef = (n) => {
    try {
      if (n.type === "typstRef") {
        const target = String(n.attrs?.target ?? "");
        if (/^fig-\d+$/.test(target)) hasFigureRef = true;
        else hasHeadingRef = true;
      }
      for (const c of n.content ?? []) detectRef(c);
    } catch {
    }
  };
  detectRef(doc);
  const hasRef = hasHeadingRef || hasFigureRef;
  let hasMath = false;
  const detectMath = (n) => {
    try {
      if (n.type === "typstMath") hasMath = true;
      if (!hasMath) for (const c of n.content ?? []) detectMath(c);
    } catch {
    }
  };
  detectMath(doc);
  const headingLabels = /* @__PURE__ */ new Map();
  if (hasHeadingRef) {
    let seq = 0;
    const assign = (n) => {
      try {
        if (n.type === "heading") {
          seq += 1;
          headingLabels.set(n, `h-${seq}`);
        }
        for (const c of n.content ?? []) assign(c);
      } catch {
      }
    };
    assign(doc);
  }
  const figureLabels = /* @__PURE__ */ new Map();
  if (hasFigureRef) {
    let figSeq = 0;
    const assignFig = (n) => {
      try {
        if (n.type === "image" && typeof n.attrs?.caption === "string" && n.attrs.caption.trim()) {
          figSeq += 1;
          figureLabels.set(n, `fig-${figSeq}`);
        }
        for (const c of n.content ?? []) assignFig(c);
      } catch {
      }
    };
    assignFig(doc);
  }
  const body = blocks.map((block) => {
    try {
      return serializeBlock(block, headingLabels.get(block), figureLabels.get(block));
    } catch {
      try {
        const text = rawText(block);
        return text ? escapeTypstText(text) : "";
      } catch {
        return "";
      }
    }
  }).filter((s) => s.trim().length > 0);
  let pre = [];
  try {
    pre = Array.isArray(preamble) ? preamble : [];
  } catch {
    pre = [];
  }
  if (hasRef) {
    if (!pre.some((l) => l.trim().startsWith("#set heading(") && l.includes("numbering:"))) {
      pre = [...pre, '#set heading(numbering: "1.")'];
    }
  }
  if (hasMath) {
    pre = pre.map((line) => {
      const tuple = /^(\s*font:\s*\()(.*)(\),?)\s*$/.exec(line);
      if (tuple) {
        if (tuple[2].includes("New Computer Modern Math")) return line;
        return `${tuple[1]}${tuple[2]}, "New Computer Modern Math"${tuple[3]}`;
      }
      const single = /^(\s*font:\s*)"([^"]+)"(,?)\s*$/.exec(line);
      if (single) return `${single[1]}("${single[2]}", "New Computer Modern Math")${single[3]}`;
      return line;
    });
    if (!pre.some((l) => l.includes("New Computer Modern Math"))) {
      pre = [...pre, '#set text(font: ("New Computer Modern Math",))'];
    }
  }
  return [...pre, "", body.join("\n\n"), ""].join("\n");
}
function rawText(node) {
  if (typeof node.text === "string") return node.text;
  return (node.content ?? []).map(rawText).join("");
}
function findBalanced(src, start, open, close) {
  if (src[start] !== open) return null;
  let depth = 1;
  let i = start + 1;
  let inner = "";
  while (i < src.length) {
    const c = src[i];
    if (c === "\\" && i + 1 < src.length) {
      inner += c + src[i + 1];
      i += 2;
      continue;
    }
    if (c === '"' && open === "(") {
      inner += c;
      i += 1;
      while (i < src.length) {
        const d = src[i];
        inner += d;
        i += 1;
        if (d === "\\" && i < src.length) {
          inner += src[i];
          i += 1;
          continue;
        }
        if (d === '"') break;
      }
      continue;
    }
    if (c === open) {
      depth += 1;
    } else if (c === close) {
      depth -= 1;
      if (depth === 0) return { inner, end: i + 1 };
    }
    inner += c;
    i += 1;
  }
  return null;
}
function findUnescaped(src, from, needle) {
  let i = from;
  while (i < src.length) {
    if (src[i] === "\\") {
      i += 2;
      continue;
    }
    if (src[i] === needle) return i;
    i += 1;
  }
  return -1;
}
function unescapeTypstText(text) {
  return text.replace(/\\(.)/g, "$1");
}
function unescapeTypstString(text) {
  return text.replace(/\\(.)/g, (_m, c) => {
    if (c === "n") return "\n";
    if (c === "t") return "	";
    if (c === "r") return "\r";
    return c;
  });
}
function parseInline(raw, inherited = []) {
  const nodes = [];
  let buffer = "";
  let i = 0;
  const flush = () => {
    if (!buffer) return;
    const node = { type: "text", text: buffer };
    if (inherited.length > 0) node.marks = inherited.map((m) => ({ ...m, attrs: m.attrs ? { ...m.attrs } : void 0 }));
    nodes.push(node);
    buffer = "";
  };
  const pushInner = (inner, marks) => {
    flush();
    for (const n of parseInline(inner, [...inherited, ...marks])) nodes.push(n);
  };
  while (i < raw.length) {
    const ch = raw[i];
    if (ch === "\\" && raw[i + 1] === "\n") {
      flush();
      nodes.push({ type: "hardBreak" });
      i += 2;
      continue;
    }
    if (ch === "\\" && i + 1 < raw.length) {
      buffer += raw[i + 1];
      i += 2;
      continue;
    }
    const rest = raw.slice(i);
    if (rest.startsWith("#link(")) {
      const paren = findBalanced(raw, i + 5, "(", ")");
      const bracket = paren ? findBalanced(raw, paren.end, "[", "]") : null;
      const href = paren ? /^"((?:\\.|[^"])*)"\s*$/.exec(paren.inner.trim()) : null;
      if (paren && bracket && href) {
        pushInner(bracket.inner, [{ type: "link", attrs: { href: unescapeTypstString(href[1]) } }]);
        i = bracket.end;
        continue;
      }
    }
    if (rest.startsWith("#text(")) {
      const paren = findBalanced(raw, i + 5, "(", ")");
      const bracket = paren ? findBalanced(raw, paren.end, "[", "]") : null;
      if (paren && bracket) {
        const attrs = paren.inner;
        const marks = [];
        const color = /fill:\s*rgb\("((?:\\.|[^"])*)"\)/.exec(attrs);
        const font = /font:\s*"((?:\\.|[^"])*)"\s*(?:,|$)/.exec(attrs);
        const pt = /size:\s*([\d.]+)pt/.exec(attrs);
        const zhArg = /size:\s*zh\(([\d.]+)\)/.exec(attrs);
        if (color) marks.push({ type: "color", attrs: { color: unescapeTypstString(color[1]) } });
        if (font) marks.push({ type: "fontFamily", attrs: { font: unescapeTypstString(font[1]) } });
        if (pt) marks.push({ type: "fontSize", attrs: { pt: Number(pt[1]) } });
        else if (zhArg) marks.push({ type: "fontSize", attrs: { zhArg: Number(zhArg[1]) } });
        pushInner(bracket.inner, marks);
        i = bracket.end;
        continue;
      }
    }
    if (rest.startsWith("#footnote[")) {
      const bracket = findBalanced(raw, i + 9, "[", "]");
      if (bracket) {
        flush();
        nodes.push({ type: "typstFootnote", attrs: { text: unescapeTypstText(bracket.inner) } });
        i = bracket.end;
        continue;
      }
    }
    if (ch === "$") {
      const close = findUnescaped(raw, i + 1, "$");
      if (close > i + 1) {
        flush();
        nodes.push({ type: "typstMath", attrs: { formula: raw.slice(i + 1, close) } });
        i = close + 1;
        continue;
      }
    }
    if (ch === "@") {
      const ref = /^@([A-Za-z0-9_-]+)/.exec(rest);
      if (ref) {
        flush();
        nodes.push({ type: "typstRef", attrs: { target: ref[1], label: ref[1] } });
        i += ref[0].length;
        continue;
      }
    }
    const fnMark = /^#(strong|emph|strike|underline|highlight)\[/.exec(rest);
    if (fnMark) {
      const bracket = findBalanced(raw, i + fnMark[0].length - 1, "[", "]");
      if (bracket) {
        const markType = fnMark[1] === "strong" ? "bold" : fnMark[1] === "emph" ? "italic" : fnMark[1];
        pushInner(bracket.inner, [{ type: markType }]);
        i = bracket.end;
        continue;
      }
    }
    if (ch === "*") {
      const close = findUnescaped(raw, i + 1, "*");
      if (close > i + 1) {
        pushInner(raw.slice(i + 1, close), [{ type: "bold" }]);
        i = close + 1;
        continue;
      }
    }
    if (ch === "_") {
      const close = findUnescaped(raw, i + 1, "_");
      if (close > i + 1) {
        pushInner(raw.slice(i + 1, close), [{ type: "italic" }]);
        i = close + 1;
        continue;
      }
    }
    buffer += ch;
    i += 1;
  }
  flush();
  return nodes.length > 0 ? nodes : [{ type: "text", text: "" }];
}
var PREAMBLE_START = /^\s*#(?:import|set|let|show)\b/;
var INLINE_MARK_START = /^\s*#(?:text\(|underline\[|strike\[|highlight\[|link\(|footnote\[)/;
var INLINE_MATH_START = /^\s*\$[^$\n]+\$/;
var INLINE_REF_START = /^\s*@[A-Za-z0-9_-]+/;
var IMAGE_LINE = /^\s*#?image\(\s*"((?:\\.|[^"])+)"\s*(?:,\s*width:\s*([^)]+?))?\s*\)\s*$/;
var FIGURE_LINE = /^\s*#figure\(\s*(#?image\([^)\n]*\))\s*,\s*caption:\s*\[((?:\\.|[^\]])*)\]\s*\)(?:\s*<([A-Za-z0-9_:-]+)>)?\s*$/;
function isBodyBlockStart(line) {
  if (/^(={1,3}\s|-\s|\+\s|```)/.test(line)) return true;
  if (/^\s*\$/.test(line)) return !INLINE_MATH_START.test(line);
  if (INLINE_REF_START.test(line)) return false;
  if (/^\s*#/.test(line)) return !INLINE_MARK_START.test(line);
  return false;
}
function scanBalancedBlock(lines, start) {
  let depth = 0;
  let quote = null;
  let blockComment = false;
  let firstBlankAfterOpen = -1;
  for (let i = start; i < lines.length; i += 1) {
    const line = lines[i];
    if (i > start && line.trim() === "" && depth > 0 && firstBlankAfterOpen < 0) {
      firstBlankAfterOpen = i;
    }
    if (i === start && /^\s*\/\//.test(line)) return start + 1;
    for (let j = 0; j < line.length; j += 1) {
      const c = line[j];
      if (blockComment) {
        if (c === "*" && line[j + 1] === "/") {
          blockComment = false;
          j += 1;
        }
        continue;
      }
      if (quote) {
        if (c === "\\") {
          j += 1;
          continue;
        }
        if (c === quote) quote = null;
        continue;
      }
      if (c === '"') {
        quote = '"';
        continue;
      }
      if (c === "/" && line[j + 1] === "/") break;
      if (c === "/" && line[j + 1] === "*") {
        blockComment = true;
        j += 1;
        continue;
      }
      if (c === "(" || c === "[" || c === "{") depth += 1;
      else if (c === ")" || c === "]" || c === "}") depth -= 1;
    }
    if (depth <= 0 && !quote && !blockComment) return i + 1;
  }
  return firstBlankAfterOpen > 0 ? firstBlankAfterOpen : lines.length;
}
function validateTypstBalance(source) {
  const stack = [];
  const pairs = { ")": "(", "]": "[", "}": "{" };
  let quote = null;
  let line = 1;
  let blockComment = 0;
  for (let i = 0; i < source.length; i += 1) {
    const c = source[i];
    if (c === "\n") line += 1;
    if (blockComment > 0) {
      if (c === "/" && source[i + 1] === "*") {
        blockComment += 1;
        i += 1;
      } else if (c === "*" && source[i + 1] === "/") {
        blockComment -= 1;
        i += 1;
      }
      continue;
    }
    if (quote) {
      if (c === "\\") {
        i += 1;
        continue;
      }
      if (c === quote) quote = null;
      continue;
    }
    if (c === '"') {
      quote = '"';
      continue;
    }
    if (c === "/" && source[i + 1] === "/") {
      while (i < source.length && source[i] !== "\n") i += 1;
      line += 1;
      continue;
    }
    if (c === "/" && source[i + 1] === "*") {
      blockComment = 1;
      i += 1;
      continue;
    }
    if (c === "(" || c === "[" || c === "{") {
      stack.push({ ch: c, line });
    } else if (c === ")" || c === "]" || c === "}") {
      const top = stack.pop();
      if (!top) return `\u7B2C ${line} \u884C\u51FA\u73B0\u591A\u4F59\u7684 "${c}"`;
      if (top.ch !== pairs[c]) {
        return `\u7B2C ${line} \u884C "${c}" \u4E0E\u7B2C ${top.line} \u884C "${top.ch}" \u4E0D\u5339\u914D\uFF08unclosed delimiter\uFF09`;
      }
    }
  }
  if (quote) return "\u5B57\u7B26\u4E32\u672A\u95ED\u5408\uFF08unclosed string\uFF09";
  if (stack.length > 0) {
    const top = stack[stack.length - 1];
    return `\u7B2C ${top.line} \u884C "${top.ch}" \u672A\u95ED\u5408\uFF08unclosed delimiter\uFF09`;
  }
  return null;
}
function validateGeneratedSource(source) {
  return validateTypstBalance(source);
}
function parseTypstImage(line) {
  const m = IMAGE_LINE.exec(line);
  if (!m) return null;
  const relPath = m[1].replace(/\\\\/g, "\\").replace(/\\"/g, '"');
  if (!relPath || relPath.startsWith("/") || relPath.split(/[\\/]/).includes("..")) return null;
  const attrs = { relPath, src: relPath };
  const width = (m[2] ?? "").trim();
  if (/^\d+(?:\.\d+)?%$/.test(width)) attrs.width = width;
  return { type: "image", attrs };
}
function parseTypstFigure(line) {
  const m = FIGURE_LINE.exec(line);
  if (!m) return null;
  const img = parseTypstImage(m[1]);
  if (!img) return null;
  const caption = unescapeTypstText(m[2]).replace(/\r?\n/g, " ").trim();
  return {
    type: "image",
    attrs: { ...img.attrs, ...caption ? { caption } : {}, ...m[3] ? { refId: m[3] } : {} }
  };
}
async function hydrateImageNodes(doc, resolve) {
  const walk = async (node) => {
    const children = node.content ? await Promise.all(node.content.map(walk)) : void 0;
    if (node.type !== "image") {
      return children ? { ...node, content: children } : node;
    }
    const relPath = typeof node.attrs?.relPath === "string" ? node.attrs.relPath : null;
    const currentSrc = typeof node.attrs?.src === "string" ? node.attrs.src : "";
    if (!relPath || currentSrc.startsWith("data:")) {
      return children ? { ...node, content: children } : node;
    }
    const dataUrl = await resolve(relPath);
    return {
      ...node,
      attrs: { ...node.attrs, src: dataUrl ?? currentSrc },
      ...children ? { content: children } : {}
    };
  };
  return walk(doc);
}
var TABLE_PREFIX_RE = /^#(?:pad\(left:\s*([\d.]+)pt,\s*)?(?:align\((left|center|right),\s*)?table\(/;
function scanParen(text, openIdx) {
  if (text[openIdx] !== "(") return null;
  let depth = 1;
  let i = openIdx + 1;
  while (i < text.length && depth > 0) {
    const c = text[i];
    if (c === "\\") {
      i += 2;
      continue;
    }
    if (c === '"') {
      i += 1;
      while (i < text.length && text[i] !== '"') {
        if (text[i] === "\\") i += 1;
        i += 1;
      }
      i += 1;
      continue;
    }
    if (c === "(") depth += 1;
    else if (c === ")") depth -= 1;
    i += 1;
  }
  if (depth !== 0) return null;
  return { inner: text.slice(openIdx + 1, i - 1), after: i };
}
function scanBracket(text, openIdx) {
  if (text[openIdx] !== "[") return null;
  let depth = 1;
  let i = openIdx + 1;
  while (i < text.length && depth > 0) {
    const c = text[i];
    if (c === "\\") {
      i += 2;
      continue;
    }
    if (c === "[") depth += 1;
    else if (c === "]") depth -= 1;
    i += 1;
  }
  if (depth !== 0) return null;
  return { inner: text.slice(openIdx + 1, i - 1), after: i };
}
function parseLengthPx(raw) {
  const m = /^\s*(-?[\d.]+)\s*(px|pt)?\s*$/.exec(raw);
  if (!m) return null;
  const v = Number(m[1]);
  if (!Number.isFinite(v) || v < 0) return null;
  return m[2] === "pt" ? Math.round(v * (96 / 72) * 100) / 100 : Math.round(v * 100) / 100;
}
function parseCellArgs(args) {
  const attrs = {};
  const colspan = /(?:^|[,(\s])colspan:\s*(\d+)/.exec(args);
  const rowspan = /(?:^|[,(\s])rowspan:\s*(\d+)/.exec(args);
  const width = /(?:^|[,(\s])width:\s*([\d.]+)\s*(px|pt)/.exec(args);
  const align = /(?:^|[,(\s])align:\s*(top|horizon|bottom)/.exec(args);
  if (colspan && Number(colspan[1]) > 1) attrs.colspan = Number(colspan[1]);
  if (rowspan && Number(rowspan[1]) > 1) attrs.rowspan = Number(rowspan[1]);
  if (width) {
    const px = parseLengthPx(`${width[1]}${width[2]}`);
    if (px != null) attrs.colwidth = [px];
  }
  if (align) attrs.verticalAlign = align[1] === "horizon" ? "middle" : align[1];
  return attrs;
}
function parseCellBlocks(inner) {
  if (!inner.trim()) return [{ type: "paragraph", content: [] }];
  const lines = inner.split("\n");
  const blocks = [];
  let para = [];
  const flush = () => {
    if (para.length === 0) return;
    blocks.push({ type: "paragraph", content: parseInline(para.join("\n")) });
    para = [];
  };
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      flush();
      i += 1;
      continue;
    }
    if (/^#?(?:pad\(left:\s*[\d.]+pt,\s*)?(?:align\((?:left|center|right),\s*)?table\(/.test(line.trim().replace(/^#table\(/, "table("))) {
      const table = parseTypstTable(lines, i);
      if (table) {
        flush();
        blocks.push(table.node);
        i = table.next;
        continue;
      }
    }
    if (/^\s*[-+]\s+/.test(line)) {
      const list = parseListBlock(lines, i);
      if (list) {
        flush();
        blocks.push(list.node);
        i = list.next;
        continue;
      }
    }
    para.push(line);
    i += 1;
  }
  flush();
  return blocks.length > 0 ? blocks : [{ type: "paragraph", content: [] }];
}
function parseTypstTable(lines, start) {
  const first = lines[start];
  if (!first || !/^#(?:pad\(left:\s*[\d.]+pt,\s*)?(?:align\((?:left|center|right),\s*)?table\(/.test(first.trimStart())) {
    return null;
  }
  const indentFix = first.length - first.trimStart().length;
  const joined = lines.slice(start, start + 500).join("\n").slice(indentFix);
  const prefix = TABLE_PREFIX_RE.exec(joined);
  if (!prefix) return null;
  const indentPt = prefix[1] ? Number(prefix[1]) : null;
  const tableAlign = prefix[2] ?? null;
  const scanned = scanParen(joined, prefix[0].length - 1);
  if (!scanned) return null;
  const body = scanned.inner;
  const closerCount = (indentPt != null ? 1 : 0) + (tableAlign != null ? 1 : 0);
  let after = joined.slice(scanned.after);
  for (let i = 0; i < closerCount; i += 1) {
    if (!/^\s*\)/.test(after)) return null;
    after = after.replace(/^\s*\)/, "");
  }
  if (after.split("\n")[0].trim().length > 0) return null;
  const consumedLines = joined.slice(0, scanned.after + (joined.slice(scanned.after).length - after.length)).split("\n").length;
  const colSimple = /^\s*columns:\s*(\d+)\s*,/.exec(body);
  const colArray = /^\s*columns:\s*\(([^)]*)\)\s*,/.exec(body);
  let colCount = -1;
  let colWidthsPx = null;
  let argPos = 0;
  if (colSimple) {
    colCount = Number(colSimple[1]);
    argPos = colSimple[0].length;
  } else if (colArray) {
    colWidthsPx = colArray[1].split(",").map((p) => parseLengthPx(p));
    colCount = colWidthsPx.length;
    argPos = colArray[0].length;
  } else {
    return null;
  }
  if (!(colCount >= 1 && colCount <= 50)) return null;
  let tableWidth = null;
  let rowHeightsPt = null;
  for (; ; ) {
    const named = /^\s*(width|rows):\s*/.exec(body.slice(argPos));
    if (!named) break;
    argPos += named[0].length;
    if (named[1] === "width") {
      const val = /^([\d.]+)\s*(px|pt|%)/.exec(body.slice(argPos));
      if (!val) return null;
      tableWidth = { value: Number(val[1]), unit: val[2] };
      argPos += val[0].length;
    } else {
      const rp = scanParen(body, argPos);
      if (!rp) return null;
      rowHeightsPt = rp.inner.split(",").map((p) => {
        const pt = /^\s*([\d.]+)\s*pt\s*$/.exec(p);
        return pt ? Number(pt[1]) : null;
      });
      argPos = rp.after;
    }
    argPos += /^\s*,?/.exec(body.slice(argPos))[0].length;
  }
  const items = [];
  for (; ; ) {
    while (argPos < body.length && /[\s,]/.test(body[argPos])) argPos += 1;
    if (argPos >= body.length) break;
    const rest = body.slice(argPos);
    if (rest.startsWith("table.header(")) {
      argPos += "table.header".length;
      const hp = scanParen(body, argPos);
      if (!hp) return null;
      argPos = hp.after;
      let headerArgs = hp.inner;
      const repeatFalse = /(?:^|[,\s])repeat:\s*false\s*(?:,|$)/.test(headerArgs);
      headerArgs = headerArgs.replace(/(?:^|[,\s])repeat:\s*(?:false|true|auto)\s*(?=,|$)/, "");
      const cells = [];
      let hp2 = 0;
      for (; ; ) {
        while (hp2 < headerArgs.length && /[\s,]/.test(headerArgs[hp2])) hp2 += 1;
        if (hp2 >= headerArgs.length) break;
        if (headerArgs[hp2] === "[") {
          const bp = scanBracket(headerArgs, hp2);
          if (!bp) return null;
          cells.push({ kind: "cell", attrs: {}, content: bp.inner, col: 0, colSpan: 1, rowSpan: 1 });
          hp2 = bp.after;
          continue;
        }
        if (headerArgs.startsWith("table.cell(", hp2)) {
          const cp = scanParen(headerArgs, hp2 + "table.cell".length);
          if (!cp) return null;
          hp2 = cp.after;
          while (hp2 < headerArgs.length && /\s/.test(headerArgs[hp2])) hp2 += 1;
          if (headerArgs[hp2] !== "[") return null;
          const bp = scanBracket(headerArgs, hp2);
          if (!bp) return null;
          const attrs = parseCellArgs(cp.inner);
          cells.push({
            kind: "cell",
            attrs: attrs ?? {},
            content: bp.inner,
            col: 0,
            colSpan: Math.max(1, Number(attrs?.colspan ?? 1)),
            rowSpan: Math.max(1, Number(attrs?.rowspan ?? 1))
          });
          hp2 = bp.after;
          continue;
        }
        return null;
      }
      items.push({ kind: "header", cells, repeatFalse });
      continue;
    }
    if (rest.startsWith("table.cell(")) {
      argPos += "table.cell".length;
      const cp = scanParen(body, argPos);
      if (!cp) return null;
      argPos = cp.after;
      while (argPos < body.length && /\s/.test(body[argPos])) argPos += 1;
      if (body[argPos] !== "[") return null;
      const bp = scanBracket(body, argPos);
      if (!bp) return null;
      argPos = bp.after;
      const attrs = parseCellArgs(cp.inner);
      items.push({
        kind: "cell",
        cells: [
          {
            kind: "cell",
            attrs: attrs ?? {},
            content: bp.inner,
            col: 0,
            colSpan: Math.max(1, Number(attrs?.colspan ?? 1)),
            rowSpan: Math.max(1, Number(attrs?.rowspan ?? 1))
          }
        ],
        repeatFalse: false
      });
      continue;
    }
    if (body[argPos] === "[") {
      const bp = scanBracket(body, argPos);
      if (!bp) return null;
      argPos = bp.after;
      items.push({
        kind: "cell",
        cells: [{ kind: "cell", attrs: {}, content: bp.inner, col: 0, colSpan: 1, rowSpan: 1 }],
        repeatFalse: false
      });
      continue;
    }
    return null;
  }
  if (items.length === 0) return null;
  const occupied = /* @__PURE__ */ new Set();
  const placedRows = [];
  let curRow = 0;
  let curCol = 0;
  let rowHasCells = false;
  const markOcc = (r, c, cs, rsp) => {
    for (let dr = 0; dr < rsp; dr += 1) {
      for (let dc = 0; dc < cs; dc += 1) occupied.add(`${r + dr}:${c + dc}`);
    }
  };
  const place = (entry) => {
    for (; ; ) {
      while (occupied.has(`${curRow}:${curCol}`)) curCol += 1;
      if (curCol + entry.colSpan <= colCount) break;
      if (curCol >= colCount) {
        curRow += 1;
        curCol = 0;
        rowHasCells = false;
        continue;
      }
      return false;
    }
    entry.col = curCol;
    markOcc(curRow, curCol, entry.colSpan, entry.rowSpan);
    while (placedRows.length <= curRow) placedRows.push({ cells: [], header: false, repeatFalse: false });
    if (entry.kind === "header") placedRows[curRow].header = true;
    placedRows[curRow].cells.push(entry);
    curCol += entry.colSpan;
    rowHasCells = true;
    if (curCol >= colCount) {
      curRow += 1;
      curCol = 0;
      rowHasCells = false;
    }
    return true;
  };
  for (const item of items) {
    if (item.kind === "header") {
      if (rowHasCells) {
        curRow += 1;
        curCol = 0;
        rowHasCells = false;
      }
      const headerStartRow = curRow;
      for (const hc of item.cells) {
        const entry = { ...hc, kind: "header" };
        if (!place(entry)) return null;
      }
      if (curCol > 0 || rowHasCells) {
        curRow += 1;
        curCol = 0;
        rowHasCells = false;
      }
      for (let hr = headerStartRow; hr < curRow; hr += 1) {
        if (placedRows[hr]) {
          placedRows[hr].header = true;
          placedRows[hr].repeatFalse = item.repeatFalse;
        }
      }
      continue;
    } else {
      for (const bc of item.cells) {
        if (!place({ ...bc })) return null;
      }
    }
  }
  const rowsOut = [];
  for (let r = 0; r < placedRows.length; r += 1) {
    const bucket = placedRows[r];
    const entries = bucket.cells.slice().sort((a, b) => a.col - b.col);
    if (entries.length === 0) continue;
    const rowCells = entries.map((e) => {
      const attrs = { ...e.attrs };
      if (colWidthsPx) {
        const cw = colWidthsPx.slice(e.col, e.col + e.colSpan);
        if (cw.length > 0 && cw.every((v) => v != null)) attrs.colwidth = cw;
        else delete attrs.colwidth;
      } else if (attrs.colwidth == null) {
        delete attrs.colwidth;
      }
      if (e.rowSpan > 1 && attrs.rowspan == null) attrs.rowspan = e.rowSpan;
      if (e.colSpan > 1 && attrs.colspan == null) attrs.colspan = e.colSpan;
      return {
        type: e.kind === "header" || bucket.header ? "tableHeader" : "tableCell",
        attrs,
        content: parseCellBlocks(e.content)
      };
    });
    const rowAttrs = {};
    const hpt = rowHeightsPt?.[r];
    if (hpt != null) {
      rowAttrs.rowHeightPt = hpt;
      rowAttrs.rowHeightRule = "min";
    }
    if (bucket.header && bucket.repeatFalse) rowAttrs.headerRepeat = false;
    rowsOut.push({
      type: "tableRow",
      ...Object.keys(rowAttrs).length > 0 ? { attrs: rowAttrs } : {},
      content: rowCells
    });
  }
  if (rowsOut.length === 0) return null;
  const nodeAttrs = {};
  if (tableWidth) nodeAttrs.tableWidth = tableWidth;
  if (tableAlign) nodeAttrs.tableAlign = tableAlign;
  if (indentPt != null && indentPt > 0) nodeAttrs.indentLeftPt = indentPt;
  return {
    node: {
      type: "table",
      ...Object.keys(nodeAttrs).length > 0 ? { attrs: nodeAttrs } : {},
      content: rowsOut
    },
    next: start + consumedLines
  };
}
function parseListBlock(lines, start) {
  const first = /^(\s*)([-+])\s+(.*)$/.exec(lines[start]);
  if (!first) return null;
  const baseIndent = first[1].length;
  const marker = first[2];
  const type = marker === "-" ? "bulletList" : "orderedList";
  const items = [];
  let i = start;
  while (i < lines.length) {
    const m = /^(\s*)([-+])\s+(.*)$/.exec(lines[i]);
    if (!m || m[1].length !== baseIndent || m[2] !== marker) break;
    const itemContent = [
      { type: "paragraph", content: parseInline(m[3]) }
    ];
    i += 1;
    while (i < lines.length) {
      const nm = /^(\s*)([-+])\s+/.exec(lines[i]);
      if (!nm || nm[1].length <= baseIndent) break;
      const nested = parseListBlock(lines, i);
      if (!nested) break;
      itemContent.push(nested.node);
      i = nested.next;
    }
    items.push({ type: "listItem", content: itemContent });
  }
  return { node: { type, content: items }, next: i };
}
function parseTypstToModel(source) {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const preamble = [];
  let idx = 0;
  while (idx < lines.length) {
    const line = lines[idx];
    if (line.trim() === "") {
      let next = idx + 1;
      while (next < lines.length && lines[next].trim() === "") next += 1;
      if (next < lines.length && PREAMBLE_START.test(lines[next])) {
        idx = next;
        continue;
      }
      break;
    }
    if (PREAMBLE_START.test(line)) {
      const end = scanBalancedBlock(lines, idx);
      preamble.push(...lines.slice(idx, end));
      idx = end;
      continue;
    }
    break;
  }
  const bodyLines = lines.slice(idx);
  const content = [];
  let unmodeledCount = 0;
  let i = 0;
  let inFence = false;
  let fenceBuf = [];
  while (i < bodyLines.length) {
    const line = bodyLines[i];
    if (line.trim().startsWith("```")) {
      if (!inFence) {
        inFence = true;
        fenceBuf = [line];
      } else {
        fenceBuf.push(line);
        content.push({ type: "verbatimBlock", attrs: { source: fenceBuf.join("\n") } });
        unmodeledCount += 1;
        inFence = false;
      }
      i += 1;
      continue;
    }
    if (inFence) {
      fenceBuf.push(line);
      i += 1;
      continue;
    }
    if (line.trim() === "") {
      i += 1;
      continue;
    }
    const heading = /^(={1,3})\s+(.*?)(?:\s+<([A-Za-z0-9_:-]+)>)?\s*$/.exec(line);
    if (heading) {
      content.push({
        type: "heading",
        attrs: { level: heading[1].length },
        content: parseInline(heading[2])
      });
      i += 1;
      if (heading[1].length === 1 && heading[2].trim() === "\u53C2\u8003\u6587\u732E") {
        const entries = [];
        let j = i;
        while (j < bodyLines.length) {
          if (bodyLines[j].trim() === "") {
            j += 1;
            continue;
          }
          const entry = /^\d+\.\s+(.*)$/.exec(bodyLines[j]);
          if (!entry) break;
          entries.push(unescapeTypstText(entry[1]));
          j += 1;
        }
        if (entries.length > 0) {
          content.push({ type: "bibliographyBlock", attrs: { entries } });
          i = j;
        }
      }
      continue;
    }
    if (/^\s*[-+]\s+/.test(line)) {
      const listBlock = parseListBlock(bodyLines, i);
      if (listBlock) {
        content.push(listBlock.node);
        i = listBlock.next;
        continue;
      }
    }
    const table = parseTypstTable(bodyLines, i);
    if (table) {
      content.push(table.node);
      i = table.next;
      continue;
    }
    const figure = parseTypstFigure(line);
    if (figure) {
      content.push(figure);
      i += 1;
      continue;
    }
    const image = parseTypstImage(line);
    if (image) {
      content.push(image);
      i += 1;
      continue;
    }
    if (/^#outline\(/.test(line.trim())) {
      const inner = /^#outline\((.*)\)\s*$/.exec(line.trim())?.[1] ?? "";
      const attrs = {};
      const titleMatch = /title:\s*\[((?:\\.|[^\]])*)\]/.exec(inner);
      if (titleMatch) attrs.title = unescapeTypstText(titleMatch[1]);
      if (/title:\s*none/.test(inner)) attrs.hideTitle = true;
      const depthMatch = /depth:\s*(\d+)/.exec(inner);
      if (depthMatch) attrs.depth = Number(depthMatch[1]);
      const indentMatch = /indent:\s*([^,)]+)/.exec(inner);
      if (indentMatch) attrs.indent = indentMatch[1].trim();
      content.push({ type: "tocBlock", attrs });
      i += 1;
      continue;
    }
    const textBox = parseTypstTextBox(line);
    if (textBox) {
      content.push(textBox);
      i += 1;
      continue;
    }
    if (line.trim() === "#pagebreak()") {
      content.push({ type: "pageBreak" });
      i += 1;
      continue;
    }
    const soloMath = /^\$([^$\n]+)\$$/.exec(line.trim());
    if (soloMath) {
      content.push({ type: "paragraph", content: [{ type: "typstMath", attrs: { formula: soloMath[1] } }] });
      i += 1;
      continue;
    }
    const isInlineish = (l) => INLINE_MARK_START.test(l) || INLINE_MATH_START.test(l) || INLINE_REF_START.test(l);
    if (/^\s*(#|\$|@)/.test(line) && !isInlineish(line)) {
      const buf = [line];
      i += 1;
      while (i < bodyLines.length && bodyLines[i].trim() !== "" && /^\s*(#|\$|@)/.test(bodyLines[i]) && !isInlineish(bodyLines[i])) {
        buf.push(bodyLines[i]);
        i += 1;
      }
      content.push({ type: "verbatimBlock", attrs: { source: buf.join("\n") } });
      unmodeledCount += 1;
      continue;
    }
    const para = [line];
    i += 1;
    while (i < bodyLines.length && bodyLines[i].trim() !== "" && !isBodyBlockStart(bodyLines[i])) {
      para.push(bodyLines[i]);
      i += 1;
    }
    content.push({ type: "paragraph", content: parseInline(para.join("\n")) });
  }
  if (content.length === 0) {
    content.push({ type: "paragraph" });
  }
  return { preamble, doc: { type: "doc", content }, unmodeledCount };
}
function isValidDocModel(value) {
  if (!value || typeof value !== "object") return false;
  const isNode = (n) => {
    if (!n || typeof n !== "object") return false;
    const node = n;
    if (typeof node.type !== "string" || node.type.length === 0) return false;
    if (node.text !== void 0 && typeof node.text !== "string") return false;
    if (node.content !== void 0 && !Array.isArray(node.content)) return false;
    if (node.marks !== void 0 && !Array.isArray(node.marks)) return false;
    if (Array.isArray(node.content) && !node.content.every(isNode)) return false;
    return true;
  };
  const root = value;
  return root.type === "doc" && Array.isArray(root.content) && root.content.every(isNode);
}
function restoreModelFromSidecar(source, sidecar) {
  const parsed = parseTypstToModel(source);
  const model = sidecar?.model;
  if (isValidDocModel(model)) {
    let cloned = model;
    try {
      cloned = JSON.parse(JSON.stringify(model));
    } catch {
      cloned = model;
    }
    return { preamble: parsed.preamble, doc: cloned, unmodeledCount: 0, fromState: true };
  }
  return { ...parsed, fromState: false };
}
function applyLayoutToPreamble(preamble, options) {
  const joined = preamble.join("\n");
  const mainPage = (preamble ?? []).find((l) => /^\s*#set page\(/.test(l) && !HF_LINE.test(l)) ?? "";
  const pageLine = /#set page\(([^\n]*)\)/.exec(mainPage)?.[1] ?? "";
  const paper = options.paper ?? (/paper:\s*"([^"]+)"/.exec(pageLine)?.[1] ?? "a4");
  const pair = /margin:\s*\(\s*x:\s*([\d.]+)cm\s*,\s*y:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  const detailedExisting = /margin:\s*\(\s*top:\s*([\d.]+)cm\s*,\s*bottom:\s*([\d.]+)cm\s*,\s*left:\s*([\d.]+)cm\s*,\s*right:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  const marginX = options.marginX ?? (pair ? Number(pair[1]) : detailedExisting ? (Number(detailedExisting[3]) + Number(detailedExisting[4])) / 2 : 2.5);
  const marginY = options.marginY ?? (pair ? Number(pair[2]) : detailedExisting ? (Number(detailedExisting[1]) + Number(detailedExisting[2])) / 2 : 2.5);
  const keepDetailed = Boolean(detailedExisting) && options.marginX === void 0 && options.marginY === void 0;
  const marginExpr = keepDetailed && detailedExisting ? `margin: (top: ${detailedExisting[1]}cm, bottom: ${detailedExisting[2]}cm, left: ${detailedExisting[3]}cm, right: ${detailedExisting[4]}cm)` : `margin: (x: ${marginX}cm, y: ${marginY}cm)`;
  const columns = Math.max(1, Math.min(4, options.columns ?? Number(/columns:\s*(\d+)/.exec(pageLine)?.[1] ?? 1)));
  const flipped = options.flipped ?? /flipped:\s*true/.test(pageLine);
  const newPage = `#set page(paper: "${escapeTypstString(toTypstPaper(paper))}"` + (flipped ? ", flipped: true" : "") + (columns > 1 ? `, columns: ${columns}` : "") + `, ${marginExpr})`;
  const parLine = /#set par\(([^\n]*)\)/.exec(joined)?.[1] ?? "";
  const indentMatch = /first-line-indent:\s*\(\s*amount:\s*([\d.]+)em/.exec(parLine);
  const spacingMatch = /spacing:\s*([\d.]+)em/.exec(parLine);
  const indent = options.firstLineIndentEm ?? (indentMatch ? Number(indentMatch[1]) : 2);
  const spacing = options.parSpacingEm ?? (spacingMatch ? Number(spacingMatch[1]) : null);
  const newPar = `#set par(justify: true, first-line-indent: (amount: ${indent}em, all: true)` + (spacing != null ? `, spacing: ${spacing}em` : "") + ")";
  const out = [];
  let replacedPage = false;
  let replacedPar = false;
  for (const line of preamble) {
    if (/^\s*#set page\(/.test(line) && !HF_LINE.test(line)) {
      if (!replacedPage) {
        out.push(newPage);
        replacedPage = true;
      }
      continue;
    }
    if (/^\s*#set par\(/.test(line)) {
      if (!replacedPar) {
        out.push(newPar);
        replacedPar = true;
      }
      continue;
    }
    out.push(line);
  }
  if (!replacedPage) out.push(newPage);
  if (!replacedPar) out.push(newPar);
  return out;
}
var DESIGN_PRESETS = [
  { id: "classic", label: "\u7ECF\u5178\u84DD", headingColor: "#1f4e79", linkColor: "#2b579a" },
  { id: "ink", label: "\u6C34\u58A8", headingColor: "#1f1f1f", linkColor: "#4b5563" },
  { id: "emerald", label: "\u677E\u77F3\u7EFF", headingColor: "#0f5f52", linkColor: "#0d7a68" },
  { id: "crimson", label: "\u6731\u7802", headingColor: "#8c1d1d", linkColor: "#b91c1c" },
  { id: "violet", label: "\u7D2B\u85E4", headingColor: "#4c1d95", linkColor: "#6d28d9" }
];
function applyDesignToPreamble(preamble, presetId) {
  const preset = DESIGN_PRESETS.find((p) => p.id === presetId) ?? DESIGN_PRESETS[0];
  const filtered = preamble.filter(
    (line) => !/^\s*#show heading:\s*set text\(fill:/.test(line) && !/^\s*#show link:\s*set text\(fill:/.test(line)
  );
  return [
    ...filtered,
    `#show heading: set text(fill: rgb("${preset.headingColor}"))`,
    `#show link: set text(fill: rgb("${preset.linkColor}"))`
  ];
}
function designFromPreamble(preamble) {
  const joined = preamble.join("\n");
  const color = /#show heading:\s*set text\(fill:\s*rgb\("([^"]+)"\)\)/.exec(joined)?.[1];
  const found = DESIGN_PRESETS.find((p) => p.headingColor === color);
  return found?.id ?? "classic";
}
function buildSizeOptions() {
  const zh = ZIHAO_OPTIONS.map((o) => ({
    label: `${o.label}\uFF08${o.pt}pt\uFF09`,
    value: `zh:${o.arg}`,
    mode: "zh",
    arg: o.arg,
    pt: o.pt
  }));
  const pts = [5, 5.5, 6.5, 7.5, 8, 9, 10, 10.5, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];
  const ptOptions = pts.filter((pt) => !ZIHAO_OPTIONS.some((o) => o.pt === pt)).map((pt) => ({
    label: `${pt} pt`,
    value: `pt:${pt}`,
    mode: "pt",
    pt
  }));
  return [...zh, ...ptOptions];
}
function readPreambleMarker(preamble, name) {
  const re = new RegExp(`^\\s*#let\\s+${name}\\s*=\\s*"((?:\\\\.|[^"])*)"\\s*$`);
  for (const line of preamble ?? []) {
    const m = re.exec(line);
    if (m) {
      try {
        return JSON.parse(unescapeTypstString(m[1]));
      } catch {
        return null;
      }
    }
  }
  return null;
}
function setPreambleMarker(preamble, name, value) {
  const re = new RegExp(`^\\s*#let\\s+${name}\\s*=`);
  const filtered = (preamble ?? []).filter((l) => !re.test(l));
  if (value == null) return filtered;
  return [...filtered, `#let ${name} = "${escapeTypstString(JSON.stringify(value))}"`];
}
var PAPER_SIZES = [
  { id: "a4", label: "A4\uFF0821 \xD7 29.7 \u5398\u7C73\uFF09", typst: "a4", widthCm: 21, heightCm: 29.7 },
  { id: "a5", label: "A5\uFF0814.8 \xD7 21 \u5398\u7C73\uFF09", typst: "a5", widthCm: 14.8, heightCm: 21 },
  { id: "b5", label: "B5\uFF0817.6 \xD7 25 \u5398\u7C73\uFF09", typst: "iso-b5", widthCm: 17.6, heightCm: 25 },
  { id: "letter", label: "Letter\uFF0821.59 \xD7 27.94 \u5398\u7C73\uFF09", typst: "us-letter", widthCm: 21.59, heightCm: 27.94 },
  { id: "legal", label: "Legal\uFF0821.59 \xD7 35.56 \u5398\u7C73\uFF09", typst: "us-legal", widthCm: 21.59, heightCm: 35.56 },
  { id: "custom", label: "\u81EA\u5B9A\u4E49\u5927\u5C0F", typst: null, widthCm: 21, heightCm: 29.7 }
];
function normalizePaperId(paper) {
  const key = String(paper ?? "").trim().toLowerCase();
  if (key === "iso-b5") return "b5";
  if (key === "us-letter") return "letter";
  if (key === "us-legal" || key === "legal") return "legal";
  if (key === "a4" || key === "a5" || key === "b5" || key === "letter") return key;
  return "a4";
}
function serializeTextBox(node) {
  const text = String(node.attrs?.text ?? "").replace(/\r?\n/g, " ");
  const vertical = Boolean(node.attrs?.vertical);
  const body = vertical ? `#rotate(90deg, reflow: true)[${escapeTypstText(text)}]` : escapeTypstText(text);
  const height = vertical ? ", height: 5em" : "";
  return `#block(width: 100%${height}, inset: 8pt, stroke: 0.5pt + luma(150), radius: 2pt)[${body}]`;
}
var TEXTBOX_LINE = /^\s*#block\(width:\s*100%(?:,\s*height:\s*([\d.]+)em)?,\s*inset:\s*8pt,\s*stroke:\s*0\.5pt \+ luma\(150\),\s*radius:\s*2pt\)\[(.*)\]\s*$/;
function parseTypstTextBox(line) {
  const m = TEXTBOX_LINE.exec(line);
  if (!m) return null;
  let inner = m[2];
  const rotated = /^#rotate\(90deg, reflow: true\)\[(.*)\]$/.exec(inner);
  const vertical = Boolean(rotated);
  if (rotated) inner = rotated[1];
  return { type: "textBox", attrs: { text: unescapeTypstText(inner), vertical, preset: "simple" } };
}
function defaultHeaderFooter() {
  return {
    preset: "blank",
    headerText: "",
    headerLeft: "",
    headerCenter: "",
    headerRight: "",
    footerText: "",
    showPageNumber: false,
    firstPageDifferent: false,
    headerFirst: "",
    footerFirst: "",
    oddEvenDifferent: false,
    headerEven: "",
    footerEven: "",
    headerDistanceCm: 1.25,
    footerDistanceCm: 1.25
  };
}
var HF_MARKER = "typdoc-hf";
var HF_LINE = /^\s*#set page\(header:/;
function hfEscape(value) {
  return escapeTypstText(value.replace(/\r?\n/g, " ").trim());
}
function hfThreeCol(left, center, right) {
  return `grid(columns: (1fr, 1fr, 1fr), align(left)[${hfEscape(left)}], align(center)[${hfEscape(center)}], align(right)[${hfEscape(right)}])`;
}
function hfHeaderNormal(o) {
  if (o.preset === "three-col") return hfThreeCol(o.headerLeft, o.headerCenter, o.headerRight);
  if (o.preset === "border") {
    return `block(width: 100%, stroke: (bottom: 0.5pt + luma(150)), inset: (bottom: 4pt))[${hfEscape(o.headerText)}]`;
  }
  return `[${hfEscape(o.headerText)}]`;
}
function hfPageNumber() {
  return "\u7B2C #counter(page).display() \u9875 / \u5171 #counter(page).final().first() \u9875";
}
function hfFooterNormal(o) {
  const text = o.footerText.trim();
  const pageNo = o.showPageNumber || o.preset === "page-number";
  if (!text && !pageNo) return "[]";
  if (pageNo && text) return `context [${hfEscape(text)}\u3000${hfPageNumber()}]`;
  if (pageNo) return `context [${hfPageNumber()}]`;
  return `[${hfEscape(text)}]`;
}
function hfHasContent(o) {
  return Boolean(
    o.headerText.trim() || o.headerLeft.trim() || o.headerCenter.trim() || o.headerRight.trim() || o.footerText.trim() || o.showPageNumber || o.preset === "page-number" || o.firstPageDifferent || o.oddEvenDifferent
  );
}
function wrapBranch(expr) {
  const e = expr.replace(/^context\s+/, "").trim();
  return e.startsWith("[") ? e : `{ ${e} }`;
}
function buildHeaderFooterTypst(o) {
  const header = hfHeaderNormal(o);
  const footer = hfFooterNormal(o);
  let headerExpr = header;
  let footerExpr = footer;
  if (o.firstPageDifferent && o.oddEvenDifferent) {
    headerExpr = `context { let n = counter(page).get().first(); if n == 1 [${hfEscape(o.headerFirst)}] else if calc.odd(n) ${wrapBranch(header)} else [${hfEscape(o.headerEven)}] }`;
    footerExpr = `context { let n = counter(page).get().first(); if n == 1 [${hfEscape(o.footerFirst)}] else if calc.odd(n) ${wrapBranch(footer)} else [${hfEscape(o.footerEven)}] }`;
  } else if (o.firstPageDifferent) {
    headerExpr = `context { if counter(page).get().first() == 1 [${hfEscape(o.headerFirst)}] else ${wrapBranch(header)} }`;
    footerExpr = `context { if counter(page).get().first() == 1 [${hfEscape(o.footerFirst)}] else ${wrapBranch(footer)} }`;
  } else if (o.oddEvenDifferent) {
    headerExpr = `context { if calc.odd(counter(page).get().first()) ${wrapBranch(header)} else [${hfEscape(o.headerEven)}] }`;
    footerExpr = `context { if calc.odd(counter(page).get().first()) ${wrapBranch(footer)} else [${hfEscape(o.footerEven)}] }`;
  }
  return `#set page(header: ${headerExpr}, footer: ${footerExpr}, header-ascent: ${o.headerDistanceCm}cm, footer-descent: ${o.footerDistanceCm}cm)`;
}
function applyHeaderFooterToPreamble(preamble, options) {
  const cleaned = (preamble ?? []).filter((l) => !HF_LINE.test(l));
  const withMarker = setPreambleMarker(cleaned, HF_MARKER, options);
  if (!hfHasContent(options)) return withMarker;
  return [...withMarker, buildHeaderFooterTypst(options)];
}
function parseHeaderFooterFromPreamble(preamble) {
  const base = defaultHeaderFooter();
  const marker = readPreambleMarker(preamble, HF_MARKER);
  if (marker && typeof marker === "object") {
    return { ...base, ...marker };
  }
  const line = (preamble ?? []).find((l) => HF_LINE.test(l));
  if (!line) return base;
  const next = {
    ...base,
    showPageNumber: line.includes("counter(page)"),
    firstPageDifferent: line.includes("== 1"),
    oddEvenDifferent: line.includes("calc.odd")
  };
  if (line.includes("grid(columns: (1fr, 1fr, 1fr)")) {
    next.preset = "three-col";
    next.headerLeft = /align\(left\)\[((?:\\.|[^\]])*)\]/.exec(line)?.[1]?.replace(/\\(.)/g, "$1") ?? "";
    next.headerCenter = /align\(center\)\[((?:\\.|[^\]])*)\]/.exec(line)?.[1]?.replace(/\\(.)/g, "$1") ?? "";
    next.headerRight = /align\(right\)\[((?:\\.|[^\]])*)\]/.exec(line)?.[1]?.replace(/\\(.)/g, "$1") ?? "";
  } else if (line.includes("stroke: (bottom:")) {
    next.preset = "border";
    next.headerText = /block\([^)]*\)\[((?:\\.|[^\]])*)\]/.exec(line)?.[1]?.replace(/\\(.)/g, "$1") ?? "";
  }
  return next;
}
function defaultPageSetup() {
  return {
    paper: "a4",
    customWidthCm: 21,
    customHeightCm: 29.7,
    orientation: "portrait",
    marginTopCm: 2.54,
    marginBottomCm: 2.54,
    marginLeftCm: 3.18,
    marginRightCm: 3.18,
    gutterCm: 0,
    gutterPosition: "left",
    columns: 1,
    sectionStart: "new-page",
    cancelEndnotes: false,
    verticalAlign: "top",
    lineNumbers: false,
    pageBorders: false,
    textDirection: "horizontal",
    gridType: "none",
    linesPerPage: 42,
    charsPerLine: 39,
    gridLinePitchCm: 0.6,
    charPitchCm: 0.5,
    charSpacePx: 0,
    lineSpacePx: 0,
    drawingGridHorizontalCm: 1,
    drawingGridVerticalCm: 1
  };
}
var PAGE_SETUP_MARKER = "typdoc-page-setup";
function fmtCm(value) {
  const n = Number.isFinite(value) ? Math.max(0, value) : 0;
  return String(Math.round(n * 100) / 100);
}
function effectiveMargins(setup) {
  const g = Math.max(0, Number(setup.gutterCm) || 0);
  return {
    top: Math.max(0, setup.marginTopCm) + (setup.gutterPosition === "top" ? g : 0),
    bottom: Math.max(0, setup.marginBottomCm) + (setup.gutterPosition === "bottom" ? g : 0),
    left: Math.max(0, setup.marginLeftCm) + (setup.gutterPosition === "left" ? g : 0),
    right: Math.max(0, setup.marginRightCm) + (setup.gutterPosition === "right" ? g : 0)
  };
}
function buildPageSetupTypst(setup) {
  const size = PAPER_SIZES.find((p) => p.id === setup.paper) ?? PAPER_SIZES[0];
  const m = effectiveMargins(setup);
  let sizePart;
  if (setup.paper === "custom" || !size.typst) {
    sizePart = `width: ${fmtCm(setup.customWidthCm)}cm, height: ${fmtCm(setup.customHeightCm)}cm`;
  } else {
    sizePart = `paper: "${size.typst}"`;
  }
  const landscape = setup.orientation === "landscape";
  const columns = Math.max(1, Math.min(4, Math.floor(setup.columns) || 1));
  return `#set page(${sizePart}` + (landscape ? ", flipped: true" : "") + (columns > 1 ? `, columns: ${columns}` : "") + `, margin: (top: ${fmtCm(m.top)}cm, bottom: ${fmtCm(m.bottom)}cm, left: ${fmtCm(m.left)}cm, right: ${fmtCm(m.right)}cm))`;
}
function applyPageSetupToPreamble(preamble, setup) {
  const out = [];
  let replaced = false;
  for (const line of preamble ?? []) {
    if (/^\s*#set page\(/.test(line) && !HF_LINE.test(line)) {
      if (!replaced) {
        out.push(buildPageSetupTypst(setup));
        replaced = true;
      }
      continue;
    }
    out.push(line);
  }
  if (!replaced) out.unshift(buildPageSetupTypst(setup));
  return setPreambleMarker(out, PAGE_SETUP_MARKER, setup);
}
function parsePageSetupFromPreamble(preamble) {
  const base = defaultPageSetup();
  const marker = readPreambleMarker(preamble, PAGE_SETUP_MARKER);
  const hasMarker = Boolean(marker && typeof marker === "object");
  const merged = hasMarker ? { ...base, ...marker } : base;
  const joined = (preamble ?? []).filter((l) => !HF_LINE.test(l)).join("\n");
  const pageLine = /#set page\(([^\n]*)\)/.exec(joined)?.[1] ?? "";
  if (!pageLine) return merged;
  const paper = /paper:\s*"([^"]+)"/.exec(pageLine)?.[1];
  const widthCm = /width:\s*([\d.]+)cm/.exec(pageLine)?.[1];
  const heightCm = /height:\s*([\d.]+)cm/.exec(pageLine)?.[1];
  if (paper) merged.paper = normalizePaperId(paper);
  else if (widthCm && heightCm) {
    merged.paper = "custom";
    merged.customWidthCm = Number(widthCm);
    merged.customHeightCm = Number(heightCm);
  }
  merged.orientation = /flipped:\s*true/.test(pageLine) ? "landscape" : "portrait";
  const col = /columns:\s*(\d+)/.exec(pageLine)?.[1];
  if (col) merged.columns = Math.max(1, Math.min(4, Number(col)));
  const detailed = /margin:\s*\(\s*top:\s*([\d.]+)cm\s*,\s*bottom:\s*([\d.]+)cm\s*,\s*left:\s*([\d.]+)cm\s*,\s*right:\s*([\d.]+)cm\s*\)/.exec(pageLine);
  if (detailed) {
    const fromLine = {
      top: Number(detailed[1]),
      bottom: Number(detailed[2]),
      left: Number(detailed[3]),
      right: Number(detailed[4])
    };
    if (hasMarker) {
      const eff = effectiveMargins(merged);
      const same = Math.abs(eff.top - fromLine.top) < 0.011 && Math.abs(eff.bottom - fromLine.bottom) < 0.011 && Math.abs(eff.left - fromLine.left) < 0.011 && Math.abs(eff.right - fromLine.right) < 0.011;
      if (!same) {
        merged.gutterCm = 0;
        merged.marginTopCm = fromLine.top;
        merged.marginBottomCm = fromLine.bottom;
        merged.marginLeftCm = fromLine.left;
        merged.marginRightCm = fromLine.right;
      }
    } else {
      merged.marginTopCm = fromLine.top;
      merged.marginBottomCm = fromLine.bottom;
      merged.marginLeftCm = fromLine.left;
      merged.marginRightCm = fromLine.right;
    }
  } else {
    const pair = /margin:\s*\(\s*x:\s*([\d.]+)cm\s*,\s*y:\s*([\d.]+)cm\s*\)/.exec(pageLine);
    const single = /margin:\s*([\d.]+)cm/.exec(pageLine);
    const mx = pair ? Number(pair[1]) : single ? Number(single[1]) : null;
    const my = pair ? Number(pair[2]) : single ? Number(single[1]) : null;
    if (mx != null && my != null) {
      merged.marginLeftCm = mx;
      merged.marginRightCm = mx;
      merged.marginTopCm = my;
      merged.marginBottomCm = my;
    }
  }
  return merged;
}
function pageSetupToSettingsPatch(setup) {
  const id = normalizePaperId(setup.paper);
  const paper = id === "b5" ? "b5" : id === "letter" ? "letter" : "a4";
  return {
    paper,
    marginX: Math.round((setup.marginLeftCm + setup.marginRightCm) / 2 * 100) / 100,
    marginY: Math.round((setup.marginTopCm + setup.marginBottomCm) / 2 * 100) / 100
  };
}
var STYLES_MARKER = "typdoc-styles";
function applyStyleDefsToPreamble(preamble, defs) {
  return setPreambleMarker(preamble, STYLES_MARKER, defs.length > 0 ? defs : null);
}
function parseStyleDefsFromPreamble(preamble) {
  const marker = readPreambleMarker(preamble, STYLES_MARKER);
  if (!Array.isArray(marker)) return [];
  return marker.filter(
    (d) => Boolean(d) && typeof d === "object" && typeof d.id === "string" && typeof d.label === "string"
  );
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DESIGN_PRESETS,
  PAPER_SIZES,
  applyDesignToPreamble,
  applyHeaderFooterToPreamble,
  applyLayoutToPreamble,
  applyPageSetupToPreamble,
  applySettingsToPreamble,
  applyStyleDefsToPreamble,
  buildHeaderFooterTypst,
  buildPageSetupTypst,
  buildSizeOptions,
  defaultHeaderFooter,
  defaultPageSetup,
  designFromPreamble,
  documentTypographyFromPreamble,
  effectiveMargins,
  escapeTypstText,
  hydrateImageNodes,
  isValidDocModel,
  normalizePaperId,
  pageSetupToSettingsPatch,
  parseHeaderFooterFromPreamble,
  parsePageSetupFromPreamble,
  parseStyleDefsFromPreamble,
  parseTypstImage,
  parseTypstTextBox,
  parseTypstToModel,
  preambleFromSettings,
  readPreambleMarker,
  restoreModelFromSidecar,
  sanitizePreambleFonts,
  serializeInline,
  serializeModelToTypst,
  serializeTextBox,
  setPreambleMarker,
  toTypstPaper,
  validateGeneratedSource,
  validateTypstBalance
});

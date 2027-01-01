import type { Settings } from './types';

export const APP_VERSION = '0.1.12';
export const APP_AUTHOR = 'Zhou Michael';
export const LICENSE_NAME = 'BSL 1.1 + 保留署名条款';
export const SETTINGS_STORAGE_KEY = 'typdoc.settings.v1';

/** 中文字号表，参数与 pointless-size 0.1.3 的 zh() 保持一致。 */
export interface ZihaoOption {
  label: string;
  arg: number;
  pt: number;
}

export const ZIHAO_OPTIONS: ZihaoOption[] = [
  { label: '初号', arg: 0, pt: 42 },
  { label: '小初', arg: 0.5, pt: 36 },
  { label: '一号', arg: 1, pt: 26 },
  { label: '小一', arg: 1.5, pt: 24 },
  { label: '二号', arg: 2, pt: 22 },
  { label: '小二', arg: 2.5, pt: 18 },
  { label: '三号', arg: 3, pt: 16 },
  { label: '小三', arg: 3.5, pt: 15 },
  { label: '四号', arg: 4, pt: 14 },
  { label: '小四', arg: 4.5, pt: 12 },
  { label: '五号', arg: 5, pt: 10.5 },
  { label: '小五', arg: 5.5, pt: 9 },
  { label: '六号', arg: 6, pt: 7.5 },
  { label: '小六', arg: 6.5, pt: 6.5 },
  { label: '七号', arg: 7, pt: 5.5 },
  { label: '八号', arg: 8, pt: 5 },
];

/** 默认中文字体的回退链。 */
export const FALLBACK_FONTS = ['SimSun', 'Noto Serif CJK SC'] as const;

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  language: 'zh-CN',
  defaultFont: 'DengXian',
  defaultFontSizeArg: 5,
  paper: 'a4',
  marginX: 2.5,
  marginY: 2.5,
  showNavPanel: true,
  showRuler: true,
  showPageList: true,
  showStatusBar: true,
  canvasZoom: 100,
  autoSave: true,
  autoSaveIntervalSec: 300,
  recentFilesLimit: 10,
  typzTempDir: '',
  openPdfAfterExport: false,
  autoSnapshot: true,
  snapshotLimit: 20,
  autoUpdateCheck: true,
  tableInsertRemember: false,
  tableInsertCols: 3,
  tableInsertRows: 3,
  tableInsertAutofit: 'fixed-auto',
};

export function formatZihaoLabel(arg: number): string {
  const found = ZIHAO_OPTIONS.find((o) => o.arg === arg);
  return found ? `${found.label}（${found.pt}pt）` : `zh(${arg})`;
}

function escapeTypstString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/**
 * 生成干净、可独立编译的新建文档默认 Typst 源码。
 * 字号使用 pointless-size 的 zh()，默认 zh(5) 即五号 10.5pt。
 */
/** v0.1.11 W4：默认 preamble 行（供 docx 导入等非空白文档场景复用）。 */
export function buildDefaultPreambleLines(title: string, settings: Settings): string[] {
  const fontChain = [settings.defaultFont, ...FALLBACK_FONTS.filter((f) => f !== settings.defaultFont)];
  const fontTuple = fontChain.map((f) => `"${escapeTypstString(f)}"`).join(', ');
  const safeTitle = escapeTypstString(title);
  return [
    '#import "@preview/pointless-size:0.1.3": zh, zihao',
    `#set document(title: "${safeTitle}")`,
    `#set page(paper: "${settings.paper === 'b5' ? 'iso-b5' : settings.paper === 'letter' ? 'us-letter' : settings.paper}", margin: (x: ${settings.marginX}cm, y: ${settings.marginY}cm))`,
    '#set text(',
    `  font: (${fontTuple}),`,
    '  lang: "zh",',
    '  region: "CN",',
    `  size: zh(${settings.defaultFontSizeArg}),`,
    ')',
    '#set par(justify: true, first-line-indent: (amount: 2em, all: true))',
  ];
}

export function buildDefaultTypstSource(title: string, settings: Settings): string {
  return [...buildDefaultPreambleLines(title, settings), '', `= ${title}`, '', '在这里开始输入正文。', ''].join('\n');
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

import type { ThemeMode } from '../theme/themes';

/** 应用配置：持久化到本机应用配置目录，不写入 .typ/.typz。 */
export interface Settings {
  theme: ThemeMode;
  language: 'zh-CN';
  /** 新建文档默认中文字体（Typst 字体名，默认 DengXian）。 */
  defaultFont: string;
  /** pointless-size 的 zh() 参数：5 = 五号(10.5pt)。 */
  defaultFontSizeArg: number;
  paper: 'a4' | 'b5' | 'letter';
  marginX: number; // cm
  marginY: number; // cm
  showNavPanel: boolean;
  showRuler: boolean;
  showPageList: boolean;
  showStatusBar: boolean;
  canvasZoom: number; // %
  autoSave: boolean;
  autoSaveIntervalSec: number;
  recentFilesLimit: number;
  /** 留空表示使用系统临时目录。 */
  typzTempDir: string;
  openPdfAfterExport: boolean;
}

export interface RecentFile {
  id: string;
  name: string;
  path: string;
  modifiedAt: string; // ISO 8601
  format: 'typ' | 'typz';
}

export interface CommentItem {
  id: string;
  quote: string;
  body: string;
  createdAt: string;
}

export interface SuggestionItem {
  id: string;
  kind: 'insert' | 'delete';
  text: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface SidecarData {
  version: 1;
  comments: CommentItem[];
  suggestions: SuggestionItem[];
  editorState?: {
    mode?: 'edit' | 'review' | 'view';
    font?: string;
    sizeArg?: number;
  };
}

export interface DocumentFile {
  name: string;
  path: string;
  format: 'typ' | 'typz';
  content: string;
  modifiedAt: string;
  sidecar?: SidecarData | null;
  assetsDir?: string | null;
}

export interface ShortcutItem {
  keys: string;
  action: string;
}

export interface CompileResult {
  ok: boolean;
  svg: string | null;
  diagnostics: string[];
  pageCount: number;
}

export interface ImageAsset {
  relPath: string;
  dataUrl: string;
}

/**
 * 统一命令适配层：Tauri 运行时走 tauriAdapter（invoke），
 * 浏览器 npm run dev 走 mockAdapter（localStorage 持久化）。
 */
export interface TypDocBridge {
  loadSettings(): Promise<Settings>;
  saveSettings(settings: Settings): Promise<void>;
  listSystemFonts(): Promise<string[]>;
  listRecentFiles(): Promise<RecentFile[]>;
  clearRecentFiles(): Promise<void>;
  createBlankDocument(): Promise<DocumentFile>;
  openDocument(path: string): Promise<DocumentFile>;
  saveDocument(doc: DocumentFile): Promise<DocumentFile>;
  getShortcuts(): Promise<ShortcutItem[]>;
  /** 调用系统原生打开对话框；取消时返回 null。 */
  pickDocument(): Promise<DocumentFile | null>;
  pickSavePath(defaultName: string, extension: string): Promise<string | null>;
  compilePreview(source: string, assetsDir?: string | null): Promise<CompileResult>;
  exportPdf(source: string, targetPath: string, assetsDir?: string | null): Promise<{ path: string; bytes: number }>;
  openInShell(path: string): Promise<void>;
  pickImageAsset(assetsDir?: string | null): Promise<ImageAsset | null>;
}

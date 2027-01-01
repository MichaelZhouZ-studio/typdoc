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
  autoSnapshot: boolean;
  snapshotLimit: number;
  /** v0.1.9：「为新表格记忆此尺寸」——插入表格默认值（存应用设置，不进 .typz）。 */
  tableInsertRemember: boolean;
  tableInsertCols: number;
  tableInsertRows: number;
  tableInsertAutofit: string;
  /** v0.1.12：启动时自动静默检查更新（3s 延迟、不阻塞、不弹窗）。 */
  autoUpdateCheck: boolean;
}

export interface RecentFile {
  id: string;
  name: string;
  path: string;
  modifiedAt: string; // ISO 8601
  format: 'typ' | 'typz';
}

export interface TextAnchorSpan {
  before: string;
  after: string;
}

export interface CommentItem {
  id: string;
  quote: string;
  body: string;
  createdAt: string;
  author?: string;
  updatedAt?: string;
  /** 保存时的前后文锚点，重开 .typz 时据此恢复正文高亮。 */
  anchor?: TextAnchorSpan;
}

export interface SuggestionItem {
  id: string;
  kind: 'insert' | 'delete';
  text: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
  author?: string;
  /** 保存时的前后文锚点（未决修订重开时恢复下划线/删除线）。 */
  anchor?: TextAnchorSpan;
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
  /** 双路径恢复：TypDoc 自己保存的 .typz 附带完整 TipTap JSON 快照，重开时精确恢复正文；不写入 main.typ。 */
  model?: unknown;
  /** Rust 打开 .typz 时检测到 main.typ 的 ZIP 时间晚于 state.json（外部手工改过正文）时标记。 */
  mainTypNewer?: boolean;
}

export interface DocumentFile {
  name: string;
  path: string;
  format: 'typ' | 'typz';
  content: string;
  modifiedAt: string;
  sidecar?: SidecarData | null;
  assetsDir?: string | null;
  /** 暂存草稿：不进入最近文件；关闭窗口时询问保存 / 不保存 / 取消。 */
  isDraft?: boolean;
}

export interface DraftInfo {
  id: string;
  title: string;
  modifiedAt: string;
  path: string;
  /** 是否已被「稍后处理」持久忽略 */
  ignored?: boolean;
}

export interface SnapshotInfo {
  id: string;
  createdAt: string;
  bytes: number;
  hasSidecar: boolean;
}

export interface SnapshotContent {
  mainTyp: string;
  stateJson: string | null;
}

/** EditorPage 向 App 注册的关闭/恢复钩子，供 Word 式保存询问与快照还原使用。 */
export interface EditorGuard {
  isDirty: () => boolean;
  getState: () => { content: string; sidecar: SidecarData | null };
  discard: () => void;
  loadContent: (content: string, sidecar: SidecarData | null) => void;
}

export interface ShortcutItem {
  keys: string;
  action: string;
}

export interface CompileResult {
  ok: boolean;
  svg: string | null;
  /** 兼容字段：errors + warnings 合并文本。 */
  diagnostics: string[];
  /** 编译错误；非空时 ok 必为 false，预览必须保留上次成功结果。 */
  errors?: string[];
  /** 不阻断编译的 Typst 警告（例如字体提示）。 */
  warnings?: string[];
  pageCount: number;
}

export interface PageRender {
  index: number;
  /** 单页真实 Typst SVG（不带外边距） */
  svg: string;
  widthPt: number;
  heightPt: number;
}

/** v0.1.8 测量驱动布局：单行文字基线（pt，自页面顶部）+ 字号（pt）。 */
export interface BaselineMetric {
  baselinePt: number;
  sizePt: number;
  /** v0.1.9：该行最左文字 x（pt，自页面左边起）；旧版本无此字段。 */
  xPt?: number;
}

/** v0.1.8 测量驱动布局：第 1 页版面度量（由 compile_pages 同一次编译产出）。 */
export interface PageMetrics {
  widthPt: number;
  heightPt: number;
  baselines: BaselineMetric[];
}

/** 阶段 B：真实 Typst 逐页渲染结果（compile_pages）。 */
export interface CompilePagesResult {
  ok: boolean;
  pages: PageRender[];
  errors: string[];
  warnings: string[];
  pageCount: number;
  elapsedMs: number;
  /** 页数超过渲染上限时为 true（只渲染前 N 页）。 */
  truncated: boolean;
  /** v0.1.8：第 1 页真实版面度量（失败或无内容时为 null/缺省）；仅用于 CSS 变量校准。 */
  metrics?: PageMetrics | null;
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
  /** v0.1.12 P0-3：只选路径不打开（typ/typz/docx），前端按扩展名路由。 */
  pickDocumentPath(): Promise<string | null>;
  pickSavePath(defaultName: string, extension: string): Promise<string | null>;
  compilePreview(source: string, assetsDir?: string | null): Promise<CompileResult>;
  /** 阶段 B：逐页真实渲染（页面几何 + 单页 SVG）。 */
  compilePages(source: string, assetsDir?: string | null): Promise<CompilePagesResult>;
  exportPdf(source: string, targetPath: string, assetsDir?: string | null): Promise<{ path: string; bytes: number }>;
  exportSvgPreview(source: string, targetPath: string, assetsDir?: string | null): Promise<string>;
  openInShell(path: string): Promise<void>;
  pickImageAsset(assetsDir?: string | null): Promise<ImageAsset | null>;
  /** 粘贴图片：把 base64 data URL 写入 assets/ 并返回 relPath。 */
  saveImageData(assetsDir: string, dataBase64: string, extension: string): Promise<ImageAsset>;
  /** 重开文档后按 relPath 还原图片 data URL；找不到时返回 null。 */
  readImageAsset(assetsDir: string | null, relPath: string): Promise<ImageAsset | null>;
  /** 另存为 / 将暂存草稿转为正式文件；规范目标后缀为 .typz 或 .typ。 */
  saveDocumentAs(targetPath: string, doc: DocumentFile): Promise<DocumentFile>;
  /** 恢复异常退出留下的暂存草稿。 */
  openDraft(draftId: string): Promise<DocumentFile>;
  /** 删除暂存草稿目录（关闭时「不保存」）。 */
  deleteDraft(draftId: string): Promise<void>;
  /** 应用异常退出后残留的暂存草稿，用于启动恢复提示。 */
  listRecoverableDrafts(): Promise<DraftInfo[]>;
  listAllDrafts(): Promise<DraftInfo[]>;
  dismissDraft(draftId: string): Promise<void>;
  dismissAllDrafts(): Promise<void>;
  deleteAllDrafts(): Promise<number>;
  takeStartupFile(): Promise<string | null>;
  /** 单实例转发早到兜底（v0.1.6）：取走监听注册前到达的打开请求。 */
  takePendingOpen(): Promise<string | null>;
  /** 清空关闭确认标记并允许窗口真正退出。 */
  confirmClose(): Promise<void>;
  createSnapshot(
    docKey: string,
    source: string,
    sidecar: SidecarData | null,
    assetsDir?: string | null,
  ): Promise<SnapshotInfo | null>;
  listSnapshots(docKey: string): Promise<SnapshotInfo[]>;
  readSnapshot(docKey: string, id: string): Promise<SnapshotContent>;
  restoreSnapshot(
    docKey: string,
    id: string,
    currentSource: string,
    currentSidecar: SidecarData | null,
    assetsDir?: string | null,
  ): Promise<SnapshotContent>;
  cleanupSnapshots(docKey?: string | null): Promise<number>;
  /** 基于 Typst PDF 导出生成系统打印用的 PDF 路径。 */
  preparePrintPdf(source: string, assetsDir?: string | null): Promise<string>;
  /** v0.1.10 应用内更新：对单一更新源检查（多源回退/锁源编排在前端 updaterSources.ts）。 */
  updaterCheckSource(endpoint: string, mirrorPrefix: string | null, timeoutSecs: number): Promise<UpdaterCheckResult>;
  /** v0.1.10 应用内更新：下载并安装已检查到的更新（下载/验签失败抛错，前端换源重试）。 */
  updaterInstall(): Promise<void>;
  /** v0.1.11 W4：打开 .docx 选择对话框；取消返回 null。 */
  pickDocxDocument(): Promise<string | null>;
  /** v0.1.11 W4：导入 .docx → 模型 JSON + 转换报告。 */
  docxImport(docxPath: string): Promise<DocxImportResult>;
  /** v0.1.11 W4：导出模型 JSON → .docx + 转换报告。 */
  docxExport(targetPath: string, model: unknown, assetsDir: string | null, pageSetup: DocxPageSetup | null): Promise<DocxExportResult>;
}

/** v0.1.11 W4：docx 转换报告（Rust ConversionReport）。 */
export interface ConversionReport {
  direction: string;
  totalBlocks: number;
  converted: number;
  degraded: number;
  dropped: number;
  issues: { severity: string; kind: string; where: string; message: string }[];
}

export interface DocxImportResult {
  docName: string;
  model: unknown;
  assetsDir: string | null;
  pageSetup: { paperId: string; widthCm: number; heightCm: number; margin: Record<string, number> } | null;
  report: ConversionReport;
}

export interface DocxExportResult {
  path: string;
  bytes: number;
  report: ConversionReport;
}

/** v0.1.11 W4：导出时的页面设置（cm）与页眉页脚存在标记。 */
export interface DocxPageSetup {
  widthCm?: number;
  heightCm?: number;
  marginTopCm?: number;
  marginBottomCm?: number;
  marginLeftCm?: number;
  marginRightCm?: number;
  hasHeaderFooter?: boolean;
}

/** 单源更新检查结果（对应 Rust `typdoc_updater_check_source`）。 */
export interface UpdaterCheckResult {
  updateAvailable: boolean;
  currentVersion: string;
  version?: string | null;
  notes?: string | null;
  sourceUsed: string;
  error?: string | null;
}

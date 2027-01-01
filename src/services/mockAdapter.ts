import { buildDefaultTypstSource, DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from './defaults';
import type {
  CompilePagesResult,
  CompileResult,
  DocumentFile,
  ImageAsset,
  RecentFile,
  Settings,
  ShortcutItem,
  TypDocBridge,
  UpdaterCheckResult,
  DocxImportResult,
  DocxExportResult,
} from './types';

const RECENT_KEY = 'typdoc.recent.v1';
const DOCS_KEY = 'typdoc.docs.v1';
const VIRTUAL_ROOT = 'C:\\Users\\Zhou Michael\\Documents\\TypDoc';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}

function readArray<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function writeJson(key: string, value: unknown): void {
  localStorage.setItem(key, JSON.stringify(value));
}

function now(): string {
  return new Date().toISOString();
}

function toRecent(doc: DocumentFile): RecentFile {
  return {
    id: doc.path,
    name: doc.name,
    path: doc.path,
    modifiedAt: doc.modifiedAt,
    format: doc.format,
  };
}

function upsertRecent(recent: RecentFile[], doc: DocumentFile, limit: number): RecentFile[] {
  const entry = toRecent(doc);
  return [entry, ...recent.filter((r) => r.path !== doc.path)].slice(0, Math.max(1, limit));
}

/** 首次启动时放入两份示例文档，便于直接体验最近文件列表与打开流程。 */
function seedDocuments(settings: Settings): { docs: Record<string, DocumentFile>; recent: RecentFile[] } {
  let docs = readArray<DocumentFile>(DOCS_KEY).reduce<Record<string, DocumentFile>>((acc, doc) => {
    if (doc && typeof doc.path === 'string') acc[doc.path] = doc;
    return acc;
  }, {});
  let recent = readArray<RecentFile>(RECENT_KEY);
  if (recent.length > 0) return { docs, recent };

  const samples: DocumentFile[] = [
    {
      name: '中文排版说明.typ',
      path: `${VIRTUAL_ROOT}\\中文排版说明.typ`,
      format: 'typ',
      modifiedAt: new Date(Date.now() - 3600 * 1000).toISOString(),
      content: buildDefaultTypstSource('中文排版说明', settings),
    },
    {
      name: '读书笔记.typ',
      path: `${VIRTUAL_ROOT}\\读书笔记.typ`,
      format: 'typ',
      modifiedAt: new Date(Date.now() - 86400 * 1000).toISOString(),
      content: buildDefaultTypstSource('读书笔记', settings),
    },
  ];
  for (const doc of samples) docs[doc.path] = doc;
  recent = samples.map(toRecent);
  writeJson(DOCS_KEY, samples);
  writeJson(RECENT_KEY, recent);
  return { docs, recent };
}

/** 浏览器开发态 mock：全部数据只存于本机 localStorage，不上传任何外部服务。 */
export function createMockAdapter(): TypDocBridge {
  return {
    async loadSettings(): Promise<Settings> {
      return readJson<Settings>(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS);
    },

    async saveSettings(settings: Settings): Promise<void> {
      writeJson(SETTINGS_STORAGE_KEY, settings);
    },

    async listSystemFonts(): Promise<string[]> {
      // 第 2 步将由 Rust 侧 list_system_fonts() 真实枚举 Windows 系统字体。
      return [
        'DengXian',
        'SimSun',
        'Microsoft YaHei',
        'SimHei',
        'KaiTi',
        'FangSong',
        'Noto Serif CJK SC',
      ];
    },

    async listRecentFiles(): Promise<RecentFile[]> {
      const settings = readJson<Settings>(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS);
      seedDocuments(settings);
      return readArray<RecentFile>(RECENT_KEY).slice(0, Math.max(1, settings.recentFilesLimit));
    },

    async clearRecentFiles(): Promise<void> {
      writeJson(RECENT_KEY, []);
    },

    async createBlankDocument(): Promise<DocumentFile> {
      const settings = readJson<Settings>(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS);
      const recent = await this.listRecentFiles();
      let index = 1;
      let name = '未命名文档.typ';
      while (recent.some((r) => r.name === name)) {
        index += 1;
        name = `未命名文档 ${index}.typ`;
      }
      const title = name.replace(/\.typ$/, '');
      const doc: DocumentFile = {
        name,
        path: `${VIRTUAL_ROOT}\\${name}`,
        format: 'typ',
        content: buildDefaultTypstSource(title, settings),
        modifiedAt: now(),
      };
      const docs = readArray<DocumentFile>(DOCS_KEY).filter((d) => d.path !== doc.path);
      writeJson(DOCS_KEY, [...docs, doc]);
      writeJson(RECENT_KEY, upsertRecent(recent, doc, settings.recentFilesLimit));
      return doc;
    },

    async openDocument(path: string): Promise<DocumentFile> {
      const docs = readArray<DocumentFile>(DOCS_KEY);
      const found = docs.find((d) => d.path === path);
      if (found) return found;
      if (path.toLowerCase().endsWith('.typz')) {
        throw new Error('.typz 解压与读写由第 2 步 Rust 命令层实现（当前前端 mock 仅支持 .typ）');
      }
      throw new Error(`未找到文档：${path}`);
    },

    async saveDocument(doc: DocumentFile): Promise<DocumentFile> {
      const settings = readJson<Settings>(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS);
      const updated: DocumentFile = { ...doc, modifiedAt: now() };
      const docs = readArray<DocumentFile>(DOCS_KEY).filter((d) => d.path !== updated.path);
      writeJson(DOCS_KEY, [...docs, updated]);
      writeJson(RECENT_KEY, upsertRecent(readArray<RecentFile>(RECENT_KEY), updated, settings.recentFilesLimit));
      return updated;
    },

    async getShortcuts(): Promise<ShortcutItem[]> {
      return [
        { keys: 'Ctrl + N', action: '新建空白文档（规划）' },
        { keys: 'Ctrl + O', action: '打开文档（规划）' },
        { keys: 'Ctrl + S', action: '保存文档（规划）' },
        { keys: 'Ctrl + ,', action: '打开选项（规划）' },
        { keys: 'Alt + F4', action: '退出应用' },
      ];
    },

    async pickDocument(): Promise<DocumentFile | null> {
      // 浏览器 mock 无原生文件对话框；正式桌面运行时使用 tauriAdapter。
      return null;
    },

    async pickDocumentPath(): Promise<string | null> {
      return null;
    },

    async pickSavePath(): Promise<string | null> {
      return null;
    },

    async saveImageData(_assetsDir: string, dataBase64: string, extension: string): Promise<ImageAsset> {
      const rel = `assets/pasted.${extension}`;
      return { relPath: rel, dataUrl: dataBase64 };
    },

    async compilePages(): Promise<CompilePagesResult> {
      // 浏览器 mock 无 Rust 编译器：不提供真实分页，画布回退到 CSS 几何。
      return { ok: true, pages: [], errors: [], warnings: [], pageCount: 1, elapsedMs: 0, truncated: false, metrics: null };
    },

    async compilePreview(): Promise<CompileResult> {
      return {
        ok: true,
        svg: null,
        diagnostics: ['浏览器开发态使用图形画布；真实 Typst 编译与预览请在 Tauri 桌面版运行。'],
        pageCount: 1,
      };
    },

    async exportPdf(): Promise<{ path: string; bytes: number }> {
      throw new Error('PDF 导出需要 Tauri 桌面版（真实 Typst 编译器）');
    },

    async exportSvgPreview(): Promise<string> {
      throw new Error('SVG 导出需要 Tauri 桌面版（真实 Typst 编译器）');
    },

    async openInShell(): Promise<void> {
      // 浏览器态不可打开外部程序。
    },

    async pickImageAsset(): Promise<ImageAsset | null> {
      return null;
    },

    async readImageAsset(_assetsDir: string | null, _relPath: string): Promise<ImageAsset | null> {
      return null;
    },

    async saveDocumentAs(targetPath: string, doc: DocumentFile): Promise<DocumentFile> {
      const settings = readJson<Settings>(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS);
      const updated: DocumentFile = {
        ...doc,
        name: targetPath.split(/[\\/]/).pop() ?? targetPath,
        path: targetPath,
        format: targetPath.toLowerCase().endsWith('.typ') ? 'typ' : 'typz',
        isDraft: false,
        modifiedAt: now(),
      };
      const docs = readArray<DocumentFile>(DOCS_KEY).filter((d) => d.path !== updated.path);
      writeJson(DOCS_KEY, [...docs, updated]);
      writeJson(RECENT_KEY, upsertRecent(readArray<RecentFile>(RECENT_KEY), updated, settings.recentFilesLimit));
      return updated;
    },

    async openDraft(): Promise<DocumentFile> {
      throw new Error('浏览器开发态没有真实草稿目录');
    },

    async deleteDraft(): Promise<void> {
      // 浏览器 mock 无真实草稿目录。
    },

    async listRecoverableDrafts() {
      return [];
    },

    async listAllDrafts() {
      return [];
    },

    async dismissDraft() {
      // 浏览器 mock 无真实草稿目录。
    },

    async dismissAllDrafts() {
      // 浏览器 mock 无真实草稿目录。
    },

    async deleteAllDrafts() {
      return 0;
    },

    async takePendingOpen(): Promise<string | null> {
      return null;
    },

    async takeStartupFile() {
      return null;
    },

    async confirmClose(): Promise<void> {
      // 浏览器态无需窗口关闭许可。
    },

    async createSnapshot() {
      return { id: 'mock', createdAt: now(), bytes: 0, hasSidecar: false };
    },

    async listSnapshots() {
      return [];
    },

    async readSnapshot() {
      return { mainTyp: '', stateJson: null };
    },

    async restoreSnapshot() {
      return { mainTyp: '', stateJson: null };
    },

    async cleanupSnapshots() {
      return 0;
    },

    async preparePrintPdf(): Promise<string> {
      throw new Error('打印 PDF 需要 Tauri 桌面版（真实 Typst 编译器）');
    },

    async updaterCheckSource(): Promise<UpdaterCheckResult> {
      // 浏览器离线调试：无更新可用
      return { updateAvailable: false, currentVersion: '0.1.11', version: null, notes: null, sourceUsed: 'mock', error: null };
    },

    async updaterInstall(): Promise<void> {
      throw new Error('应用内更新需要 Tauri 桌面版');
    },

    async pickDocxDocument(): Promise<string | null> {
      throw new Error('docx 互操作需要 Tauri 桌面版');
    },

    async docxImport(): Promise<DocxImportResult> {
      throw new Error('docx 互操作需要 Tauri 桌面版');
    },

    async docxExport(): Promise<DocxExportResult> {
      throw new Error('docx 互操作需要 Tauri 桌面版');
    },
  };
}

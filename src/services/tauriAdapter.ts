import { invoke } from '@tauri-apps/api/core';
import type {
  CompileResult,
  DocumentFile,
  ImageAsset,
  RecentFile,
  Settings,
  ShortcutItem,
  TypDocBridge,
} from './types';

/** 对接 src-tauri/src/commands/ 中注册的原生命令。 */
export function createTauriAdapter(): TypDocBridge {
  return {
    loadSettings: () => invoke<Settings>('load_settings'),
    saveSettings: (settings) => invoke<void>('save_settings', { settings }),
    listSystemFonts: () => invoke<string[]>('list_system_fonts'),
    listRecentFiles: () => invoke<RecentFile[]>('list_recent_files'),
    clearRecentFiles: () => invoke<void>('clear_recent_files'),
    createBlankDocument: () => invoke<DocumentFile>('create_blank_document'),
    openDocument: (path) => invoke<DocumentFile>('open_document', { path }),
    saveDocument: (doc) => invoke<DocumentFile>('save_document', { doc }),
    getShortcuts: () => invoke<ShortcutItem[]>('get_shortcuts'),
    pickDocument: () => invoke<DocumentFile | null>('pick_document'),
    pickSavePath: (defaultName, extension) =>
      invoke<string | null>('pick_save_path', { defaultName, extension }),
    compilePreview: (source, assetsDir = null) =>
      invoke<CompileResult>('compile_preview', { source, assetsDir }),
    exportPdf: (source, targetPath, assetsDir = null) =>
      invoke<{ path: string; bytes: number }>('export_pdf', { source, targetPath, assetsDir }),
    openInShell: (path) => invoke<void>('open_in_shell', { path }),
    pickImageAsset: (assetsDir = null) =>
      invoke<ImageAsset | null>('pick_image_asset', { assetsDir }),
  };
}

import { invoke } from '@tauri-apps/api/core';
import type {
  CompilePagesResult,
  CompileResult,
  DocumentFile,
  DraftInfo,
  ImageAsset,
  RecentFile,
  Settings,
  ShortcutItem,
  SnapshotContent,
  SnapshotInfo,
  TypDocBridge,
  UpdaterCheckResult,
  DocxImportResult,
  DocxExportResult,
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
    pickDocumentPath: () => invoke<string | null>('pick_document_path'),
    pickSavePath: (defaultName, extension) =>
      invoke<string | null>('pick_save_path', { defaultName, extension }),
    compilePreview: (source, assetsDir = null) =>
      invoke<CompileResult>('compile_preview', { source, assetsDir }),
    compilePages: (source, assetsDir = null) =>
      invoke<CompilePagesResult>('compile_pages', { source, assetsDir }),
    exportPdf: (source, targetPath, assetsDir = null) =>
      invoke<{ path: string; bytes: number }>('export_pdf', { source, targetPath, assetsDir }),
    exportSvgPreview: (source, targetPath, assetsDir = null) =>
      invoke<string>('export_svg_preview', { source, targetPath, assetsDir }),
    openInShell: (path) => invoke<void>('open_in_shell', { path }),
    saveImageData: (assetsDir, dataBase64, extension) =>
      invoke<ImageAsset>('save_image_data', { assetsDir, dataBase64, extension }),
    pickImageAsset: (assetsDir = null) =>
      invoke<ImageAsset | null>('pick_image_asset', { assetsDir }),
    readImageAsset: (assetsDir, relPath) =>
      invoke<ImageAsset | null>('read_image_asset', { assetsDir, relPath }),
    saveDocumentAs: (targetPath, doc) =>
      invoke<DocumentFile>('save_document_as', { targetPath, doc }),
    openDraft: (draftId) => invoke<DocumentFile>('open_draft', { draftId }),
    deleteDraft: (draftId) => invoke<void>('delete_draft', { draftId }),
    listRecoverableDrafts: () => invoke<DraftInfo[]>('list_recoverable_drafts'),
    listAllDrafts: () => invoke<DraftInfo[]>('list_all_drafts'),
    dismissDraft: (draftId) => invoke<void>('dismiss_draft', { draftId }),
    dismissAllDrafts: () => invoke<void>('dismiss_all_drafts'),
    deleteAllDrafts: () => invoke<number>('delete_all_drafts'),
    takeStartupFile: () => invoke<string | null>('take_startup_file'),
    takePendingOpen: () => invoke<string | null>('take_pending_open'),
    confirmClose: () => invoke<void>('confirm_close'),
    createSnapshot: (docKey, source, sidecar = null, assetsDir = null) =>
      invoke<SnapshotInfo | null>('create_snapshot', { docKey, source, sidecar, assetsDir }),
    listSnapshots: (docKey) => invoke<SnapshotInfo[]>('list_snapshots', { docKey }),
    readSnapshot: (docKey, id) => invoke<SnapshotContent>('read_snapshot', { docKey, id }),
    restoreSnapshot: (docKey, id, currentSource, currentSidecar = null, assetsDir = null) =>
      invoke<SnapshotContent>('restore_snapshot', {
        docKey,
        id,
        currentSource,
        currentSidecar,
        assetsDir,
      }),
    cleanupSnapshots: (docKey = null) => invoke<number>('cleanup_snapshots', { docKey }),
    preparePrintPdf: (source, assetsDir = null) =>
      invoke<string>('prepare_print_pdf', { source, assetsDir }),
    updaterCheckSource: (endpoint, mirrorPrefix, timeoutSecs) =>
      invoke<UpdaterCheckResult>('typdoc_updater_check_source', {
        endpoint,
        mirrorPrefix,
        timeoutSecs,
      }),
    updaterInstall: () => invoke<void>('typdoc_updater_install'),
    pickDocxDocument: () => invoke<string | null>('pick_docx_document'),
    docxImport: (docxPath) => invoke<DocxImportResult>('docx_import', { docxPath }),
    docxExport: (targetPath, model, assetsDir, pageSetup) =>
      invoke<DocxExportResult>('docx_export', { targetPath, model, assetsDir, pageSetup }),
  };
}

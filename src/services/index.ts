import { createTauriAdapter } from './tauriAdapter';
import type { TypDocBridge } from './types';

/** 第 2 步起正式切换到 Tauri 原生命令层；mockAdapter 仅保留为 UI 离线调试工具。 */
export const bridge: TypDocBridge = createTauriAdapter();

export { createMockAdapter } from './mockAdapter';
export type {
  CompileResult,
  CommentItem,
  DocumentFile,
  DraftInfo,
  EditorGuard,
  ImageAsset,
  RecentFile,
  SnapshotContent,
  SnapshotInfo,
  Settings,
  ShortcutItem,
  SidecarData,
  SuggestionItem,
  TypDocBridge,
  ConversionReport,
  DocxImportResult,
  DocxExportResult,
  DocxPageSetup,
} from './types';

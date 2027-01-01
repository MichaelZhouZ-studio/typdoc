import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Editor, JSONContent } from '@tiptap/core';
import { listen } from '@tauri-apps/api/event';
import { Ribbon } from '../components/Ribbon';
import type { EditMode, RibbonTab } from '../components/Ribbon';
import { UpdateDialog } from '../components/UpdateDialog';
import { DocxReportDialog } from '../components/DocxReportDialog';
import { checkUpdate, type UpdaterApi } from '../services/updaterSources';
import { FindReplacePanel } from '../components/FindReplacePanel';
import { PrintPreviewDialog } from '../components/PrintPreviewDialog';
import { NavigationPanel, SidePanel } from '../components/EditorSidePanels';
import { PageRenderLayer } from '../components/PageRenderLayer';
import { CrossReferenceDialog, HelpDialog, PromptDialog } from '../components/InsertDialogs';
import {
  ApplyStylesDialog,
  CreateStyleDialog,
  HeaderFooterDialog,
  PageSetupDialog,
  TextBoxDialog,
  TocDialog,
} from '../components/WordFeatureDialogs';
import { WordIcon } from '../components/FluentIcons';
import {
  DeleteCellsDialog,
  InsertTableDialogEx,
  SplitCellDialog,
  TablePropertiesDialog,
} from '../components/TableDialogs';
import type { TablePropsDraft } from '../components/TableDialogs';
import { TableContextMenu, TABLE_CONTEXT_MENU_CSS } from '../components/TableContextMenu';
import type { BackstageSection } from '../pages/BackstagePage';
import type { HeadingEntry, NavTab, SideTab } from '../components/EditorSidePanels';
import { createEditorKernel } from '../editor/EditorKernel';
import { collectSuggestionRuns } from '../editor/extensions';
import { mergeSuggestions } from '../editor/reviewSync';
import { computeSelectionState } from '../editor/selection';
import type { SelectionState } from '../editor/selection';
import { applyFindQuery, findMatches, replaceAllMatches } from '../editor/findHighlight';
import { flattenTextWithPositions } from '../editor/revisionDiff';
import { anchorForRange, collectMarkRanges, locateComment as locateCommentAnchor, locateSuggestion } from '../editor/sidecarMarks';
import { lineDiff } from '../editor/textDiff';
import type { DiffLine } from '../editor/textDiff';
import {
  applyDesignToPreamble,
  applyHeaderFooterToPreamble,
  applyLayoutToPreamble,
  applyPageSetupToPreamble,
  applySettingsToPreamble,
  applyStyleDefsToPreamble,
  defaultHeaderFooter,
  designFromPreamble,
  documentTypographyFromPreamble,
  hydrateImageNodes,
  pageSetupToSettingsPatch,
  parseHeaderFooterFromPreamble,
  parsePageSetupFromPreamble,
  preambleFromSettings,
  restoreModelFromSidecar,
  sanitizePreambleFonts,
  serializeModelToTypst,
  validateTypstBalance,
} from '../editor/typstModel';
import type {
  DocNode,
  HeaderFooterOptions,
  HeaderFooterPreset,
  LayoutOptions,
  PageSetupOptions,
} from '../editor/typstModel';
import { applyStyleToEditor, findStyle, makeCustomStyleId, parseCustomStyles, serializeCustomStyles } from '../editor/styles';
import type { StyleDef } from '../editor/styles';
import {
  applyTableProps as applyTablePropsOp,
  collectTablePropsSnapshot,
  getSelectedCellAttrs,
  getSelectedRowAttrs,
  opAutoFit,
  opDeleteCells,
  opDistributeColumns,
  opDistributeRows,
  opMergeCells,
  opSelect,
  opSetCellAttrs,
  opSetColumnWidth,
  opSetRowAttrs,
  opSetTableAttrs,
  opSplitCells,
  opSplitTable,
} from '../editor/tableOps';
import type { RibbonTableApi } from '../components/Ribbon';
import { buildLayoutCssVars, buildPageFrames, caretPageFromOffset, extractLayoutMetrics, parsePageLayout, resolvePaperGeometry } from '../editor/pageGeometry';
import type { LayoutMetrics, RenderStageMode } from '../editor/pageGeometry';
import { APP_AUTHOR } from '../services/defaults';
import { bridge } from '../services';
import type {
  CommentItem,
  ConversionReport,
  DocxPageSetup,
  DocumentFile,
  EditorGuard,
  PageRender,
  Settings,
  ShortcutItem,
  SidecarData,
  SnapshotInfo,
  SuggestionItem,
} from '../services/types';

interface EditorPageProps {
  doc: DocumentFile;
  settings: Settings;
  settingsVersion: number;
  fonts: string[];
  onRegisterGuard: (guard: EditorGuard | null) => void;
  onSave: (content: string, sidecar: SidecarData | null) => Promise<void>;
  onSaveAs: (format: 'typ' | 'typz', content: string, sidecar: SidecarData | null) => Promise<void>;
  onExportPdf: (content: string) => Promise<void>;
  /** v0.1.11 W4：导出 .docx（模型 + 页面设置），返回转换报告；取消返回 null。 */
  onExportDocx: (model: unknown, assetsDir: string | null, pageSetup: DocxPageSetup | null) => Promise<ConversionReport | null>;
  onBack: () => void;
  onNewBlank: () => void;
  onOpen: () => void;
  onNotify: (message: string) => void;
  onOpenBackstage: (section: BackstageSection) => void;
  onStats?: (stats: { pageCount: number; wordCount: number }) => void;
  /** v0.1.6：页面设置「设为默认值」回写新建文档默认配置（paper / marginX / marginY）。 */
  onApplySettingsPatch?: (patch: Partial<Settings>) => void;
}

function walkText(node: JSONContent, fn: (text: string, marks: { type: string; attrs?: Record<string, unknown> }[]) => void) {
  if (node.type === 'text' && node.text) fn(node.text, node.marks ?? []);
  for (const child of node.content ?? []) walkText(child, fn);
}

function collectHeadings(node: JSONContent, out: HeadingEntry[]) {
  if (node.type === 'heading') {
    out.push({ level: Number(node.attrs?.level ?? 1), text: (node.content ?? []).map((c) => c.text ?? '').join('') });
  }
  for (const child of node.content ?? []) collectHeadings(child, out);
}

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function EditorPage({
  doc,
  settings,
  settingsVersion,
  fonts,
  onRegisterGuard,
  onSave,
  onSaveAs,
  onExportPdf,
  onExportDocx,
  onBack,
  onNewBlank,
  onOpen,
  onNotify,
  onOpenBackstage,
  onStats,
  onApplySettingsPatch,
}: EditorPageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const localGuardRef = useRef<EditorGuard | null>(null);
  const trackChangesRef = useRef({ enabled: false, author: APP_AUTHOR });
  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);

  // 双路径：.typz 优先用 state.json 的 model 快照精确恢复正文；外部 .typ 回退 best-effort 反解析
  const initial = useMemo(
    () => restoreModelFromSidecar(doc.content, doc.sidecar),
    [doc.content, doc.sidecar],
  );
  const [hydratedInitial, setHydratedInitial] = useState<{ key: string; doc: DocNode } | null>(null);
  useEffect(() => {
    let alive = true;
    const assetsDir = doc.assetsDir ?? null;
    void hydrateImageNodes(initial.doc, async (relPath) => {
      const asset = await bridge.readImageAsset(assetsDir, relPath);
      return asset?.dataUrl ?? null;
    }).then((hydrated) => {
      if (alive) setHydratedInitial({ key: doc.path, doc: hydrated });
    });
    return () => { alive = false; };
  }, [initial.doc, doc.assetsDir, doc.path]);
  const docTitle = doc.name.replace(/\.typz?$/i, '');
  const [preamble, setPreamble] = useState<string[]>(
    initial.preamble.length > 0
      ? sanitizePreambleFonts(initial.preamble, fonts)
      : preambleFromSettings(settings, docTitle, fonts),
  );
  const docTypography = useMemo(
    () => documentTypographyFromPreamble(preamble, settings, fonts),
    [preamble, settings, fonts],
  );
  const typographyRef = useRef(docTypography);
  typographyRef.current = docTypography;

  // 系统字体列表就绪后清理 preamble 中不存在的字体名（旧文档/旧设置可能带有 Noto Serif CJK SC 等）。
  useEffect(() => {
    if (fonts.length === 0) return;
    setPreamble((prev) => {
      const next = sanitizePreambleFonts(prev, fonts);
      if (next.length === prev.length && next.every((line, i) => line === prev[i])) return prev;
      return next;
    });
  }, [fonts]);

  // 「应用到当前文档」：重写文档级 #set text/#set page，并立即触发预览重编译
  useEffect(() => {
    if (settingsVersion === 0) return;
    setPreamble((prev) => applySettingsToPreamble(prev, settings, docTitle, fonts));
    setDirty(true);
    setSaveStatus('未保存');
    setEditorTick((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsVersion]);
  const [comments, setComments] = useState<CommentItem[]>(doc.sidecar?.comments ?? []);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>(doc.sidecar?.suggestions ?? []);
  const [mode, setMode] = useState<EditMode>(doc.sidecar?.editorState?.mode ?? 'edit');
  const [ribbonTab, setRibbonTab] = useState<RibbonTab>('home');
  const [navTab, setNavTab] = useState<NavTab>('headings');
  const [sideTab, setSideTab] = useState<SideTab | null>('preview');
  // 右侧面板默认 280px，可拖拽调宽、可关闭；窄窗时由 CSS 收缩而不自动折叠
  const [sideWidth, setSideWidth] = useState(280);
  const [showTrackBar, setShowTrackBar] = useState(true);
  // 真实排版：分页预览（只读，独立视图）/ 编辑态（单层 HTML，不叠加任何真实排版层）；默认编辑态
  const [renderPages, setRenderPages] = useState<PageRender[]>([]);
  const [renderMode, setRenderMode] = useState<RenderStageMode>('off');
  const [renderElapsedMs, setRenderElapsedMs] = useState(0);
  const [renderTruncated, setRenderTruncated] = useState(false);
  // v0.1.8 测量驱动布局：真实基线/行距 → CSS 变量（只校准数值，不引入任何渲染层）
  const [layoutMetrics, setLayoutMetrics] = useState<LayoutMetrics | null>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [dialog, setDialog] = useState<null | 'link' | 'math' | 'footnote' | 'caption' | 'crossref' | 'bibliography' | 'help' | 'shortcuts' | 'style-create' | 'styles-apply' | 'headerfooter' | 'textbox' | 'pagesetup' | 'toc-custom'>(null);
  const [editingTextBox, setEditingTextBox] = useState<{ pos: number; text: string; vertical: boolean } | null>(null);
  const [shortcuts, setShortcuts] = useState<ShortcutItem[]>([]);
  const canvasScrollRef = useRef<HTMLDivElement>(null);
  const [commentDraft, setCommentDraft] = useState<{ id: string; quote: string; body: string } | null>(null);
  const [showNav, setShowNav] = useState(settings.showNavPanel);
  const [showRuler, setShowRuler] = useState(settings.showRuler);
  const [showPreview, setShowPreview] = useState(true);
  const [zoom, setZoom] = useState(settings.canvasZoom);
  const [fullscreen, setFullscreen] = useState(false);
  const toggleNav = useCallback(() => setShowNav((v) => !v), []);
  const toggleRuler = useCallback(() => setShowRuler((v) => !v), []);
  const togglePreview = useCallback(() => setShowPreview((v) => {
    const next = !v;
    if (next) setSideTab('preview');
    else setSideTab((prev) => (prev === 'preview' ? null : prev));
    return next;
  }), []);
  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) void document.documentElement.requestFullscreen().catch(() => {});
    else void document.exitFullscreen().catch(() => {});
    setFullscreen((v) => !v);
  }, []);
  const [searchQuery, setSearchQuery] = useState('');
  const [findOpen, setFindOpen] = useState(false);
  const [findMode, setFindMode] = useState<'find' | 'replace'>('find');
  const [findCase, setFindCase] = useState(false);
  const [findActive, setFindActive] = useState(0);
  const [replaceText, setReplaceText] = useState('');
  const [insertTableOpen, setInsertTableOpen] = useState(false);
  // v0.1.9 表格进阶：属性/拆分/删除对话框 + 右键菜单 + 网格线开关
  const [tablePropsDraft, setTablePropsDraft] = useState<{ draft: TablePropsDraft; rowIndex: number; colIndex: number } | null>(null);
  const [splitCellOpen, setSplitCellOpen] = useState(false);
  const [deleteCellsOpen, setDeleteCellsOpen] = useState(false);
  const [tableCtxMenu, setTableCtxMenu] = useState<{ x: number; y: number } | null>(null);
  const [showTableGridlines, setShowTableGridlines] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [printBusy, setPrintBusy] = useState(false);
  const [snapshots, setSnapshots] = useState<SnapshotInfo[]>([]);
  const [selectedSnapshot, setSelectedSnapshot] = useState<string | null>(null);
  const [snapshotBase, setSnapshotBase] = useState('');
  const snapshotsKey = doc.isDraft ? (doc.assetsDir ?? doc.path) : doc.path;
  const [dirty, setDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState('已保存');
  // v0.1.10 应用内更新：弹窗开关 + 弹窗内锁源（不写选项页）
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [updateLockedSource, setUpdateLockedSource] = useState<string | null>(null);
  const [previewSvg, setPreviewSvg] = useState<string | null>(null);
  const [compileErrors, setCompileErrors] = useState<string[]>([]);
  const [compileWarnings, setCompileWarnings] = useState<string[]>([]);
  const [compileOk, setCompileOk] = useState(true);
  const [pageCount, setPageCount] = useState(1);
  const [caretPage, setCaretPage] = useState(1);
  const [wordCount, setWordCount] = useState(0);
  const [headings, setHeadings] = useState<HeadingEntry[]>([]);
  const [editorTick, setEditorTick] = useState(0);
  const [selection, setSelection] = useState<SelectionState>(() => computeSelectionState(null, docTypography));

  // 文档默认字体/字号变化时同步选区兜底显示
  useEffect(() => {
    setSelection(computeSelectionState(editorRef.current, docTypography, customStylesRef.current));
  }, [docTypography]);

  const pageLayout = useMemo(() => parsePageLayout(preamble), [preamble]);
  const paperGeometry = useMemo(
    () => resolvePaperGeometry(renderPages, pageLayout, pageCount),
    [renderPages, pageLayout, pageCount],
  );
  const pagesMode = renderMode === 'pages';
  // 分页预览层总高度（多页 + 页间距），仅用于撑开滚动区域
  const previewLayerHeight = useMemo(() => {
    if (!pagesMode || renderPages.length === 0) return 0;
    return buildPageFrames(renderPages, 100).reduce((sum, f) => sum + f.heightPx + 24, 0);
  }, [pagesMode, renderPages]);
  const layoutCssVars = useMemo(() => buildLayoutCssVars(layoutMetrics), [layoutMetrics]);
  const layoutCalibrated = Object.keys(layoutCssVars).length > 0;
  const designId = useMemo(() => designFromPreamble(preamble), [preamble]);
  const customStyles = useMemo<StyleDef[]>(() => parseCustomStyles(preamble), [preamble]);
  const customStylesRef = useRef<StyleDef[]>([]);
  customStylesRef.current = customStyles;
  const headerFooter = useMemo<HeaderFooterOptions>(() => parseHeaderFooterFromPreamble(preamble), [preamble]);
  const pageSetup = useMemo<PageSetupOptions>(() => parsePageSetupFromPreamble(preamble), [preamble]);

  const sidecar = useCallback((): SidecarData | null => {
    if (comments.length === 0 && suggestions.length === 0 && mode === 'edit' && !editorRef.current) return null;
    // 保存前把修订/批注的扁平文本范围转成前后文锚点，重开 .typz 时据此恢复标记
    const editor = editorRef.current;
    let flatText = '';
    let commentRanges: ReturnType<typeof collectMarkRanges> = [];
    let suggestionRanges: ReturnType<typeof collectMarkRanges> = [];
    if (editor) {
      flatText = flattenTextWithPositions(editor.state.doc).text;
      commentRanges = collectMarkRanges(editor.state.doc, 'typdocComment');
      suggestionRanges = collectMarkRanges(editor.state.doc, 'typdocSuggestion');
    }
    const anchoredComments = comments.map((c) => {
      const range = commentRanges.find((r) => r.id === c.id);
      return range ? { ...c, anchor: anchorForRange(flatText, range.from, range.to) } : c;
    });
    const anchoredSuggestions = suggestions.map((s) => {
      if (s.status !== 'pending') return s;
      const range = suggestionRanges.find((r) => r.id === s.id);
      return range ? { ...s, anchor: anchorForRange(flatText, range.from, range.to) } : s;
    });
    // 双路径：附带正文模型快照，TypDoc 自己生成的 .typz 重开时可精确恢复（不写入 main.typ）
    const model = editor ? editor.getJSON() : undefined;
    return {
      version: 1,
      comments: anchoredComments,
      suggestions: anchoredSuggestions,
      editorState: { mode },
      ...(model ? { model } : {}),
    };
  }, [comments, suggestions, mode]);

  const currentSource = useCallback((): string => {
    // 单一可信链路：始终实时读取 TipTap 编辑器 JSON，绝不保存未同步的旧模型
    const json = editorRef.current?.getJSON();
    return json ? serializeModelToTypst(preamble, json) : doc.content;
  }, [preamble, doc.content]);

  /**
   * 保存前强制同步：读取当前编辑器状态 → 隐藏 preamble + 正文合成 → 括号配对校验。
   * 编辑器尚未挂载或源码结构不闭合时返回 null，调用方必须中止保存。
   */
  const buildSavableSource = useCallback((): string | null => {
    const editorInstanceNow = editorRef.current;
    if (!editorInstanceNow) {
      onNotify('编辑器尚未就绪，已取消保存');
      return null;
    }
    const json = editorInstanceNow.getJSON();
    const source = serializeModelToTypst(preamble, json);
    const balanceError = validateTypstBalance(source);
    if (balanceError) {
      onNotify(`保存已取消：Typst 源码结构不闭合（${balanceError}）`);
      return null;
    }
    return source;
  }, [preamble, onNotify]);

  // 向 App 注册关闭询问 / 快照还原钩子
  useEffect(() => {
    const guard: EditorGuard = {
      isDirty: () => dirty,
      getState: () => ({ content: currentSource(), sidecar: sidecar() }),
      discard: () => {
        setDirty(false);
        setSaveStatus('已保存');
      },
      loadContent: (content, nextSidecar) => {
        const parsed = restoreModelFromSidecar(content, nextSidecar);
        setPreamble(
          parsed.preamble.length > 0
            ? sanitizePreambleFonts(parsed.preamble, fonts)
            : preambleFromSettings(settings, docTitle, fonts),
        );
        setComments(nextSidecar?.comments ?? []);
        setSuggestions(nextSidecar?.suggestions ?? []);
        const assetsDir = doc.assetsDir ?? null;
        void hydrateImageNodes(parsed.doc, async (relPath) => {
          const asset = await bridge.readImageAsset(assetsDir, relPath);
          return asset?.dataUrl ?? null;
        }).then((hydrated) => {
          editorRef.current?.commands.setContent(hydrated);
          setEditorTick((n) => n + 1);
        });
        setDirty(true);
        setSaveStatus('未保存');
        setEditorTick((n) => n + 1);
        onNotify('已还原到所选快照，请确认后保存');
      },
    };
    localGuardRef.current = guard;
    onRegisterGuard(guard);
    return () => {
      localGuardRef.current = null;
      onRegisterGuard(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, currentSource, sidecar, onRegisterGuard, settings, docTitle, onNotify, fonts]);

  const handlePasteImage = useCallback(
    async (file: File) => {
      if (mode === 'view') return;
      const assetsDir = doc.assetsDir ?? null;
      if (!assetsDir) {
        onNotify('当前文档没有 assets 目录（请先保存文档一次），无法粘贴图片');
        return;
      }
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result ?? ''));
          reader.onerror = () => reject(new Error('读取剪贴板图片失败'));
          reader.readAsDataURL(file);
        });
        const ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
        const asset = await bridge.saveImageData(assetsDir, dataUrl, ext);
        editorRef.current
          ?.chain()
          .focus()
          .insertContent({ type: 'image', attrs: { src: asset.dataUrl, relPath: asset.relPath } })
          .run();
        setDirty(true);
        setSaveStatus('未保存');
        setEditorTick((n) => n + 1);
        onNotify(`已粘贴图片：${asset.relPath}`);
      } catch (e) {
        onNotify(`粘贴图片失败：${String(e)}`);
      }
    },
    [doc.assetsDir, mode, onNotify],
  );

  // v0.1.6：.typz 的 state.json 模型快照与手工修改的 main.typ 冲突提示（只提示一次）
  const conflictNotifiedRef = useRef<string | null>(null);
  useEffect(() => {
    if (conflictNotifiedRef.current === doc.path) return;
    if ((doc.sidecar as SidecarData | null)?.mainTypNewer) {
      conflictNotifiedRef.current = doc.path;
      onNotify('检测到 main.typ 比 state.json 更新（可能被外部手工编辑）：已按 .typz 模型快照恢复正文，preamble 取 main.typ，请核对后另存。');
    }
  }, [doc.path, doc.sidecar, onNotify]);

  // 记录曾在文档中出现过修订标记的 id：用于区分「刚恢复尚未挂标记」与「已被接受/拒绝/撤销」的未决项
  const seenRevisionRef = useRef<Set<string>>(new Set());

  // 创建真实 TipTap 编辑器
  useEffect(() => {
    if (!hostRef.current || !hydratedInitial || hydratedInitial.key !== doc.path) return;
    const editor = createEditorKernel({
      element: hostRef.current,
      content: hydratedInitial.doc,
      editable: mode !== 'view',
      trackChanges: trackChangesRef.current,
      onUpdate: () => {
        setDirty(true);
        setSaveStatus('未保存');
        setEditorTick((n) => n + 1);
      },
      onPasteImage: (file) => {
        void handlePasteImage(file);
      },
      onEditTextBox: (info) => {
        if (mode === 'view') return;
        setEditingTextBox(info);
        setDialog('textbox');
      },
      onTransaction: (transaction) => {
        // 单一审阅状态源：每次文档变化都从编辑器中的 typdocSuggestion 标记实时派生修订列表，
        // 不再依赖 transaction meta（TipTap 的 onTransaction 只收到原始事务，读不到插件追加事务的 meta）。
        if (transaction.docChanged) {
          const ed = editorRef.current;
          if (ed) {
            const flatText = flattenTextWithPositions(ed.state.doc).text;
            const runs = collectSuggestionRuns(ed.state.doc);
            const seen = seenRevisionRef.current;
            for (const r of runs) if (r.id) seen.add(r.id);
            setSuggestions((prev) => mergeSuggestions(prev, runs, flatText, seen));
            if (runs.length > 0) {
              setDirty(true);
              setSaveStatus('未保存');
            }
          }
          setEditorTick((n) => n + 1);
        }
        const instance = editorRef.current;
        if (instance) setSelection(computeSelectionState(instance, typographyRef.current, customStylesRef.current));
      },
    });
    editorRef.current = editor;
    setEditorInstance(editor);
    seenRevisionRef.current = new Set();
    setSelection(computeSelectionState(editor, typographyRef.current, customStylesRef.current));
    setEditorTick((n) => n + 1);
    return () => {
      editor.destroy();
      editorRef.current = null;
      setEditorInstance(null);
    };
    // 仅随文档路径与图片资源水合完成重建；同一文档的切换模式用下方 effect 处理
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.path, hydratedInitial]);

  // 重开 .typz 后按 sidecar 锚点恢复批注高亮与未决修订标记（只执行一次，不标脏）
  const restoreSidecarRef = useRef<string | null>(null);
  useEffect(() => {
    const editor = editorInstance;
    if (!editor) return;
    if (restoreSidecarRef.current === doc.path) return;
    restoreSidecarRef.current = doc.path;
    const pending = suggestions.filter((s) => s.status === 'pending');
    if (pending.length === 0 && comments.length === 0) return;
    const markComment = editor.schema.marks.typdocComment;
    const markSuggestion = editor.schema.marks.typdocSuggestion;
    let applied = false;
    const tr = editor.state.tr;
    for (const s of pending) {
      if (!markSuggestion) break;
      const flatInfo = flattenTextWithPositions(tr.doc);
      const loc = locateSuggestion(flatInfo.text, s);
      if (!loc) continue;
      if (s.kind === 'insert') {
        const insertPos = loc.from < flatInfo.positions.length ? flatInfo.positions[loc.from] : tr.doc.content.size - 1;
        tr.insertText(s.text, insertPos, insertPos);
        tr.addMark(
          insertPos,
          insertPos + s.text.length,
          markSuggestion.create({
            suggestionId: s.id,
            kind: 'insert',
            author: s.author ?? APP_AUTHOR,
            createdAt: s.createdAt,
          }),
        );
        applied = true;
      } else if (loc.to > loc.from && loc.to - 1 < flatInfo.positions.length) {
        tr.addMark(
          flatInfo.positions[loc.from],
          flatInfo.positions[loc.to - 1] + 1,
          markSuggestion.create({
            suggestionId: s.id,
            kind: 'delete',
            author: s.author ?? APP_AUTHOR,
            createdAt: s.createdAt,
          }),
        );
        applied = true;
      }
    }
    for (const c of comments) {
      if (!markComment) break;
      const flatInfo = flattenTextWithPositions(tr.doc);
      const loc = locateCommentAnchor(flatInfo.text, c);
      if (!loc || loc.to <= loc.from || loc.to - 1 >= flatInfo.positions.length) {
        if (!loc) onNotify(`批注锚点未找到，仅保留批注卡片：「${c.quote.slice(0, 12)}」`);
        continue;
      }
      tr.addMark(
        flatInfo.positions[loc.from],
        flatInfo.positions[loc.to - 1] + 1,
        markComment.create({ commentId: c.id }),
      );
      applied = true;
    }
    if (applied) {
      tr.setMeta('typdocTrackChanges', true);
      tr.setMeta('preventUpdate', true);
      tr.setMeta('addToHistory', false);
      editor.view.dispatch(tr);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorInstance, doc.path]);

  useEffect(() => {
    trackChangesRef.current.enabled = mode === 'review';
    // 分页预览为只读独立视图：预览期间编辑层不可编辑，返回编辑后恢复
    editorRef.current?.setEditable(mode !== 'view' && renderMode !== 'pages');
  }, [mode, renderMode, editorInstance]);

  useEffect(() => {
    onStats?.({ pageCount, wordCount });
  }, [pageCount, wordCount, onStats]);

  // 标题大纲与字数
  useEffect(() => {
    const json = editorRef.current?.getJSON();
    if (!json) return;
    const hs: HeadingEntry[] = [];
    collectHeadings(json, hs);
    setHeadings(hs);
    let text = '';
    walkText(json, (t, marks) => {
      if (!marks.some((m) => m.type === 'typdocSuggestion' && m.attrs?.kind === 'delete')) text += t;
    });
    setWordCount(text.replace(/\s/g, '').length);
  }, [editorTick]);

  // 防抖真实 Typst 编译（v0.1.6 单次编译：compilePages 一次调用同时给出逐页 SVG、页面几何、诊断与页数，
  // 不再额外调用 compilePreview 做第二次全量编译；失败时保留上次成功渲染、几何与预览）
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const source = currentSource();
      void bridge
        .compilePages(source, doc.assetsDir)
        .then((res) => {
          const errs = res.errors ?? [];
          const warns = res.warnings ?? [];
          const success = res.ok && errs.length === 0;
          setCompileOk(success);
          setCompileErrors(errs);
          setCompileWarnings(warns);
          setRenderElapsedMs(res.elapsedMs);
          if (success) {
            setPageCount(res.pageCount || 1);
            setRenderTruncated(Boolean(res.truncated));
            if (res.pages.length > 0) {
              setRenderPages(res.pages);
              // 复用同一份编译结果的第 1 页 SVG 作为「编译结果」面板预览
              setPreviewSvg(res.pages[0].svg);
            } else {
              setPreviewSvg(null);
            }
            // v0.1.8：同一份编译结果的第 1 页基线/字号 → 布局度量（失败/缺失时回退旧常量）
            setLayoutMetrics(extractLayoutMetrics(res.metrics ?? null, preamble, res.pageCount || 1));
          } else {
            // 编译失败：按规格回退到 v0.1.7 现有布局常量（保留上次成功预览，但不沿用可能过期的度量）
            setLayoutMetrics(null);
          }
        })
        .catch((e) => {
          setCompileOk(false);
          setCompileErrors([String(e)]);
          setCompileWarnings([]);
          setLayoutMetrics(null);
        });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [editorTick, preamble, doc.assetsDir, currentSource]);

  // 阶段 B 原型：光标位置 → 真实页面几何的粗粒度映射（按页面帧高度估算当前第几页）
  useEffect(() => {
    const editor = editorRef.current;
    const scroller = canvasScrollRef.current;
    if (!editor || !scroller) {
      setCaretPage(1);
      return;
    }
    try {
      const { from } = editor.state.selection;
      const coords = editor.view.coordsAtPos(from);
      const paper = scroller.querySelector('.paper') as HTMLElement | null;
      if (!paper || !coords) {
        setCaretPage(1);
        return;
      }
      const paperRect = paper.getBoundingClientRect();
      const zoomFactor = zoom / 100;
      const offsetInsidePx = (coords.top - paperRect.top) / Math.max(0.1, zoomFactor) - paperGeometry.marginYPx;
      const pageH = paperGeometry.heightPx * Math.max(0.1, zoomFactor);
      const page = caretPageFromOffset(offsetInsidePx, pageH || paperGeometry.heightPx, pageCount);
      setCaretPage(page);
    } catch {
      setCaretPage(1);
    }
  }, [selection, editorTick, pageCount, paperGeometry.heightPx, paperGeometry.marginYPx, zoom]);

  const doSave = useCallback(async () => {
    const source = buildSavableSource();
    if (source == null) {
      setSaveStatus('未保存');
      return;
    }
    setSaveStatus('保存中…');
    try {
      await onSave(source, sidecar());
      setDirty(false);
      setSaveStatus('已保存');
      onNotify('已保存');
    } catch (e) {
      setSaveStatus('保存失败');
      onNotify(`保存失败：${String(e)}`);
    }
  }, [buildSavableSource, sidecar, onSave, onNotify]);

  // 标题栏快速访问工具栏：保存 / 撤销 / 重做 / 查找 / 打印
  // v0.1.11 W4：导出 .docx（模型 + 页面设置 + 页眉页脚标记）→ 转换报告对话框
  const [docxExportReport, setDocxExportReport] = useState<ConversionReport | null>(null);
  const runExportDocx = useCallback(async () => {
    const editorInstanceNow = editorRef.current;
    if (!editorInstanceNow) {
      onNotify('编辑器尚未就绪，已取消导出');
      return;
    }
    const model = editorInstanceNow.getJSON();
    const hasHeaderFooter = /#set page\([^)]*(header|footer)\s*:/.test(currentSource());
    const report = await onExportDocx(model, doc.assetsDir ?? null, {
      widthCm: pageSetup.customWidthCm,
      heightCm: pageSetup.customHeightCm,
      marginTopCm: pageSetup.marginTopCm,
      marginBottomCm: pageSetup.marginBottomCm,
      marginLeftCm: pageSetup.marginLeftCm,
      marginRightCm: pageSetup.marginRightCm,
      hasHeaderFooter,
    });
    if (report) setDocxExportReport(report);
  }, [currentSource, doc.assetsDir, onExportDocx, onNotify, pageSetup]);


  useEffect(() => {
    const onQuick = (event: Event) => {
      const kind = (event as CustomEvent<string>).detail;
      switch (kind) {
        case 'save': void doSave(); break;
        case 'undo': editorRef.current?.chain().focus().undo().run(); break;
        case 'redo': editorRef.current?.chain().focus().redo().run(); break;
        case 'find': setFindMode('find'); setFindOpen(true); break;
        case 'print': setPrintOpen(true); break;
        case 'saveas': {
          const src = buildSavableSource();
          if (src != null) void onSaveAs('typz', src, sidecar());
          break;
        }
        case 'exportpdf': void onExportPdf(currentSource()); break;
        case 'exportdocx': void runExportDocx(); break;
        default: break;
      }
    };
    const kinds = ['save', 'undo', 'redo', 'find', 'print', 'saveas', 'exportpdf', 'exportdocx'];
    for (const kind of kinds) window.addEventListener(`typdoc-quick-${kind}`, onQuick);
    return () => {
      for (const kind of kinds) window.removeEventListener(`typdoc-quick-${kind}`, onQuick);
    };
  }, [doSave, buildSavableSource, currentSource, sidecar, onSaveAs, onExportPdf, runExportDocx]);

  // 自动保存框架：按选项间隔触发
  useEffect(() => {
    if (!settings.autoSave || !dirty) return;
    const id = window.setInterval(() => {
      void doSave();
    }, Math.max(10, settings.autoSaveIntervalSec) * 1000);
    return () => window.clearInterval(id);
  }, [settings.autoSave, settings.autoSaveIntervalSec, dirty, doSave]);

  // ---------------- v0.1.10 应用内更新（P0-1/P0-2/P0-3） ----------------
  const updaterApi = useMemo<UpdaterApi>(
    () => ({
      checkSource: (endpoint, mirrorPrefix, timeoutSecs) =>
        bridge.updaterCheckSource(endpoint, mirrorPrefix, timeoutSecs),
      install: () => bridge.updaterInstall(),
      openManualPage: (url) => bridge.openInShell(url),
    }),
    [],
  );

  // 启动静默检查：延迟 3s、超时受 Rust 侧上限约束、不弹窗不打断编辑；
  // 有新版本时仅通知栏提示一次，手动升级走「帮助 → 检查更新」。
  const silentUpdateCheckDone = useRef(false);
  useEffect(() => {
    if (silentUpdateCheckDone.current) return;
    silentUpdateCheckDone.current = true;
    const timer = window.setTimeout(() => {
      void checkUpdate(updaterApi)
        .then((outcome) => {
          if (outcome.status === 'available') {
            onNotify(`发现新版本 ${outcome.version}，可在「帮助 → 检查更新」中升级`);
          }
        })
        .catch(() => {
          // 静默检查失败不打扰用户
        });
    }, 3000);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 下载进度事件订阅（注入 UpdateDialog，测试/SSR 下可缺省）
  const subscribeUpdateProgress = useCallback(
    (cb: (p: { received: number; total: number; done: boolean }) => void) => {
      let unlisten: (() => void) | undefined;
      void listen('typdoc-updater-progress', (event) => {
        cb(event.payload as { received: number; total: number; done: boolean });
      }).then((fn) => {
        unlisten = fn;
      });
      return () => unlisten?.();
    },
    [],
  );

  // 安装前纪律：有未保存修改先保存（沿用「关闭询问」纪律，不静默丢内容）
  const handleUpdateInstall = useCallback(
    async (_version: string, _sourceId: string) => {
      if (dirty) {
        onNotify('安装更新前先保存文档…');
        await doSave();
      }
    },
    [dirty, doSave, onNotify],
  );

  const jumpToText = useCallback((needle: string) => {
    const editor = editorRef.current;
    if (!editor || !needle.trim()) return;
    let pos = -1;
    editor.state.doc.descendants((node, offset) => {
      if (pos >= 0) return false;
      if (node.isText && node.text && node.text.includes(needle.trim())) {
        pos = offset + node.text.indexOf(needle.trim());
        return false;
      }
      return true;
    });
    if (pos >= 0) {
      editor.chain().focus().setTextSelection(pos).scrollIntoView().run();
    } else {
      onNotify(`未找到定位点：${needle.slice(0, 24)}`);
    }
  }, [onNotify]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const out: string[] = [];
    const json = editorRef.current?.getJSON();
    if (json) {
      walkText(json, (t) => {
        if (t.toLowerCase().includes(q) && out.length < 30) {
          const idx = t.toLowerCase().indexOf(q);
          out.push(t.slice(Math.max(0, idx - 12), idx + q.length + 24).trim());
        }
      });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchQuery, editorTick]);

  // 查找高亮与匹配位置（与导航「结果」共用 searchQuery，互不破坏）
  const findQuery = useMemo(
    () => ({ text: searchQuery, caseSensitive: findCase }),
    [searchQuery, findCase],
  );
  const matches = useMemo(
    () => (editorInstance ? findMatches(editorInstance.state.doc, findQuery) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editorInstance, editorTick, findQuery],
  );
  useEffect(() => {
    if (editorInstance) applyFindQuery(editorInstance, findQuery);
  }, [editorInstance, findQuery]);

  const goToMatch = useCallback(
    (delta: number) => {
      if (matches.length === 0) {
        onNotify('无匹配结果');
        return;
      }
      const next = (findActive + delta + matches.length) % matches.length;
      setFindActive(next);
      const m = matches[next];
      editorRef.current?.chain().focus().setTextSelection({ from: m.from, to: m.to }).scrollIntoView().run();
    },
    [matches, findActive, onNotify],
  );

  const replaceOne = useCallback(() => {
    const editor = editorRef.current;
    if (!editor || matches.length === 0 || mode === 'view') return;
    const idx = findActive % matches.length;
    const m = matches[idx];
    editor
      .chain()
      .focus()
      .setTextSelection({ from: m.from, to: m.to })
      .insertContent(replaceText)
      .run();
    setFindActive(Math.max(0, Math.min(idx, matches.length - 2)));
    setEditorTick((n) => n + 1);
  }, [matches, findActive, replaceText, mode]);

  const replaceAll = useCallback(() => {
    const editor = editorRef.current;
    if (!editor || mode === 'view') return;
    const count = replaceAllMatches(editor, findQuery, replaceText);
    onNotify(count > 0 ? `已替换 ${count} 处` : '无匹配结果');
    setEditorTick((n) => n + 1);
  }, [findQuery, replaceText, mode, onNotify]);

  // 本地版本快照列表与 diff
  const refreshSnapshots = useCallback(() => {
    void bridge.listSnapshots(snapshotsKey).then(setSnapshots).catch(() => {});
  }, [snapshotsKey]);
  useEffect(() => {
    if (sideTab === 'history') refreshSnapshots();
  }, [sideTab, saveStatus, refreshSnapshots]);

  const snapshotDiff: DiffLine[] = useMemo(
    () => (selectedSnapshot ? lineDiff(snapshotBase, currentSource()) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedSnapshot, snapshotBase, editorTick, preamble],
  );

  const selectSnapshot = useCallback(
    async (id: string) => {
      try {
        const res = await bridge.readSnapshot(snapshotsKey, id);
        setSelectedSnapshot(id);
        setSnapshotBase(res.mainTyp);
      } catch (e) {
        onNotify(`读取快照失败：${String(e)}`);
      }
    },
    [snapshotsKey, onNotify],
  );

  const restoreSnapshot = useCallback(
    async (id: string) => {
      try {
        const res = await bridge.restoreSnapshot(
          snapshotsKey,
          id,
          currentSource(),
          sidecar(),
          doc.assetsDir ?? null,
        );
        const parsedSidecar = res.stateJson ? (JSON.parse(res.stateJson) as SidecarData) : null;
        localGuardRef.current?.loadContent(res.mainTyp, parsedSidecar);
        refreshSnapshots();
        setSelectedSnapshot(null);
      } catch (e) {
        onNotify(`还原快照失败：${String(e)}`);
      }
    },
    [snapshotsKey, currentSource, sidecar, doc.assetsDir, refreshSnapshots, onNotify],
  );

  const doPrint = useCallback(async () => {
    setPrintBusy(true);
    try {
      const pdf = await bridge.preparePrintPdf(currentSource(), doc.assetsDir ?? null);
      await bridge.openInShell(pdf);
      onNotify('已生成打印 PDF 并用系统默认程序打开');
    } catch (e) {
      onNotify(`打印失败：${String(e)}`);
    } finally {
      setPrintBusy(false);
    }
  }, [currentSource, doc.assetsDir, onNotify]);

  const addComment = useCallback(() => {
    const editor = editorRef.current;
    if (!editor || mode === 'view') return;
    const { from, to } = editor.state.selection;
    if (from === to) {
      setSideTab('comments');
      onNotify('请先用鼠标选中要批注的文字，再点「新建批注」');
      return;
    }
    const quote = editor.state.doc.textBetween(from, to, ' ');
    const id = uid('c');
    // Word 式：先给选中正文加高亮锚点，再在右侧批注卡片里直接输入内容
    editor.chain().focus().setMark('typdocComment', { commentId: id }).run();
    setCommentDraft({ id, quote, body: '' });
    setSideTab('comments');
    setDirty(true);
    setSaveStatus('未保存');
  }, [mode, onNotify]);

  const saveCommentDraft = useCallback(() => {
    const draft = commentDraft;
    if (!draft) return;
    const body = draft.body.trim();
    if (!body) {
      onNotify('批注内容不能为空；可点「取消」放弃这条批注');
      return;
    }
    const now = new Date().toISOString();
    setComments((prev) => [
      ...prev,
      { id: draft.id, quote: draft.quote, body, author: APP_AUTHOR, createdAt: now, updatedAt: now },
    ]);
    setCommentDraft(null);
    setDirty(true);
    setSaveStatus('未保存');
    onNotify(doc.format === 'typz' ? '已添加批注（随 .typz 的 state.json 保存）' : '已添加批注；纯 .typ 不保存批注，请另存 .typz');
  }, [commentDraft, doc.format, onNotify]);

  const clearCommentMark = useCallback((id: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    const tr = editor.state.tr;
    editor.state.doc.descendants((node, pos) => {
      if (!node.isText) return true;
      for (const m of node.marks ?? []) {
        if (m.type.name === 'typdocComment' && m.attrs?.commentId === id) {
          tr.removeMark(pos, pos + node.nodeSize, m.type);
        }
      }
      return true;
    });
    tr.setMeta('preventUpdate', true);
    editor.view.dispatch(tr);
  }, []);

  const cancelCommentDraft = useCallback(() => {
    if (commentDraft) clearCommentMark(commentDraft.id);
    setCommentDraft(null);
  }, [commentDraft, clearCommentMark]);

  const deleteComment = useCallback(
    (id: string) => {
      clearCommentMark(id);
      setComments((prev) => prev.filter((c) => c.id !== id));
      if (commentDraft?.id === id) setCommentDraft(null);
      setDirty(true);
      setSaveStatus('未保存');
      onNotify('已删除批注并清除正文高亮');
    },
    [clearCommentMark, commentDraft, onNotify],
  );

  // 核心 Word 快捷键：编辑器聚焦/非输入法组合态生效，不拦截 Ctrl+C/V/X
  useEffect(() => {
    const isTextField = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.defaultPrevented) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      const inField = isTextField(e.target);
      const editor = editorRef.current;
      const stop = () => {
        e.preventDefault();
        e.stopPropagation();
      };
      // 文件/查找类：全局生效（输入框内也生效）
      if (key === 's') { stop(); void doSave(); return; }
      if (key === 'f') { stop(); setFindMode('find'); setFindOpen(true); return; }
      if (key === 'h') {
        stop();
        if (mode !== 'view') { setFindMode('replace'); setFindOpen(true); } else onNotify('查看模式只读，无法替换');
        return;
      }
      if (key === 'p') { stop(); setPrintOpen(true); return; }
      if (key === 'n') { stop(); onNewBlank(); return; }
      if (key === 'o') { stop(); onOpen(); return; }
      if (e.altKey) {
        if (key === 'm') { stop(); addComment(); }
        return;
      }
      if (key === 'e' && e.shiftKey) {
        stop();
        if (mode === 'view') { onNotify('查看模式只读，无法开启修订'); return; }
        const next: EditMode = mode === 'review' ? 'edit' : 'review';
        setMode(next);
        if (next === 'review') {
          setShowTrackBar(true);
          setSideTab('review');
        }
        onNotify(next === 'review' ? '修订已开启（Ctrl+Shift+E 可关闭）' : '修订已关闭，回到编辑模式');
        return;
      }
      if (inField || e.shiftKey || !editor) return;
      switch (key) {
        case 'z': stop(); editor.chain().focus().undo().run(); return;
        case 'y': stop(); editor.chain().focus().redo().run(); return;
        case 'b': stop(); if (mode !== 'view') editor.chain().focus().toggleBold().run(); return;
        case 'i': stop(); if (mode !== 'view') editor.chain().focus().toggleItalic().run(); return;
        case 'u': stop(); if (mode !== 'view') editor.chain().focus().toggleUnderline().run(); return;
        case '1':
        case '2':
        case '3': {
          stop();
          if (mode === 'view') return;
          const level = Number(key) as 1 | 2 | 3;
          if (editor.isActive('heading', { level })) editor.chain().focus().setParagraph().run();
          else editor.chain().focus().setHeading({ level }).run();
          return;
        }
        default:
          return;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doSave, mode, onNewBlank, onOpen, addComment, onNotify]);

  const locateComment = useCallback(
    (c: CommentItem) => {
      const editor = editorRef.current;
      if (!editor) return;
      let pos = -1;
      editor.state.doc.descendants((node, offset) => {
        if (pos >= 0) return false;
        for (const m of node.marks ?? []) {
          if (m.type.name === 'typdocComment' && m.attrs?.commentId === c.id) {
            pos = offset;
            return false;
          }
        }
        return true;
      });
      if (pos >= 0) editor.chain().focus().setTextSelection(pos).scrollIntoView().run();
      else jumpToText(c.quote);
    },
    [jumpToText],
  );

  const locateSuggestionItem = useCallback(
    (s: SuggestionItem) => {
      const editor = editorRef.current;
      if (!editor) return;
      let from = -1;
      let to = -1;
      editor.state.doc.descendants((node, pos) => {
        if (!node.isText) return true;
        for (const m of node.marks ?? []) {
          if (m.type.name === 'typdocSuggestion' && m.attrs?.suggestionId === s.id) {
            if (from < 0) from = pos;
            to = pos + node.nodeSize;
          }
        }
        return true;
      });
      if (from >= 0) {
        editor.chain().focus().setTextSelection({ from, to: Math.max(from, to) }).scrollIntoView().run();
      } else {
        jumpToText(s.text);
      }
    },
    [jumpToText],
  );

  // 进入审阅模式时若侧栏被关掉或停在别的页签，自动切到「审阅」实时显示修订
  useEffect(() => {
    if (mode === 'review') setSideTab((prev) => prev ?? 'review');
  }, [mode]);

  const pendingSuggestionCount = suggestions.filter((s) => s.status === 'pending').length;

  const applySuggestionDecision = useCallback((editor: Editor, item: SuggestionItem, accept: boolean) => {
    const ranges: { from: number; to: number }[] = [];
    const markType = editor.schema.marks.typdocSuggestion;
    editor.state.doc.descendants((node, pos) => {
      if (!node.isText) return true;
      for (const m of node.marks ?? []) {
        if (m.type.name === 'typdocSuggestion' && m.attrs?.suggestionId === item.id) {
          ranges.push({ from: pos, to: pos + node.nodeSize });
        }
      }
      return true;
    });
    if (ranges.length === 0) return;
    const tr = editor.state.tr;
    // 接受插入=去标记；拒绝插入=删文本；接受删除=删文本；拒绝删除=去标记
    const removeText = (item.kind === 'insert' && !accept) || (item.kind === 'delete' && accept);
    if (removeText) {
      for (let i = ranges.length - 1; i >= 0; i -= 1) {
        tr.delete(ranges[i].from, ranges[i].to);
      }
    } else if (markType) {
      for (const r of ranges) tr.removeMark(r.from, r.to, markType);
    }
    tr.setMeta('typdocTrackChanges', true);
    editor.view.dispatch(tr);
  }, []);

  const resolveSuggestion = useCallback(
    (id: string, accept: boolean) => {
      const editor = editorRef.current;
      const item = suggestions.find((s) => s.id === id);
      if (!editor || !item) return;
      applySuggestionDecision(editor, item, accept);
      setSuggestions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: accept ? 'accepted' : 'rejected' } : s)),
      );
      setDirty(true);
      setSaveStatus('未保存');
      setEditorTick((n) => n + 1);
      onNotify(accept ? (item.kind === 'insert' ? '已接受插入修订，文本写入正文' : '已接受删除修订，文本已删除') : item.kind === 'insert' ? '已拒绝插入修订，文本已移除' : '已拒绝删除修订，原文已恢复');
    },
    [suggestions, applySuggestionDecision, onNotify],
  );

  const resolveAllSuggestions = useCallback(
    (accept: boolean) => {
      const editor = editorRef.current;
      const pending = suggestions.filter((s) => s.status === 'pending');
      if (!editor || pending.length === 0) {
        onNotify('没有未决修订');
        return;
      }
      for (const item of pending) applySuggestionDecision(editor, item, accept);
      setSuggestions((prev) =>
        prev.map((s) => (s.status === 'pending' ? { ...s, status: accept ? 'accepted' : 'rejected' } : s)),
      );
      setDirty(true);
      setSaveStatus('未保存');
      setEditorTick((n) => n + 1);
      onNotify(accept ? `已全部接受 ${pending.length} 处修订` : `已全部拒绝 ${pending.length} 处修订`);
    },
    [suggestions, applySuggestionDecision, onNotify],
  );

  // 帮助/快捷键对话框打开时加载快捷键清单
  useEffect(() => {
    if ((dialog === 'help' || dialog === 'shortcuts') && shortcuts.length === 0) {
      void bridge.getShortcuts().then(setShortcuts).catch(() => {});
    }
  }, [dialog, shortcuts.length]);

  const applyDesign = useCallback((id: string) => {
    setPreamble((prev) => applyDesignToPreamble(prev, id));
    setDirty(true);
    setSaveStatus('未保存');
    setEditorTick((n) => n + 1);
    onNotify(`已应用文档主题预设：${id}（写入 preamble 的 #show 规则）`);
  }, [onNotify]);

  const applyLayout = useCallback((options: LayoutOptions) => {
    setPreamble((prev) => applyLayoutToPreamble(prev, options));
    setDirty(true);
    setSaveStatus('未保存');
    setEditorTick((n) => n + 1);
    onNotify('已更新布局设置（#set page / #set par）');
  }, [onNotify]);

  /* ---------- v0.1.6：样式库 / 页眉页脚 / 文本框 / 页面设置 / 目录 ---------- */

  const insertBlockNode = useCallback((node: Record<string, unknown>, message: string) => {
    const editor = editorRef.current;
    if (!editor || mode === 'view') return;
    editor.chain().focus().insertContent(node as never).run();
    setDirty(true);
    setSaveStatus('未保存');
    setEditorTick((n) => n + 1);
    onNotify(message);
  }, [mode, onNotify]);

  const touchDocument = useCallback(() => {
    setDirty(true);
    setSaveStatus('未保存');
    setEditorTick((n) => n + 1);
  }, []);

  const applyStyle = useCallback(
    (id: string) => {
      const editor = editorRef.current;
      if (!editor || mode === 'view') return;
      const style = findStyle(id, customStylesRef.current);
      if (!style) return;
      applyStyleToEditor(editor, style);
      touchDocument();
      onNotify(`已应用样式：${style.label}`);
    },
    [mode, onNotify, touchDocument],
  );

  const createCustomStyle = useCallback(
    (style: StyleDef) => {
      const created: StyleDef = { ...style, id: makeCustomStyleId(), builtin: false };
      setPreamble((prev) => applyStyleDefsToPreamble(prev, serializeCustomStyles([...customStylesRef.current, created])));
      setDialog(null);
      setEditorTick((n) => n + 1);
      onNotify(`已创建样式「${created.label}」并写入文档样式定义（可随 .typ/.typz 保存）`);
    },
    [onNotify],
  );

  const updateHeaderFooter = useCallback(
    (next: HeaderFooterOptions, message: string) => {
      setPreamble((prev) => applyHeaderFooterToPreamble(prev, next));
      touchDocument();
      onNotify(message);
    },
    [onNotify, touchDocument],
  );

  const applyHeaderFooterPreset = useCallback(
    (preset: HeaderFooterPreset) => {
      const base = defaultHeaderFooter();
      const next: HeaderFooterOptions =
        preset === 'three-col'
          ? { ...base, preset, headerLeft: '页眉左侧', headerCenter: '文档标题', headerRight: '页眉右侧' }
          : preset === 'border'
            ? { ...base, preset, headerText: '文档标题' }
            : preset === 'page-number'
              ? { ...base, preset, showPageNumber: true }
              : { ...base, preset: 'blank' };
      updateHeaderFooter(
        next,
        preset === 'blank'
          ? '已应用页眉/页脚预设：空白（移除页眉页脚）'
          : `已应用页眉/页脚预设（写入 #set page(header/footer)）：${preset === 'three-col' ? '空白（三栏）' : preset === 'border' ? '边线型' : '简单编号 / 页码'}`,
      );
    },
    [updateHeaderFooter],
  );

  const insertTextBox = useCallback(
    (vertical: boolean) => {
      insertBlockNode(
        { type: 'textBox', attrs: { text: vertical ? '竖排文本' : '输入文本', vertical, preset: 'simple' } },
        `已插入${vertical ? '竖排' : '横排'}文本框（映射 Typst #block；双击可编辑）`,
      );
    },
    [insertBlockNode],
  );

  const saveTextBox = useCallback(
    (value: { text: string; vertical: boolean }) => {
      const editor = editorRef.current;
      const target = editingTextBox;
      if (editor && target) {
        editor.chain().focus().setNodeSelection(target.pos).updateAttributes('textBox', { text: value.text, vertical: value.vertical }).run();
        setSelection(computeSelectionState(editor, typographyRef.current, customStylesRef.current));
        touchDocument();
        onNotify('文本框已更新');
      } else if (editor && !target) {
        insertBlockNode({ type: 'textBox', attrs: { text: value.text, vertical: value.vertical, preset: 'simple' } }, '已插入文本框（映射 Typst #block）');
      }
      setEditingTextBox(null);
      setDialog(null);
    },
    [editingTextBox, insertBlockNode, onNotify, touchDocument],
  );

  const applyPageSetup = useCallback(
    (setup: PageSetupOptions) => {
      setPreamble((prev) => applyPageSetupToPreamble(prev, setup));
      setDialog(null);
      touchDocument();
      onNotify('已应用页面设置（#set page 纸张/方向/栏数/四边页边距；网格等偏好已保存）');
    },
    [onNotify, touchDocument],
  );

  const setDefaultFromPageSetup = useCallback(
    (setup: PageSetupOptions) => {
      const patch = pageSetupToSettingsPatch(setup);
      onApplySettingsPatch?.({ paper: patch.paper, marginX: patch.marginX, marginY: patch.marginY });
      if (!onApplySettingsPatch) {
        setPreamble((prev) => applyPageSetupToPreamble(prev, setup));
        touchDocument();
      }
      setDialog(null);
      onNotify(`已设为新建文档默认值：${patch.paper.toUpperCase()}，页边距 ${patch.marginX}cm / ${patch.marginY}cm`);
    },
    [onApplySettingsPatch, onNotify, touchDocument],
  );

  const insertTocStyle = useCallback(
    (preset: 'auto1' | 'auto2' | 'custom') => {
      if (preset === 'auto1') {
        insertBlockNode({ type: 'tocBlock', attrs: { title: '目录', depth: 3, indent: 'auto' } }, '已插入自动目录 1（#outline(title: [目录], depth: 3, indent: auto)）');
      } else if (preset === 'auto2') {
        insertBlockNode({ type: 'tocBlock', attrs: { hideTitle: true, depth: 2, indent: '1em' } }, '已插入自动目录 2（#outline(title: none, depth: 2, indent: 1em)）');
      } else {
        setDialog('toc-custom');
      }
    },
    [insertBlockNode],
  );

  const removeToc = useCallback(() => {
    const editor = editorRef.current;
    if (!editor || mode === 'view') return;
    const positions: number[] = [];
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'tocBlock') positions.push(pos);
      return true;
    });
    if (positions.length === 0) {
      onNotify('当前文档没有目录');
      return;
    }
    const tr = editor.state.tr;
    for (const pos of positions.reverse()) {
      const node = tr.doc.nodeAt(pos);
      if (node) tr.delete(pos, pos + node.nodeSize);
    }
    editor.view.dispatch(tr);
    touchDocument();
    onNotify(`已删除 ${positions.length} 个目录`);
  }, [mode, onNotify, touchDocument]);

  const collapseFigures = useCallback(() => {
    const json = editorRef.current?.getJSON();
    const out: { target: string; label: string }[] = [];
    const walk = (n: JSONContent) => {
      if (n.type === 'image' && typeof n.attrs?.caption === 'string' && n.attrs.caption.trim()) {
        out.push({ target: `fig-${out.length + 1}`, label: `图 ${out.length + 1} · ${n.attrs.caption.trim()}` });
      }
      for (const c of n.content ?? []) walk(c);
    };
    if (json) walk(json as JSONContent);
    return out;
  }, []);

  const applyImageWidth = useCallback((width: string | null) => {
    const editor = editorRef.current;
    if (!editor || mode === 'view') return;
    if (!editor.isActive('image')) {
      onNotify('请先单击选中一张图片，再设置宽度');
      return;
    }
    editor.chain().focus().updateAttributes('image', { width }).run();
    setDirty(true);
    setSaveStatus('未保存');
    setEditorTick((n) => n + 1);
    onNotify(width ? `图片宽度已设为 ${width}` : '图片宽度已恢复 100%');
  }, [mode, onNotify]);

  const jumpToPage = useCallback((p: number) => {
    const scroller = canvasScrollRef.current;
    const frameHeight = paperGeometry.heightPx + 24;
    if (scroller) {
      scroller.scrollTo({ top: Math.max(0, (p - 1) * frameHeight * (zoom / 100) - 16), behavior: 'smooth' });
    }
    onNotify(`页面定位：第 ${p} 页（共 ${pageCount} 页）`);
  }, [paperGeometry.heightPx, zoom, pageCount, onNotify]);

  /* ---------- v0.1.9 表格进阶 ---------- */

  const touchAfterTableOp = useCallback((ok: boolean, okMsg: string, failMsg: string) => {
    if (ok) {
      touchDocument();
      onNotify(okMsg);
    } else {
      onNotify(failMsg);
    }
    return ok;
  }, [onNotify, touchDocument]);

  // 表格上下文选项卡：光标离开表格时自动收起（Word 范式）
  useEffect(() => {
    if (!selection.inTable && (ribbonTab === 'table-design' || ribbonTab === 'table-layout')) {
      setRibbonTab('home');
    }
  }, [selection.inTable, ribbonTab]);

  const contentWidthPx = Math.max(200, paperGeometry.widthPx - 2 * paperGeometry.marginXPx);
  const contentHeightPt = Math.max(60, ((paperGeometry.heightPx - 2 * paperGeometry.marginYPx) * 72) / 96);

  const tableApi: RibbonTableApi = useMemo(
    () => ({
      inTable: selection.inTable,
      showGridlines: showTableGridlines,
      onToggleGridlines: () => setShowTableGridlines((v) => !v),
      onOpenProperties: () => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        const snap = collectTablePropsSnapshot(editor);
        if (!snap) return;
        const f = snap.fields;
        const rowAttrs = getSelectedRowAttrs(editor) ?? {};
        const draft: TablePropsDraft = {
          tableWidthEnabled: f.tableWidth != null,
          tableWidth: f.tableWidth ?? { value: 100, unit: '%' },
          align: f.tableAlign ?? 'left',
          indentLeftPt: f.indentLeftPt ?? 0,
          textWrap: f.textWrap ?? 'none',
          rows: f.rows.map((r) => ({
            heightEnabled: r.rowHeightPt != null,
            heightPt: r.rowHeightPt ?? 20,
            heightRule: r.rowHeightRule ?? 'min',
            allowBreak: r.allowBreakAcrossPages !== false,
            headerRepeat: r.headerRepeat !== false,
          })),
          colWidths: [...f.colWidths],
          cells: f.cells.map((rowCells) =>
            rowCells.map((c) => ({
              verticalAlign: c.verticalAlign,
              textDirection: c.textDirection,
            })),
          ),
          altTitle: String(rowAttrs.altTitle ?? ''),
          altDescription: String(rowAttrs.altDescription ?? ''),
        };
        setTablePropsDraft({ draft, rowIndex: snap.rowIndex, colIndex: snap.colIndex });
      },
      onOpenSplitCell: () => setSplitCellOpen(true),
      onOpenDeleteCells: () => setDeleteCellsOpen(true),
      merge: () => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        touchAfterTableOp(opMergeCells(editor), '已合并选区单元格', '合并失败：请选中相邻单元格区域');
      },
      insertRowAbove: () => touchAfterTableOp(Boolean(editorRef.current?.chain().focus().addRowBefore().run()), '已在上方插入行', '操作失败'),
      insertRowBelow: () => touchAfterTableOp(Boolean(editorRef.current?.chain().focus().addRowAfter().run()), '已在下方插入行', '操作失败'),
      insertColumnLeft: () => touchAfterTableOp(Boolean(editorRef.current?.chain().focus().addColumnBefore().run()), '已在左侧插入列', '操作失败'),
      insertColumnRight: () => touchAfterTableOp(Boolean(editorRef.current?.chain().focus().addColumnAfter().run()), '已在右侧插入列', '操作失败'),
      deleteRow: () => touchAfterTableOp(Boolean(editorRef.current?.chain().focus().deleteRow().run()), '已删除当前行', '操作失败'),
      deleteColumn: () => touchAfterTableOp(Boolean(editorRef.current?.chain().focus().deleteColumn().run()), '已删除当前列', '操作失败'),
      deleteTable: () => touchAfterTableOp(Boolean(editorRef.current?.chain().focus().deleteTable().run()), '已删除表格', '操作失败'),
      splitTable: () => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        touchAfterTableOp(opSplitTable(editor), '已拆分表格', '拆分表格失败：光标需在表格第 2 行及以后');
      },
      distributeRows: () => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        touchAfterTableOp(opDistributeRows(editor, contentHeightPt), '已分布行（行高均分）', '分布行失败：表格无已知高度');
      },
      distributeColumns: () => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        touchAfterTableOp(opDistributeColumns(editor, contentWidthPx), '已分布列（列宽均分）', '分布列失败：表格无已知宽度');
      },
      autoFit: (m) => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        if (m === 'window') {
          const okA = opSetTableAttrs(editor, { tableWidth: { value: 100, unit: '%' } });
          const okB = opAutoFit(editor, 'content');
          touchAfterTableOp(okA || okB, '已根据窗口调整表格（宽度 100%）', '操作失败');
          return;
        }
        if (m === 'fixed') {
          touchAfterTableOp(opAutoFit(editor, 'window', contentWidthPx), '已固定列宽（均分可用宽度）', '操作失败');
          return;
        }
        touchAfterTableOp(opAutoFit(editor, 'content'), '已根据内容调整表格（清除固定列宽）', '操作失败');
      },
      setRowHeightPt: (pt) => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        touchAfterTableOp(
          opSetRowAttrs(editor, pt == null ? { rowHeightPt: null, rowHeightRule: null } : { rowHeightPt: pt, rowHeightRule: 'min' }),
          pt == null ? '已清除指定行高' : `已设置行高 ${pt.toFixed(1)}pt`,
          '设置行高失败',
        );
      },
      setCellVerticalAlign: (v) => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        touchAfterTableOp(opSetCellAttrs(editor, { verticalAlign: v }), v ? `已设置单元格垂直对齐：${v === 'top' ? '顶端' : v === 'middle' ? '居中' : '底端'}` : '已恢复顶端对齐', '设置失败');
      },
      setCellTextAlign: (v) => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        editor.chain().focus().setTextAlign(v).run();
        touchDocument();
      },
      toggleHeaderRepeat: () => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        const rowAttrs = getSelectedRowAttrs(editor);
        const repeat = rowAttrs?.headerRepeat === false;
        touchAfterTableOp(
          opSetRowAttrs(editor, { headerRepeat: repeat ? null : false }),
          repeat ? '已恢复：在各页顶端以标题行形式重复出现' : '已设置：表头不在各页顶端重复',
          '设置失败',
        );
      },
      cycleTextDirection: () => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        const cellAttrs = getSelectedCellAttrs(editor);
        const next = cellAttrs?.textDirection === 'ttb' ? null : 'ttb';
        touchAfterTableOp(
          opSetCellAttrs(editor, { textDirection: next }),
          next === 'ttb' ? '单元格文字方向：垂直（编辑态竖排显示；仅随 .typz 保存）' : '单元格文字方向：水平',
          '设置失败',
        );
      },
      select: (kind) => {
        const editor = editorRef.current;
        if (!editor) return;
        opSelect(editor, kind);
      },
      insertTableAt: (rows, cols) => {
        const editor = editorRef.current;
        if (!editor || mode === 'view') return;
        editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
        touchDocument();
        onNotify(`已插入 ${rows} 行 × ${cols} 列表格`);
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selection.inTable, mode, showTableGridlines, contentWidthPx, contentHeightPt, onNotify, touchDocument, touchAfterTableOp],
  );

  /** 表格属性对话框：确定 → 只把被编辑过的行/列/单元格写回模型（取消不写）。 */
  const applyTableProperties = useCallback(
    (
      draft: TablePropsDraft,
      editedRows: Set<number>,
      editedCols: Set<number>,
      editedCells: Set<string>,
    ) => {
      const editor = editorRef.current;
      if (!editor || mode === 'view') {
        setTablePropsDraft(null);
        return;
      }
      const snap = collectTablePropsSnapshot(editor);
      if (!snap) {
        setTablePropsDraft(null);
        return;
      }
      const result = {
        table: {
          tableWidth: draft.tableWidthEnabled ? { ...draft.tableWidth } : null,
          tableAlign: draft.align === 'left' ? null : draft.align,
          indentLeftPt: draft.align === 'left' && draft.indentLeftPt > 0 ? draft.indentLeftPt : null,
          textWrap: draft.textWrap === 'wrap' ? 'wrap' : null,
        },
        rows: [...editedRows].map((i) => {
          const r = draft.rows[Math.min(i, draft.rows.length - 1)];
          return {
            index: i,
            patch: {
              rowHeightPt: r.heightEnabled ? r.heightPt : null,
              rowHeightRule: r.heightEnabled ? r.heightRule : null,
              allowBreakAcrossPages: r.allowBreak,
              headerRepeat: r.headerRepeat ? null : false,
            },
          };
        }),
        cols: [...editedCols].map((i) => ({ index: i, widthPx: draft.colWidths[i] ?? null })),
        cells: [...editedCells].map((key) => {
          const [r, c] = key.split(':').map(Number);
          const rowCells = draft.cells[Math.min(r, draft.cells.length - 1)];
          const cell = rowCells?.[Math.min(c, Math.max(0, rowCells.length - 1))];
          return {
            row: r,
            col: c,
            patch: {
              verticalAlign: cell?.verticalAlign ?? null,
              textDirection: cell?.textDirection ?? null,
            } as Record<string, unknown>,
          };
        }),
      };
      // 替代文字（表级语义）写入锚点单元格（sidecar 偏好；Typst 无对应项）
      result.cells.push({
        row: snap.rowIndex,
        col: snap.colIndex,
        patch: {
          altTitle: draft.altTitle.trim() || null,
          altDescription: draft.altDescription.trim() || null,
        } as Record<string, unknown>,
      });
      const ok = applyTablePropsOp(editor, result);
      setTablePropsDraft(null);
      touchAfterTableOp(ok, '已应用表格属性', '应用表格属性失败');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode, onNotify, touchDocument],
  );

  /** 表格右键菜单命令分发。 */
  const handleTableCtxCommand = useCallback(
    (cmd: string) => {
      switch (cmd) {
        case 'insertRowAbove': tableApi.insertRowAbove(); break;
        case 'insertRowBelow': tableApi.insertRowBelow(); break;
        case 'insertColumnLeft': tableApi.insertColumnLeft(); break;
        case 'insertColumnRight': tableApi.insertColumnRight(); break;
        case 'deleteCells': tableApi.onOpenDeleteCells(); break;
        case 'splitCells': tableApi.onOpenSplitCell(); break;
        case 'merge': tableApi.merge(); break;
        case 'textDirection': tableApi.cycleTextDirection(); break;
        case 'properties': tableApi.onOpenProperties(); break;
        default: break;
      }
    },
    [tableApi],
  );


  return (
    <div className="editor-shell">
      <Ribbon
        editor={editorInstance}
        selection={selection}
        tab={ribbonTab}
        onTabChange={setRibbonTab}
        fonts={fonts}
        mode={mode}
        onModeChange={(m) => {
          setMode(m);
          if (m === 'review') setSideTab('review');
        }}
        showNav={showNav}
        showRuler={showRuler}
        showPreview={showPreview}
        zoom={zoom}
        onToggleNav={toggleNav}
        onToggleRuler={toggleRuler}
        onTogglePreview={togglePreview}
        onToggleFullscreen={toggleFullscreen}
        onZoomChange={setZoom}
        onAddComment={addComment}
        onAcceptAllSuggestions={() => resolveAllSuggestions(true)}
        onRejectAllSuggestions={() => resolveAllSuggestions(false)}
        onInsertImage={async () => {
          if (mode === 'view') return;
          const asset = await bridge.pickImageAsset(doc.assetsDir);
          if (!asset) return;
          editorRef.current
            ?.chain()
            .focus()
            .insertContent({ type: 'image', attrs: { src: asset.dataUrl, relPath: asset.relPath } })
            .run();
          setDirty(true);
          onNotify(`已插入图片：${asset.relPath}`);
        }}
        onInsertLink={() => {
          if (mode === 'view') return;
          setDialog('link');
        }}
        onInsertTable={() => {
          if (mode !== 'view') setInsertTableOpen(true);
        }}
        onFind={() => {
          setFindMode('find');
          setFindOpen(true);
        }}
        onReplace={() => {
          if (mode !== 'view') {
            setFindMode('replace');
            setFindOpen(true);
          }
        }}
        onPrint={() => setPrintOpen(true)}
        onExportPdf={() => void onExportPdf(currentSource())}
        onSave={() => void doSave()}
        onSaveAs={(format) => {
          const src = buildSavableSource();
          if (src != null) void onSaveAs(format, src, sidecar());
        }}
        onBack={onBack}
        onOpenBackstage={onOpenBackstage}
        onNotify={onNotify}
        renderMode={renderMode}
        onRenderModeChange={setRenderMode}
        showGrid={showGrid}
        onToggleGrid={() => setShowGrid((v) => !v)}
        designId={designId}
        onApplyDesign={applyDesign}
        onApplyLayout={applyLayout}
        onInsertMath={() => setDialog('math')}
        onInsertFootnote={() => setDialog('footnote')}
        onInsertToc={() => insertBlockNode({ type: 'tocBlock' }, '已插入自动目录（#outline），预览中查看效果')}
        onInsertPageBreak={() => insertBlockNode({ type: 'pageBreak' }, '已插入分页符（#pagebreak）')}
        onInsertCrossRef={() => setDialog('crossref')}
        onInsertBibliography={() => setDialog('bibliography')}
        onImageWidth={applyImageWidth}
        onImageCaption={() => {
          if (mode === 'view') return;
          if (!editorRef.current?.isActive('image')) {
            onNotify('请先单击选中一张图片，再添加题注');
            return;
          }
          setDialog('caption');
        }}
        onOpenHelp={() => setDialog('help')}
        onOpenShortcuts={() => setDialog('shortcuts')}
        onOpenDocs={() => void bridge.openInShell('https://github.com/MichaelZhouZ-studio/typdoc#readme').catch(() => onNotify('无法打开外部浏览器'))}
        onCheckUpdate={() => setUpdateDialogOpen(true)}
        onOpenFeedback={() => void bridge.openInShell('https://github.com/MichaelZhouZ-studio/typdoc/issues').catch(() => onNotify('无法打开外部浏览器'))}
        customStyles={customStyles}
        onApplyStyle={applyStyle}
        onOpenCreateStyle={() => setDialog('style-create')}
        onOpenApplyStyles={() => setDialog('styles-apply')}
        headerFooter={headerFooter}
        onApplyHeaderFooterPreset={applyHeaderFooterPreset}
        onOpenHeaderFooterEdit={() => setDialog('headerfooter')}
        onRemoveHeaderFooter={() => updateHeaderFooter({ ...defaultHeaderFooter() }, '已删除页眉和页脚')}
        onInsertTextBox={insertTextBox}
        onOpenPageSetup={() => setDialog('pagesetup')}
        onInsertTocStyle={insertTocStyle}
        onRemoveToc={removeToc}
        tableApi={tableApi}
      />
      <style>{TABLE_CONTEXT_MENU_CSS}</style>

      {mode === 'review' && showTrackBar && (
        <div className="track-changes-bar" role="status" aria-label="修订状态">
          <span className="track-badge">修订已开启</span>
          <span className="track-text">
            作者：{APP_AUTHOR} · 打字/删除自动记录修订（插入下划线、删除删除线）· 未决 {pendingSuggestionCount} 处；在右侧「审阅」逐条或全部处理
          </span>
          {doc.format === 'typ' && <span className="track-warn">纯 .typ 不保留未决修订，请另存 .typz</span>}
          <button type="button" className="track-bar-btn" onClick={() => resolveAllSuggestions(true)}>接受全部</button>
          <button type="button" className="track-bar-btn" onClick={() => resolveAllSuggestions(false)}>拒绝全部</button>
          <button type="button" className="track-close" title="关闭提示条（修订仍保持开启）" aria-label="关闭修订提示条" onClick={() => setShowTrackBar(false)}>✕</button>
        </div>
      )}

      <div className="editor-workspace">
        {showNav && (
          <NavigationPanel
            tab={navTab}
            onTabChange={setNavTab}
            headings={headings}
            pageCount={pageCount}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchResults={searchResults}
            onJumpText={jumpToText}
            pageSvgs={renderPages.map((p) => p.svg)}
            onJumpPage={jumpToPage}
            onClose={() => setShowNav(false)}
          />
        )}

        <div className="canvas-column">
          {showRuler && (
            <div className="ruler">
              <span>0</span><span style={{ marginLeft: 72 }}>2</span><span style={{ marginLeft: 72 }}>4</span>
              <span style={{ marginLeft: 72 }}>6</span><span style={{ marginLeft: 72 }}>8</span>
              <span style={{ marginLeft: 72 }}>10 cm</span>
            </div>
          )}
          {renderPages.length > 0 && (
            <div className="stageb-banner" role="status" aria-label="真实排版状态">
              <span>
                真实排版校准 · {renderPages.length} 页 · {renderElapsedMs}ms
                {renderTruncated ? `（共 ${pageCount} 页，仅渲染前 ${renderPages.length} 页）` : ''}
                {paperGeometry.calibrated ? ' · 画布几何已按真实页面校准' : ''}
                {' · '}光标约在第 {caretPage} 页
              </span>
              {pagesMode && (
                <button type="button" className="track-bar-btn" onClick={() => setRenderMode('off')}>返回编辑</button>
              )}
            </div>
          )}
          <div className="canvas-scroll" ref={canvasScrollRef}>
            <div
              className={`stage${showGrid ? ' show-grid' : ''}${showTableGridlines ? ' show-table-gridlines' : ''}`}
              onContextMenu={(e) => {
                if (selection.inTable && mode !== 'view' && renderMode !== 'pages') {
                  e.preventDefault();
                  setTableCtxMenu({ x: e.clientX, y: e.clientY });
                }
              }}

              style={{
                width: `${paperGeometry.widthPx}px`,
                transform: `scale(${zoom / 100})`,
                ...(pagesMode && previewLayerHeight > 0 ? { minHeight: `${previewLayerHeight}px` } : {}),
              }}
            >
              {pagesMode && renderPages.length > 0 && (
                <PageRenderLayer pages={renderPages} />
              )}
              <div
                className={`paper${pagesMode && renderPages.length > 0 ? ' is-hidden' : ''}`}
                data-calibrated={paperGeometry.calibrated ? 'true' : 'false'}
                data-layout-calibrated={layoutCalibrated ? 'true' : 'false'}
                data-render-mode={renderMode}
                style={{
                  width: layoutCalibrated
                    ? `var(--td-page-width, ${paperGeometry.widthPx}px)`
                    : `${paperGeometry.widthPx}px`,
                  minHeight: layoutCalibrated
                    ? `var(--td-page-height, ${paperGeometry.heightPx}px)`
                    : `${paperGeometry.heightPx}px`,
                  padding: layoutCalibrated
                    ? `var(--td-margin-top, ${paperGeometry.marginYPx}px) var(--td-margin-right, ${paperGeometry.marginXPx}px) var(--td-margin-bottom, ${paperGeometry.marginYPx}px) var(--td-margin-left, ${paperGeometry.marginXPx}px)`
                    : `${paperGeometry.marginYPx}px ${paperGeometry.marginXPx}px`,
                  ...(layoutCssVars as Record<string, string>),
                  ['--doc-font' as string]: `"${docTypography.font}", "SimSun", "Noto Serif CJK SC", sans-serif`,
                  ['--doc-size' as string]: `${docTypography.sizePt}pt`,
                }}
              >
                <div ref={hostRef} />
              </div>
            </div>
          </div>
          {settings.showStatusBar && (
            <div className="editor-statusbar w-statusbar">
              <div className="w-status-left">
                <span title={`光标约在第 ${caretPage} 页，共 ${pageCount} 页（按真实页面几何估算）`}>{wordCount} 个字 · 第 {caretPage}/{pageCount} 页</span>
                <span className="w-status-check" title="拼写与语法检查">
                  <WordIcon name="check" size={13} />
                </span>
                <span title={`${selection.font} / ${selection.sizeLabel} / ${selection.style} / ${saveStatus}`}>
                  简体中文(中国大陆)
                </span>
                <span className="w-status-detail" title="当前选区与保存状态">
                  {selection.font === '混合' ? '字体：混合' : selection.font} · {selection.sizeLabel} · {mode === 'edit' ? '编辑' : mode === 'review' ? '审阅（修订）' : '只读查看'} · {saveStatus}
                </span>
              </div>
              <div className="w-status-right">
                <button
                  type="button"
                  className="w-status-btn"
                  title="真实排版预览：分页预览 / 关闭（返回编辑）"
                  onClick={() => setRenderMode((m) => (m === 'pages' ? 'off' : 'pages'))}
                >
                  分页预览 · {pagesMode ? '开' : '关'}
                </button>
                <button type="button" className="w-status-btn" onClick={toggleFullscreen} title={fullscreen ? '退出专注模式' : '专注模式'}>
                  <WordIcon name="focus" size={13} /> 专注
                </button>
                <button type="button" className={`w-status-icon${showPreview ? ' active' : ''}`} title="阅读视图 / 实时预览" onClick={togglePreview}>
                  <WordIcon name="readingMode" size={14} />
                </button>
                <button type="button" className="w-status-icon active" title="打印布局" onClick={() => setPrintOpen(true)}>
                  <WordIcon name="printLayout" size={14} />
                </button>
                <button type="button" className="w-status-icon active" title="Web 布局" onClick={toggleNav}>
                  <WordIcon name="eye" size={14} />
                </button>
                <button type="button" className="w-status-icon" title="缩小" onClick={() => setZoom(Math.max(50, zoom - 10))}>
                  <WordIcon name="zoomOut" size={12} />
                </button>
                <input
                  className="w-zoom-slider"
                  type="range"
                  min={50}
                  max={200}
                  step={10}
                  value={zoom}
                  aria-label="缩放"
                  onChange={(e) => setZoom(Number(e.target.value))}
                />
                <button type="button" className="w-status-icon" title="放大" onClick={() => setZoom(Math.min(200, zoom + 10))}>
                  <WordIcon name="zoomIn" size={12} />
                </button>
                <span className="w-zoom-value">{zoom}%</span>
              </div>
            </div>
          )}
        </div>

        {sideTab && (
          <SidePanel
            tab={sideTab}
            onTabChange={setSideTab}
            onClose={() => {
              setSideTab(null);
              setShowPreview(false);
            }}
            width={sideWidth}
            onWidthChange={setSideWidth}
            comments={comments}
            commentDraft={commentDraft}
            onCommentDraftChange={(body) => setCommentDraft((prev) => (prev ? { ...prev, body } : prev))}
            onSaveComment={saveCommentDraft}
            onCancelComment={cancelCommentDraft}
            suggestions={suggestions}
            onAcceptAll={() => resolveAllSuggestions(true)}
            onRejectAll={() => resolveAllSuggestions(false)}
            previewSvg={previewSvg}
            errors={compileErrors}
            warnings={compileWarnings}
            compileOk={compileOk}
            isTypz={doc.format === 'typz'}
            onAddComment={addComment}
            onDeleteComment={deleteComment}
            onLocateComment={locateComment}
            onAcceptSuggestion={(id) => resolveSuggestion(id, true)}
            onRejectSuggestion={(id) => resolveSuggestion(id, false)}
            onLocateSuggestion={locateSuggestionItem}
            onTypzHint={() => onNotify('批注与未决建议仅能完整保存在 .typz；请用「另存 .typz」')}
            snapshots={snapshots}
            selectedSnapshot={selectedSnapshot}
            snapshotDiff={snapshotDiff}
            onSelectSnapshot={(id) => void selectSnapshot(id)}
            onRestoreSnapshot={(id) => void restoreSnapshot(id)}
            onCleanupSnapshots={() => {
              void bridge.cleanupSnapshots(snapshotsKey).then((count) => {
                refreshSnapshots();
                setSelectedSnapshot(null);
                onNotify(`已清理 ${count} 个快照`);
              });
            }}
          />
        )}
      </div>

      {findOpen && (
        <FindReplacePanel
          mode={findMode}
          onModeChange={setFindMode}
          query={searchQuery}
          onQueryChange={(q) => {
            setSearchQuery(q);
            setFindActive(0);
          }}
          replaceText={replaceText}
          onReplaceTextChange={setReplaceText}
          caseSensitive={findCase}
          onCaseSensitiveChange={(v) => {
            setFindCase(v);
            setFindActive(0);
          }}
          matches={matches}
          activeIndex={findActive}
          onPrev={() => goToMatch(-1)}
          onNext={() => goToMatch(1)}
          onReplaceOne={replaceOne}
          onReplaceAll={replaceAll}
          onClose={() => setFindOpen(false)}
        />
      )}

      {updateDialogOpen && (
        <UpdateDialog
          api={updaterApi}
          lockedSource={updateLockedSource}
          onLockedSourceChange={setUpdateLockedSource}
          onInstallAccepted={handleUpdateInstall}
          subscribeProgress={subscribeUpdateProgress}
          onClose={() => setUpdateDialogOpen(false)}
        />
      )}

      {docxExportReport && (
        <DocxReportDialog report={docxExportReport} fileName={doc.name} onClose={() => setDocxExportReport(null)} />
      )}

      {insertTableOpen && (
        <InsertTableDialogEx
          defaultCols={settings.tableInsertCols}
          defaultRows={settings.tableInsertRows}
          rememberDefault={settings.tableInsertRemember}
          onInsert={(cols, rows, autofit, fixedWidthPx, remember) => {
            setInsertTableOpen(false);
            if (mode === 'view') return;
            const editor = editorRef.current;
            if (!editor) return;
            editor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
            // 自动调整映射（规格 P0-3.2）：固定值 → 显式 px 列宽；根据内容 → auto；
            // 根据窗口 → fr（映射为表宽 100% + auto 列）；按现有序列化风格保持一致。
            if (autofit === 'fixed-value' && fixedWidthPx != null) {
              for (let c = 0; c < cols; c += 1) opSetColumnWidth(editor, c, fixedWidthPx);
            } else if (autofit === 'window') {
              opSetTableAttrs(editor, { tableWidth: { value: 100, unit: '%' } });
            }
            if (remember) {
              onApplySettingsPatch?.({
                tableInsertRemember: true,
                tableInsertCols: cols,
                tableInsertRows: rows,
                tableInsertAutofit: autofit,
              });
            }
            setDirty(true);
            setSaveStatus('未保存');
            setEditorTick((n) => n + 1);
            onNotify(`已插入 ${rows} 行 × ${cols} 列表格`);
          }}
          onClose={() => setInsertTableOpen(false)}
        />
      )}

      {tablePropsDraft && (
        <TablePropertiesDialog
          initial={tablePropsDraft.draft}
          initialRow={tablePropsDraft.rowIndex}
          initialCol={tablePropsDraft.colIndex}
          onApply={(draft, editedRows, editedCols, editedCells) => applyTableProperties(draft, editedRows, editedCols, editedCells)}
          onClose={() => setTablePropsDraft(null)}
        />
      )}
      {splitCellOpen && (
        <SplitCellDialog
          onApply={(cols, rows, mergeFirst) => {
            setSplitCellOpen(false);
            const editor = editorRef.current;
            if (!editor || mode === 'view') return;
            touchAfterTableOp(opSplitCells(editor, cols, rows, mergeFirst), `已拆分单元格：${cols} 列 × ${rows} 行`, '拆分失败：请先选中要拆分的单元格');
          }}
          onClose={() => setSplitCellOpen(false)}
        />
      )}
      {deleteCellsOpen && (
        <DeleteCellsDialog
          onApply={(mode2) => {
            setDeleteCellsOpen(false);
            const editor = editorRef.current;
            if (!editor || mode === 'view') return;
            touchAfterTableOp(
              opDeleteCells(editor, mode2),
              mode2 === 'left' ? '已删除单元格：右侧单元格左移' : mode2 === 'up' ? '已删除单元格：下方单元格上移' : mode2 === 'row' ? '已删除整行' : '已删除整列',
              '删除失败：请先选中单元格',
            );
          }}
          onClose={() => setDeleteCellsOpen(false)}
        />
      )}
      {tableCtxMenu && (
        <TableContextMenu
          state={tableCtxMenu}
          onCommand={handleTableCtxCommand}
          onClose={() => setTableCtxMenu(null)}
          onInsertLink={() => setDialog('link')}
          onAddComment={() => addComment()}
        />
      )}

      {printOpen && (
        <PrintPreviewDialog
          svg={previewSvg}
          diagnostics={[...compileErrors, ...compileWarnings]}
          busy={printBusy}
          onPrint={() => void doPrint()}
          onClose={() => setPrintOpen(false)}
        />
      )}

      {dialog === 'link' && (
        <PromptDialog
          title="插入链接"
          fields={[
            { key: 'label', label: '显示文字', placeholder: '留空则直接显示地址' },
            { key: 'href', label: '链接地址', initial: 'https://', required: true },
          ]}
          confirmLabel="插入"
          onSubmit={(v) => {
            setDialog(null);
            const href = v.href.trim();
            if (!href) return;
            const label = v.label.trim() || href;
            const editor = editorRef.current;
            if (!editor) return;
            editor.chain().focus().insertContent({ type: 'text', text: label, marks: [{ type: 'link', attrs: { href } }] }).run();
            setDirty(true);
            setSaveStatus('未保存');
            setEditorTick((n) => n + 1);
            onNotify('已插入链接');
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog === 'math' && (
        <PromptDialog
          title="插入行内公式"
          hint="输入 Typst 数学语法（不含两侧 $），例如：x^2 + y^2 = r^2 或 sum_(i=1)^n i"
          fields={[{ key: 'formula', label: '公式', initial: 'x^2 + y^2 = r^2', required: true }]}
          confirmLabel="插入公式"
          onSubmit={(v) => {
            setDialog(null);
            const formula = v.formula.trim();
            if (!formula) return;
            insertBlockNode({ type: 'typstMath', attrs: { formula } }, '已插入行内公式（序列化为 $...$）');
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog === 'footnote' && (
        <PromptDialog
          title="插入脚注"
          hint="脚注内容序列化为 Typst #footnote[...]，由 Typst 自动编号并排到页面底部。"
          fields={[{ key: 'text', label: '脚注内容', required: true }]}
          confirmLabel="插入脚注"
          onSubmit={(v) => {
            setDialog(null);
            const text = v.text.trim();
            if (!text) return;
            insertBlockNode({ type: 'typstFootnote', attrs: { text } }, '已插入脚注（#footnote）');
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog === 'caption' && (
        <PromptDialog
          title="图片题注"
          hint="题注写入 Typst #figure(image(...), caption: [...])；留空则移除题注（恢复为独立 #image）。"
          fields={[{ key: 'caption', label: '题注文字', placeholder: '例如：图 1 系统架构' }]}
          confirmLabel="设置题注"
          onSubmit={(v) => {
            setDialog(null);
            const editor = editorRef.current;
            if (!editor) return;
            const caption = v.caption.trim() || null;
            editor.chain().focus().updateAttributes('image', { caption }).run();
            setDirty(true);
            setSaveStatus('未保存');
            setEditorTick((n) => n + 1);
            onNotify(caption ? `已设置图片题注：${caption}` : '已移除图片题注');
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog === 'crossref' && (
        <CrossReferenceDialog
          headings={headings}
          figures={collapseFigures()}
          onInsert={(target, label, options) => {
            setDialog(null);
            insertBlockNode(
              { type: 'typstRef', attrs: { target, label, prefix: options.prefix, separator: options.separator } },
              `已插入交叉引用 → ${label}（${options.prefix}@${target}）`,
            );
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog === 'style-create' && (
        <CreateStyleDialog onSave={createCustomStyle} onClose={() => setDialog(null)} />
      )}
      {dialog === 'styles-apply' && (
        <ApplyStylesDialog
          styles={customStyles}
          current={selection.style}
          onApply={applyStyle}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'headerfooter' && (
        <HeaderFooterDialog
          initial={headerFooter}
          onSave={(options) => {
            setDialog(null);
            updateHeaderFooter(options, '已更新页眉和页脚（#set page(header/footer)，保存后重开生效）');
          }}
          onRemove={() => {
            setDialog(null);
            updateHeaderFooter(
              { ...defaultHeaderFooter(), headerDistanceCm: headerFooter.headerDistanceCm, footerDistanceCm: headerFooter.footerDistanceCm },
              '已删除页眉和页脚',
            );
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'textbox' && (
        <TextBoxDialog
          title={editingTextBox ? '编辑文本框' : '插入文本框'}
          initial={editingTextBox ? { text: editingTextBox.text, vertical: editingTextBox.vertical } : { text: '', vertical: false }}
          onSave={saveTextBox}
          onClose={() => { setEditingTextBox(null); setDialog(null); }}
        />
      )}
      {dialog === 'pagesetup' && (
        <PageSetupDialog
          initial={pageSetup}
          onApply={applyPageSetup}
          onSetDefault={setDefaultFromPageSetup}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'toc-custom' && (
        <TocDialog
          initial={{ title: '目录', depth: 3, indent: 'auto' }}
          onSave={(value) => {
            setDialog(null);
            insertBlockNode(
              { type: 'tocBlock', attrs: { title: value.title, depth: value.depth, indent: value.indent } },
              `已插入自定义目录（#outline(title: [${value.title}], depth: ${value.depth}, indent: ${value.indent})）`,
            );
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {dialog === 'bibliography' && (
        <PromptDialog
          title="插入参考文献（基础）"
          hint="每行一条文献。基础版输出「= 参考文献」+ 编号条目，适合少量引用；完整 .bib 文献库与引用样式留在后续版本。"
          fields={[{ key: 'entries', label: '文献条目（每行一条）', multiline: true, initial: '作者. 标题. 期刊, 年份.', required: true }]}
          confirmLabel="插入参考文献"
          onSubmit={(v) => {
            setDialog(null);
            const entries = v.entries.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
            if (entries.length === 0) return;
            insertBlockNode({ type: 'bibliographyBlock', attrs: { entries } }, `已插入参考文献（${entries.length} 条）`);
          }}
          onClose={() => setDialog(null)}
        />
      )}

      {(dialog === 'help' || dialog === 'shortcuts') && (
        <HelpDialog
          shortcuts={shortcuts}
          onOpenDocs={() => void bridge.openInShell('https://github.com/MichaelZhouZ-studio/typdoc#readme').catch(() => onNotify('无法打开外部浏览器'))}
          onOpenFeedback={() => void bridge.openInShell('https://github.com/MichaelZhouZ-studio/typdoc/issues').catch(() => onNotify('无法打开外部浏览器'))}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

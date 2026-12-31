import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Editor, JSONContent } from '@tiptap/core';
import { Ribbon } from '../components/Ribbon';
import type { EditMode, RibbonTab } from '../components/Ribbon';
import { FindReplacePanel, InsertTableDialog } from '../components/FindReplacePanel';
import { PrintPreviewDialog } from '../components/PrintPreviewDialog';
import { NavigationPanel, SidePanel } from '../components/EditorSidePanels';
import { WordIcon } from '../components/FluentIcons';
import type { BackstageSection } from '../pages/BackstagePage';
import type { HeadingEntry, NavTab, SideTab } from '../components/EditorSidePanels';
import { createEditorKernel } from '../editor/EditorKernel';
import type { RevisionMeta } from '../editor/extensions';
import { computeSelectionState } from '../editor/selection';
import type { SelectionState } from '../editor/selection';
import { applyFindQuery, findMatches, replaceAllMatches } from '../editor/findHighlight';
import { lineDiff } from '../editor/textDiff';
import type { DiffLine } from '../editor/textDiff';
import {
  applySettingsToPreamble,
  documentTypographyFromPreamble,
  hydrateImageNodes,
  parseTypstToModel,
  preambleFromSettings,
  sanitizePreambleFonts,
  serializeModelToTypst,
} from '../editor/typstModel';
import type { DocNode } from '../editor/typstModel';
import { APP_AUTHOR } from '../services/defaults';
import { bridge } from '../services';
import type {
  CommentItem,
  DocumentFile,
  EditorGuard,
  Settings,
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
  onBack: () => void;
  onNotify: (message: string) => void;
  onOpenBackstage: (section: BackstageSection) => void;
  onStats?: (stats: { pageCount: number; wordCount: number }) => void;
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
  onBack,
  onNotify,
  onOpenBackstage,
  onStats,
}: EditorPageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const localGuardRef = useRef<EditorGuard | null>(null);
  const trackChangesRef = useRef({ enabled: false, author: APP_AUTHOR });
  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);

  const initial = useMemo(() => parseTypstToModel(doc.content), [doc.content]);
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
  const [printOpen, setPrintOpen] = useState(false);
  const [printBusy, setPrintBusy] = useState(false);
  const [snapshots, setSnapshots] = useState<SnapshotInfo[]>([]);
  const [selectedSnapshot, setSelectedSnapshot] = useState<string | null>(null);
  const [snapshotBase, setSnapshotBase] = useState('');
  const snapshotsKey = doc.isDraft ? (doc.assetsDir ?? doc.path) : doc.path;
  const [dirty, setDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState('已保存');
  const [previewSvg, setPreviewSvg] = useState<string | null>(null);
  const [compileErrors, setCompileErrors] = useState<string[]>([]);
  const [compileWarnings, setCompileWarnings] = useState<string[]>([]);
  const [compileOk, setCompileOk] = useState(true);
  const [pageCount, setPageCount] = useState(1);
  const [wordCount, setWordCount] = useState(0);
  const [headings, setHeadings] = useState<HeadingEntry[]>([]);
  const [editorTick, setEditorTick] = useState(0);
  const [selection, setSelection] = useState<SelectionState>(() => computeSelectionState(null, docTypography));

  // 文档默认字体/字号变化时同步选区兜底显示
  useEffect(() => {
    setSelection(computeSelectionState(editorRef.current, docTypography));
  }, [docTypography]);

  const sidecar = useCallback((): SidecarData | null => {
    if (comments.length === 0 && suggestions.length === 0 && mode === 'edit') return null;
    return { version: 1, comments, suggestions, editorState: { mode } };
  }, [comments, suggestions, mode]);

  const currentSource = useCallback((): string => {
    const json = editorRef.current?.getJSON();
    return json ? serializeModelToTypst(preamble, json) : doc.content;
  }, [preamble, doc.content]);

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
        const parsed = parseTypstToModel(content);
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
      onTransaction: (transaction) => {
        const revision = transaction.getMeta('typdocRevision') as RevisionMeta | undefined;
        if (revision) {
          setSuggestions((prev) => [
            ...prev,
            {
              id: revision.id,
              kind: revision.kind,
              text: revision.text,
              status: 'pending',
              createdAt: revision.createdAt,
            },
          ]);
          setDirty(true);
          setSaveStatus('未保存');
          setEditorTick((n) => n + 1);
        }
        setSelection(computeSelectionState(editor, typographyRef.current));
      },
    });
    editorRef.current = editor;
    setEditorInstance(editor);
    setSelection(computeSelectionState(editor, typographyRef.current));
    setEditorTick((n) => n + 1);
    return () => {
      editor.destroy();
      editorRef.current = null;
      setEditorInstance(null);
    };
    // 仅随文档路径与图片资源水合完成重建；同一文档的切换模式用下方 effect 处理
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.path, hydratedInitial]);

  useEffect(() => {
    trackChangesRef.current.enabled = mode === 'review';
    editorRef.current?.setEditable(mode !== 'view');
  }, [mode]);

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

  // 防抖真实 Typst 编译预览（失败保留上次成功预览）
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void bridge
        .compilePreview(currentSource(), doc.assetsDir)
        .then((res) => {
          const errs = res.errors ?? (res.ok ? [] : res.diagnostics);
          const warns = res.warnings ?? (res.ok ? res.diagnostics : []);
          const success = res.ok && errs.length === 0;
          setCompileOk(success);
          setCompileErrors(errs);
          setCompileWarnings(warns);
          // 只有成功（无 error）时才更新预览；失败必须保留上次成功预览。
          if (success && res.svg) {
            setPreviewSvg(res.svg);
            setPageCount(res.pageCount || 1);
          }
        })
        .catch((e) => {
          setCompileOk(false);
          setCompileErrors([String(e)]);
          setCompileWarnings([]);
        });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [editorTick, preamble, doc.assetsDir, currentSource]);

  const doSave = useCallback(async () => {
    setSaveStatus('保存中…');
    try {
      await onSave(currentSource(), sidecar());
      setDirty(false);
      setSaveStatus('已保存');
      onNotify('已保存');
    } catch (e) {
      setSaveStatus('保存失败');
      onNotify(`保存失败：${String(e)}`);
    }
  }, [currentSource, sidecar, onSave, onNotify]);

  // 标题栏快速访问工具栏：保存 / 撤销 / 重做 / 查找 / 打印
  useEffect(() => {
    const onQuick = (event: Event) => {
      const kind = (event as CustomEvent<string>).detail;
      switch (kind) {
        case 'save': void doSave(); break;
        case 'undo': editorRef.current?.chain().focus().undo().run(); break;
        case 'redo': editorRef.current?.chain().focus().redo().run(); break;
        case 'find': setFindMode('find'); setFindOpen(true); break;
        case 'print': setPrintOpen(true); break;
        case 'saveas': void onSaveAs('typz', currentSource(), sidecar()); break;
        case 'exportpdf': void onExportPdf(currentSource()); break;
        default: break;
      }
    };
    const kinds = ['save', 'undo', 'redo', 'find', 'print', 'saveas', 'exportpdf'];
    for (const kind of kinds) window.addEventListener(`typdoc-quick-${kind}`, onQuick);
    return () => {
      for (const kind of kinds) window.removeEventListener(`typdoc-quick-${kind}`, onQuick);
    };
  }, [doSave, currentSource, sidecar, onSaveAs, onExportPdf]);

  // 自动保存框架：按选项间隔触发
  useEffect(() => {
    if (!settings.autoSave || !dirty) return;
    const id = window.setInterval(() => {
      void doSave();
    }, Math.max(10, settings.autoSaveIntervalSec) * 1000);
    return () => window.clearInterval(id);
  }, [settings.autoSave, settings.autoSaveIntervalSec, dirty, doSave]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === 's') {
        e.preventDefault();
        void doSave();
      } else if ((e.ctrlKey || e.metaKey) && key === 'f') {
        e.preventDefault();
        setFindMode('find');
        setFindOpen(true);
      } else if ((e.ctrlKey || e.metaKey) && key === 'h') {
        e.preventDefault();
        if (mode !== 'view') {
          setFindMode('replace');
          setFindOpen(true);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () =>     window.removeEventListener('keydown', onKey);
  }, [doSave, mode]);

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
      onNotify('请先选中要批注的文字');
      return;
    }
    const quote = editor.state.doc.textBetween(from, to, ' ');
    const body = window.prompt('批注内容：', '');
    if (body === null || body.trim() === '') return;
    const id = uid('c');
    editor.chain().focus().setMark('typdocComment', { commentId: id }).run();
    setComments((prev) => [
      ...prev,
      { id, quote, body: body.trim(), createdAt: new Date().toISOString() },
    ]);
    setSideTab('comments');
    setDirty(true);
    onNotify('已添加批注（保存为 .typz 时写入 sidecar）');
  }, [mode, onNotify]);

  const deleteComment = useCallback((id: string) => {
    const editor = editorRef.current;
    if (editor) {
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
      editor.view.dispatch(tr);
    }
    setComments((prev) => prev.filter((c) => c.id !== id));
    setDirty(true);
  }, []);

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

  const resolveSuggestion = useCallback(
    (id: string, accept: boolean) => {
      const editor = editorRef.current;
      const item = suggestions.find((s) => s.id === id);
      if (!editor || !item) return;
      const tr = editor.state.tr;
      const ranges: { from: number; to: number }[] = [];
      const markType = editor.schema.marks.typdocSuggestion;
      editor.state.doc.descendants((node, pos) => {
        if (!node.isText) return true;
        for (const m of node.marks ?? []) {
          if (m.type.name === 'typdocSuggestion' && m.attrs?.suggestionId === id) {
            ranges.push({ from: pos, to: pos + node.nodeSize });
          }
        }
        return true;
      });
      // 接受插入=去标记；拒绝插入=删文本；接受删除=删文本；拒绝删除=去标记
      const removeText = (item.kind === 'insert' && !accept) || (item.kind === 'delete' && accept);
      if (removeText) {
        for (let i = ranges.length - 1; i >= 0; i -= 1) {
          tr.delete(ranges[i].from, ranges[i].to);
        }
      } else if (markType) {
        for (const r of ranges) {
          tr.removeMark(r.from, r.to, markType);
        }
      }
      tr.setMeta('typdocTrackChanges', true);
      editor.view.dispatch(tr);
      setSuggestions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: accept ? 'accepted' : 'rejected' } : s)),
      );
      setDirty(true);
      onNotify(accept ? '已接受建议' : '已拒绝建议');
    },
    [suggestions, onNotify],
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
          const url = window.prompt('链接地址：', 'https://');
          if (!url) return;
          editorRef.current?.chain().focus().setLink({ href: url }).run();
          setDirty(true);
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
        onSaveAs={(format) => void onSaveAs(format, currentSource(), sidecar())}
        onBack={onBack}
        onOpenBackstage={onOpenBackstage}
        onNotify={onNotify}
      />

      {mode === 'review' && (
        <div className="track-changes-bar">
          <span className="track-badge">修订已开启</span>
          <span>
            作者：{APP_AUTHOR} · 直接打字/删除即可记录修订（插入下划线、删除删除线）；
            在右侧「审阅」栏逐条接受或拒绝。
          </span>
          {doc.format === 'typ' && (
            <strong>纯 .typ 不保留未决修订，请「另存 .typz」</strong>
          )}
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
            onJumpPage={(p) => onNotify(`页面定位：第 ${p} 页（共 ${pageCount} 页）`)}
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
          <div className="canvas-scroll">
            <div
              className="paper"
              style={{
                transform: `scale(${zoom / 100})`,
                ['--doc-font' as string]: `"${docTypography.font}", "SimSun", "Noto Serif CJK SC", sans-serif`,
                ['--doc-size' as string]: `${docTypography.sizePt}pt`,
              }}
            >
              <div ref={hostRef} />
            </div>
          </div>
          {settings.showStatusBar && (
            <div className="editor-statusbar w-statusbar">
              <div className="w-status-left">
                <span title={`第 1 页，共 ${pageCount} 页`}>{wordCount} 个字</span>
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
            comments={comments}
            suggestions={suggestions}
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

      {insertTableOpen && (
        <InsertTableDialog
          onInsert={(rows, cols, withHeader) => {
            setInsertTableOpen(false);
            if (mode === 'view') return;
            editorRef.current
              ?.chain()
              .focus()
              .insertTable({ rows, cols, withHeaderRow: withHeader })
              .run();
            setDirty(true);
            setSaveStatus('未保存');
            setEditorTick((n) => n + 1);
            onNotify(`已插入 ${rows} 行 × ${cols} 列表格`);
          }}
          onClose={() => setInsertTableOpen(false)}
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
    </div>
  );
}

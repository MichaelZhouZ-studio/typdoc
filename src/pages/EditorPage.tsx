import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Editor, JSONContent } from '@tiptap/core';
import { Ribbon } from '../components/Ribbon';
import type { EditMode, RibbonTab } from '../components/Ribbon';
import { NavigationPanel, SidePanel } from '../components/EditorSidePanels';
import type { HeadingEntry, NavTab, SideTab } from '../components/EditorSidePanels';
import { createEditorKernel } from '../editor/EditorKernel';
import { computeSelectionState } from '../editor/selection';
import type { SelectionState } from '../editor/selection';
import {
  applySettingsToPreamble,
  documentTypographyFromPreamble,
  parseTypstToModel,
  preambleFromSettings,
  serializeModelToTypst,
} from '../editor/typstModel';
import { bridge } from '../services';
import type { CommentItem, DocumentFile, Settings, SidecarData, SuggestionItem } from '../services/types';

interface EditorPageProps {
  doc: DocumentFile;
  settings: Settings;
  settingsVersion: number;
  fonts: string[];
  onSave: (content: string, sidecar: SidecarData | null) => Promise<void>;
  onSaveAs: (format: 'typ' | 'typz', content: string, sidecar: SidecarData | null) => Promise<void>;
  onExportPdf: (content: string) => Promise<void>;
  onBack: () => void;
  onNotify: (message: string) => void;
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
  onSave,
  onSaveAs,
  onExportPdf,
  onBack,
  onNotify,
}: EditorPageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<Editor | null>(null);
  const [editorInstance, setEditorInstance] = useState<Editor | null>(null);

  const initial = useMemo(() => parseTypstToModel(doc.content), [doc.content]);
  const docTitle = doc.name.replace(/\.typz?$/i, '');
  const [preamble, setPreamble] = useState<string[]>(
    initial.preamble.length > 0 ? initial.preamble : preambleFromSettings(settings, docTitle),
  );
  const docTypography = useMemo(
    () => documentTypographyFromPreamble(preamble, settings),
    [preamble, settings],
  );
  const typographyRef = useRef(docTypography);
  typographyRef.current = docTypography;

  // 「应用到当前文档」：重写文档级 #set text/#set page，并立即触发预览重编译
  useEffect(() => {
    if (settingsVersion === 0) return;
    setPreamble((prev) => applySettingsToPreamble(prev, settings, docTitle));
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
  const [searchQuery, setSearchQuery] = useState('');
  const [draftSuggestion, setDraftSuggestion] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saveStatus, setSaveStatus] = useState('已保存');
  const [previewSvg, setPreviewSvg] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<string[]>([]);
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

  // 创建真实 TipTap 编辑器
  useEffect(() => {
    if (!hostRef.current) return;
    const editor = createEditorKernel({
      element: hostRef.current,
      content: initial.doc,
      editable: mode !== 'view',
      onUpdate: () => {
        setDirty(true);
        setSaveStatus('未保存');
        setEditorTick((n) => n + 1);
      },
      onTransaction: () => {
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
    // 仅随文档路径重建；同一文档的切换模式用下方 effect 处理
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.path]);

  useEffect(() => {
    editorRef.current?.setEditable(mode === 'edit');
  }, [mode]);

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
          setCompileOk(res.ok);
          setDiagnostics(res.diagnostics);
          setPageCount(res.pageCount || 1);
          if (res.ok && res.svg) setPreviewSvg(res.svg);
        })
        .catch((e) => {
          setCompileOk(false);
          setDiagnostics([String(e)]);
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
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void doSave();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doSave]);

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

  const markDeleteSuggestion = useCallback(() => {
    const editor = editorRef.current;
    if (!editor || mode !== 'review') return;
    const { from, to } = editor.state.selection;
    if (from === to) {
      onNotify('请先选中要建议删除的文字');
      return;
    }
    const id = uid('s');
    const text = editor.state.doc.textBetween(from, to, ' ');
    editor.chain().focus().setMark('typdocSuggestion', { suggestionId: id, kind: 'delete' }).run();
    setSuggestions((prev) => [
      ...prev,
      { id, kind: 'delete', text, status: 'pending', createdAt: new Date().toISOString() },
    ]);
    setSideTab('review');
    setDirty(true);
  }, [mode, onNotify]);

  const addInsertSuggestion = useCallback(() => {
    const editor = editorRef.current;
    if (!editor || mode !== 'review') return;
    const text = draftSuggestion.trim();
    if (!text) return;
    const id = uid('s');
    const pos = editor.state.selection.to;
    editor
      .chain()
      .focus()
      .setTextSelection(pos)
      .insertContent({
        type: 'text',
        text,
        marks: [{ type: 'typdocSuggestion', attrs: { suggestionId: id, kind: 'insert' } }],
      })
      .run();
    setSuggestions((prev) => [
      ...prev,
      { id, kind: 'insert', text, status: 'pending', createdAt: new Date().toISOString() },
    ]);
    setDraftSuggestion('');
    setDirty(true);
    onNotify('已记录插入建议，接受后进入正式文档');
  }, [mode, draftSuggestion, onNotify]);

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
        onToggleNav={() => setShowNav((v) => !v)}
        onToggleRuler={() => setShowRuler((v) => !v)}
        onTogglePreview={() => {
          setShowPreview((v) => {
            if (!v) setSideTab('preview');
            return !v;
          });
        }}
        onToggleFullscreen={() => {
          if (!document.fullscreenElement) void document.documentElement.requestFullscreen().catch(() => {});
          else void document.exitFullscreen().catch(() => {});
          setFullscreen((v) => !v);
        }}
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
        onExportPdf={() => void onExportPdf(currentSource())}
        onSave={() => void doSave()}
        onSaveAs={(format) => void onSaveAs(format, currentSource(), sidecar())}
        onBack={onBack}
      />

      {mode === 'review' && ribbonTab === 'review' && (
        <div className="ribbon" style={{ gap: 8 }}>
          <span style={{ fontSize: 12 }}>审阅模式：选中文字后</span>
          <button type="button" className="btn" onClick={markDeleteSuggestion}>标记删除建议</button>
          <input
            type="text"
            placeholder="输入插入建议内容…"
            value={draftSuggestion}
            onChange={(e) => setDraftSuggestion(e.target.value)}
            style={{ maxWidth: 260 }}
          />
          <button type="button" className="btn primary" onClick={addInsertSuggestion}>添加插入建议</button>
          <span className="field-hint">未决建议仅存 .typz sidecar，接受后才写入 .typ</span>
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
            <div className="editor-statusbar">
              <span>第 1 页 / 共 {pageCount} 页</span>
              <span>{wordCount} 字</span>
              <span>{selection.style}</span>
              <span>{selection.font === '混合' ? '字体：混合' : `字体：${selection.font}`}</span>
              <span>字号：{selection.sizeLabel}</span>
              <span>
                {[
                  selection.bold ? '加粗' : '',
                  selection.italic ? '斜体' : '',
                  selection.underline ? '下划线' : '',
                  selection.strike ? '删除线' : '',
                ].filter(Boolean).join(' / ') || '常规'}
              </span>
              <span>{mode === 'edit' ? '编辑' : mode === 'review' ? '审阅（修订）' : '只读查看'}</span>
              <span className="status-spacer" />
              <span>缩放 {zoom}%</span>
              <span>{saveStatus}</span>
              <span>{fullscreen ? '全屏' : ''}</span>
            </div>
          )}
        </div>

        {sideTab && (
          <SidePanel
            tab={sideTab}
            onTabChange={setSideTab}
            onClose={() => setSideTab(null)}
            comments={comments}
            suggestions={suggestions}
            previewSvg={previewSvg}
            diagnostics={diagnostics}
            compileOk={compileOk}
            isTypz={doc.format === 'typz'}
            onAddComment={addComment}
            onDeleteComment={deleteComment}
            onLocateComment={locateComment}
            onAcceptSuggestion={(id) => resolveSuggestion(id, true)}
            onRejectSuggestion={(id) => resolveSuggestion(id, false)}
            onTypzHint={() => onNotify('批注与未决建议仅能完整保存在 .typz；请用「另存 .typz」')}
          />
        )}
      </div>
    </div>
  );
}

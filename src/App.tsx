import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { listen } from '@tauri-apps/api/event';
import {
  AboutPage,
  DraftsDialog,
  NoticeDialog,
  RecoveryDialog,
  SavePromptDialog,
  ShortcutsDialog,
} from './components/Dialogs';
import { WordTitleBar } from './components/WordTitleBar';
import { WordStartNav } from './components/WordStartNav';
import { BackstagePage, type BackstageSection } from './pages/BackstagePage';
import { EditorPage } from './pages/EditorPage';
import { SettingsPage } from './pages/SettingsPage';
import { StartPage } from './pages/StartPage';
import type { RecentTab } from './components/RecentFilesList';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, buildDefaultPreambleLines } from './services/defaults';
import { sanitizeDefaultFont } from './services/fonts';
import { bridge } from './services';
import { serializeModelToTypst, applyPageSetupToPreamble, type DocNode } from './editor/typstModel';
import { DocxReportDialog } from './components/DocxReportDialog';
import { UpdateDialog } from './components/UpdateDialog';
import { checkUpdate, type UpdaterApi } from './services/updaterSources';
import type {
  DocumentFile,
  DraftInfo,
  EditorGuard,
  RecentFile,
  Settings,
  ShortcutItem,
  SidecarData,
  ConversionReport,
  DocxPageSetup,
} from './services';
import { ThemeProvider } from './theme/ThemeProvider';
import type { ThemeMode } from './theme/themes';

function readInitialSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function replaceExtension(path: string, ext: string): string {
  return path.replace(/\.[^.\\/]+$/, '') + ext;
}

function baseName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

function docDisplayName(doc: DocumentFile | null): string {
  if (!doc) return '开始';
  return doc.isDraft
    ? doc.name.replace(/\.typz$/i, '')
    : doc.name;
}

function snapshotKey(doc: DocumentFile): string {
  return doc.isDraft ? (doc.assetsDir ?? doc.path) : doc.path;
}

export default function App() {
  const [settings, setSettings] = useState<Settings>(readInitialSettings);
  /** 每次「应用到当前文档」自增，通知 EditorPage 重写文档级 preamble 并刷新预览。 */
  const [settingsVersion, setSettingsVersion] = useState(0);
  const [recent, setRecent] = useState<RecentFile[]>([]);
  const [fonts, setFonts] = useState<string[]>([]);
  const [shortcuts, setShortcuts] = useState<ShortcutItem[]>([]);
  const [view, setView] = useState<'start' | 'options' | 'about' | 'editor' | 'backstage'>('start');
  const [activeDoc, setActiveDoc] = useState<DocumentFile | null>(null);
  const [backstageSection, setBackstageSection] = useState<BackstageSection>('home');
  const [recentKeyword, setRecentKeyword] = useState('');
  const [recentTab, setRecentTab] = useState<RecentTab>('recent');
  const [docStats, setDocStats] = useState({ pageCount: 1, wordCount: 0 });
  const [dialog, setDialog] = useState<'shortcuts' | 'notice' | null>(null);
  const [openRequest, setOpenRequest] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [savePrompt, setSavePrompt] = useState<(() => void | Promise<void>) | null>(null);
  const [recoverable, setRecoverable] = useState<DraftInfo[] | null>(null);
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [allDrafts, setAllDrafts] = useState<DraftInfo[]>([]);
  const guardRef = useRef<EditorGuard | null>(null);
  const activeDocRef = useRef<DocumentFile | null>(null);
  activeDocRef.current = activeDoc;
  const settingsRef = useRef<Settings>(settings);
  settingsRef.current = settings;
  const leaveEditorRef = useRef<(action: () => void | Promise<void>) => Promise<void>>(
    async () => {},
  );

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((current) => (current === message ? null : current)), 3000);
  }, []);

  const refreshRecent = useCallback(async () => {
    setRecent(await bridge.listRecentFiles());
  }, []);

  /** 初始化阶段（含双击文件启动）直接进编辑页用，避免闭包依赖顺序问题。 */
  const enterDocRef = useRef<(doc: DocumentFile) => void>(() => {});

  const registerGuard = useCallback((guard: EditorGuard | null) => {
    guardRef.current = guard;
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const [loadedSettings, loadedFonts, loadedRecent, loadedShortcuts, drafts] = await Promise.all([
          bridge.loadSettings(),
          bridge.listSystemFonts(),
          bridge.listRecentFiles(),
          bridge.getShortcuts(),
          bridge.listRecoverableDrafts(),
        ]);
        // 旧配置可能保存了本机不存在的字体（如 Noto Serif CJK SC），加载时统一校验回退。
        const safeFont = sanitizeDefaultFont(loadedSettings.defaultFont, loadedFonts);
        const nextSettings =
          safeFont === loadedSettings.defaultFont
            ? loadedSettings
            : { ...loadedSettings, defaultFont: safeFont };
        if (safeFont !== loadedSettings.defaultFont) {
          void bridge.saveSettings(nextSettings).catch(() => {});
        }
        // 旧配置纸张名归一化（iso-b5 → b5、us-letter → letter；与 Rust normalize_settings_paper 对齐）
        const paperKey = String((nextSettings as unknown as { paper?: string }).paper ?? '').toLowerCase();
        const normalizedPaper = paperKey === 'iso-b5' || paperKey === 'b5' ? 'b5' : paperKey === 'us-letter' || paperKey === 'letter' ? 'letter' : 'a4';
        if (normalizedPaper !== nextSettings.paper) {
          nextSettings.paper = normalizedPaper as Settings['paper'];
          void bridge.saveSettings(nextSettings).catch(() => {});
        }
        // 同步主题缓存到渲染前脚本，保证桌面态重启不闪浅色
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(nextSettings));
        setSettings(nextSettings);
        setFonts(loadedFonts);
        setRecent(loadedRecent);
        setShortcuts(loadedShortcuts);
        // 双击 .typz/.typ 启动：优先直达编辑页，不弹草稿恢复框抢流程
        let startupPath: string | null = null;
        try {
          startupPath = await bridge.takeStartupFile();
        } catch {
          startupPath = null;
        }
        if (startupPath) {
          try {
            const doc = await bridge.openDocument(startupPath);
            enterDocRef.current(doc);
            return;
          } catch (error) {
            notify(`无法打开启动文件（已返回首页）：${String(error)}`);
          }
        }
        if (drafts.length > 0) setRecoverable(drafts);
      } catch (error) {
        notify(`初始化失败：${String(error)}`);
      }
    })();
  }, [notify]);

  // 原生窗口标题：草稿显示「未命名 1 - TypDoc」，正式文档显示「文件名.typz - TypDoc」
  useEffect(() => {
    const title = activeDoc ? `${docDisplayName(activeDoc)} - TypDoc` : 'TypDoc';
    void getCurrentWindow().setTitle(title).catch(() => {
      // 浏览器开发态无原生窗口，忽略。
    });
  }, [activeDoc]);

  // Tauri 2 onCloseRequested：先由 Rust 阻止关闭并发出事件，再走应用内三按钮询问
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    void listen('typdoc-close-requested', () => {
      void leaveEditorRef.current(finishCloseRef.current);
    }).then((fn) => {
      unlisten = fn;
    });
    return () => unlisten?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 单实例（v0.1.5）：应用已运行时再次双击 .typz/.typ，Rust 侧把路径转发到这里直接打开
  useEffect(() => {
    let unlisten: (() => void) | undefined;
    // v0.1.6：事件可能早于监听注册到达，主动取走 Rust 侧暂存的 pending_open
    void bridge.takePendingOpen().then((pending) => {
      if (!pending) return;
      void bridge.openDocument(pending).then((doc) => enterDocRef.current(doc)).catch((error) => notify(`无法打开文件：${String(error)}`));
    }).catch(() => {});
    void listen<string | null>('typdoc-open-file-request', (event) => {
      const path = event.payload;
      if (!path) return;
      void (async () => {
        try {
          const doc = await bridge.openDocument(path);
          enterDocRef.current(doc);
        } catch (error) {
          // 坏文件：回首页并提示，不弹草稿恢复框抢流程
          setActiveDoc(null);
          setView('start');
          notify(`无法打开文件：${String(error)}`);
        }
      })();
    }).then((fn) => {
      unlisten = fn;
    });
    return () => unlisten?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const finishClose = useCallback(async () => {
    guardRef.current = null;
    try {
      await bridge.confirmClose();
    } catch {
      setActiveDoc(null);
      setView('start');
    }
  }, []);
  const finishCloseRef = useRef(finishClose);
  finishCloseRef.current = finishClose;

  const leaveEditor = useCallback(async (action: () => void | Promise<void>) => {
    const guard = guardRef.current;
    if (guard && guard.isDirty()) {
      setSavePrompt(() => action);
      return;
    }
    // 正常离开草稿（无未保存改动）：清理暂存草稿，避免下次启动残留恢复提示
    const doc = activeDocRef.current;
    if (doc?.isDraft) {
      const id = doc.assetsDir?.split(/[\\/]/).pop();
      if (id) await bridge.deleteDraft(id).catch(() => {});
    }
    await action();
  }, []);
  leaveEditorRef.current = leaveEditor;

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
        void bridge.saveSettings(next).catch((error) => notify(`保存设置失败：${String(error)}`));
        return next;
      });
      if (patch.recentFilesLimit !== undefined) void refreshRecent();
    },
    [notify, refreshRecent],
  );

  const applyToCurrentDocument = useCallback(
    (draft: Settings) => {
      updateSettings(draft);
      setSettingsVersion((v) => v + 1);
      notify('已应用到当前文档，字体/字号/纸张与预览已更新');
    },
    [notify, updateSettings],
  );

  const doNewBlank = useCallback(async () => {
    try {
      const doc = await bridge.createBlankDocument();
      setActiveDoc(doc);
      setView('editor');
      await refreshRecent();
    } catch (error) {
      notify(`新建文档失败：${String(error)}`);
    }
  }, [notify, refreshRecent]);

  const handleNewBlank = useCallback(async () => {
    if (view === 'editor') await leaveEditor(doNewBlank);
    else await doNewBlank();
  }, [view, leaveEditor, doNewBlank]);

  const enterDoc = useCallback((doc: DocumentFile) => {
    if (doc.format === 'typ' && doc.sidecar) {
      notify('纯 .typ 不支持批注/建议 sidecar，建议另存为 .typz');
    }
    setActiveDoc(doc);
    setView('editor');
  }, [notify]);
  enterDocRef.current = enterDoc;

  const handleOpenPath = useCallback(
    async (path: string) => {
      try {
        enterDoc(await bridge.openDocument(path));
      } catch (error) {
        notify(`打开失败：${String(error)}`);
      }
    },
    [enterDoc, notify],
  );

  const handleSave = useCallback(
    async (content: string, sidecar: SidecarData | null) => {
      if (!activeDoc) return;
      // Word 范式：首次保存暂存草稿时打开原生保存对话框，默认 .typz
      if (activeDoc.isDraft) {
        await handleSaveAs('typz', content, sidecar);
        return;
      }
      if (activeDoc.format === 'typ' && sidecar && (sidecar.comments.length > 0 || sidecar.suggestions.some((s) => s.status === 'pending'))) {
        notify('批注/未决建议无法写入纯 .typ，请使用「另存 .typz」');
      }
      // 保存前保留上一版快照（明文备份）；保存失败时原文件与旧快照都仍在
      if (!activeDoc.isDraft && activeDoc.content !== content) {
        await bridge
          .createSnapshot(snapshotKey(activeDoc), activeDoc.content, activeDoc.sidecar ?? null, activeDoc.assetsDir)
          .catch(() => {});
      }
      const saved = await bridge.saveDocument({ ...activeDoc, content, sidecar });
      setActiveDoc(saved);
      await refreshRecent();
      await bridge
        .createSnapshot(snapshotKey(activeDoc), content, sidecar, activeDoc.assetsDir)
        .catch(() => {});
    },
    [activeDoc, notify, refreshRecent],
  );

  const handleSaveAs = useCallback(
    async (format: 'typ' | 'typz', content: string, sidecar: SidecarData | null) => {
      if (!activeDoc) return;
      const defaultName = activeDoc.isDraft
        ? `${docDisplayName(activeDoc)}.typz`
        : baseName(replaceExtension(activeDoc.path, `.${format}`));
      const target = await bridge.pickSavePath(defaultName, format);
      if (!target) return;
      const saved = await bridge.saveDocumentAs(target, {
        ...activeDoc,
        name: baseName(target),
        path: target,
        format,
        content,
        sidecar,
        isDraft: false,
        modifiedAt: new Date().toISOString(),
      });
      setActiveDoc(saved);
      await refreshRecent();
      await bridge
        .createSnapshot(snapshotKey(saved), content, sidecar, saved.assetsDir)
        .catch(() => {});
      notify(`已另存为 ${saved.name}`);
    },
    [activeDoc, notify, refreshRecent],
  );

  const handleExportPdf = useCallback(
    async (content: string) => {
      if (!activeDoc) return;
      try {
        const target = await bridge.pickSavePath(baseName(replaceExtension(activeDoc.path, '.pdf')), 'pdf');
        if (!target) return;
        const result = await bridge.exportPdf(content, target, activeDoc.assetsDir);
        notify(`PDF 已导出：${result.path}（${result.bytes} 字节）`);
        if (settings.openPdfAfterExport) await bridge.openInShell(result.path);
      } catch (error) {
        notify(`导出 PDF 失败：${String(error)}`);
      }
    },
    [activeDoc, notify, settings.openPdfAfterExport],
  );

  // ---------------- v0.1.11 W4：docx 互操作 ----------------
  const [docxReport, setDocxReport] = useState<{ report: ConversionReport; fileName: string } | null>(null);

  // ---------------- v0.1.12 P0-1：更新入口上提到应用层（不依赖打开文档） ----------------
  // 弹窗/锁定源/静默检查只此一份：编辑页「帮助 → 检查更新」与「文件 → 选项 → 更新」共用。
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [updateLockedSource, setUpdateLockedSource] = useState<string | null>(null);
  /** 编辑页注册的安装前保存纪律（脏文档先保存），安装流程会 await。 */
  const editorUpdateSaveRef = useRef<(() => Promise<void>) | null>(null);

  const updaterApi = useMemo<UpdaterApi>(
    () => ({
      checkSource: (endpoint, mirrorPrefix, timeoutSecs) =>
        bridge.updaterCheckSource(endpoint, mirrorPrefix, timeoutSecs),
      install: () => bridge.updaterInstall(),
      openManualPage: (url) => bridge.openInShell(url),
    }),
    [],
  );

  // 启动静默检查：延迟 3s、超时受 Rust 侧上限约束、不弹窗不打断；
  // 有新版本时仅通知栏提示一次，手动升级走「帮助 → 检查更新」或「文件 → 选项 → 更新」。
  const silentUpdateCheckDone = useRef(false);
  useEffect(() => {
    if (silentUpdateCheckDone.current) return;
    silentUpdateCheckDone.current = true;
    if (!settingsRef.current.autoUpdateCheck) return;
    const timer = window.setTimeout(() => {
      void checkUpdate(updaterApi)
        .then((outcome) => {
          if (outcome.status === 'available') {
            notify(`发现新版本 ${outcome.version}，可在「帮助 → 检查更新」或「文件 → 选项 → 更新」中升级`);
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

  // 安装前纪律：由编辑页注册的保存回调完成（脏文档先保存，沿用「关闭询问」纪律）
  const handleUpdateInstall = useCallback(async () => {
    await editorUpdateSaveRef.current?.();
  }, []);

  // 从 .docx 路径导入：模型 → 组装内容（默认 preamble + 模型序列化 + 页面设置）→ 进入编辑页 + 转换报告
  const importDocxFromPath = useCallback(
    async (picked: string) => {
      try {
        const result = await bridge.docxImport(picked);
        const model = result.model as DocNode;
        const preambleLines = buildDefaultPreambleLines(result.docName, settings);
        let source = serializeModelToTypst(preambleLines, model);
        if (result.pageSetup) {
          const ps = result.pageSetup;
          const margin = ps.margin ?? {};
          source = applyPageSetupToPreamble(source.split('\n'), {
            paper: 'custom',
            customWidthCm: ps.widthCm,
            customHeightCm: ps.heightCm,
            orientation: 'portrait',
            marginTopCm: Number(margin.top ?? 2.54),
            marginBottomCm: Number(margin.bottom ?? 2.54),
            marginLeftCm: Number(margin.left ?? 3.17),
            marginRightCm: Number(margin.right ?? 3.17),
            gutterCm: 0,
            gutterPosition: 'left',
            columns: 1,
            sectionStart: 'new-page',
            cancelEndnotes: false,
          } as never).join('\n');
        }
        const doc: DocumentFile = {
          name: `${result.docName}.typz`,
          path: '',
          format: 'typ',
          content: source,
          modifiedAt: new Date().toISOString(),
          sidecar: null,
          assetsDir: result.assetsDir,
          isDraft: false,
        };
        enterDoc(doc);
        notify(`已从 .docx 导入「${result.docName}」：建议另存为 .typz 以保留完整编辑状态`);
        setDocxReport({ report: result.report, fileName: result.docName });
      } catch (error) {
        notify(`导入 .docx 失败：${String(error)}`);
      }
    },
    [enterDoc, notify, settings],
  );

  // 打开 .docx：选择 → 导入（Backstage「打开 Word 文档(.docx)」按钮）
  const handlePickDocx = useCallback(async () => {
    const picked = await bridge.pickDocxDocument();
    if (!picked) return;
    await importDocxFromPath(picked);
  }, [importDocxFromPath]);

  // 打开文件：v0.1.12 P0-3 起对话框含「Word 文档 (*.docx)」过滤器；按扩展名路由
  // （.docx → 导入转换流程 + 转换报告；typ/typz → 既有打开流程）。
  const handlePickFile = useCallback(async () => {
    try {
      const picked = await bridge.pickDocumentPath();
      if (!picked) return;
      if (picked.toLowerCase().endsWith('.docx')) {
        await importDocxFromPath(picked);
        return;
      }
      await handleOpenPath(picked);
      await refreshRecent();
    } catch (error) {
      notify(`打开失败：${String(error)}`);
    }
  }, [handleOpenPath, importDocxFromPath, notify, refreshRecent]);

  // 导出 .docx：由 EditorPage 通过快捷事件触发（模型/页面设置在编辑器侧）
  // v0.1.12 P0-3：转换报告对话框上提到 App 层渲染——Backstage 触发时 editor-mount 为
  // display:none，报告留在 EditorPage 内会不可见（v0.1.11「弹不出对话框」感知根因之一）。
  const handleExportDocx = useCallback(
    async (model: unknown, assetsDir: string | null, pageSetup: DocxPageSetup | null): Promise<ConversionReport | null> => {
      const currentDoc = activeDocRef.current;
      if (!currentDoc) return null;
      try {
        const stem = currentDoc.name.replace(/\.(typz|typ|docx)$/i, '') || '文档';
        const target = await bridge.pickSavePath(`${stem}.docx`, 'docx');
        if (!target) return null;
        const result = await bridge.docxExport(target, model, assetsDir, pageSetup);
        notify(`Word 文档已导出：${result.path}（${result.bytes} 字节）`);
        setDocxReport({ report: result.report, fileName: currentDoc.name });
        return result.report;
      } catch (error) {
        notify(`导出 .docx 失败：${String(error)}`);
        return null;
      }
    },
    [notify],
  );

  const handlePromptChoice = useCallback(
    async (choice: 'save' | 'discard') => {
      const action = savePrompt;
      setSavePrompt(null);
      if (!action) return;
      const guard = guardRef.current;
      const doc = activeDoc;
      try {
        if (choice === 'save' && guard && doc) {
          const state = guard.getState();
          if (doc.isDraft) {
            const target = await bridge.pickSavePath(`${docDisplayName(doc)}.typz`, 'typz');
            if (!target) {
              notify('已取消保存，仍在编辑中');
              return;
            }
            const saved = await bridge.saveDocumentAs(target, {
              ...doc,
              ...state,
              name: baseName(target),
              path: target,
              format: target.toLowerCase().endsWith('.typ') ? 'typ' : 'typz',
              isDraft: false,
              modifiedAt: new Date().toISOString(),
            });
            setActiveDoc(saved);
            await refreshRecent();
            await bridge.createSnapshot(snapshotKey(saved), state.content, state.sidecar, saved.assetsDir).catch(() => {});
          } else {
            await handleSave(state.content, state.sidecar);
          }
          guard.discard();
        } else if (choice === 'discard' && guard && doc) {
          if (doc.isDraft) {
            const id = doc.assetsDir?.split(/[\\/]/).pop();
            if (id) await bridge.deleteDraft(id);
          }
          guard.discard();
        }
        await action();
      } catch (error) {
        notify(`操作失败：${String(error)}`);
      }
    },
    [savePrompt, activeDoc, handleSave, notify, refreshRecent],
  );

  const clearRecent = useCallback(async () => {
    await bridge.clearRecentFiles();
    await refreshRecent();
    notify('已清空最近文件记录');
  }, [notify, refreshRecent]);

  const cleanupSnapshots = useCallback(async () => {
    const count = await bridge.cleanupSnapshots(null);
    notify(`已清理 ${count} 个本地快照`);
  }, [notify]);

  const handleBack = useCallback(async () => {
    await leaveEditor(async () => {
      setActiveDoc(null);
      setView('start');
    });
  }, [leaveEditor]);

  const openBackstage = useCallback((section: BackstageSection) => {
    setBackstageSection(section);
    setView('backstage');
  }, []);

  const quickEvent = useCallback((kind: string) => {
    window.dispatchEvent(new CustomEvent(`typdoc-quick-${kind}`));
  }, []);

  const handleExportImage = useCallback(async () => {
    if (!activeDoc) {
      notify('请先打开或新建一个文档');
      return;
    }
    try {
      const content = guardRef.current?.getState().content ?? activeDoc.content;
      const target = await bridge.pickSavePath(
        baseName(replaceExtension(activeDoc.path, '.svg')) || '文档.svg',
        'svg',
      );
      if (!target) return;
      const written = await bridge.exportSvgPreview(content, target, activeDoc.assetsDir);
      notify(`图片（SVG）已导出：${written}`);
    } catch (error) {
      notify(`导出图片失败：${String(error)}`);
    }
  }, [activeDoc, notify]);

  const handleOpenFromRecent = useCallback(
    async (path: string) => {
      await leaveEditor(async () => {
        await handleOpenPath(path);
        await refreshRecent();
      });
    },
    [handleOpenPath, leaveEditor, refreshRecent],
  );

  const handleCloseDocument = useCallback(async () => {
    await leaveEditor(async () => {
      setActiveDoc(null);
      setView('start');
    });
  }, [leaveEditor]);

  const refreshAllDrafts = useCallback(async () => {
    try {
      setAllDrafts(await bridge.listAllDrafts());
    } catch (error) {
      notify(`读取草稿列表失败：${String(error)}`);
    }
  }, [notify]);

  const openDraftsManager = useCallback(() => {
    setDraftsOpen(true);
    void refreshAllDrafts();
  }, [refreshAllDrafts]);

  const clearAllDrafts = useCallback(async () => {
    try {
      const removed = await bridge.deleteAllDrafts();
      await refreshAllDrafts();
      setRecoverable(null);
      notify(`已清空历史草稿 ${removed} 份`);
    } catch (error) {
      notify(`清空草稿失败：${String(error)}`);
    }
  }, [notify, refreshAllDrafts]);

  return (
    <ThemeProvider mode={settings.theme as ThemeMode}>
      <div className="app-shell">
        <WordTitleBar
          docTitle={activeDoc ? `${docDisplayName(activeDoc)} - TypDoc` : 'TypDoc'}
          onSearch={() => {
            if (view === 'editor') quickEvent('find');
            else openBackstage('home');
          }}
          onHelp={() => setDialog('shortcuts')}
          autoSave={settings.autoSave}
          onToggleAutoSave={() => updateSettings({ autoSave: !settings.autoSave })}
        />
        <div className="app-body">
          {view === 'backstage' && (
            <BackstagePage
              section={backstageSection}
              onSectionChange={setBackstageSection}
              recent={recent}
              keyword={recentKeyword}
              onKeywordChange={setRecentKeyword}
              tab={recentTab}
              onTabChange={setRecentTab}
              doc={activeDoc}
              pageCount={docStats.pageCount}
              wordCount={docStats.wordCount}
              onBack={() => setView(activeDoc ? 'editor' : 'start')}
              onNewBlank={() => void handleNewBlank()}
              onOpenPath={(path) => void handleOpenFromRecent(path)}
              onPickFile={() => void handlePickFile()}
              onPickDocx={() => void handlePickDocx()}
              onExportDocx={() => quickEvent('exportdocx')}
              onSave={() => {
                if (activeDoc) quickEvent('save');
                else notify('当前没有打开的文档');
              }}
              onSaveAs={() => quickEvent('saveas')}
              onExportPdf={() => quickEvent('exportpdf')}
              onExportImage={() => void handleExportImage()}
              onPrint={() => quickEvent('print')}
              onCloseDoc={() => void handleCloseDocument()}
              onOptions={() => setView('options')}
              onAccount={() => setView('about')}
            />
          )}
          {view !== 'backstage' && view !== 'editor' && (
            <>
              <WordStartNav
                view={view}
                onStart={() => setView('start')}
                onNew={() => void handleNewBlank()}
                onOpen={() => setOpenRequest((n) => n + 1)}
                onAccount={() => setView('about')}
                onOptions={() => setView('options')}
              />
              <main className={`main word-main${view === 'start' ? ' word-main-start' : ' word-main-padded'}`}>
                {view === 'start' && (
                  <StartPage
                    recent={recent}
                    openRequest={openRequest}
                    onNewBlank={() => void handleNewBlank()}
                    onOpenPath={(path) => void handleOpenFromRecent(path)}
                    onPickFile={() => void handlePickFile()}
                    onClearRecent={() => void clearRecent()}
                  />
                )}
                {view === 'options' && (
                  <SettingsPage
                    settings={settings}
                    fonts={fonts}
                    hasActiveDocument={activeDoc !== null}
                    onChange={updateSettings}
                    onApplyToCurrent={applyToCurrentDocument}
                    onClearRecent={() => void clearRecent()}
                    onCleanupSnapshots={() => void cleanupSnapshots()}
                    onManageDrafts={openDraftsManager}
                    onShowShortcuts={() => setDialog('shortcuts')}
                    onShowNotice={() => setDialog('notice')}
                    onCheckUpdate={() => setUpdateDialogOpen(true)}
                    updateLockedSource={updateLockedSource}
                    onClose={() => setView('start')}
                  />
                )}
                {view === 'about' && <AboutPage onShowNotice={() => setDialog('notice')} />}
              </main>
            </>
          )}
          {(view === 'editor' || view === 'backstage') && activeDoc && (
            <div className={`editor-mount${view === 'backstage' ? ' hidden' : ''}`}>
              <EditorPage
                key={activeDoc.path}
                doc={activeDoc}
                settings={settings}
                settingsVersion={settingsVersion}
                fonts={fonts}
                onRegisterGuard={registerGuard}
                onSave={handleSave}
                onSaveAs={handleSaveAs}
                onExportPdf={handleExportPdf}
                onExportDocx={handleExportDocx}
                onBack={() => void handleBack()}
                onNewBlank={() => void handleNewBlank()}
                onOpen={() => void handlePickFile()}
                onNotify={notify}
                onOpenBackstage={openBackstage}
                onStats={setDocStats}
                onApplySettingsPatch={updateSettings}
                onCheckUpdate={() => setUpdateDialogOpen(true)}
                onRegisterUpdateSaveGuard={(fn) => {
                  editorUpdateSaveRef.current = fn;
                }}
              />
            </div>
          )}
        </div>
      </div>

      {dialog === 'shortcuts' && (
        <ShortcutsDialog items={shortcuts} onClose={() => setDialog(null)} />
      )}
      {dialog === 'notice' && <NoticeDialog onClose={() => setDialog(null)} />}
      {savePrompt && activeDoc && (
        <SavePromptDialog
          title={docDisplayName(activeDoc)}
          isDraft={Boolean(activeDoc.isDraft)}
          onSave={() => void handlePromptChoice('save')}
          onDiscard={() => void handlePromptChoice('discard')}
          onCancel={() => setSavePrompt(null)}
        />
      )}
      {/* 草稿恢复框只出现在首页，绝不覆盖双击启动直达的编辑页 */}
      {recoverable && view !== 'editor' && !draftsOpen && (
        <RecoveryDialog
          drafts={recoverable}
          onRestore={(id) => {
            void (async () => {
              try {
                enterDoc(await bridge.openDraft(id));
                setRecoverable(null);
              } catch (error) {
                notify(`恢复草稿失败：${String(error)}`);
              }
            })();
          }}
          onDelete={(id) => {
            void (async () => {
              await bridge.deleteDraft(id);
              setRecoverable((prev) => (prev ?? []).filter((d) => d.id !== id));
              if ((recoverable ?? []).filter((d) => d.id !== id).length === 0) setRecoverable(null);
            })();
          }}
          onDismiss={() => {
            void (async () => {
              await bridge.dismissAllDrafts().catch(() => {});
              setRecoverable(null);
              notify('已稍后处理：这些草稿不再提示，可在 选项 → 草稿管理 中找回');
            })();
          }}
        />
      )}
      {draftsOpen && (
        <DraftsDialog
          drafts={allDrafts}
          onRestore={(id) => {
            void (async () => {
              try {
                enterDoc(await bridge.openDraft(id));
                setDraftsOpen(false);
                setRecoverable(null);
              } catch (error) {
                notify(`恢复草稿失败：${String(error)}`);
              }
            })();
          }}
          onDelete={(id) => {
            void (async () => {
              await bridge.deleteDraft(id);
              await refreshAllDrafts();
            })();
          }}
          onClearAll={() => void clearAllDrafts()}
          onRefresh={() => void refreshAllDrafts()}
          onClose={() => setDraftsOpen(false)}
        />
      )}
      {docxReport && <DocxReportDialog report={docxReport.report} fileName={docxReport.fileName} onClose={() => setDocxReport(null)} />}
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
      {toast && <div className="toast" role="status">{toast}</div>}
    </ThemeProvider>
  );
}

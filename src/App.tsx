import { useCallback, useEffect, useState } from 'react';
import { AboutPage, NoticeDialog, ShortcutsDialog } from './components/Dialogs';
import { Sidebar } from './components/Sidebar';
import { EditorPage } from './pages/EditorPage';
import { SettingsPage } from './pages/SettingsPage';
import { StartPage } from './pages/StartPage';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY } from './services/defaults';
import { bridge } from './services';
import type { DocumentFile, RecentFile, Settings, ShortcutItem, SidecarData } from './services';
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

export default function App() {
  const [settings, setSettings] = useState<Settings>(readInitialSettings);
  /** 每次「应用到当前文档」自增，通知 EditorPage 重写文档级 preamble 并刷新预览。 */
  const [settingsVersion, setSettingsVersion] = useState(0);
  const [recent, setRecent] = useState<RecentFile[]>([]);
  const [fonts, setFonts] = useState<string[]>([]);
  const [shortcuts, setShortcuts] = useState<ShortcutItem[]>([]);
  const [view, setView] = useState<'start' | 'options' | 'about' | 'editor'>('start');
  const [activeDoc, setActiveDoc] = useState<DocumentFile | null>(null);
  const [dialog, setDialog] = useState<'shortcuts' | 'notice' | null>(null);
  const [openRequest, setOpenRequest] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((current) => (current === message ? null : current)), 3000);
  }, []);

  const refreshRecent = useCallback(async () => {
    setRecent(await bridge.listRecentFiles());
  }, []);

  useEffect(() => {
    void (async () => {
      try {
        const [loadedSettings, loadedFonts, loadedRecent, loadedShortcuts] = await Promise.all([
          bridge.loadSettings(),
          bridge.listSystemFonts(),
          bridge.listRecentFiles(),
          bridge.getShortcuts(),
        ]);
        // 同步主题缓存到渲染前脚本，保证桌面态重启不闪浅色
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(loadedSettings));
        setSettings(loadedSettings);
        setFonts(loadedFonts);
        setRecent(loadedRecent);
        setShortcuts(loadedShortcuts);
      } catch (error) {
        notify(`初始化失败：${String(error)}`);
      }
    })();
  }, [notify]);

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

  const handleNewBlank = useCallback(async () => {
    try {
      const doc = await bridge.createBlankDocument();
      setActiveDoc(doc);
      setView('editor');
      await refreshRecent();
    } catch (error) {
      notify(`新建文档失败：${String(error)}`);
    }
  }, [notify, refreshRecent]);

  const enterDoc = useCallback((doc: DocumentFile) => {
    if (doc.format === 'typ' && doc.sidecar) {
      notify('纯 .typ 不支持批注/建议 sidecar，建议另存为 .typz');
    }
    setActiveDoc(doc);
    setView('editor');
  }, [notify]);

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

  const handlePickFile = useCallback(async () => {
    try {
      const doc = await bridge.pickDocument();
      if (!doc) return;
      enterDoc(doc);
      await refreshRecent();
    } catch (error) {
      notify(`打开失败：${String(error)}`);
    }
  }, [enterDoc, notify, refreshRecent]);

  const handleSave = useCallback(
    async (content: string, sidecar: SidecarData | null) => {
      if (!activeDoc) return;
      if (activeDoc.format === 'typ' && sidecar && (sidecar.comments.length > 0 || sidecar.suggestions.some((s) => s.status === 'pending'))) {
        notify('批注/未决建议无法写入纯 .typ，请使用「另存 .typz」');
      }
      const saved = await bridge.saveDocument({ ...activeDoc, content, sidecar });
      setActiveDoc(saved);
      await refreshRecent();
    },
    [activeDoc, notify, refreshRecent],
  );

  const handleSaveAs = useCallback(
    async (format: 'typ' | 'typz', content: string, sidecar: SidecarData | null) => {
      if (!activeDoc) return;
      const target = await bridge.pickSavePath(baseName(replaceExtension(activeDoc.path, `.${format}`)), format);
      if (!target) return;
      const saved = await bridge.saveDocument({
        ...activeDoc,
        name: baseName(target),
        path: target,
        format,
        content,
        sidecar,
        modifiedAt: new Date().toISOString(),
      });
      setActiveDoc(saved);
      await refreshRecent();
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

  const clearRecent = useCallback(async () => {
    await bridge.clearRecentFiles();
    await refreshRecent();
    notify('已清空最近文件记录');
  }, [notify, refreshRecent]);

  return (
    <ThemeProvider mode={settings.theme as ThemeMode}>
      <div className="app-shell">
        <div className="word-titlebar">
          <span className="titlebar-name">TypDoc</span>
          <span className="titlebar-doc">{activeDoc ? activeDoc.name : '开始'}</span>
          <span className="titlebar-spacer" />
          <span>v0.0.3</span>
        </div>
        <div className="app-body">
          <Sidebar
            view={view}
            onNew={() => void handleNewBlank()}
            onOpen={() => setOpenRequest((n) => n + 1)}
            onOptions={() => setView('options')}
            onAbout={() => setView('about')}
          />
          <main className="main" style={view === 'editor' ? { padding: 0, overflow: 'hidden' } : undefined}>
            {view === 'start' && (
              <StartPage
                recent={recent}
                openRequest={openRequest}
                onNewBlank={() => void handleNewBlank()}
                onOpenPath={(path) => void handleOpenPath(path)}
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
                onShowShortcuts={() => setDialog('shortcuts')}
                onShowNotice={() => setDialog('notice')}
                onClose={() => setView('start')}
              />
            )}
            {view === 'about' && <AboutPage onShowNotice={() => setDialog('notice')} />}
            {view === 'editor' && activeDoc && (
              <EditorPage
                key={activeDoc.path}
                doc={activeDoc}
                settings={settings}
                settingsVersion={settingsVersion}
                fonts={fonts}
                onSave={handleSave}
                onSaveAs={handleSaveAs}
                onExportPdf={handleExportPdf}
                onBack={() => setView('start')}
                onNotify={notify}
              />
            )}
          </main>
        </div>
      </div>

      {dialog === 'shortcuts' && (
        <ShortcutsDialog items={shortcuts} onClose={() => setDialog(null)} />
      )}
      {dialog === 'notice' && <NoticeDialog onClose={() => setDialog(null)} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </ThemeProvider>
  );
}

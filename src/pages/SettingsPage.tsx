import { useEffect, useState } from 'react';
import { zhCN } from '../i18n/zh-CN';
import {
  APP_VERSION,
  DEFAULT_SETTINGS,
  formatZihaoLabel,
  LICENSE_NAME,
  ZIHAO_OPTIONS,
} from '../services/defaults';
import { buildFontChoices } from '../services/fonts';
import type { Settings } from '../services/types';
import {
  parseThemeToken,
  SCHEME_OPTIONS,
  SKIN_OPTIONS,
  themeSummary,
  toThemeToken,
} from '../theme/themes';
import type { ThemeScheme, ThemeSkin } from '../theme/themes';
import { useTheme } from '../theme/ThemeProvider';
import { UPDATE_SOURCES } from '../services/updaterSources';

type Category = 'general' | 'display' | 'save' | 'language' | 'advanced' | 'update' | 'about';

interface SettingsPageProps {
  settings: Settings;
  fonts: string[];
  hasActiveDocument: boolean;
  onChange: (patch: Partial<Settings>) => void;
  onApplyToCurrent: (draft: Settings) => void;
  onClearRecent: () => void;
  onCleanupSnapshots: () => void;
  onManageDrafts: () => void;
  onShowShortcuts: () => void;
  onShowNotice: () => void;
  /** v0.1.12 P0-1：打开应用级更新弹窗（与编辑页「帮助 → 检查更新」共用同一实例）。 */
  onCheckUpdate: () => void;
  /** v0.1.12 P0-1：当前锁定的更新源（null = 自动）；源选择在更新弹窗内，此处只展示。 */
  updateLockedSource: string | null;
  onClose: () => void;
}

const CATEGORIES: { key: Category; label: string }[] = [
  { key: 'general', label: '常规' },
  { key: 'display', label: '显示' },
  { key: 'save', label: '保存' },
  { key: 'language', label: '语言' },
  { key: 'advanced', label: '高级' },
  { key: 'update', label: '更新' },
  { key: 'about', label: '关于' },
];

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="word-field">
      <div className="word-field-label">
        {label}
        {hint && <span className="field-hint">{hint}</span>}
      </div>
      <div className="word-field-control">{children}</div>
    </div>
  );
}

function Toggle({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: (v: boolean) => void }) {
  return (
    <div className="word-field">
      <div className="word-field-label">{label}</div>
      <div className="word-field-control">
        <input type="checkbox" checked={checked} onChange={(e) => onToggle(e.target.checked)} />
      </div>
    </div>
  );
}

export function SettingsPage({
  settings,
  fonts,
  hasActiveDocument,
  onChange,
  onApplyToCurrent,
  onClearRecent,
  onCleanupSnapshots,
  onManageDrafts,
  onShowShortcuts,
  onShowNotice,
  onCheckUpdate,
  updateLockedSource,
  onClose,
}: SettingsPageProps) {
  const [category, setCategory] = useState<Category>('general');
  const [draft, setDraft] = useState<Settings>(settings);
  const { systemDark } = useTheme();
  const themeChoice = parseThemeToken(draft.theme);
  const setThemeChoice = (patch: Partial<{ skin: ThemeSkin; scheme: ThemeScheme }>) =>
    set('theme', toThemeToken({ ...themeChoice, ...patch }));

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const apply = () => onChange(draft);
  const ok = () => {
    apply();
    onClose();
  };

  const fontChoices = buildFontChoices(draft.defaultFont, fonts);

  return (
    <div className="options-shell">
      <div className="options-header">
        <h1>TypDoc 选项</h1>
        <span className="page-subtitle">设置保存在本机应用配置目录</span>
      </div>

      <div className="options-body">
        <nav className="options-categories" aria-label="选项分类">
          {CATEGORIES.map((c) => (
            <button
              key={c.key}
              type="button"
              className={`options-cat${category === c.key ? ' active' : ''}`}
              onClick={() => setCategory(c.key)}
            >
              {c.label}
            </button>
          ))}
        </nav>

        <div className="options-content">
          {category === 'general' && (
            <>
              <section className="options-group">
                <h2 className="options-group-title">外观与界面</h2>
                <Field label={zhCN.settings.appearance} hint="皮肤与颜色模式自由组合；内置与液态玻璃都支持跟随系统">
                  <select
                    aria-label={zhCN.settings.appearance}
                    value={themeChoice.skin}
                    onChange={(e) => setThemeChoice({ skin: e.target.value as ThemeSkin })}
                  >
                    {SKIN_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <select
                    aria-label="颜色模式"
                    style={{ marginLeft: 8 }}
                    value={themeChoice.skin === 'classic-blue' ? 'light' : themeChoice.scheme}
                    disabled={themeChoice.skin === 'classic-blue'}
                    onChange={(e) => setThemeChoice({ scheme: e.target.value as ThemeScheme })}
                  >
                    {SCHEME_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.value === 'system'
                          ? themeChoice.skin === 'glass'
                            ? '跟随系统（液态玻璃）'
                            : '跟随系统（内置）'
                          : o.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <p className="field-hint" style={{ marginBottom: 10 }}>
                  当前选择：{themeSummary(draft.theme, systemDark)}
                  {themeChoice.skin === 'classic-blue'
                    ? '。经典蓝为手动预设，不参与跟随系统。'
                    : themeChoice.scheme === 'system'
                      ? '。Windows 切换深浅色时实时响应，无需重启。'
                      : ''}
                </p>
                <Field label={zhCN.settings.language}>
                  <select value={draft.language} disabled>
                    <option value="zh-CN">简体中文</option>
                  </select>
                </Field>
              </section>

              <section className="options-group">
                <h2 className="options-group-title">新建文档默认配置</h2>
                <p className="field-hint" style={{ marginBottom: 10 }}>
                  此处配置作用于新建文档；已打开的文档可点击底部「应用到当前文档」同步字体、字号与页面设置。
                </p>
                <Field label={zhCN.settings.defaultFont} hint={zhCN.settings.defaultFontHint}>
                  <select
                    aria-label={zhCN.settings.defaultFont}
                    value={draft.defaultFont}
                    onChange={(e) => set('defaultFont', e.target.value)}
                  >
                    {fontChoices.map((font) => (
                      <option key={font} value={font}>{font}</option>
                    ))}
                  </select>
                </Field>
                <Field label={zhCN.settings.defaultFontSize} hint="使用 pointless-size 的 zh() 序列化">
                  <select
                    aria-label={zhCN.settings.defaultFontSize}
                    value={String(draft.defaultFontSizeArg)}
                    onChange={(e) => set('defaultFontSizeArg', Number(e.target.value))}
                  >
                    {ZIHAO_OPTIONS.map((o) => (
                      <option key={o.arg} value={String(o.arg)}>
                        {o.label}（{o.pt}pt · zh({o.arg})）
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={zhCN.settings.paper}>
                  <select
                    value={draft.paper}
                    onChange={(e) => set('paper', e.target.value as Settings['paper'])}
                  >
                    <option value="a4">A4</option>
                    <option value="b5">B5</option>
                    <option value="letter">Letter</option>
                  </select>
                </Field>
                <Field label={zhCN.settings.marginX}>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    value={draft.marginX}
                    onChange={(e) => set('marginX', Number(e.target.value) || 0)}
                  />
                </Field>
                <Field label={zhCN.settings.marginY}>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    value={draft.marginY}
                    onChange={(e) => set('marginY', Number(e.target.value) || 0)}
                  />
                </Field>
                <Field label="当前默认字号">{formatZihaoLabel(draft.defaultFontSizeArg)}</Field>
              </section>
            </>
          )}

          {category === 'display' && (
            <section className="options-group">
              <h2 className="options-group-title">默认显示与视图</h2>
              <Toggle label={zhCN.settings.showNavPanel} checked={draft.showNavPanel} onToggle={(v) => set('showNavPanel', v)} />
              <Toggle label={zhCN.settings.showRuler} checked={draft.showRuler} onToggle={(v) => set('showRuler', v)} />
              <Toggle label={zhCN.settings.showPageList} checked={draft.showPageList} onToggle={(v) => set('showPageList', v)} />
              <Toggle label={zhCN.settings.showStatusBar} checked={draft.showStatusBar} onToggle={(v) => set('showStatusBar', v)} />
              <Field label={zhCN.settings.canvasZoom}>
                <input
                  type="number"
                  min={50}
                  max={200}
                  step={10}
                  value={draft.canvasZoom}
                  onChange={(e) => set('canvasZoom', Number(e.target.value) || 100)}
                />
              </Field>
            </section>
          )}

          {category === 'save' && (
            <section className="options-group">
              <h2 className="options-group-title">保存与文件</h2>
              <Toggle label={zhCN.settings.autoSaveEnabled} checked={draft.autoSave} onToggle={(v) => set('autoSave', v)} />
              <Field label={zhCN.settings.autoSaveInterval}>
                <input
                  type="number"
                  min={10}
                  max={3600}
                  step={10}
                  disabled={!draft.autoSave}
                  value={draft.autoSaveIntervalSec}
                  onChange={(e) => set('autoSaveIntervalSec', Number(e.target.value) || 300)}
                />
              </Field>
              <Field label={zhCN.settings.recentFilesLimit}>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={draft.recentFilesLimit}
                  onChange={(e) => set('recentFilesLimit', Number(e.target.value) || 10)}
                />
              </Field>
              <Field label={zhCN.settings.typzTempDir} hint={zhCN.settings.systemTemp}>
                <input
                  type="text"
                  placeholder={zhCN.settings.typzTempDirPlaceholder}
                  value={draft.typzTempDir}
                  onChange={(e) => set('typzTempDir', e.target.value)}
                />
              </Field>
              <Toggle label={zhCN.settings.openPdfAfterExport} checked={draft.openPdfAfterExport} onToggle={(v) => set('openPdfAfterExport', v)} />
              <Toggle
                label="每次保存自动生成明文本地快照"
                checked={draft.autoSnapshot}
                onToggle={(v) => set('autoSnapshot', v)}
              />
              <Field label="快照保留上限" hint="按文档保存；上限默认 20，避免无限增长">
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={draft.snapshotLimit}
                  disabled={!draft.autoSnapshot}
                  onChange={(e) => set('snapshotLimit', Number(e.target.value) || 20)}
                />
              </Field>
              <Field label="本地快照清理">
                <button type="button" className="btn" onClick={onCleanupSnapshots}>
                  清理全部旧快照
                </button>
              </Field>
              <Field label="暂存草稿">
                <button type="button" className="btn" onClick={onManageDrafts}>
                  草稿管理（恢复 / 删除 / 清空历史草稿）
                </button>
              </Field>
              <Field label="最近文件记录">
                <button type="button" className="btn" onClick={onClearRecent}>
                  {zhCN.settings.clearRecent}
                </button>
              </Field>
            </section>
          )}

          {category === 'language' && (
            <section className="options-group">
              <h2 className="options-group-title">语言与中文排版</h2>
              <Field label={zhCN.settings.language} hint="底层预留 i18n 字符串结构，当前仅简体中文">
                <select value={draft.language} disabled>
                  <option value="zh-CN">简体中文</option>
                </select>
              </Field>
              <Field label={zhCN.settings.defaultFont} hint="仅引用系统字体名，不打包商业字体">
                <select value={draft.defaultFont} onChange={(e) => set('defaultFont', e.target.value)}>
                  {fontChoices.map((font) => (
                    <option key={font} value={font}>{font}</option>
                  ))}
                </select>
              </Field>
              <Field label={zhCN.settings.defaultFontSize} hint="默认五号（10.5pt）">
                <select
                  value={String(draft.defaultFontSizeArg)}
                  onChange={(e) => set('defaultFontSizeArg', Number(e.target.value))}
                >
                  {ZIHAO_OPTIONS.map((o) => (
                    <option key={o.arg} value={String(o.arg)}>
                      {o.label}（{o.pt}pt · zh({o.arg})）
                    </option>
                  ))}
                </select>
              </Field>
            </section>
          )}

          {category === 'advanced' && (
            <section className="options-group">
              <h2 className="options-group-title">高级与帮助</h2>
              <Field label="快捷键说明">
                <button type="button" className="btn" onClick={onShowShortcuts}>
                  {zhCN.settings.shortcuts}
                </button>
              </Field>
              <Field label="参考来源与许可证">
                <button type="button" className="btn" onClick={onShowNotice}>
                  {zhCN.about.viewNotice}
                </button>
              </Field>
              <Field label="恢复默认设置">
                <button type="button" className="btn" onClick={() => setDraft({ ...DEFAULT_SETTINGS })}>
                  恢复默认值（需点确定或应用）
                </button>
              </Field>
            </section>
          )}

          {category === 'update' && (
            <section className="options-group">
              <h2 className="options-group-title">应用内更新</h2>
              <p className="field-hint" style={{ marginBottom: 10 }}>
                应用级功能：未打开任何文档时也可在此检查与安装更新。安装前若有未保存修改会先自动保存。
              </p>
              <Field label="当前版本">v{APP_VERSION}</Field>
              <Field label="检查更新" hint="多源自动回退：镜像优先，失败自动切换到 GitHub 直连">
                <button type="button" className="btn primary" onClick={onCheckUpdate}>
                  检查更新…
                </button>
              </Field>
              <Toggle
                label="启动时自动检查更新（静默，3 秒后执行，不弹窗不打断）"
                checked={draft.autoUpdateCheck}
                onToggle={(v) => set('autoUpdateCheck', v)}
              />
              <Field
                label="更新源"
                hint="源选择与锁定在「检查更新」弹窗内进行（弹窗内锁定，此处只展示当前状态）"
              >
                <span className="field-hint" style={{ fontSize: 12 }}>
                  {updateLockedSource
                    ? `已锁定：仅使用 ${UPDATE_SOURCES.find((s) => s.id === updateLockedSource)?.label ?? updateLockedSource}`
                    : '自动（镜像 ghfast.top → ghproxy.net → GitHub 直连，任一成功即止）'}
                </span>
              </Field>
            </section>
          )}

          {category === 'about' && (
            <section className="options-group">
              <h2 className="options-group-title">关于 TypDoc</h2>
              <Field label="版本">v{APP_VERSION}</Field>
              <Field label="许可证">{LICENSE_NAME}</Field>
              <Field label="授权类型">Source Available, not OSI Open Source</Field>
              <Field label="NOTICE">
                <button type="button" className="btn" onClick={onShowNotice}>
                  {zhCN.about.viewNotice}
                </button>
              </Field>
            </section>
          )}
        </div>
      </div>

      <div className="options-footer">
        <button type="button" className="btn" onClick={() => setDraft({ ...DEFAULT_SETTINGS })}>
          恢复默认
        </button>
        <span className="footer-spacer" />
        {hasActiveDocument && (
          <button
            type="button"
            className="btn"
            title="把当前草稿的默认字体/字号/纸张应用到已打开的文档并刷新预览"
            onClick={() => onApplyToCurrent(draft)}
          >
            应用到当前文档
          </button>
        )}
        <button type="button" className="btn" onClick={onClose}>取消</button>
        <button type="button" className="btn" onClick={apply}>应用</button>
        <button type="button" className="btn primary" onClick={ok}>确定</button>
      </div>
    </div>
  );
}

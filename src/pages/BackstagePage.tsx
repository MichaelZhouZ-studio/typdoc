import { RecentFilesList, type RecentTab } from '../components/RecentFilesList';
import { WordIcon, type WordIconName } from '../components/FluentIcons';
import { APP_AUTHOR, APP_VERSION, formatDateTime } from '../services/defaults';
import type { DocumentFile, RecentFile } from '../services/types';

export type BackstageSection =
  | 'home'
  | 'new'
  | 'newFromTemplate'
  | 'open'
  | 'share'
  | 'info'
  | 'save'
  | 'saveAs'
  | 'exportPdf'
  | 'exportDocx'
  | 'exportImage'
  | 'print'
  | 'export'
  | 'close';

interface BackstagePageProps {
  section: BackstageSection;
  onSectionChange: (section: BackstageSection) => void;
  recent: RecentFile[];
  keyword: string;
  onKeywordChange: (value: string) => void;
  tab: RecentTab;
  onTabChange: (tab: RecentTab) => void;
  doc: DocumentFile | null;
  pageCount: number;
  wordCount: number;
  onBack: () => void;
  onNewBlank: () => void;
  onOpenPath: (path: string) => void;
  onPickFile: () => void;
  onPickDocx: () => void;
  onExportDocx: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onExportPdf: () => void;
  onExportImage: () => void;
  onPrint: () => void;
  onCloseDoc: () => void;
  onOptions: () => void;
  onAccount: () => void;
}

const PRIMARY: { key: BackstageSection; label: string; icon: WordIconName }[] = [
  { key: 'home', label: '开始', icon: 'home' },
  { key: 'new', label: '新建', icon: 'new' },
  { key: 'newFromTemplate', label: '从模板新建', icon: 'documentAdd' },
  { key: 'open', label: '打开', icon: 'open' },
  { key: 'share', label: '共享', icon: 'share' },
];

const SECONDARY: { key: BackstageSection; label: string; icon: WordIconName }[] = [
  { key: 'info', label: '信息', icon: 'info' },
  { key: 'save', label: '保存', icon: 'save' },
  { key: 'saveAs', label: '另存为', icon: 'document' },
  { key: 'exportPdf', label: '导出 PDF', icon: 'exportPdf' },
  { key: 'exportImage', label: '导出图片', icon: 'exportImage' },
  { key: 'exportDocx', label: '导出 Word(.docx)', icon: 'document' },
  { key: 'print', label: '打印', icon: 'print' },
  { key: 'export', label: '导出', icon: 'export' },
  { key: 'close', label: '关闭', icon: 'close' },
];

/** 按 Word 文件页面截图复刻的 Backstage：左侧功能栏 + 右侧新建/最近/信息视图。 */
export function BackstagePage(props: BackstagePageProps) {
  const { section, onSectionChange, doc } = props;
  const isHomeLike = section === 'home' || section === 'new' || section === 'newFromTemplate';

  const handleAction = (key: BackstageSection) => {
    if (key === 'newFromTemplate' || key === 'export') return; // 尚未实现：禁用入口
    onSectionChange(key);
    switch (key) {
      case 'new':
        props.onNewBlank();
        break;
      case 'open':
        props.onPickFile();
        break;
      case 'save':
        props.onSave();
        break;
      case 'saveAs':
        props.onSaveAs();
        break;
      case 'exportPdf':
        props.onExportPdf();
        break;
      case 'exportImage':
        props.onExportImage();
        break;
      case 'exportDocx':
        props.onExportDocx();
        break;
      case 'print':
        props.onPrint();
        break;
      case 'close':
        props.onCloseDoc();
        break;
      default:
        break;
    }
  };

  const infoRow = (label: string, value: string) => (
    <div className="word-info-row" key={label}>
      <span className="word-info-label">{label}</span>
      <span className="word-info-value">{value}</span>
    </div>
  );

  return (
    <div className="word-backstage">
      <aside className="word-backstage-nav" aria-label="文件页面导航">
        <button type="button" className="word-backstage-back" title="返回" onClick={props.onBack}>
          <WordIcon name="back" size={18} />
        </button>
        <div className="word-backstage-items">
          {PRIMARY.map((item) => {
            const disabled = item.key === 'newFromTemplate';
            return (
              <button
                key={item.key}
                type="button"
                className={`word-backstage-item${section === item.key ? ' active' : ''}`}
                disabled={disabled}
                title={disabled ? '尚未实现：模板库（可使用空白文档）' : item.key === 'share' ? '共享说明（TypDoc 仅本地处理，不支持云共享）' : item.label}
                onClick={() => { if (!disabled) handleAction(item.key); }}
              >
                <WordIcon name={item.icon} size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
          <div className="word-backstage-divider" />
          {SECONDARY.map((item) => {
            const disabled = item.key === 'export';
            return (
              <button
                key={item.key}
                type="button"
                className={`word-backstage-item${section === item.key ? ' active' : ''}`}
                disabled={disabled}
                title={disabled ? '尚未实现：导出（可用「导出 PDF」「导出图片」）' : item.label}
                onClick={() => { if (!disabled) handleAction(item.key); }}
              >
                <WordIcon name={item.icon} size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
        <div className="word-backstage-bottom">
          <button type="button" className="word-backstage-item" onClick={props.onAccount}>
            <WordIcon name="account" size={16} />
            <span>账户</span>
          </button>
          <button type="button" className="word-backstage-item" onClick={props.onOptions}>
            <WordIcon name="options" size={16} />
            <span>选项</span>
          </button>
        </div>
      </aside>

      <main className="word-backstage-content">
        {isHomeLike ? (
          <>
            <div className="word-new-header">
              <div className="word-new-heading">
                <WordIcon name="chevronDown" size={16} />
                <h1>新建</h1>
              </div>
              <button type="button" className="word-link-button" onClick={props.onNewBlank}>
                更多模板 <WordIcon name="arrowRight" size={14} />
              </button>
            </div>
            <div className="word-template-row">
              <button type="button" className="word-template-card" onClick={props.onNewBlank} title="新建空白文档">
                <span className="word-template-thumb" aria-hidden="true" />
                <span className="word-template-label">空白文档</span>
              </button>
            </div>
            <div className="word-info-actions" style={{ marginBottom: 8 }}>
              <button type="button" className="word-primary-button" onClick={props.onPickDocx} title="打开 .docx 文件并转换为可编辑文档（含转换报告）">
                打开 Word 文档（.docx）…
              </button>
            </div>
            <RecentFilesList
              recent={props.recent}
              keyword={props.keyword}
              onKeywordChange={props.onKeywordChange}
              tab={props.tab}
              onTabChange={props.onTabChange}
              onOpenPath={props.onOpenPath}
              onMoreDocuments={props.onPickFile}
              showMoreLink
            />
          </>
        ) : section === 'info' ? (
          <div className="word-info-page">
            <h1 className="word-info-title">信息</h1>
            {doc ? (
              <>
                <h2 className="word-info-docname">{doc.name}</h2>
                <div className="word-info-grid">
                  {infoRow('位置', doc.path)}
                  {infoRow('大小', `${Math.max(1, Math.round(new TextEncoder().encode(doc.content).length / 1024))} KB`)}
                  {infoRow('页数', `${props.pageCount} 页`)}
                  {infoRow('字数', `${props.wordCount} 个字`)}
                  {infoRow('修改时间', formatDateTime(doc.modifiedAt))}
                  {infoRow('格式', doc.format === 'typz' ? 'TypDoc 文档包 (.typz)' : 'Typst 源码 (.typ)')}
                </div>
              </>
            ) : (
              <p className="word-info-hint">当前没有打开的文档。新建或打开文档后可查看其详细信息。</p>
            )}
            <div className="word-info-groups">
              {([
                ['保护文档', '保护 / 限制编辑（后续版本）', 'protect'],
                ['检查文档', '检查问题 / 辅助功能（后续版本）', 'inspect'],
                ['管理文档', '恢复未保存的草稿 / 本地快照', 'history'],
              ] as [string, string, WordIconName][]).map(([title, desc, icon]) => (
                <div className="word-info-card" key={title}>
                  <WordIcon name={icon} size={20} />
                  <strong>{title}</strong>
                  <span>{desc}</span>
                </div>
              ))}
            </div>
            <div className="word-info-footer">TypDoc v{APP_VERSION} · 作者：{APP_AUTHOR} · 本地处理</div>
          </div>
        ) : (
          <div className="word-info-page">
            <h1 className="word-info-title">{{ share: '共享', save: '保存', saveAs: '另存为', exportPdf: '导出 PDF', exportDocx: '导出 Word(.docx)', exportImage: '导出图片', print: '打印', export: '导出', close: '关闭', open: '打开', new: '新建', newFromTemplate: '从模板新建', home: '开始' }[section]}</h1>
            <p className="word-info-hint">
              {section === 'share'
                ? 'TypDoc 仅在本机处理文档，不提供云共享或登录；可通过「另存为」将 .typz / .typ 文件保存到本地后自行分发。'
                : '该操作已触发；若原生对话框未出现，请返回编辑界面重试或通过标题栏快捷入口执行。'}
            </p>
            <div className="word-info-actions">
              <button type="button" className="word-primary-button" onClick={props.onBack}>返回编辑界面</button>
              <button type="button" className="word-link-button" onClick={() => onSectionChange('home')}>返回文件页面开始</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

import { useRef, useState, type ReactNode } from 'react';
import type { Editor } from '@tiptap/core';
import { buildSizeOptions } from '../editor/typstModel';
import { buildFontChoices, resolveFontFamily } from '../services/fonts';
import type { SelectionState } from '../editor/selection';
import type { BackstageSection } from '../pages/BackstagePage';
import { WordIcon, type WordIconName } from './FluentIcons';

export type RibbonTab =
  | 'home'
  | 'insert'
  | 'draw'
  | 'design'
  | 'layout'
  | 'references'
  | 'mailings'
  | 'review'
  | 'view'
  | 'help';
export type EditMode = 'edit' | 'review' | 'view';

interface RibbonProps {
  editor: Editor | null;
  selection: SelectionState;
  tab: RibbonTab;
  onTabChange: (tab: RibbonTab) => void;
  fonts: string[];
  mode: EditMode;
  onModeChange: (mode: EditMode) => void;
  showNav: boolean;
  showRuler: boolean;
  showPreview: boolean;
  zoom: number;
  onToggleNav: () => void;
  onToggleRuler: () => void;
  onTogglePreview: () => void;
  onToggleFullscreen: () => void;
  onZoomChange: (zoom: number) => void;
  onAddComment: () => void;
  onAcceptAllSuggestions: () => void;
  onRejectAllSuggestions: () => void;
  onInsertImage: () => void;
  onInsertLink: () => void;
  onInsertTable: () => void;
  onFind: () => void;
  onReplace: () => void;
  onPrint: () => void;
  onExportPdf: () => void;
  onSave: () => void;
  onSaveAs: (format: 'typ' | 'typz') => void;
  onBack: () => void;
  onOpenBackstage: (section: BackstageSection) => void;
  onNotify: (message: string) => void;
}

const SIZE_OPTIONS = buildSizeOptions();
const TABS: { key: RibbonTab; label: string }[] = [
  { key: 'home', label: '开始' },
  { key: 'insert', label: '插入' },
  { key: 'draw', label: '绘图' },
  { key: 'design', label: '设计' },
  { key: 'layout', label: '布局' },
  { key: 'references', label: '引用' },
  { key: 'mailings', label: '邮件' },
  { key: 'review', label: '审阅' },
  { key: 'view', label: '视图' },
  { key: 'help', label: '帮助' },
];

const STYLES: { label: string; className: string; shortcut?: string; apply: (c: NonNullable<ReturnType<Editor['chain']>>) => void }[] = [
  { label: '正文', className: 'style-body', shortcut: 'Ctrl+Shift+N', apply: (c) => c.setParagraph().run() },
  { label: '无间隔', className: 'style-no-spacing', apply: (c) => c.setParagraph().run() },
  { label: '标题 1', className: 'style-h1', shortcut: 'Ctrl+1', apply: (c) => c.setHeading({ level: 1 }).run() },
  { label: '标题 2', className: 'style-h2', shortcut: 'Ctrl+2', apply: (c) => c.setHeading({ level: 2 }).run() },
  { label: '标题 3', className: 'style-title', shortcut: 'Ctrl+3', apply: (c) => c.setHeading({ level: 3 }).run() },
  { label: '副标题', className: 'style-subtitle', apply: (c) => c.setHeading({ level: 2 }).run() },
];

function WIconButton({
  icon,
  label,
  title,
  active,
  disabled,
  onClick,
  small,
  colorDot,
}: {
  icon: WordIconName;
  label: string;
  title?: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  small?: boolean;
  colorDot?: string;
}) {
  return (
    <button
      type="button"
      className={`w-icon-btn${active ? ' active' : ''}${small ? ' small' : ''}`}
      title={title ?? label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
    >
      <span className="w-icon-wrap">
        <WordIcon name={icon} size={small ? 15 : 18} />
        {colorDot && <span className="w-color-dot" style={{ background: colorDot }} />}
      </span>
      {small && <span className="w-icon-caption">{label}</span>}
    </button>
  );
}

function WGroup({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="w-ribbon-group">
      <div className="w-ribbon-group-body">{children}</div>
      <div className="w-ribbon-group-footer">
        <span>{name}</span>
        <WordIcon name="launcher" size={10} />
      </div>
    </div>
  );
}

/** 按 Word 截图复刻的「开始」选项卡：标签行 + 剪贴板/字体/段落/样式/编辑分组。 */
export function Ribbon(props: RibbonProps) {
  const { editor, selection, tab, onTabChange, mode } = props;
  const readonly = mode === 'view';
  const chain = () => editor?.chain().focus();
  const [formatPainter, setFormatPainter] = useState(false);
  const paintedMarks = useRef<readonly { type: string; attrs: Record<string, unknown> }[]>([]);

  // 字体下拉只列真实安装字体 + 当前值；不再硬编码本机可能不存在的 Noto Serif CJK SC。
  const fontChoices = buildFontChoices(selection.font, props.fonts);

  const applyFontFamily = (requested: string) => {
    if (!requested) return;
    if (props.fonts.length > 0) {
      const resolved = resolveFontFamily(requested, props.fonts);
      if (!resolved) {
        props.onNotify(`本机未安装字体「${requested}」，已保持当前字体`);
        return;
      }
      chain()?.setMark('textStyle', { fontFamily: resolved }).run();
      return;
    }
    chain()?.setMark('textStyle', { fontFamily: requested }).run();
  };

  const applySize = (value: string) => {
    const opt = SIZE_OPTIONS.find((o) => o.value === value);
    if (!opt) return;
    chain()
      ?.setMark('textStyle', {
        fontSize: `${opt.pt ?? 10.5}pt`,
        ...(opt.mode === 'zh' ? { zhArg: opt.arg } : { zhArg: null }),
        color: selection.color === '混合' ? null : selection.color,
        ...(selection.font === '混合' ? {} : { fontFamily: selection.font }),
      })
      .run();
  };

  const changeSize = (delta: number) => {
    const currentPt = SIZE_OPTIONS.find((o) => o.value === selection.sizeValue)?.pt ?? 10.5;
    const next = SIZE_OPTIONS.filter((o) => o.mode === 'pt').reduce((best, o) =>
      Math.abs((o.pt ?? 0) - (currentPt + delta)) < Math.abs((best.pt ?? 0) - (currentPt + delta)) ? o : best,
    );
    if (next) applySize(next.value);
  };

  const readClipboard = async (): Promise<string> => {
    try {
      return await navigator.clipboard.readText();
    } catch {
      props.onNotify('浏览器/WebView 剪贴板读取受限，请使用 Ctrl+V 粘贴');
      return '';
    }
  };
  const writeClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      props.onNotify('剪贴板写入受限，请使用 Ctrl+C / Ctrl+X');
    }
  };
  const copySelection = async () => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, '\n');
    await writeClipboard(text);
    paintedMarks.current = editor.state.selection.$from.marks().map((m) => ({
      type: m.type.name,
      attrs: { ...m.attrs },
    }));
  };
  const cutSelection = async () => {
    if (readonly || !editor) return;
    await copySelection();
    chain()?.deleteSelection().run();
  };
  const pasteClipboard = async () => {
    if (readonly) return;
    const text = await readClipboard();
    if (text) chain()?.insertContent(text).run();
  };
  const toggleFormatPainter = () => {
    if (readonly || !editor) return;
    if (!formatPainter) {
      paintedMarks.current = editor.state.selection.$from.marks().map((m) => ({
        type: m.type.name,
        attrs: { ...m.attrs },
      }));
      setFormatPainter(true);
      props.onNotify('格式刷已启用：选择目标文字应用格式');
    } else {
      const marks = paintedMarks.current;
      const { from, to } = editor.state.selection;
      if (from !== to && marks.length) {
        const tr = editor.state.tr;
        for (const m of marks) {
          const markType = editor.schema.marks[m.type];
          if (markType) tr.addMark(from, to, markType.create(m.attrs));
        }
        editor.view.dispatch(tr);
      }
      setFormatPainter(false);
    }
  };

  return (
    <>
      <div className="w-tab-row" data-tauri-no-drag>
        <button
          type="button"
          className="w-tab w-tab-file"
          onClick={() => props.onOpenBackstage('home')}
        >
          文件
        </button>
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            className={`w-tab${tab === item.key ? ' active' : ''}`}
            onClick={() => onTabChange(item.key)}
          >
            {item.label}
          </button>
        ))}
        <span className="w-tab-spacer" />
        <button type="button" className="w-tab-right-btn" onClick={props.onAddComment} disabled={readonly} title="新建批注 (Ctrl+Alt+M)">
          <WordIcon name="comment" size={15} /> 批注
        </button>
        <select
          className="w-mode-select"
          aria-label="编辑模式"
          title="编辑 / 审阅 / 查看模式"
          value={mode}
          onChange={(e) => props.onModeChange(e.target.value as EditMode)}
        >
          <option value="edit">编辑</option>
          <option value="review">审阅</option>
          <option value="view">查看</option>
        </select>
        <button type="button" className="w-share-btn" onClick={() => props.onOpenBackstage('share')}>
          <WordIcon name="share" size={14} /> 共享
        </button>
      </div>

      <div className="w-ribbon">
        {tab === 'home' && (
          <>
            <WGroup name="剪贴板">
              <div className="w-clipboard">
                <button type="button" className="w-paste-large" disabled={readonly} onClick={() => void pasteClipboard()} title="粘贴 (Ctrl+V)">
                  <WordIcon name="paste" size={28} />
                  <span>粘贴</span>
                </button>
                <div className="w-clipboard-stack">
                  <WIconButton icon="cut" label="剪切" small disabled={readonly} onClick={() => void cutSelection()} />
                  <WIconButton icon="copy" label="复制" small onClick={() => void copySelection()} />
                  <WIconButton icon="formatPainter" label="格式刷" small active={formatPainter} disabled={readonly} onClick={toggleFormatPainter} />
                </div>
              </div>
            </WGroup>

            <WGroup name="字体">
              <div className="w-ribbon-row">
                <select
                  className="w-font-combo"
                  aria-label="字体"
                  title="字体"
                  value={selection.font === '混合' ? '' : selection.font}
                  disabled={readonly}
                  onChange={(e) => applyFontFamily(e.target.value)}
                >
                  {selection.font === '混合' && <option value="">混合</option>}
                  {fontChoices.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
                <select
                  className="w-size-combo"
                  aria-label="字号"
                  title="字号（中文号数 + pt）"
                  value={selection.sizeValue}
                  disabled={readonly}
                  onChange={(e) => applySize(e.target.value)}
                >
                  {selection.sizeValue === '混合' && <option value="混合">混合</option>}
                  {SIZE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <WIconButton icon="fontIncrease" label="增大字号" disabled={readonly} onClick={() => changeSize(2)} />
                <WIconButton icon="fontDecrease" label="减小字号" disabled={readonly} onClick={() => changeSize(-2)} />
                <WIconButton icon="textCase" label="更改大小写" disabled={readonly} onClick={() => props.onNotify('中文排版无需大小写转换')} />
                <WIconButton icon="clearFormatting" label="清除格式" disabled={readonly} onClick={() => chain()?.unsetAllMarks().run()} />
              </div>
              <div className="w-ribbon-row">
                <WIconButton icon="bold" label="加粗 (Ctrl+B)" active={selection.bold} disabled={readonly} onClick={() => chain()?.toggleBold().run()} />
                <WIconButton icon="italic" label="倾斜 (Ctrl+I)" active={selection.italic} disabled={readonly} onClick={() => chain()?.toggleItalic().run()} />
                <WIconButton icon="underline" label="下划线 (Ctrl+U)" active={selection.underline} disabled={readonly} onClick={() => chain()?.toggleUnderline().run()} />
                <WIconButton icon="strike" label="删除线" active={selection.strike} disabled={readonly} onClick={() => chain()?.toggleStrike().run()} />
                <WIconButton icon="subscript" label="下标" disabled={readonly} onClick={() => props.onNotify('下标将在后续版本支持 Typst 语法')} />
                <WIconButton icon="superscript" label="上标" disabled={readonly} onClick={() => props.onNotify('上标将在后续版本支持 Typst 语法')} />
                <WIconButton icon="textEffects" label="文本效果" disabled={readonly} onClick={() => props.onNotify('文本效果将在后续版本支持')} />
                <WIconButton icon="highlight" label="突出显示" active={selection.highlight} disabled={readonly} onClick={() => chain()?.toggleHighlight().run()} />
                <label className="w-color-picker" title="字体颜色">
                  <WordIcon name="fontColor" size={18} />
                  <span className="w-color-dot" style={{ background: selection.color }} />
                  <input type="color" aria-label="字体颜色" disabled={readonly} value={selection.color}
                    onChange={(e) => chain()?.setColor(e.target.value).run()} />
                </label>
                <WIconButton icon="borders" label="字符边框" disabled={readonly} onClick={() => props.onNotify('字符边框将在后续版本支持')} />
              </div>
            </WGroup>

            <WGroup name="段落">
              <div className="w-ribbon-row">
                <WIconButton icon="bulletList" label="项目符号" active={selection.bulletList} disabled={readonly} onClick={() => chain()?.toggleBulletList().run()} />
                <WIconButton icon="numberedList" label="编号" active={selection.orderedList} disabled={readonly} onClick={() => chain()?.toggleOrderedList().run()} />
                <WIconButton icon="multilevelList" label="多级列表" disabled={readonly} onClick={() => chain()?.toggleBulletList().run()} />
                <WIconButton icon="indentDecrease" label="减少缩进" disabled={readonly} onClick={() => chain()?.liftListItem('listItem').run()} />
                <WIconButton icon="indentIncrease" label="增加缩进" disabled={readonly} onClick={() => chain()?.sinkListItem('listItem').run()} />
                <WIconButton icon="sort" label="排序" disabled={readonly} onClick={() => props.onNotify('段落排序将在后续版本支持')} />
                <WIconButton icon="paragraphMarks" label="显示/隐藏编辑标记" onClick={() => props.onNotify('编辑标记仅用于排版辅助')} />
              </div>
              <div className="w-ribbon-row">
                <WIconButton icon="alignLeft" label="左对齐" active={selection.align === 'left'} onClick={() => chain()?.setTextAlign('left').run()} />
                <WIconButton icon="alignCenter" label="居中" active={selection.align === 'center'} onClick={() => chain()?.setTextAlign('center').run()} />
                <WIconButton icon="alignRight" label="右对齐" active={selection.align === 'right'} onClick={() => chain()?.setTextAlign('right').run()} />
                <WIconButton icon="alignJustify" label="两端对齐" active={selection.align === 'justify'} onClick={() => chain()?.setTextAlign('justify').run()} />
                <WIconButton icon="lineSpacing" label="行距" onClick={() => props.onNotify('行距由 Typst 首行缩进与段落配置控制')} />
                <WIconButton icon="shading" label="底纹" disabled={readonly} onClick={() => chain()?.toggleHighlight().run()} />
                <WIconButton icon="borders" label="边框" disabled={readonly} onClick={() => props.onNotify('段落边框将在后续版本支持')} />
              </div>
            </WGroup>

            <div className="w-ribbon-group">
              <div className="w-ribbon-group-body w-style-gallery-wrap">
                <div className="w-style-gallery">
                  {STYLES.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      className={`w-style-card ${s.className}${selection.style === s.label ? ' active' : ''}`}
                      disabled={readonly}
                      title={s.shortcut ? `${s.label} (${s.shortcut})` : s.label}
                      onClick={() => {
                        const c = chain();
                        if (c) s.apply(c);
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <div className="w-style-gallery-nav">
                  <WordIcon name="chevronUp" size={12} />
                  <WordIcon name="chevronDown" size={12} />
                  <WordIcon name="chevronRight" size={12} />
                </div>
              </div>
              <div className="w-ribbon-group-footer">
                <span>样式</span>
                <WordIcon name="launcher" size={10} />
              </div>
            </div>

            <WGroup name="编辑">
              <div className="w-edit-stack">
                <WIconButton icon="find" label="查找 (Ctrl+F)" onClick={props.onFind} small />
                <WIconButton icon="edit" label="替换 (Ctrl+H)" disabled={readonly} onClick={props.onReplace} small />
                <WIconButton icon="select" label="选择" onClick={() => editor?.commands.selectAll()} small />
              </div>
            </WGroup>

            <WGroup name="批注与模式">
              <div className="w-edit-stack">
                <WIconButton icon="comment" label="新建批注" title="新建批注 (Ctrl+Alt+M)" disabled={readonly} onClick={props.onAddComment} small />
                <WIconButton icon="review" label="审阅模式" title="审阅模式：可编辑并记录修订 (Ctrl+Shift+E)" active={mode === 'review'} disabled={readonly} onClick={() => props.onModeChange(mode === 'review' ? 'edit' : 'review')} small />
                <WIconButton icon="eye" label="查看模式" title="查看模式（只读）" active={mode === 'view'} onClick={() => props.onModeChange(mode === 'view' ? 'edit' : 'view')} small />
              </div>
            </WGroup>
          </>
        )}

        {tab === 'insert' && (
          <>
            <WGroup name="表格">
              <div className="w-insert-row">
                <WIconButton icon="table" label="插入表格" title="插入表格" disabled={readonly} onClick={props.onInsertTable} small />
              </div>
            </WGroup>
            <WGroup name="插图">
              <div className="w-insert-row">
                <WIconButton icon="image" label="插入图片" title="插入图片（复制到 assets/）" disabled={readonly} onClick={props.onInsertImage} small />
              </div>
            </WGroup>
            <WGroup name="链接">
              <div className="w-insert-row">
                <WIconButton icon="link" label="插入链接" title="插入链接" disabled={readonly} onClick={props.onInsertLink} small />
              </div>
            </WGroup>
            {editor?.isActive('table') && (
              <WGroup name="表格布局（不做合并单元格）">
                <div className="w-insert-row">
                  <WIconButton icon="new" label="下方插入行" title="在下方插入行" disabled={readonly} onClick={() => chain()?.addRowAfter().run()} small />
                  <WIconButton icon="close" label="删除当前行" title="删除当前行" disabled={readonly} onClick={() => chain()?.deleteRow().run()} small />
                  <WIconButton icon="arrowRight" label="右侧插入列" title="在右侧插入列" disabled={readonly} onClick={() => chain()?.addColumnAfter().run()} small />
                  <WIconButton icon="clearFormatting" label="删除当前列" title="删除当前列" disabled={readonly} onClick={() => chain()?.deleteColumn().run()} small />
                  <WIconButton icon="table" label="删除表格" title="删除表格" disabled={readonly} onClick={() => chain()?.deleteTable().run()} small />
                </div>
              </WGroup>
            )}
          </>
        )}

        {tab === 'view' && (
          <WGroup name="显示">
            <div className="w-insert-row">
              <WIconButton icon="readingMode" label="导航面板" title="导航面板" active={props.showNav} onClick={props.onToggleNav} small />
              <WIconButton icon="paragraphMarks" label="标尺" title="标尺" active={props.showRuler} onClick={props.onToggleRuler} small />
              <WIconButton icon="eye" label="实时预览" title="实时预览" active={props.showPreview} onClick={props.onTogglePreview} small />
              <WIconButton icon="launcher" label="全屏" title="全屏 / 专注模式" onClick={props.onToggleFullscreen} small />
            </div>
          </WGroup>
        )}

        {tab === 'review' && (
          <>
            <WGroup name="批注">
              <div className="w-insert-row">
                <WIconButton icon="comment" label="新建批注" title="新建批注 (Ctrl+Alt+M)" disabled={readonly} onClick={props.onAddComment} small />
              </div>
            </WGroup>
            <WGroup name="修订">
              <div className="w-insert-row">
                <WIconButton icon="review" label="修订开关" title="修订开关：审阅模式可编辑并记录改动 (Ctrl+Shift+E)" active={mode === 'review'} disabled={readonly} onClick={() => props.onModeChange(mode === 'review' ? 'edit' : 'review')} small />
                <WIconButton icon="edit" label="编辑模式" title="编辑模式" active={mode === 'edit'} onClick={() => props.onModeChange('edit')} small />
                <WIconButton icon="eye" label="查看模式" title="查看模式（只读）" active={mode === 'view'} onClick={() => props.onModeChange('view')} small />
              </div>
            </WGroup>
            <WGroup name="修订处理">
              <div className="w-insert-row">
                <WIconButton icon="check" label="全部接受" title="全部接受修订" disabled={readonly} onClick={props.onAcceptAllSuggestions} small />
                <WIconButton icon="close" label="全部拒绝" title="全部拒绝修订" disabled={readonly} onClick={props.onRejectAllSuggestions} small />
              </div>
            </WGroup>
          </>
        )}

        {(['draw', 'design', 'layout', 'references', 'mailings', 'help'] as RibbonTab[]).includes(tab) && (
          <WGroup name={TABS.find((t) => t.key === tab)?.label ?? ''}>
            <div className="w-placeholder-ribbon">
              此选项卡为入口占位（v0.1.0 仅实现「开始」选项卡及插入/审阅/视图核心功能）
              <div className="w-placeholder-actions">
                <button type="button" onClick={() => onTabChange('home')}>返回「开始」选项卡</button>
                <button type="button" onClick={() => props.onOpenBackstage('home')}>打开文件页面</button>
              </div>
            </div>
          </WGroup>
        )}
      </div>
    </>
  );
}

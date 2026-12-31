import type { Editor } from '@tiptap/core';
import { buildSizeOptions } from '../editor/typstModel';
import type { SelectionState } from '../editor/selection';

export type RibbonTab = 'home' | 'insert' | 'view' | 'review';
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
}

const SIZE_OPTIONS = buildSizeOptions();

function Tool({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`btn tool${active ? ' active' : ''}`}
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export function Ribbon(props: RibbonProps) {
  const { editor, selection, tab, onTabChange, mode } = props;
  const readonly = mode === 'view';
  const chain = () => editor?.chain().focus();

  const fontChoices = Array.from(
    new Set([selection.font, 'DengXian', 'SimSun', 'Noto Serif CJK SC', ...props.fonts]),
  ).filter((f) => f !== '混合');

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

  return (
    <>
      <div className="ribbon-tabs">
        <button type="button" className="btn tool" title="返回开始页" onClick={props.onBack}>←</button>
        <button type="button" className="btn tool" title="保存 (Ctrl+S)" onClick={props.onSave}>保存</button>
        <button type="button" className="btn tool" title="另存为 .typ" onClick={() => props.onSaveAs('typ')}>另存 .typ</button>
        <button type="button" className="btn tool" title="另存为 .typz" onClick={() => props.onSaveAs('typz')}>另存 .typz</button>
        <button type="button" className="btn tool" title="打印预览（文件→打印）" onClick={props.onPrint}>打印预览</button>
        <button type="button" className="btn tool" title="导出 PDF" onClick={props.onExportPdf}>导出 PDF</button>
        <span style={{ width: 8 }} />
        {(['home', 'insert', 'view', 'review'] as RibbonTab[]).map((t) => (
          <button
            key={t}
            type="button"
            className={`ribbon-tab${tab === t ? ' active' : ''}`}
            onClick={() => onTabChange(t)}
          >
            {{ home: '开始', insert: '插入', view: '视图', review: '审阅' }[t]}
          </button>
        ))}
        <span className="ribbon-tab-spacer" />
        <button type="button" className="btn tool" title="添加批注" disabled={readonly} onClick={props.onAddComment}>
          💬 批注
        </button>
        <select
          aria-label="编辑模式"
          title="编辑 / 审阅 / 查看模式"
          value={mode}
          onChange={(e) => props.onModeChange(e.target.value as EditMode)}
          style={{ width: 92, height: 26 }}
        >
          <option value="edit">编辑模式</option>
          <option value="review">审阅模式</option>
          <option value="view">查看模式</option>
        </select>
      </div>

      <div className="ribbon">
        {tab === 'home' && (
          <>
            <div className="ribbon-group">
              <select
                aria-label="字体"
                title="字体"
                value={selection.font === '混合' ? '' : selection.font}
                disabled={readonly}
                onChange={(e) =>
                  chain()?.setMark('textStyle', { fontFamily: e.target.value }).run()
                }
              >
                {selection.font === '混合' && <option value="">混合</option>}
                {fontChoices.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
              <select
                aria-label="字号"
                title="字号（中文号数 + pt）"
                value={selection.sizeValue}
                disabled={readonly}
                onChange={(e) => applySize(e.target.value)}
              >
                {selection.sizeValue === '混合' && <option value="混合">混合</option>}
                {SIZE_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>

            <div className="ribbon-group">
              <Tool label="加粗" disabled={readonly} active={selection.bold} onClick={() => chain()?.toggleBold().run()}><b>B</b></Tool>
              <Tool label="倾斜" disabled={readonly} active={selection.italic} onClick={() => chain()?.toggleItalic().run()}><i>I</i></Tool>
              <Tool label="下划线" disabled={readonly} active={selection.underline} onClick={() => chain()?.toggleUnderline().run()}><u>U</u></Tool>
              <Tool label="删除线" disabled={readonly} active={selection.strike} onClick={() => chain()?.toggleStrike().run()}><s>S</s></Tool>
              <input
                type="color"
                title="字体颜色"
                disabled={readonly}
                value={selection.color}
                onChange={(e) => chain()?.setColor(e.target.value).run()}
              />
              <Tool label="突出显示" disabled={readonly} active={selection.highlight} onClick={() => chain()?.toggleHighlight().run()}>🖍</Tool>
              <span className="ribbon-group-label">字体</span>
            </div>

            <div className="ribbon-group">
              <Tool label="左对齐" active={selection.align === 'left'} onClick={() => chain()?.setTextAlign('left').run()}>≡</Tool>
              <Tool label="居中" active={selection.align === 'center'} onClick={() => chain()?.setTextAlign('center').run()}>≣</Tool>
              <Tool label="右对齐" active={selection.align === 'right'} onClick={() => chain()?.setTextAlign('right').run()}>⇒</Tool>
              <Tool label="两端对齐" active={selection.align === 'justify'} onClick={() => chain()?.setTextAlign('justify').run()}>☷</Tool>
              <span className="ribbon-group-label">段落</span>
            </div>

            <div className="ribbon-group">
              <Tool label="项目符号" disabled={readonly} active={selection.bulletList} onClick={() => chain()?.toggleBulletList().run()}>• 列表</Tool>
              <Tool label="编号" disabled={readonly} active={selection.orderedList} onClick={() => chain()?.toggleOrderedList().run()}>1. 列表</Tool>
              <Tool label="减少缩进" disabled={readonly} onClick={() => chain()?.liftListItem('listItem').run()}>⇤</Tool>
              <Tool label="增加缩进" disabled={readonly} onClick={() => chain()?.sinkListItem('listItem').run()}>⇥</Tool>
              <span className="ribbon-group-label">列表</span>
            </div>

            <div className="ribbon-group">
              <Tool label="正文" disabled={readonly} active={selection.style === '正文'} onClick={() => chain()?.setParagraph().run()}>正文</Tool>
              <Tool label="标题 1" disabled={readonly} active={selection.style === '标题 1'} onClick={() => chain()?.setHeading({ level: 1 }).run()}>标题 1</Tool>
              <Tool label="标题 2" disabled={readonly} active={selection.style === '标题 2'} onClick={() => chain()?.setHeading({ level: 2 }).run()}>标题 2</Tool>
              <Tool label="标题 3" disabled={readonly} active={selection.style === '标题 3'} onClick={() => chain()?.setHeading({ level: 3 }).run()}>标题 3</Tool>
              <Tool label="清除格式" disabled={readonly} onClick={() => chain()?.unsetAllMarks().clearNodes().run()}>清除格式</Tool>
              <span className="ribbon-group-label">样式</span>
            </div>

            <div className="ribbon-group">
              <Tool label="查找 (Ctrl+F)" onClick={props.onFind}>🔍 查找</Tool>
              <Tool label="替换 (Ctrl+H)" disabled={readonly} onClick={props.onReplace}>替换</Tool>
              <span className="ribbon-group-label">编辑</span>
            </div>

            <div className="ribbon-group">
              <Tool label="撤销" disabled={readonly || !editor?.can().undo()} onClick={() => chain()?.undo().run()}>↶</Tool>
              <Tool label="重做" disabled={readonly || !editor?.can().redo()} onClick={() => chain()?.redo().run()}>↷</Tool>
            </div>
          </>
        )}

        {tab === 'insert' && (
          <>
            <div className="ribbon-group">
              <Tool label="插入图片（复制到 assets/）" disabled={readonly} onClick={props.onInsertImage}>🖼 图片</Tool>
              <Tool label="插入链接" disabled={readonly} onClick={props.onInsertLink}>🔗 链接</Tool>
              <Tool label="插入表格（指定行列）" disabled={readonly} onClick={props.onInsertTable}>▦ 表格</Tool>
              <span className="ribbon-group-label">插入</span>
            </div>
            {editor?.isActive('table') && (
              <div className="ribbon-group">
                <Tool label="在下方插入行" disabled={readonly} onClick={() => chain()?.addRowAfter().run()}>＋行</Tool>
                <Tool label="删除当前行" disabled={readonly} onClick={() => chain()?.deleteRow().run()}>－行</Tool>
                <Tool label="在右侧插入列" disabled={readonly} onClick={() => chain()?.addColumnAfter().run()}>＋列</Tool>
                <Tool label="删除当前列" disabled={readonly} onClick={() => chain()?.deleteColumn().run()}>－列</Tool>
                <Tool label="删除表格" disabled={readonly} onClick={() => chain()?.deleteTable().run()}>删除表格</Tool>
                <span className="ribbon-group-label">表格布局（不做合并单元格）</span>
              </div>
            )}
          </>
        )}

        {tab === 'view' && (
          <>
            <div className="ribbon-group">
              <Tool label="导航面板" active={props.showNav} onClick={props.onToggleNav}>导航面板</Tool>
              <Tool label="标尺" active={props.showRuler} onClick={props.onToggleRuler}>标尺</Tool>
              <Tool label="实时预览" active={props.showPreview} onClick={props.onTogglePreview}>实时预览</Tool>
              <Tool label="全屏" onClick={props.onToggleFullscreen}>全屏</Tool>
            </div>
            <div className="ribbon-group">
              <button type="button" className="btn tool" onClick={() => props.onZoomChange(Math.max(50, props.zoom - 10))}>−</button>
              <select
                aria-label="缩放"
                value={String(props.zoom)}
                onChange={(e) => props.onZoomChange(Number(e.target.value))}
                style={{ width: 78 }}
              >
                {[50, 75, 90, 100, 110, 125, 150, 200].map((z) => (
                  <option key={z} value={z}>{z}%</option>
                ))}
              </select>
              <button type="button" className="btn tool" onClick={() => props.onZoomChange(Math.min(200, props.zoom + 10))}>＋</button>
              <span className="ribbon-group-label">缩放</span>
            </div>
          </>
        )}

        {tab === 'review' && (
          <>
            <div className="ribbon-group">
              <Tool label="新建批注" disabled={readonly} onClick={props.onAddComment}>💬 新建批注</Tool>
              <Tool label="修订模式：可正常编辑并记录改动" active={mode === 'review'} disabled={readonly} onClick={() => props.onModeChange('review')}>
                修订模式
              </Tool>
              <Tool label="查看模式（只读）" active={mode === 'view'} onClick={() => props.onModeChange('view')}>
                只读查看
              </Tool>
              <span className="ribbon-group-label">插入显示下划线、删除显示删除线；逐条接受/拒绝</span>
            </div>
          </>
        )}
      </div>
    </>
  );
}

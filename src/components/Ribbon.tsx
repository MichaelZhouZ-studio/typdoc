import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Editor } from '@tiptap/core';
import { buildSizeOptions, DESIGN_PRESETS } from '../editor/typstModel';
import type { HeaderFooterOptions, HeaderFooterPreset, LayoutOptions } from '../editor/typstModel';
import { allStyles, findStyle } from '../editor/styles';
import type { StyleDef } from '../editor/styles';
import type { RenderStageMode } from '../editor/pageGeometry';
import { InsertTableGrid } from './TableDialogs';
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
  | 'help'
  | 'table-design'
  | 'table-layout';
export type EditMode = 'edit' | 'review' | 'view';

/** v0.1.9 表格进阶：Ribbon ↔ EditorPage 的表格操作接口（上下文选项卡 + 右键菜单共用）。 */
export interface RibbonTableApi {
  /** 光标是否在表格内（决定上下文选项卡出现/收起）。 */
  inTable: boolean;
  showGridlines: boolean;
  onToggleGridlines: () => void;
  onOpenProperties: () => void;
  onOpenSplitCell: () => void;
  onOpenDeleteCells: () => void;
  merge: () => void;
  insertRowAbove: () => void;
  insertRowBelow: () => void;
  insertColumnLeft: () => void;
  insertColumnRight: () => void;
  deleteRow: () => void;
  deleteColumn: () => void;
  deleteTable: () => void;
  splitTable: () => void;
  distributeRows: () => void;
  distributeColumns: () => void;
  autoFit: (mode: 'content' | 'window' | 'fixed') => void;
  setRowHeightPt: (pt: number | null) => void;
  setCellVerticalAlign: (v: 'top' | 'middle' | 'bottom' | null) => void;
  setCellTextAlign: (v: 'left' | 'center' | 'right' | 'justify') => void;
  toggleHeaderRepeat: () => void;
  cycleTextDirection: () => void;
  select: (kind: 'cell' | 'row' | 'column' | 'table') => void;
  insertTableAt: (rows: number, cols: number) => void;
}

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
  /** v0.1.5 阶段 B 真实渲染校准 */
  renderMode: RenderStageMode;
  onRenderModeChange: (mode: RenderStageMode) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  /** 设计 / 布局预设 */
  designId: string;
  onApplyDesign: (id: string) => void;
  onApplyLayout: (options: LayoutOptions) => void;
  /** 低风险功能点亮 */
  onInsertMath: () => void;
  onInsertFootnote: () => void;
  onInsertToc: () => void;
  onInsertPageBreak: () => void;
  onInsertCrossRef: () => void;
  onInsertBibliography: () => void;
  onImageWidth: (width: string | null) => void;
  onImageCaption: () => void;
  onOpenHelp: () => void;
  onOpenShortcuts: () => void;
  onOpenFeedback: () => void;
  onOpenDocs: () => void;
  /** v0.1.10 应用内更新：帮助页签手动检查更新入口 */
  onCheckUpdate: () => void;
  /** v0.1.6 截图 UI 复刻：样式库 / 页眉页脚 / 文本框 / 页面设置 / 目录 */
  customStyles: StyleDef[];
  onApplyStyle: (id: string) => void;
  onOpenCreateStyle: () => void;
  onOpenApplyStyles: () => void;
  headerFooter: HeaderFooterOptions;
  onApplyHeaderFooterPreset: (preset: HeaderFooterPreset) => void;
  onOpenHeaderFooterEdit: () => void;
  onRemoveHeaderFooter: () => void;
  onInsertTextBox: (vertical: boolean) => void;
  onOpenPageSetup: () => void;
  onInsertTocStyle: (preset: 'auto1' | 'auto2' | 'custom') => void;
  onRemoveToc: () => void;
  /** v0.1.9 表格进阶 */
  tableApi: RibbonTableApi;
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
/** 表格上下文选项卡：光标进表格才出现、离开即收起（Word 范式）。 */
const TABLE_TABS: { key: RibbonTab; label: string }[] = [
  { key: 'table-design', label: '表设计' },
  { key: 'table-layout', label: '表布局' },
];

const HEADER_PRESETS: { key: string; label: string; implemented: boolean; preset?: HeaderFooterPreset }[] = [
  { key: 'blank', label: '空白', implemented: true, preset: 'blank' },
  { key: 'three-col', label: '空白（三栏）', implemented: true, preset: 'three-col' },
  { key: 'border', label: '边线型', implemented: true, preset: 'border' },
  { key: 'page-number', label: '简单编号', implemented: true, preset: 'page-number' },
  { key: 'austin', label: '奥斯汀', implemented: false },
  { key: 'filigree', label: '花丝', implemented: false },
  { key: 'retro', label: '怀旧', implemented: false },
];

const TEXTBOX_PRESETS: { key: string; label: string; implemented: boolean; vertical?: boolean }[] = [
  { key: 'simple', label: '简单文本框', implemented: true },
  { key: 'horizontal', label: '横排文本框', implemented: true },
  { key: 'vertical', label: '竖排文本框', implemented: true, vertical: true },
  { key: 'austin', label: '奥斯汀提要栏 / 引言', implemented: false },
  { key: 'sidebar-line', label: '边线型提要栏 / 引述', implemented: false },
  { key: 'filigree', label: '花丝提要栏 / 引言', implemented: false },
  { key: 'retro', label: '怀旧型提要栏 / 引言', implemented: false },
  { key: 'intense', label: '积分提要栏 / 引言', implemented: false },
  { key: 'basic', label: '基本型提要栏', implemented: false },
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

/** v0.1.12 P0-2：表布局按钮定义（数据驱动——内联分组与溢出菜单共用同一集合）。 */
interface TlBtn {
  icon: WordIconName;
  label: string;
  title?: string;
  disabled?: boolean;
  active?: boolean;
  onClick: () => void;
}
interface TlGroup {
  name: string;
  rows: TlBtn[][];
}

/** 表布局单组渲染（Word 式：组名标签 + 组内 22px 行堆叠的按钮容器）。 */
function TlGroupView({ group }: { group: TlGroup }) {
  return (
    <WGroup name={group.name}>
      {group.rows.map((row, i) => (
        <div className="w-ribbon-row w-tl" key={i}>
          {row.map((b) => (
            <WIconButton
              key={b.label}
              icon={b.icon}
              label={b.label}
              title={b.title}
              disabled={b.disabled}
              active={b.active}
              onClick={b.onClick}
              small
            />
          ))}
        </div>
      ))}
    </WGroup>
  );
}

/** 按 Word 截图复刻的「开始」选项卡：标签行 + 剪贴板/字体/段落/样式/编辑分组。 */

/**
 * v0.1.11 P0-1：表格插入下拉 portal 修复。
 * 根因：`.w-ribbon` 为横向滚动容器（word-ui.css `overflow-x:auto; overflow-y:hidden`），
 * 组内 `position:absolute; top:calc(100%+4px)` 的下拉伸出 96px 高的 Ribbon 即被
 * `overflow-y:hidden` 裁剪（真机截图：只露网格最上一截、5 条菜单项不可见）。
 * 修复：菜单改经 createPortal 挂到 document.body（fixed 定位、锚定按钮下方、
 * 视口内取位），祖先链不再有裁剪容器；内容与交互（网格 + 5 项、禁用+tooltip）不变。
 */
function TableMenuPortal({
  anchorRef,
  onClose,
  children,
  menuLabel = '表格插入菜单',
  minWidth,
}: {
  anchorRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
  /** v0.1.12 P0-2：溢出菜单复用同一 portal（改 aria 标签与最小宽度）。 */
  menuLabel?: string;
  minWidth?: number;
}) {
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  useEffect(() => {
    const el = anchorRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = minWidth ?? 240; // .w-table-menu 宽度
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    setPos({ top: rect.bottom + 4, left });
    const onResize = () => onClose();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!pos) return null;
  return createPortal(
    <div
      className="w-ribbon-menu w-table-menu w-portal-menu"
      role="menu"
      aria-label={menuLabel}
      style={{ position: 'fixed', top: pos.top, left: pos.left, ...(minWidth ? { minWidth, width: 'auto' } : null) }}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>,
    document.body,
  );
}
export function Ribbon(props: RibbonProps) {
  const { editor, selection, tab, onTabChange, mode } = props;
  const readonly = mode === 'view';
  const chain = () => editor?.chain().focus();
  const [formatPainter, setFormatPainter] = useState(false);
  const paintedMarks = useRef<readonly { type: string; attrs: Record<string, unknown> }[]>([]);
  const [openMenu, setOpenMenu] = useState<null | 'styles' | 'header' | 'textbox' | 'toc' | 'table'>(null);
  const tableMenuAnchorRef = useRef<HTMLDivElement | null>(null);
  const toggleMenu = (key: NonNullable<typeof openMenu>) => setOpenMenu((cur) => (cur === key ? null : key));
  const closeMenu = () => setOpenMenu(null);
  const customStyleList = props.customStyles ?? [];
  const styleCatalog = allStyles(customStyleList);
  const mainStyleCards: { id: string; className: string }[] = [
    { id: 'body', className: 'style-body' },
    { id: 'no-spacing', className: 'style-no-spacing' },
    { id: 'h1', className: 'style-h1' },
    { id: 'h2', className: 'style-h2' },
    { id: 'title', className: 'style-title' },
    { id: 'subtitle', className: 'style-subtitle' },
  ];

  // 字体下拉只列真实安装字体 + 当前值；不再硬编码本机可能不存在的 Noto Serif CJK SC。
  const fontChoices = buildFontChoices(selection.font, props.fonts);

  // ---------------- v0.1.12 P0-2：表布局数据驱动分组 + 窄窗口溢出折叠 ----------------
  // 按钮集合与行为与 v0.1.9 完全一致（一项不删不增）；仅呈现态与收纳方式改变。
  const tableApi = props.tableApi;
  const tlGroups: TlGroup[] = [
    {
      name: '表',
      rows: [
        [
          { icon: 'select', label: '选择单元格', disabled: readonly, onClick: () => tableApi.select('cell') },
          { icon: 'select', label: '选择行', disabled: readonly, onClick: () => tableApi.select('row') },
          { icon: 'select', label: '选择列', disabled: readonly, onClick: () => tableApi.select('column') },
          { icon: 'select', label: '选择表格', disabled: readonly, onClick: () => tableApi.select('table') },
        ],
        [
          { icon: 'eye', label: '查看网格线', title: '无边框表格显示网格线（仅编辑视图）', active: tableApi.showGridlines, onClick: tableApi.onToggleGridlines },
          { icon: 'table', label: '属性', title: '打开表格属性对话框（表格/行/列/单元格/替代文字）', disabled: readonly, onClick: tableApi.onOpenProperties },
        ],
      ],
    },
    {
      name: '绘图',
      rows: [
        [
          { icon: 'edit', label: '绘制表格', title: '暂未实现：绘制表格（留 W3-2）', disabled: true, onClick: () => {} },
          { icon: 'clearFormatting', label: '橡皮擦', title: '暂未实现：橡皮擦（留 W3-2）', disabled: true, onClick: () => {} },
        ],
      ],
    },
    {
      name: '行和列',
      rows: [
        [
          { icon: 'new', label: '在上方插入行', disabled: readonly, onClick: tableApi.insertRowAbove },
          { icon: 'new', label: '在下方插入行', disabled: readonly, onClick: tableApi.insertRowBelow },
          { icon: 'arrowRight', label: '在左侧插入列', disabled: readonly, onClick: tableApi.insertColumnLeft },
          { icon: 'arrowRight', label: '在右侧插入列', disabled: readonly, onClick: tableApi.insertColumnRight },
        ],
        [
          { icon: 'clearFormatting', label: '删除单元格', title: '删除单元格（四选一对话框）', disabled: readonly, onClick: tableApi.onOpenDeleteCells },
          { icon: 'close', label: '删除行', disabled: readonly, onClick: tableApi.deleteRow },
          { icon: 'close', label: '删除列', disabled: readonly, onClick: tableApi.deleteColumn },
          { icon: 'table', label: '删除表格', disabled: readonly, onClick: tableApi.deleteTable },
        ],
      ],
    },
    {
      name: '合并',
      rows: [
        [
          { icon: 'table', label: '合并单元格', title: '合并选区相邻单元格（无对话框）', disabled: readonly, onClick: tableApi.merge },
          { icon: 'clearFormatting', label: '拆分单元格', title: '拆分单元格（列数/行数/拆分前合并）', disabled: readonly, onClick: tableApi.onOpenSplitCell },
          { icon: 'table', label: '拆分表格', title: '从光标所在行起拆成两张表', disabled: readonly, onClick: tableApi.splitTable },
        ],
      ],
    },
    {
      name: '单元格大小',
      rows: [
        [
          { icon: 'new', label: '高度 1cm', title: '行高设为 1cm（约 28.35pt）', disabled: readonly, onClick: () => tableApi.setRowHeightPt(28.35) },
          { icon: 'close', label: '高度自动', title: '清除指定行高', disabled: readonly, onClick: () => tableApi.setRowHeightPt(null) },
        ],
        [
          { icon: 'select', label: '根据内容', title: '自动调整：根据内容调整表格（清除固定列宽）', disabled: readonly, onClick: () => tableApi.autoFit('content') },
          { icon: 'readingMode', label: '根据窗口', title: '自动调整：根据窗口调整表格（均分可用宽度）', disabled: readonly, onClick: () => tableApi.autoFit('window') },
          { icon: 'table', label: '固定列宽', title: '自动调整：固定列宽（均分当前表格宽度）', disabled: readonly, onClick: () => tableApi.autoFit('fixed') },
        ],
        [
          { icon: 'new', label: '分布行', title: '各行高度均分', disabled: readonly, onClick: tableApi.distributeRows },
          { icon: 'table', label: '分布列', title: '各列宽度均分', disabled: readonly, onClick: tableApi.distributeColumns },
        ],
      ],
    },
    {
      name: '对齐方式',
      rows: [
        [
          { icon: 'alignLeft', label: '顶端左对齐', disabled: readonly, onClick: () => { tableApi.setCellVerticalAlign('top'); tableApi.setCellTextAlign('left'); } },
          { icon: 'alignCenter', label: '顶端居中', disabled: readonly, onClick: () => { tableApi.setCellVerticalAlign('top'); tableApi.setCellTextAlign('center'); } },
          { icon: 'alignRight', label: '顶端右对齐', disabled: readonly, onClick: () => { tableApi.setCellVerticalAlign('top'); tableApi.setCellTextAlign('right'); } },
        ],
        [
          { icon: 'alignJustify', label: '中部两端对齐', disabled: readonly, onClick: () => { tableApi.setCellVerticalAlign('middle'); tableApi.setCellTextAlign('justify'); } },
          { icon: 'alignLeft', label: '底端左对齐', disabled: readonly, onClick: () => { tableApi.setCellVerticalAlign('bottom'); tableApi.setCellTextAlign('left'); } },
          { icon: 'alignCenter', label: '底端居中', disabled: readonly, onClick: () => { tableApi.setCellVerticalAlign('bottom'); tableApi.setCellTextAlign('center'); } },
        ],
        [
          { icon: 'textCase', label: '文字方向', title: '单元格文字方向：水平 / 垂直（sidecar 偏好）', disabled: readonly, onClick: tableApi.cycleTextDirection },
        ],
      ],
    },
    {
      name: '数据',
      rows: [
        [
          { icon: 'table', label: '重复标题行', title: '在各页顶端以标题行形式重复出现', disabled: readonly, onClick: tableApi.toggleHeaderRepeat },
          { icon: 'sort', label: '排序（尚未实现）', disabled: true, onClick: () => {} },
          { icon: 'paragraphMarks', label: '转换为文本（尚未实现）', disabled: true, onClick: () => {} },
          { icon: 'edit', label: '公式 fx（尚未实现）', disabled: true, onClick: () => {} },
        ],
      ],
    },
  ];
  const tlGroupsRef = useRef<TlGroup[]>(tlGroups);
  tlGroupsRef.current = tlGroups;

  const tlBodyRef = useRef<HTMLDivElement | null>(null);
  const tlMoreAnchorRef = useRef<HTMLButtonElement | null>(null);
  const [tlCollapsed, setTlCollapsed] = useState(0);
  const [tlMoreOpen, setTlMoreOpen] = useState(false);
  const tlCollapsedRef = useRef(0);
  const tlWidthsRef = useRef<number[]>([]);

  // 窄窗口收缩：进入表布局页签时全展开测量各组宽度并缓存；
  // 容器放不下时从尾部折叠进「更多」溢出菜单（不出现横向滚动条）；
  // 有富余时反向展开。1280 / 1366 / 1024 由真实测量覆盖，不硬编码断点截断文字。
  useEffect(() => {
    if (tab !== 'table-layout') return;
    tlWidthsRef.current = [];
    tlCollapsedRef.current = 0;
    setTlCollapsed(0);
    const apply = () => {
      const el = tlBodyRef.current;
      if (!el) return;
      const n = tlGroupsRef.current.length;
      if (n === 0) return;
      if (tlCollapsedRef.current === 0 || tlWidthsRef.current.length !== n) {
        tlWidthsRef.current = Array.from(el.children)
          .slice(0, n)
          .map((c) => (c as HTMLElement).offsetWidth || 0);
        if (tlWidthsRef.current.length !== n || tlWidthsRef.current.some((w) => !w)) return;
      }
      const widths = tlWidthsRef.current;
      const available = el.clientWidth;
      if (available <= 0) return;
      const MORE_W = 76;
      let k = 0;
      while (k < n - 1) {
        const need = widths.slice(0, n - k).reduce((a, b) => a + b, 0) + (k > 0 ? MORE_W : 0);
        if (need <= available) break;
        k += 1;
      }
      while (k > 0) {
        const need = widths.slice(0, n - (k - 1)).reduce((a, b) => a + b, 0) + (k - 1 > 0 ? MORE_W : 0);
        if (need <= available) k -= 1;
        else break;
      }
      if (k !== tlCollapsedRef.current) {
        tlCollapsedRef.current = k;
        setTlCollapsed(k);
        setTlMoreOpen(false);
      }
    };
    const raf = requestAnimationFrame(apply);
    const delayed = window.setTimeout(apply, 300);
    window.addEventListener('resize', apply);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(delayed);
      window.removeEventListener('resize', apply);
    };
  }, [tab]);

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
      {openMenu && <div className="w-menu-scrim" aria-hidden="true" onClick={closeMenu} />}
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
        {props.tableApi.inTable &&
          TABLE_TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`w-tab w-tab-table${tab === item.key ? ' active' : ''}`}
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
        <button type="button" className="w-share-btn" disabled title="尚未实现：共享与协作（仅本地处理）" onClick={() => {}}>
          <WordIcon name="share" size={14} /> 共享
        </button>
      </div>

      <div className={`w-ribbon${tab === 'table-layout' ? ' w-tl-mode' : ''}`}>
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
                <WIconButton icon="textCase" label="更改大小写（尚未实现）" disabled onClick={() => {}} />
                <WIconButton icon="clearFormatting" label="清除格式" disabled={readonly} onClick={() => chain()?.unsetAllMarks().run()} />
              </div>
              <div className="w-ribbon-row">
                <WIconButton icon="bold" label="加粗 (Ctrl+B)" active={selection.bold} disabled={readonly} onClick={() => chain()?.toggleBold().run()} />
                <WIconButton icon="italic" label="倾斜 (Ctrl+I)" active={selection.italic} disabled={readonly} onClick={() => chain()?.toggleItalic().run()} />
                <WIconButton icon="underline" label="下划线 (Ctrl+U)" active={selection.underline} disabled={readonly} onClick={() => chain()?.toggleUnderline().run()} />
                <WIconButton icon="strike" label="删除线" active={selection.strike} disabled={readonly} onClick={() => chain()?.toggleStrike().run()} />
                <WIconButton icon="subscript" label="下标（尚未实现）" disabled onClick={() => {}} />
                <WIconButton icon="superscript" label="上标（尚未实现）" disabled onClick={() => {}} />
                <WIconButton icon="textEffects" label="文本效果（尚未实现）" disabled onClick={() => {}} />
                <WIconButton icon="highlight" label="突出显示" active={selection.highlight} disabled={readonly} onClick={() => chain()?.toggleHighlight().run()} />
                <label className="w-color-picker" title="字体颜色">
                  <WordIcon name="fontColor" size={18} />
                  <span className="w-color-dot" style={{ background: selection.color }} />
                  <input type="color" aria-label="字体颜色" disabled={readonly} value={selection.color}
                    onChange={(e) => chain()?.setColor(e.target.value).run()} />
                </label>
                <WIconButton icon="borders" label="字符边框（尚未实现）" disabled onClick={() => {}} />
              </div>
            </WGroup>

            <WGroup name="段落">
              <div className="w-ribbon-row">
                <WIconButton icon="bulletList" label="项目符号" active={selection.bulletList} disabled={readonly} onClick={() => chain()?.toggleBulletList().run()} />
                <WIconButton icon="numberedList" label="编号" active={selection.orderedList} disabled={readonly} onClick={() => chain()?.toggleOrderedList().run()} />
                <WIconButton icon="multilevelList" label="多级列表（尚未实现）" disabled onClick={() => {}} />
                <WIconButton icon="indentDecrease" label="减少缩进" disabled={readonly} onClick={() => chain()?.liftListItem('listItem').run()} />
                <WIconButton icon="indentIncrease" label="增加缩进" disabled={readonly} onClick={() => chain()?.sinkListItem('listItem').run()} />
                <WIconButton icon="sort" label="排序（尚未实现）" disabled onClick={() => {}} />
                <WIconButton icon="paragraphMarks" label="编辑标记（尚未实现）" disabled onClick={() => {}} />
              </div>
              <div className="w-ribbon-row">
                <WIconButton icon="alignLeft" label="左对齐" active={selection.align === 'left'} onClick={() => chain()?.setTextAlign('left').run()} />
                <WIconButton icon="alignCenter" label="居中" active={selection.align === 'center'} onClick={() => chain()?.setTextAlign('center').run()} />
                <WIconButton icon="alignRight" label="右对齐" active={selection.align === 'right'} onClick={() => chain()?.setTextAlign('right').run()} />
                <WIconButton icon="alignJustify" label="两端对齐" active={selection.align === 'justify'} onClick={() => chain()?.setTextAlign('justify').run()} />
                <WIconButton icon="lineSpacing" label="行距（由文档 Typst 配置控制）" disabled onClick={() => {}} />
                <WIconButton icon="shading" label="底纹" title="底纹（以突出显示实现）" disabled={readonly} onClick={() => chain()?.toggleHighlight().run()} />
                <WIconButton icon="borders" label="段落边框（尚未实现）" disabled onClick={() => {}} />
              </div>
            </WGroup>

            <div className="w-ribbon-group w-style-group">
              <div className="w-ribbon-group-body w-style-gallery-wrap">
                <div className="w-style-gallery">
                  {mainStyleCards.map((card) => {
                    const style = findStyle(card.id, customStyleList);
                    if (!style) return null;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        className={`w-style-card ${card.className}${selection.style === style.label ? ' active' : ''}`}
                        disabled={readonly}
                        title={style.description ? `${style.label}：${style.description}` : style.label}
                        onClick={() => props.onApplyStyle(style.id)}
                      >
                        {style.label}
                      </button>
                    );
                  })}
                </div>
                <div className="w-style-gallery-nav">
                  <button
                    type="button"
                    className="w-style-expand"
                    title="展开样式库（更多样式 / 创建样式 / 清除格式 / 应用样式）"
                    aria-label="展开样式库"
                    aria-expanded={openMenu === 'styles'}
                    onClick={() => toggleMenu('styles')}
                  >
                    <WordIcon name="chevronDown" size={12} />
                  </button>
                  <button type="button" className="w-style-expand" title="滚动样式库" disabled onClick={() => {}}>
                    <WordIcon name="chevronRight" size={12} />
                  </button>
                </div>
                {openMenu === 'styles' && (
                  <div className="w-ribbon-menu w-style-menu" role="menu" aria-label="样式库展开菜单">
                    {(['emphasis', 'reference'] as const).map((group) => (
                      <div key={group} className="w-menu-section">
                        {group === 'emphasis' ? (
                          <div className="w-menu-title">强调与引用</div>
                        ) : (
                          <div className="w-menu-title">参考与列表</div>
                        )}
                        <div className="w-menu-grid">
                          {styleCatalog
                            .filter((s) => s.group === group)
                            .map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                role="menuitem"
                                className={`w-menu-style-item style-${s.id}${selection.style === s.label ? ' active' : ''}`}
                                disabled={readonly}
                                title={s.description ?? s.label}
                                onClick={() => {
                                  props.onApplyStyle(s.id);
                                  closeMenu();
                                }}
                              >
                                {s.label}
                              </button>
                            ))}
                        </div>
                      </div>
                    ))}
                    <div className="w-menu-footer">
                      <button type="button" role="menuitem" disabled={readonly} onClick={() => { closeMenu(); props.onOpenCreateStyle(); }}>
                        创建样式(S)…
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={readonly}
                        onClick={() => {
                          closeMenu();
                          chain()?.unsetAllMarks().unsetBlockquote().run();
                          props.onNotify('已清除字符格式');
                        }}
                      >
                        清除格式(C)
                      </button>
                      <button type="button" role="menuitem" onClick={() => { closeMenu(); props.onOpenApplyStyles(); }}>
                        应用样式(A)…
                      </button>
                    </div>
                  </div>
                )}
              </div>
              <div className="w-ribbon-group-footer">
                <span>样式</span>
                <button
                  type="button"
                  className="w-launcher-btn"
                  title="打开样式窗格（应用样式）"
                  aria-label="打开样式窗格"
                  onClick={props.onOpenApplyStyles}
                >
                  <WordIcon name="launcher" size={10} />
                </button>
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
              <div className="w-insert-row w-dropdown-anchor" ref={tableMenuAnchorRef}>
                <button
                  type="button"
                  className="w-dropdown-btn"
                  aria-label="表格"
                  title="插入表格：网格选择或对话框（列数/行数/自动调整）"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === 'table'}
                  disabled={readonly}
                  onClick={() => toggleMenu('table')}
                >
                  <WordIcon name="table" size={18} />
                  <span>表格</span>
                  <WordIcon name="chevronDown" size={10} />
                </button>
                {openMenu === 'table' && (
                  <TableMenuPortal anchorRef={tableMenuAnchorRef} onClose={() => setOpenMenu(null)}>
                    <InsertTableGrid
                      onPick={(rows, cols) => {
                        closeMenu();
                        props.tableApi.insertTableAt(rows, cols);
                      }}
                    />
                    <div className="w-menu-footer w-menu-footer-col">
                      <button
                        type="button"
                        role="menuitem"
                        disabled={readonly}
                        onClick={() => {
                          closeMenu();
                          props.onInsertTable();
                        }}
                      >
                        插入表格(I)…
                      </button>
                      <button type="button" role="menuitem" disabled title="暂未实现：绘制表格（留 W3-2）">
                        绘制表格(D)
                      </button>
                      <button type="button" role="menuitem" disabled title="暂未实现：文本转换成表格（留 W3-2）">
                        文本转换成表格(V)…
                      </button>
                      <button type="button" role="menuitem" disabled title="暂未实现：Excel 电子表格">
                        Excel 电子表格(X)
                      </button>
                      <button type="button" role="menuitem" disabled title="暂未实现：快速表格（样式包模块后续版本提供）">
                        快速表格(T)▸
                      </button>
                    </div>
                  </TableMenuPortal>
                )}
              </div>
            </WGroup>
            <WGroup name="插图与对象">
              <div className="w-insert-row">
                <WIconButton icon="image" label="插入图片" title="插入图片（复制到 assets/）；也可 Ctrl+V 粘贴图片" disabled={readonly} onClick={props.onInsertImage} small />
                <WIconButton icon="edit" label="公式" title="插入行内公式（Typst $...$）" disabled={readonly} onClick={props.onInsertMath} small />
                <WIconButton icon="comment" label="脚注" title="插入脚注（Typst #footnote）" disabled={readonly} onClick={props.onInsertFootnote} small />
                <WIconButton icon="link" label="链接" disabled={readonly} onClick={props.onInsertLink} small />
                <WIconButton icon="arrowRight" label="交叉引用" title="插入对标题的交叉引用（@h-N）" disabled={readonly} onClick={props.onInsertCrossRef} small />
              </div>
            </WGroup>
            <WGroup name="页眉和页脚">
              <div className="w-insert-row w-dropdown-anchor">
                <button
                  type="button"
                  className="w-dropdown-btn"
                  aria-label="页眉和页脚"
                  title="页眉和页脚预设（映射 Typst #set page(header:, footer:)）"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === 'header'}
                  disabled={readonly}
                  onClick={() => toggleMenu('header')}
                >
                  <WordIcon name="document" size={18} />
                  <span>页眉和页脚</span>
                  <WordIcon name="chevronDown" size={10} />
                </button>
                {openMenu === 'header' && (
                  <div className="w-ribbon-menu w-header-menu" role="menu" aria-label="页眉和页脚预设">
                    <div className="w-menu-title">内置预设（点击应用到整篇文档）</div>
                    <div className="w-preset-grid">
                      {HEADER_PRESETS.map((p) => (
                        <button
                          key={p.key}
                          type="button"
                          role="menuitem"
                          className={`w-preset-tile hf-thumb-${p.key}${p.implemented && props.headerFooter?.preset === p.preset ? ' active' : ''}`}
                          disabled={!p.implemented || readonly}
                          title={p.implemented ? `应用页眉/页脚预设：${p.label}` : `尚未实现：${p.label}（可按规格后续版本补充）`}
                          onClick={() => {
                            props.onApplyHeaderFooterPreset(p.preset as HeaderFooterPreset);
                            closeMenu();
                          }}
                        >
                          <span className="w-preset-thumb" aria-hidden="true" />
                          <span className="w-preset-label">{p.label}</span>
                          {!p.implemented && <span className="w-preset-tag">暂未实现</span>}
                        </button>
                      ))}
                    </div>
                    <div className="w-menu-footer w-menu-footer-col">
                      <button type="button" role="menuitem" disabled title="尚未实现：Office.com 在线模板（TypDoc 完全本地运行）">
                        Office.com 其他页眉/页脚（尚未实现）
                      </button>
                      <button type="button" role="menuitem" disabled={readonly} onClick={() => { closeMenu(); props.onOpenHeaderFooterEdit(); }}>
                        编辑页眉/页脚…
                      </button>
                      <button type="button" role="menuitem" disabled={readonly} onClick={() => { closeMenu(); props.onRemoveHeaderFooter(); }}>
                        删除页眉/页脚
                      </button>
                      <button type="button" role="menuitem" disabled title="尚未实现：保存到页眉库（样式包模块后续版本提供）">
                        保存到页眉库（尚未实现）
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </WGroup>
            <WGroup name="文本">
              <div className="w-insert-row w-dropdown-anchor">
                <button
                  type="button"
                  className="w-dropdown-btn"
                  aria-label="文本框"
                  title="文本框（映射 Typst #block 近似：横排 / 竖排）"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === 'textbox'}
                  disabled={readonly}
                  onClick={() => toggleMenu('textbox')}
                >
                  <WordIcon name="edit" size={18} />
                  <span>文本框</span>
                  <WordIcon name="chevronDown" size={10} />
                </button>
                {openMenu === 'textbox' && (
                  <div className="w-ribbon-menu w-textbox-menu" role="menu" aria-label="文本框预设">
                    <div className="w-menu-title">内置样式</div>
                    <div className="w-preset-grid">
                      {TEXTBOX_PRESETS.map((p) => (
                        <button
                          key={p.key}
                          type="button"
                          role="menuitem"
                          className="w-preset-tile tb-thumb-card"
                          disabled={!p.implemented || readonly}
                          title={p.implemented ? `插入${p.label}（映射 Typst #block）` : `暂未实现：${p.label}（仅展示缩略图）`}
                          onClick={() => {
                            props.onInsertTextBox(Boolean(p.vertical));
                            closeMenu();
                          }}
                        >
                          <span className="w-preset-thumb" aria-hidden="true" />
                          <span className="w-preset-label">{p.label}</span>
                          {!p.implemented && <span className="w-preset-tag">暂未实现</span>}
                        </button>
                      ))}
                    </div>
                    <div className="w-menu-footer w-menu-footer-col">
                      <button type="button" role="menuitem" disabled title="尚未实现：其他文本框（在线模板）">
                        其他文本框（尚未实现）
                      </button>
                      <button type="button" role="menuitem" disabled={readonly} onClick={() => { props.onInsertTextBox(false); closeMenu(); }}>
                        绘制横排文本框
                      </button>
                      <button type="button" role="menuitem" disabled={readonly} onClick={() => { props.onInsertTextBox(true); closeMenu(); }}>
                        绘制竖排文本框
                      </button>
                      <button type="button" role="menuitem" disabled title="尚未实现：保存到文本框库（样式包模块后续版本提供）">
                        保存到文本框库（尚未实现）
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </WGroup>
            <WGroup name="页面与引用">
              <div className="w-insert-row w-dropdown-anchor">
                <button
                  type="button"
                  className="w-dropdown-btn"
                  aria-label="目录"
                  title="目录（Typst #outline）"
                  aria-haspopup="menu"
                  aria-expanded={openMenu === 'toc'}
                  disabled={readonly}
                  onClick={() => toggleMenu('toc')}
                >
                  <WordIcon name="table" size={18} />
                  <span>目录</span>
                  <WordIcon name="chevronDown" size={10} />
                </button>
                {openMenu === 'toc' && (
                  <div className="w-ribbon-menu w-toc-menu" role="menu" aria-label="目录">
                    <div className="w-menu-footer w-menu-footer-col">
                      <button type="button" role="menuitem" disabled={readonly} onClick={() => { closeMenu(); props.onInsertTocStyle('auto1'); }}>
                        自动目录 1（标题 + 三级深度 + 自动缩进）
                      </button>
                      <button type="button" role="menuitem" disabled={readonly} onClick={() => { closeMenu(); props.onInsertTocStyle('auto2'); }}>
                        自动目录 2（无标题 + 两级深度 + 1em 缩进）
                      </button>
                      <button type="button" role="menuitem" disabled={readonly} onClick={() => { closeMenu(); props.onInsertTocStyle('custom'); }}>
                        自定义目录…
                      </button>
                      <button type="button" role="menuitem" disabled={readonly} onClick={() => { closeMenu(); props.onRemoveToc(); }}>
                        删除目录
                      </button>
                      <button type="button" role="menuitem" disabled title="尚未实现：保存到目录库（样式包模块后续版本提供）">
                        保存到目录库（尚未实现）
                      </button>
                    </div>
                  </div>
                )}
                <WIconButton icon="new" label="分页符" title="插入分页符（#pagebreak）" disabled={readonly} onClick={props.onInsertPageBreak} small />
                <WIconButton icon="review" label="参考文献" title="插入参考文献（基础：手动条目）" disabled={readonly} onClick={props.onInsertBibliography} small />
              </div>
            </WGroup>
            {editor?.isActive('image') && (
              <WGroup name="图片布局">
                <div className="w-insert-row">
                  <WIconButton icon="zoomOut" label="25%" title="图片宽度 25%" disabled={readonly} onClick={() => props.onImageWidth('25%')} small />
                  <WIconButton icon="zoomOut" label="50%" title="图片宽度 50%" disabled={readonly} onClick={() => props.onImageWidth('50%')} small />
                  <WIconButton icon="zoomIn" label="75%" title="图片宽度 75%" disabled={readonly} onClick={() => props.onImageWidth('75%')} small />
                  <WIconButton icon="zoomIn" label="100%" title="图片宽度 100%" disabled={readonly} onClick={() => props.onImageWidth(null)} small />
                  <WIconButton icon="document" label="题注" title="为选中的图片设置题注（#figure）" disabled={readonly} onClick={props.onImageCaption} small />
                </div>
              </WGroup>
            )}
            <WGroup name="加载项（仅入口）">
              <div className="w-insert-row">
                <WIconButton icon="launcher" label="OfficePLUS" title="尚未实现：第三方加载项，仅保留入口" disabled onClick={() => {}} small />
                <WIconButton icon="launcher" label="AxMath" title="尚未实现：第三方公式加载项，仅保留入口（请用内置公式）" disabled onClick={() => {}} small />
                <WIconButton icon="launcher" label="PDF 工具箱" title="尚未实现：第三方 PDF 加载项，仅保留入口（可用导出 PDF）" disabled onClick={() => {}} small />
              </div>
            </WGroup>
          </>
        )}

        {/* v0.1.9 表格上下文选项卡：光标进表格出现、离开收起（Word 范式） */}
        {tab === 'table-design' && (
          <>
            <WGroup name="表格样式（W3-2）">
              <div className="w-placeholder-ribbon" style={{ maxWidth: 520 }}>
                表设计（样式缩略图画廊 / 边框底纹 / 边框刷）尚未实现：留 W3-2「表格样式/表设计层」波次。当前可用：表布局选项卡（插入行列/合并拆分/对齐/分布等）。
              </div>
            </WGroup>
          </>
        )}

        {tab === 'table-layout' && (
          <>
            {/* v0.1.12 P0-2：数据驱动分组 + 窄窗口溢出折叠（不用横向滚动条）。
                组名标签与组间分隔保留；按钮集合与行为与 v0.1.9 完全一致
                （绘图组两项为禁用占位，留 W3-2）。 */}
            <div className="w-tl-groups" ref={tlBodyRef}>
              {tlGroups.slice(0, tlGroups.length - tlCollapsed).map((g) => (
                <TlGroupView key={g.name} group={g} />
              ))}
              {tlCollapsed > 0 && (
                <div className="w-ribbon-group w-tl-more">
                  <div className="w-ribbon-group-body">
                    <button
                      ref={tlMoreAnchorRef}
                      type="button"
                      className="w-dropdown-btn"
                      aria-label="更多表布局分组"
                      title="窄窗口下折叠的表布局分组"
                      onClick={() => setTlMoreOpen((o) => !o)}
                    >
                      <WordIcon name="chevronDown" size={15} />
                      <span>更多</span>
                    </button>
                  </div>
                  <div className="w-ribbon-group-footer">
                    <span>更多组</span>
                  </div>
                </div>
              )}
            </div>
            {tlMoreOpen && tlCollapsed > 0 && (
              <TableMenuPortal
                anchorRef={tlMoreAnchorRef}
                onClose={() => setTlMoreOpen(false)}
                menuLabel="表布局折叠分组"
                minWidth={260}
              >
                {tlGroups.slice(tlGroups.length - tlCollapsed).map((g) => (
                  <div key={g.name} className="w-tl-more-section">
                    <div className="w-tl-more-title">{g.name}</div>
                    {g.rows.flat().map((b) => (
                      <button
                        key={b.label}
                        type="button"
                        role="menuitem"
                        className="w-tl-more-item"
                        title={b.title ?? b.label}
                        disabled={b.disabled}
                        onClick={() => {
                          b.onClick();
                          setTlMoreOpen(false);
                        }}
                      >
                        <WordIcon name={b.icon} size={15} />
                        <span>{b.label}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </TableMenuPortal>
            )}
          </>
        )}

        {tab === 'design' && (
          <>
            <WGroup name="文档主题（标题/链接强调色）">
              <div className="w-insert-row">
                {DESIGN_PRESETS.map((preset) => (
                  <WIconButton
                    key={preset.id}
                    icon="highlight"
                    label={preset.label}
                    title={`文档主题：${preset.label}（写入 preamble #show heading/link 规则）`}
                    active={props.designId === preset.id}
                    colorDot={preset.headingColor}
                    disabled={readonly}
                    onClick={() => props.onApplyDesign(preset.id)}
                    small
                  />
                ))}
              </div>
            </WGroup>
            <WGroup name="外观皮肤">
              <div className="w-placeholder-ribbon" style={{ maxWidth: 460 }}>
                液态玻璃浅色 / 深色皮肤在「文件 → 选项 → 外观与界面」切换；随主题 token 立即生效、重启不闪。
              </div>
            </WGroup>
          </>
        )}

        {tab === 'layout' && (
          <>
            <WGroup name="页面设置">
              <div className="w-insert-row">
                <button
                  type="button"
                  className="w-dropdown-btn w-pagesetup-btn"
                  title="打开页面设置对话框（页边距 / 纸张 / 布局 / 文档网格）"
                  disabled={readonly}
                  onClick={props.onOpenPageSetup}
                >
                  <WordIcon name="document" size={18} />
                  <span>页面设置…</span>
                </button>
              </div>
            </WGroup>
            <WGroup name="快捷纸张 / 方向">
              <div className="w-insert-row">
                <WIconButton icon="document" label="A4" title="纸张 A4" disabled={readonly} onClick={() => props.onApplyLayout({ paper: 'a4' })} small />
                <WIconButton icon="document" label="B5" title="纸张 B5" disabled={readonly} onClick={() => props.onApplyLayout({ paper: 'b5' })} small />
                <WIconButton icon="document" label="Letter" title="纸张 Letter" disabled={readonly} onClick={() => props.onApplyLayout({ paper: 'letter' })} small />
                <WIconButton icon="edit" label="纵向" title="纵向（flipped: false）" disabled={readonly} onClick={() => props.onApplyLayout({ flipped: false })} small />
                <WIconButton icon="review" label="横向" title="横向（flipped: true）" disabled={readonly} onClick={() => props.onApplyLayout({ flipped: true })} small />
              </div>
            </WGroup>
            <WGroup name="页边距">
              <div className="w-insert-row">
                <WIconButton icon="document" label="2cm" title="页边距 2cm" disabled={readonly} onClick={() => props.onApplyLayout({ marginX: 2, marginY: 2 })} small />
                <WIconButton icon="document" label="2.54cm" title="页边距 2.54cm（Word 常用）" disabled={readonly} onClick={() => props.onApplyLayout({ marginX: 2.54, marginY: 2.54 })} small />
                <WIconButton icon="document" label="3cm" title="页边距 3cm" disabled={readonly} onClick={() => props.onApplyLayout({ marginX: 3, marginY: 3 })} small />
              </div>
            </WGroup>
            <WGroup name="分栏">
              <div className="w-insert-row">
                <WIconButton icon="table" label="1栏" title="单栏" disabled={readonly} onClick={() => props.onApplyLayout({ columns: 1 })} small />
                <WIconButton icon="table" label="2栏" title="两栏（#set page(columns: 2)）" disabled={readonly} onClick={() => props.onApplyLayout({ columns: 2 })} small />
                <WIconButton icon="table" label="3栏" title="三栏（#set page(columns: 3)）" disabled={readonly} onClick={() => props.onApplyLayout({ columns: 3 })} small />
              </div>
            </WGroup>
            <WGroup name="段落">
              <div className="w-insert-row">
                <WIconButton icon="edit" label="缩进0" title="首行缩进 0em" disabled={readonly} onClick={() => props.onApplyLayout({ firstLineIndentEm: 0 })} small />
                <WIconButton icon="edit" label="缩进2em" title="首行缩进 2em（默认）" disabled={readonly} onClick={() => props.onApplyLayout({ firstLineIndentEm: 2 })} small />
                <WIconButton icon="lineSpacing" label="段距0.8" title="段落间距 0.8em" disabled={readonly} onClick={() => props.onApplyLayout({ parSpacingEm: 0.8 })} small />
                <WIconButton icon="lineSpacing" label="段距1.2" title="段落间距 1.2em" disabled={readonly} onClick={() => props.onApplyLayout({ parSpacingEm: 1.2 })} small />
              </div>
            </WGroup>
          </>
        )}

        {tab === 'references' && (
          <>
            <WGroup name="目录">
              <div className="w-insert-row">
                <WIconButton icon="table" label="自动目录1" title="插入自动目录 1（标题「目录」+ 三级深度 + 自动缩进 → #outline）" disabled={readonly} onClick={() => props.onInsertTocStyle('auto1')} small />
                <WIconButton icon="table" label="自动目录2" title="插入自动目录 2（无标题 + 两级深度 + 1em 缩进 → #outline）" disabled={readonly} onClick={() => props.onInsertTocStyle('auto2')} small />
                <WIconButton icon="edit" label="自定义目录" title="自定义目录（标题 / 深度 / 缩进）" disabled={readonly} onClick={() => props.onInsertTocStyle('custom')} small />
                <WIconButton icon="close" label="删除目录" title="删除文档中的目录" disabled={readonly} onClick={props.onRemoveToc} small />
                <WIconButton icon="launcher" label="目录库" title="尚未实现：保存到目录库（样式包模块后续版本提供）" disabled onClick={() => {}} small />
              </div>
            </WGroup>
            <WGroup name="脚注">
              <div className="w-insert-row">
                <WIconButton icon="comment" label="插入脚注" title="插入脚注（#footnote）" disabled={readonly} onClick={props.onInsertFootnote} small />
              </div>
            </WGroup>
            <WGroup name="题注与交叉引用">
              <div className="w-insert-row">
                <WIconButton icon="document" label="题注" title="为选中的图片添加题注" disabled={readonly || !editor?.isActive('image')} onClick={props.onImageCaption} small />
                <WIconButton icon="arrowRight" label="交叉引用" title="插入对标题的交叉引用（@h-N）" disabled={readonly} onClick={props.onInsertCrossRef} small />
              </div>
            </WGroup>
            <WGroup name="参考文献">
              <div className="w-insert-row">
                <WIconButton icon="review" label="参考文献" title="插入参考文献（基础：手动条目；复杂文献库后续版本）" disabled={readonly} onClick={props.onInsertBibliography} small />
              </div>
            </WGroup>
          </>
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

        {tab === 'view' && (
          <>
            <WGroup name="显示">
              <div className="w-insert-row">
                <WIconButton icon="readingMode" label="导航面板" title="导航面板（标题/页面缩略图/结果）" active={props.showNav} onClick={props.onToggleNav} small />
                <WIconButton icon="paragraphMarks" label="标尺" title="标尺" active={props.showRuler} onClick={props.onToggleRuler} small />
                <WIconButton icon="table" label="网格" title="画布网格线" active={props.showGrid} onClick={props.onToggleGrid} small />
                <WIconButton icon="eye" label="编译结果" title="右侧编译结果面板（保留，阶段 B 不删除）" active={props.showPreview} onClick={props.onTogglePreview} small />
                <WIconButton icon="launcher" label="全屏" title="全屏 / 专注模式" onClick={props.onToggleFullscreen} small />
              </div>
            </WGroup>
            <WGroup name="真实渲染（阶段 B 原型）">
              <div className="w-insert-row">
                <WIconButton icon="eye" label="分页预览" title="只读分页预览：仅显示 Typst 真实排版页面（与编辑态互斥）" active={props.renderMode === 'pages'} onClick={() => props.onRenderModeChange('pages')} small />
                <WIconButton icon="close" label="关闭" title="关闭分页预览，回到单层编辑视图" active={props.renderMode === 'off'} onClick={() => props.onRenderModeChange('off')} small />
              </div>
            </WGroup>
            <WGroup name="缩放">
              <div className="w-insert-row">
                <WIconButton icon="zoomOut" label="缩小" title="缩小 10%" onClick={() => props.onZoomChange(Math.max(50, props.zoom - 10))} small />
                <WIconButton icon="document" label="100%" title="缩放到 100%" active={props.zoom === 100} onClick={() => props.onZoomChange(100)} small />
                <WIconButton icon="zoomIn" label="放大" title="放大 10%" onClick={() => props.onZoomChange(Math.min(200, props.zoom + 10))} small />
              </div>
            </WGroup>
          </>
        )}

        {tab === 'help' && (
          <WGroup name="帮助">
            <div className="w-insert-row">
              <WIconButton icon="help" label="快速上手" title="打开 TypDoc 帮助与快捷键" onClick={props.onOpenHelp} small />
              <WIconButton icon="select" label="快捷键" title="快捷键速查" onClick={props.onOpenShortcuts} small />
              <WIconButton icon="openExternal" label="项目文档" title="在浏览器中打开项目 README" onClick={props.onOpenDocs} small />
              <WIconButton icon="comment" label="反馈问题" title="在 GitHub 提交反馈" onClick={props.onOpenFeedback} small />
              <WIconButton icon="refresh" label="检查更新" title="检查 TypDoc 新版本（应用内更新，多源自动回退）" onClick={props.onCheckUpdate} small />
            </div>
          </WGroup>
        )}

        {(['draw', 'mailings'] as RibbonTab[]).includes(tab) && (
          <WGroup name={TABS.find((t) => t.key === tab)?.label ?? ''}>
            <div className="w-placeholder-ribbon">
              本选项卡尚未实现（仅保留入口占位）；当前可用：开始 / 插入 / 设计 / 布局 / 引用 / 审阅 / 视图 / 帮助
              <div className="w-placeholder-actions">
                <button type="button" onClick={() => onTabChange('home')}>返回「开始」选项卡</button>
                <button type="button" disabled title="尚未实现：该选项卡功能">更多功能（尚未实现）</button>
              </div>
            </div>
          </WGroup>
        )}
      </div>
    </>
  );
}

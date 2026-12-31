import { useMemo, useState } from 'react';
import {
  effectiveMargins,
  PAPER_SIZES,
  type GutterPosition,
  type HeaderFooterOptions,
  type HeaderFooterPreset,
  type PageSetupOptions,
} from '../editor/typstModel';
import { allStyles, STYLE_GROUP_LABELS, type StyleDef } from '../editor/styles';

/* ---------------- 创建样式 ---------------- */

export function CreateStyleDialog({
  onSave,
  onClose,
}: {
  onSave: (style: StyleDef) => void;
  onClose: () => void;
}) {
  const [label, setLabel] = useState('');
  const [group, setGroup] = useState<'emphasis' | 'reference'>('emphasis');
  const [bold, setBold] = useState(true);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(false);
  const [color, setColor] = useState('#1f4e79');
  const [useColor, setUseColor] = useState(false);
  const [sizePt, setSizePt] = useState(0);
  const [error, setError] = useState('');
  const submit = () => {
    const name = label.trim();
    if (!name) {
      setError('请填写样式名称');
      return;
    }
    onSave({
      id: '',
      label: name,
      group,
      kind: 'character',
      bold,
      italic,
      underline,
      ...(useColor ? { color } : {}),
      ...(sizePt > 0 ? { sizePt } : {}),
      description: `自定义样式：${name}`,
    });
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-label="创建样式" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 480 }}>
        <h3>创建样式</h3>
        <p className="field-hint">自定义样式为字符级样式（映射为 Typst 内联 #text/#strong/#emph 标记），定义会写入文档 preamble 并随 .typ / .typz 保存。</p>
        <label className="field" style={{ display: 'block', marginBottom: 10 }}>
          <span className="field-label">样式名称</span>
          <input aria-label="样式名称" type="text" value={label} autoFocus placeholder="例如：重点提示" onChange={(e) => { setError(''); setLabel(e.target.value); }} />
        </label>
        <label className="field" style={{ display: 'block', marginBottom: 10 }}>
          <span className="field-label">样式分组</span>
          <select aria-label="样式分组" value={group} onChange={(e) => setGroup(e.target.value as 'emphasis' | 'reference')}>
            <option value="emphasis">强调与引用</option>
            <option value="reference">参考与列表</option>
          </select>
        </label>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginBottom: 10 }}>
          <label><input type="checkbox" checked={bold} onChange={(e) => setBold(e.target.checked)} /> 加粗</label>
          <label><input type="checkbox" checked={italic} onChange={(e) => setItalic(e.target.checked)} /> 斜体</label>
          <label><input type="checkbox" checked={underline} onChange={(e) => setUnderline(e.target.checked)} /> 下划线</label>
          <label><input type="checkbox" checked={useColor} onChange={(e) => setUseColor(e.target.checked)} /> 颜色</label>
          <input type="color" aria-label="样式颜色" value={color} disabled={!useColor} onChange={(e) => setColor(e.target.value)} />
          <label>
            字号(pt)
            <input type="number" aria-label="样式字号" min={6} max={72} step={0.5} value={sizePt} style={{ width: 64, marginLeft: 4 }} onChange={(e) => setSizePt(Number(e.target.value) || 0)} />
          </label>
        </div>
        {error && <div className="field-error" role="alert" style={{ color: '#c0392b', fontSize: 12, marginBottom: 8 }}>{error}</div>}
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>取消</button>
          <button type="button" className="btn primary" onClick={submit}>创建</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 应用样式 ---------------- */

export function ApplyStylesDialog({
  styles,
  current,
  onApply,
  onClose,
}: {
  styles: StyleDef[];
  current: string;
  onApply: (id: string) => void;
  onClose: () => void;
}) {
  const catalog = allStyles(styles);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-label="应用样式" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
        <h3>应用样式</h3>
        <p className="field-hint">点击任一内置或自定义样式应用到当前段落 / 选区；高亮项为光标所在位置的当前样式。</p>
        <div style={{ maxHeight: 360, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6, padding: 8 }}>
          {STYLE_GROUP_LABELS.map((g) => (
            <div key={g.key} style={{ marginBottom: 10 }}>
              <div className="w-menu-title" style={{ textAlign: 'left', padding: '4px 6px' }}>{g.label}</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {catalog.filter((s) => s.group === g.key).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className={`btn style-pick${current === s.label ? ' active' : ''}`}
                    style={{ textAlign: 'left' }}
                    title={s.description ?? s.label}
                    onClick={() => { onApply(s.id); onClose(); }}
                  >
                    {s.label}
                    {!s.builtin && <span className="field-hint" style={{ marginLeft: 6 }}>自定义</span>}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="modal-foot">
          <button type="button" className="btn primary" onClick={onClose}>关闭</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 页眉 / 页脚编辑 ---------------- */

const HF_PRESET_LABELS: { key: HeaderFooterPreset; label: string }[] = [
  { key: 'blank', label: '空白' },
  { key: 'three-col', label: '空白（三栏）' },
  { key: 'border', label: '边线型' },
  { key: 'page-number', label: '简单编号 / 页码' },
];

export function HeaderFooterDialog({
  initial,
  onSave,
  onRemove,
  onClose,
}: {
  initial: HeaderFooterOptions;
  onSave: (options: HeaderFooterOptions) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [hf, setHf] = useState<HeaderFooterOptions>({ ...initial });
  const set = <K extends keyof HeaderFooterOptions>(key: K, value: HeaderFooterOptions[K]) =>
    setHf((prev) => ({ ...prev, [key]: value }));
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-label="编辑页眉和页脚" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 560 }}>
        <h3>编辑页眉和页脚</h3>
        <p className="field-hint">
          映射到 Typst <code>#set page(header:…, footer:…)</code>；页码使用 <code>context #counter(page)</code>，共 X 页取自 <code>counter(page).final()</code>。
        </p>
        <label className="field" style={{ display: 'block', marginBottom: 10 }}>
          <span className="field-label">预设类型</span>
          <select aria-label="页眉页脚预设" value={hf.preset} onChange={(e) => set('preset', e.target.value as HeaderFooterPreset)}>
            {HF_PRESET_LABELS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
          </select>
        </label>
        {hf.preset === 'three-col' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
            <label className="field"><span className="field-label">页眉左</span><input aria-label="页眉左" value={hf.headerLeft} onChange={(e) => set('headerLeft', e.target.value)} /></label>
            <label className="field"><span className="field-label">页眉中</span><input aria-label="页眉中" value={hf.headerCenter} onChange={(e) => set('headerCenter', e.target.value)} /></label>
            <label className="field"><span className="field-label">页眉右</span><input aria-label="页眉右" value={hf.headerRight} onChange={(e) => set('headerRight', e.target.value)} /></label>
          </div>
        )}
        {(hf.preset === 'border' || hf.preset === 'page-number') && (
          <label className="field" style={{ display: 'block', marginBottom: 10 }}>
            <span className="field-label">{hf.preset === 'border' ? '页眉文字（下方带边线）' : '页脚文字（可选，与页码同处页脚）'}</span>
            <input
              aria-label="页眉页脚文字"
              value={hf.preset === 'border' ? hf.headerText : hf.footerText}
              onChange={(e) => (hf.preset === 'border' ? set('headerText', e.target.value) : set('footerText', e.target.value))}
            />
          </label>
        )}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 10 }}>
          <label><input type="checkbox" checked={hf.showPageNumber || hf.preset === 'page-number'} disabled={hf.preset === 'page-number'} onChange={(e) => set('showPageNumber', e.target.checked)} /> 页脚显示「第 X 页 / 共 Y 页」</label>
          <label><input type="checkbox" checked={hf.firstPageDifferent} onChange={(e) => set('firstPageDifferent', e.target.checked)} /> 首页不同</label>
          <label><input type="checkbox" checked={hf.oddEvenDifferent} onChange={(e) => set('oddEvenDifferent', e.target.checked)} /> 奇偶页不同</label>
        </div>
        {hf.firstPageDifferent && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
            <label className="field"><span className="field-label">首页页眉（留空 = 无）</span><input aria-label="首页页眉" value={hf.headerFirst} onChange={(e) => set('headerFirst', e.target.value)} /></label>
            <label className="field"><span className="field-label">首页页脚（留空 = 无）</span><input aria-label="首页页脚" value={hf.footerFirst} onChange={(e) => set('footerFirst', e.target.value)} /></label>
          </div>
        )}
        {hf.oddEvenDifferent && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
            <label className="field"><span className="field-label">偶数页页眉</span><input aria-label="偶数页页眉" value={hf.headerEven} onChange={(e) => set('headerEven', e.target.value)} /></label>
            <label className="field"><span className="field-label">偶数页页脚</span><input aria-label="偶数页页脚" value={hf.footerEven} onChange={(e) => set('footerEven', e.target.value)} /></label>
          </div>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
          <label className="field"><span className="field-label">页眉距边界(cm)</span><input aria-label="页眉距边界" type="number" min={0} max={5} step={0.1} value={hf.headerDistanceCm} onChange={(e) => set('headerDistanceCm', Number(e.target.value) || 0)} /></label>
          <label className="field"><span className="field-label">页脚距边界(cm)</span><input aria-label="页脚距边界" type="number" min={0} max={5} step={0.1} value={hf.footerDistanceCm} onChange={(e) => set('footerDistanceCm', Number(e.target.value) || 0)} /></label>
        </div>
        <p className="field-hint">首页不同 / 奇偶页不同通过 Typst <code>context</code> 读取当前页码实现；与「布局 → 页面设置 → 布局」页签共用同一组选项。</p>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onRemove}>删除页眉页脚</button>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={onClose}>取消</button>
          <button type="button" className="btn primary" onClick={() => onSave(hf)}>确定</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 文本框编辑 ---------------- */

export function TextBoxDialog({
  initial,
  title,
  onSave,
  onClose,
}: {
  initial: { text: string; vertical: boolean };
  title: string;
  onSave: (value: { text: string; vertical: boolean }) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(initial.text);
  const [vertical, setVertical] = useState(initial.vertical);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
        <h3>{title}</h3>
        <p className="field-hint">映射 Typst <code>#block(…)[文本]</code> 近似；竖排用 <code>#rotate(90deg, reflow: true)</code> 旋转内容。保存后可再次双击文本框编辑。</p>
        <label className="field" style={{ display: 'block', marginBottom: 10 }}>
          <span className="field-label">文本框内容</span>
          <textarea aria-label="文本框内容" rows={4} value={text} autoFocus onChange={(e) => setText(e.target.value)} />
        </label>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 10 }}>
          <input type="checkbox" checked={vertical} onChange={(e) => setVertical(e.target.checked)} /> 竖排文本
        </label>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>取消</button>
          <button type="button" className="btn primary" onClick={() => onSave({ text: text.replace(/\r?\n/g, ' ').trim(), vertical })}>确定</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 自定义目录 ---------------- */

export function TocDialog({
  initial,
  onSave,
  onClose,
}: {
  initial: { title: string; depth: number; indent: string };
  onSave: (value: { title: string; depth: number; indent: string }) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(initial.title || '目录');
  const [depth, setDepth] = useState(initial.depth || 3);
  const [indent, setIndent] = useState(initial.indent || 'auto');
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" role="dialog" aria-label="自定义目录" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 440 }}>
        <h3>自定义目录</h3>
        <p className="field-hint">映射到 Typst <code>#outline(title: […], depth: N, indent: …)</code>。</p>
        <label className="field" style={{ display: 'block', marginBottom: 10 }}>
          <span className="field-label">目录标题（留空且勾选“隐藏标题”则 title: none）</span>
          <input aria-label="目录标题" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 10 }}>
          <label className="field"><span className="field-label">显示级别（1–6）</span><input aria-label="显示级别" type="number" min={1} max={6} value={depth} onChange={(e) => setDepth(Math.max(1, Math.min(6, Number(e.target.value) || 1)))} /></label>
          <label className="field">
            <span className="field-label">缩进</span>
            <select aria-label="目录缩进" value={indent} onChange={(e) => setIndent(e.target.value)}>
              <option value="auto">auto（按级别自动缩进）</option>
              <option value="0pt">0pt（不缩进）</option>
              <option value="1em">1em</option>
              <option value="2em">2em</option>
            </select>
          </label>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={onClose}>取消</button>
          <button type="button" className="btn primary" onClick={() => onSave({ title: title.trim(), depth, indent })}>插入</button>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 页面设置（四页签） ---------------- */

type SetupTab = 'margins' | 'paper' | 'layout' | 'grid';

const SETUP_TABS: { key: SetupTab; label: string }[] = [
  { key: 'margins', label: '页边距' },
  { key: 'paper', label: '纸张' },
  { key: 'layout', label: '布局' },
  { key: 'grid', label: '文档网格' },
];

/** 简化页面预览：按纸张宽高比绘制页面与页边距，随修改实时更新。 */
function PageSetupPreview({ setup }: { setup: PageSetupOptions }) {
  const paper = PAPER_SIZES.find((p) => p.id === setup.paper) ?? PAPER_SIZES[0];
  const w = setup.paper === 'custom' ? setup.customWidthCm : paper.widthCm;
  const h = setup.paper === 'custom' ? setup.customHeightCm : paper.heightCm;
  const pw = setup.orientation === 'landscape' ? h : w;
  const ph = setup.orientation === 'landscape' ? w : h;
  const m = effectiveMargins(setup);
  const boxW = 150;
  const boxH = Math.max(70, Math.round((boxW * ph) / pw));
  const left = Math.min(45, (m.left / pw) * 100);
  const right = Math.min(45, (m.right / pw) * 100);
  const top = Math.min(45, (m.top / ph) * 100);
  const bottom = Math.min(45, (m.bottom / ph) * 100);
  return (
    <div className="page-setup-preview" aria-label="页面预览">
      <div className="page-setup-sheet" style={{ width: boxW, height: boxH }}>
        <div
          className="page-setup-body-area"
          style={{ left: `${left}%`, right: `${right}%`, top: `${top}%`, bottom: `${bottom}%` }}
        />
      </div>
      <div className="field-hint" style={{ textAlign: 'center', marginTop: 6 }}>
        {Math.round(pw * 10) / 10} × {Math.round(ph * 10) / 10} cm · {setup.orientation === 'landscape' ? '横向' : '纵向'} · {setup.columns} 栏
      </div>
    </div>
  );
}

export function PageSetupDialog({
  initial,
  onApply,
  onSetDefault,
  onClose,
}: {
  initial: PageSetupOptions;
  onApply: (setup: PageSetupOptions) => void;
  onSetDefault: (setup: PageSetupOptions) => void;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<SetupTab>('margins');
  const [setup, setSetup] = useState<PageSetupOptions>({ ...initial });
  const set = <K extends keyof PageSetupOptions>(key: K, value: PageSetupOptions[K]) =>
    setSetup((prev) => ({ ...prev, [key]: value }));
  const paper = useMemo(() => PAPER_SIZES.find((p) => p.id === setup.paper) ?? PAPER_SIZES[0], [setup.paper]);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal page-setup-dialog" role="dialog" aria-label="页面设置" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 720 }}>
        <h3>页面设置</h3>
        <div className="page-setup-tabs" role="tablist" aria-label="页面设置页签">
          {SETUP_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={tab === t.key}
              className={`page-setup-tab${tab === t.key ? ' active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="page-setup-pane">
          <div className="page-setup-form">
            {tab === 'margins' && (
              <>
                <div className="page-setup-grid2">
                  <label className="field"><span className="field-label">上(厘米)</span><input aria-label="上边距" type="number" min={0} max={15} step={0.1} value={setup.marginTopCm} onChange={(e) => set('marginTopCm', Number(e.target.value) || 0)} /></label>
                  <label className="field"><span className="field-label">下(厘米)</span><input aria-label="下边距" type="number" min={0} max={15} step={0.1} value={setup.marginBottomCm} onChange={(e) => set('marginBottomCm', Number(e.target.value) || 0)} /></label>
                  <label className="field"><span className="field-label">左(厘米)</span><input aria-label="左边距" type="number" min={0} max={15} step={0.1} value={setup.marginLeftCm} onChange={(e) => set('marginLeftCm', Number(e.target.value) || 0)} /></label>
                  <label className="field"><span className="field-label">右(厘米)</span><input aria-label="右边距" type="number" min={0} max={15} step={0.1} value={setup.marginRightCm} onChange={(e) => set('marginRightCm', Number(e.target.value) || 0)} /></label>
                  <label className="field"><span className="field-label">装订线(厘米)</span><input aria-label="装订线" type="number" min={0} max={5} step={0.1} value={setup.gutterCm} onChange={(e) => set('gutterCm', Number(e.target.value) || 0)} /></label>
                  <label className="field">
                    <span className="field-label">装订线位置</span>
                    <select aria-label="装订线位置" value={setup.gutterPosition} onChange={(e) => set('gutterPosition', e.target.value as GutterPosition)}>
                      <option value="left">左</option>
                      <option value="right">右</option>
                      <option value="top">上</option>
                      <option value="bottom">下</option>
                    </select>
                  </label>
                </div>
                <div className="page-setup-grid2">
                  <label className="field">
                    <span className="field-label">纸张方向</span>
                    <select aria-label="纸张方向" value={setup.orientation} onChange={(e) => set('orientation', e.target.value as 'portrait' | 'landscape')}>
                      <option value="portrait">纵向</option>
                      <option value="landscape">横向</option>
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">多页</span>
                    <select aria-label="多页" value="normal" disabled>
                      <option value="normal">普通（单页版式）</option>
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">应用于</span>
                    <select aria-label="应用于" value="document" disabled>
                      <option value="document">整篇文档</option>
                    </select>
                  </label>
                </div>
                <p className="field-hint">装订线折算进对应侧页边距（Typst 无独立装订线参数）；不支持的“多页/对称页边距”已禁用。</p>
              </>
            )}
            {tab === 'paper' && (
              <>
                <div className="page-setup-grid2">
                  <label className="field">
                    <span className="field-label">纸张大小</span>
                    <select aria-label="纸张大小" value={setup.paper} onChange={(e) => set('paper', e.target.value)}>
                      {PAPER_SIZES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">纸张来源</span>
                    <select aria-label="纸张来源" value="printer" disabled title="Typst 无纸盒/打印机来源概念，禁用">
                      <option value="printer">默认纸盒（Typst 无此概念）</option>
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">宽度(厘米)</span>
                    <input aria-label="纸张宽度" type="number" min={5} max={60} step={0.01} value={setup.paper === 'custom' ? setup.customWidthCm : paper.widthCm} disabled={setup.paper !== 'custom'} onChange={(e) => set('customWidthCm', Number(e.target.value) || 0)} />
                  </label>
                  <label className="field">
                    <span className="field-label">高度(厘米)</span>
                    <input aria-label="纸张高度" type="number" min={5} max={90} step={0.01} value={setup.paper === 'custom' ? setup.customHeightCm : paper.heightCm} disabled={setup.paper !== 'custom'} onChange={(e) => set('customHeightCm', Number(e.target.value) || 0)} />
                  </label>
                </div>
                <p className="field-hint">标准纸张映射为 Typst paper 名（A4→a4、B5→iso-b5、Letter→us-letter、Legal→us-legal）；自定义宽高写入 <code>width:/height:</code>。打印选项随 PDF 导出处理，纸张来源在 Typst 中不存在故禁用。</p>
              </>
            )}
            {tab === 'layout' && (
              <>
                <div className="page-setup-grid2">
                  <label className="field">
                    <span className="field-label">节的起始位置</span>
                    <select aria-label="节的起始位置" value={setup.sectionStart} onChange={(e) => set('sectionStart', e.target.value as PageSetupOptions['sectionStart'])}>
                      <option value="new-page">新建页（偏好）</option>
                      <option value="continuous">连续本页（偏好）</option>
                      <option value="odd-page">奇数页（偏好）</option>
                      <option value="even-page">偶数页（偏好）</option>
                    </select>
                  </label>
                  <label className="field" style={{ alignSelf: 'end' }}>
                    <span className="field-label">取消尾注</span>
                    <input type="checkbox" aria-label="取消尾注" checked={setup.cancelEndnotes} onChange={(e) => set('cancelEndnotes', e.target.checked)} />
                  </label>
                </div>
                <div className="page-setup-grid2">
                  <label className="field">
                    <span className="field-label">垂直对齐方式</span>
                    <select aria-label="垂直对齐方式" value={setup.verticalAlign} onChange={(e) => set('verticalAlign', e.target.value as PageSetupOptions['verticalAlign'])}>
                      <option value="top">顶端对齐（偏好）</option>
                      <option value="center">居中（偏好）</option>
                      <option value="bottom">底端对齐（偏好）</option>
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">行号</span>
                    <select aria-label="行号" disabled title="Typst 流式排版无 Word 行号，禁用">
                      <option value="none">无（Typst 无行号）</option>
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">边框</span>
                    <select aria-label="页面边框" disabled title="Typst 无页面边框参数，禁用">
                      <option value="none">无（Typst 无页面边框）</option>
                    </select>
                  </label>
                </div>
                <p className="field-hint">
                  页眉页脚（奇偶页不同 / 首页不同 / 距边界）通过 <code>#set page(header:, footer:, header-ascent:, footer-descent:)</code> 生效，可在「插入 → 页眉和页脚」编辑。
                  节的起始位置 / 垂直对齐 / 行号 / 边框在 Typst 流式排版中无直接对应：仅保存为文档偏好，不假装强制生效。
                </p>
              </>
            )}
            {tab === 'grid' && (
              <>
                <p className="field-hint" style={{ marginBottom: 8 }}>
                  <strong>注意：</strong>Typst 为流式排版，没有 Word 的固定字符网格 / 每页行数网格。以下选项按截图保留界面：栏数会真正生效（<code>#set page(columns:)</code>），其余网格参数仅保存偏好，不会强制排版。
                </p>
                <div className="page-setup-grid2">
                  <label className="field">
                    <span className="field-label">文字排列方向</span>
                    <select aria-label="文字排列方向" value={setup.textDirection} onChange={(e) => set('textDirection', e.target.value as PageSetupOptions['textDirection'])}>
                      <option value="horizontal">水平（偏好）</option>
                      <option value="vertical">垂直（偏好）</option>
                    </select>
                  </label>
                  <label className="field">
                    <span className="field-label">栏数（生效）</span>
                    <input aria-label="栏数" type="number" min={1} max={4} value={setup.columns} onChange={(e) => set('columns', Math.max(1, Math.min(4, Number(e.target.value) || 1)))} />
                  </label>
                  <label className="field">
                    <span className="field-label">网格选项（偏好）</span>
                    <select aria-label="网格选项" value={setup.gridType} onChange={(e) => set('gridType', e.target.value as PageSetupOptions['gridType'])}>
                      <option value="none">无网格</option>
                      <option value="lines-only">只指定行网格</option>
                      <option value="lines-and-chars">指定行和字符网格</option>
                      <option value="snap-to-chars">文字对齐字符网格</option>
                    </select>
                  </label>
                  <label className="field"><span className="field-label">每页行数（偏好）</span><input aria-label="每页行数" type="number" min={1} max={200} value={setup.linesPerPage} onChange={(e) => set('linesPerPage', Number(e.target.value) || 1)} /></label>
                  <label className="field"><span className="field-label">每行字符数（偏好）</span><input aria-label="每行字符数" type="number" min={1} max={200} value={setup.charsPerLine} onChange={(e) => set('charsPerLine', Number(e.target.value) || 1)} /></label>
                  <label className="field"><span className="field-label">行跨度(厘米·偏好)</span><input aria-label="行跨度" type="number" min={0.1} max={5} step={0.05} value={setup.gridLinePitchCm} onChange={(e) => set('gridLinePitchCm', Number(e.target.value) || 0.1)} /></label>
                  <label className="field"><span className="field-label">字符跨度(厘米·偏好)</span><input aria-label="字符跨度" type="number" min={0.1} max={5} step={0.05} value={setup.charPitchCm} onChange={(e) => set('charPitchCm', Number(e.target.value) || 0.1)} /></label>
                  <label className="field"><span className="field-label">绘图网格 水平间距(厘米·偏好)</span><input aria-label="绘图网格水平间距" type="number" min={0.1} max={10} step={0.1} value={setup.drawingGridHorizontalCm} onChange={(e) => set('drawingGridHorizontalCm', Number(e.target.value) || 0.1)} /></label>
                  <label className="field"><span className="field-label">绘图网格 垂直间距(厘米·偏好)</span><input aria-label="绘图网格垂直间距" type="number" min={0.1} max={10} step={0.1} value={setup.drawingGridVerticalCm} onChange={(e) => set('drawingGridVerticalCm', Number(e.target.value) || 0.1)} /></label>
                </div>
                <button type="button" className="btn" disabled title="字体设置由 Ribbon 字体组 / 文档默认字体控制">字体设置…（请用 Ribbon 字体组）</button>
              </>
            )}
          </div>
          <div className="page-setup-side">
            <PageSetupPreview setup={setup} />
            <p className="field-hint" style={{ marginTop: 8 }}>
              将写入 <code>#set page(…)</code> 并随文档保存；取消不会修改文档。
            </p>
          </div>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn" onClick={() => onSetDefault(setup)} title="把当前纸张与页边距写入新建文档默认配置（选项 → 新建文档默认配置）">设为默认值</button>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn" onClick={onClose}>取消</button>
          <button type="button" className="btn primary" onClick={() => onApply(setup)}>确定</button>
        </div>
      </div>
    </div>
  );
}

/** 对应 Word「文件 → 打印」：基于真实 Typst PDF 导出的预览与系统打印入口。 */
export function PrintPreviewDialog({
  svg,
  diagnostics,
  busy,
  onPrint,
  onClose,
}: {
  svg: string | null;
  diagnostics: string[];
  busy: boolean;
  onPrint: () => void;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal print-modal" onClick={(e) => e.stopPropagation()}>
        <div className="print-modal-head">
          <h3>打印预览</h3>
          <span className="field-hint">基于 Typst 真实排版与 PDF 导出；不追求逐像素打印保真</span>
          <span style={{ flex: 1 }} />
          <button type="button" className="btn primary" disabled={busy} onClick={onPrint}>
            {busy ? '生成打印 PDF…' : '系统打印（打开 PDF）'}
          </button>
          <button type="button" className="btn" onClick={onClose}>关闭</button>
        </div>
        {diagnostics.length > 0 && (
          <div className="banner" style={{ marginBottom: 8 }}>
            {diagnostics.slice(0, 4).join(' · ')}
          </div>
        )}
        <div className="print-preview-sheet">
          {svg ? (
            <div dangerouslySetInnerHTML={{ __html: svg }} />
          ) : (
            <div className="empty-state">正在生成打印预览…</div>
          )}
        </div>
      </div>
    </div>
  );
}

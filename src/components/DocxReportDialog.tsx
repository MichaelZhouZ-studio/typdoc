/**
 * v0.1.11 W4：docx 转换报告对话框（P1-3）。
 * 展示已转换 / 已降级 / 已丢弃统计与逐条问题；沿用 w-dialog-panel 与主题 token，
 * 零新视觉语言；展示为只读，不阻塞主流程。
 */
import type { ConversionReport } from '../services/types';

const modalStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.35)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
};

const DIRECTION_LABEL: Record<string, string> = {
  'docx->model': 'Word 文档 → TypDoc',
  'model->docx': 'TypDoc → Word 文档',
};

export function DocxReportDialog({
  report,
  fileName,
  onClose,
}: {
  report: ConversionReport;
  fileName: string;
  onClose: () => void;
}) {
  const issues = report.issues ?? [];
  const degraded = issues.filter((i) => i.severity === 'warn');
  const infos = issues.filter((i) => i.severity !== 'warn');
  return (
    <div style={modalStyle} role="dialog" aria-modal="true" aria-label="转换报告" onClick={onClose}>
      <div
        className="w-dialog-panel"
        style={{ width: 480, background: 'var(--surface, #fff)', color: 'var(--text, #222)', borderRadius: 4, padding: 16, boxShadow: 'var(--shadow-lg, 0 8px 28px rgba(0,0,0,0.28))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ margin: '0 0 6px', fontSize: 14 }}>转换报告</h3>
        <div style={{ fontSize: 12, color: 'var(--muted, #777)', marginBottom: 10 }}>
          {DIRECTION_LABEL[report.direction] ?? report.direction}
          {fileName ? ` · ${fileName}` : ''}
        </div>
        <div aria-label="转换统计" style={{ display: 'flex', gap: 12, fontSize: 12, marginBottom: 10 }}>
          <span>总块数 {report.totalBlocks}</span>
          <span>已转换 {report.converted}</span>
          <span style={{ color: degraded.length > 0 ? 'var(--warn, #a60)' : undefined }}>已降级 {report.degraded}</span>
          <span style={{ color: report.dropped > 0 ? 'var(--danger, #a33)' : undefined }}>已丢弃 {report.dropped}</span>
        </div>
        <div aria-label="转换问题列表" style={{ maxHeight: 220, overflow: 'auto', border: '1px solid var(--border, #ccc)', borderRadius: 4, padding: 8, fontSize: 12 }}>
          {issues.length === 0 && <div style={{ color: 'var(--muted, #777)' }}>无降级或丢弃项：全部内容已按支持范围转换。</div>}
          {degraded.map((i, k) => (
            <div key={`w${k}`} style={{ marginBottom: 6 }}>
              <span style={{ color: 'var(--warn, #a60)' }}>[已降级·{i.kind}]</span> {i.where}：{i.message}
            </div>
          ))}
          {report.dropped > 0 && degraded.length === 0 && (
            <div style={{ marginBottom: 6 }}>
              <span style={{ color: 'var(--danger, #a33)' }}>[已丢弃]</span> {report.dropped} 项未能转换（详见上方统计）。
            </div>
          )}
          {infos.map((i, k) => (
            <div key={`i${k}`} style={{ marginBottom: 6, color: 'var(--muted, #777)' }}>
              [提示·{i.kind}] {i.where}：{i.message}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
          <button type="button" className="w-primary-btn" aria-label="关闭报告" onClick={onClose}>
            关闭
          </button>
        </div>
      </div>
    </div>
  );
}

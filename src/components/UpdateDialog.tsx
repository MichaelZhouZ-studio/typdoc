/**
 * v0.1.10 更新弹窗（P0-3）：版本说明、源选择（在弹窗内，不写选项页）、
 * 「立即更新」下载进度、「稍后」；全部源失败给明确错误 + 手动下载入口。
 * 视觉沿用现有 w-dialog-panel / w-tri-btn / 主题 token，不新增视觉语言。
 * 更新过程不打断编辑：弹窗可关闭；未保存修改由外部先走保存纪律。
 */
import { useEffect, useRef, useState } from 'react';
import {
  checkUpdate,
  installUpdateFlow,
  UPDATE_SOURCES,
  type UpdateCheckOutcome,
  type UpdaterApi,
} from '../services/updaterSources';

const modalStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.35)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1000,
};

type Phase = 'idle' | 'checking' | 'available' | 'installing' | 'failed';

export interface UpdateDialogHandleState {
  phase: Phase;
  version: string | null;
  notes: string;
  sourceId: string | null;
  progress: { received: number; total: number } | null;
  errors: string[];
}

export function UpdateDialog({
  api,
  lockedSource,
  onLockedSourceChange,
  onInstallAccepted,
  subscribeProgress,
  onClose,
}: {
  api: UpdaterApi;
  /** null = 自动（按顺序回退）；否则锁定单一源。 */
  lockedSource: string | null;
  onLockedSourceChange: (id: string | null) => void;
  /** 用户点「立即更新」：先完成保存等安全准备（可异步）再开始安装。 */
  onInstallAccepted: (version: string, sourceId: string) => void | Promise<void>;
  /** 订阅下载进度（父级用 Tauri listen 注入；测试/SSR 可缺省）。 */
  subscribeProgress?: (cb: (p: { received: number; total: number; done: boolean }) => void) => () => void;
  onClose: () => void;
}) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [check, setCheck] = useState<UpdateCheckOutcome | null>(null);
  const [progress, setProgress] = useState<{ received: number; total: number } | null>(null);
  const [installErrors, setInstallErrors] = useState<string[]>([]);
  const manualUrlRef = useRef<string | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const runCheck = async () => {
    setPhase('checking');
    setCheck(null);
    setInstallErrors([]);
    const outcome = await checkUpdate(api, { lockedSource: lockedSource });
    if (!alive.current) return;
    if (outcome.status === 'failed') manualUrlRef.current = outcome.manualUrl;
    setCheck(outcome);
    setPhase(outcome.status === 'available' ? 'available' : outcome.status === 'failed' ? 'failed' : 'idle');
  };

  // 下载进度：由父级注入的订阅驱动（Tauri 事件 typdoc-updater-progress）
  useEffect(() => {
    if (!subscribeProgress) return;
    return subscribeProgress((p) => {
      if (!alive.current) return;
      if (p.done) setProgress(null);
      else setProgress({ received: p.received, total: p.total });
    });
  }, [subscribeProgress]);

  // 打开即自动检查（手动入口）
  useEffect(() => {
    void runCheck();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startInstall = async (version: string, sourceId: string) => {
    setPhase('installing');
    setProgress(null);
    await onInstallAccepted(version, sourceId); // 外部先保证脏文档已保存
    const outcome = await installUpdateFlow(api, sourceId, { lockedSource: lockedSource });
    if (!alive.current) return;
    if (outcome.status === 'installing') {
      // 下载进行中：进度由 typdoc-updater-progress 事件驱动；完成后安装器自动重启
      return;
    }
    setInstallErrors(outcome.errors);
    manualUrlRef.current = outcome.manualUrl;
    setPhase('failed');
  };

  const label =
    phase === 'checking'
      ? '正在检查更新…'
      : phase === 'idle' && check?.status === 'up-to-date'
        ? '当前已是最新版本。'
        : phase === 'available'
          ? `发现新版本 ${check?.status === 'available' ? check.version : ''}`
          : phase === 'installing'
            ? '正在下载并准备安装…'
            : '更新失败';

  return (
    <div style={modalStyle} role="dialog" aria-modal="true" aria-label="检查更新" onClick={onClose}>
      <div
        className="w-dialog-panel"
        style={{ width: 420, background: 'var(--surface, #fff)', color: 'var(--text, #222)', borderRadius: 4, padding: 16, boxShadow: 'var(--shadow-lg, 0 8px 28px rgba(0,0,0,0.28))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ margin: '0 0 8px', fontSize: 14 }}>检查更新</h3>
        <div aria-label="更新状态" style={{ fontSize: 12, marginBottom: 8 }}>
          {label}
        </div>

        {check?.status === 'available' && (
          <div aria-label="版本说明" style={{ fontSize: 12, maxHeight: 140, overflow: 'auto', whiteSpace: 'pre-wrap', border: '1px solid var(--border, #ccc)', padding: 8, marginBottom: 8 }}>
            {check.notes || '（无版本说明）'}
          </div>
        )}

        {phase === 'failed' && (
          <div aria-label="更新失败原因" style={{ fontSize: 12, maxHeight: 120, overflow: 'auto', whiteSpace: 'pre-wrap', color: 'var(--danger, #a33)', border: '1px solid var(--border, #ccc)', padding: 8, marginBottom: 8 }}>
            {[
              ...installErrors,
              ...((check?.status === 'failed' && check.errors) || []),
            ].join('\n') || '未知错误'}
          </div>
        )}

        <div className="w-field-row" style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '8px 0' }}>
          <label htmlFor="typdoc-update-source" style={{ fontSize: 12 }}>
            更新源
          </label>
          <select
            id="typdoc-update-source"
            aria-label="更新源选择"
            value={lockedSource ?? ''}
            onChange={(e) => onLockedSourceChange(e.target.value || null)}
            disabled={phase === 'installing'}
            style={{ flex: 1, fontSize: 12 }}
          >
            <option value="">自动（镜像优先，失败自动切换）</option>
            {UPDATE_SOURCES.map((s) => (
              <option key={s.id} value={s.id}>
                仅使用：{s.label}
              </option>
            ))}
          </select>
        </div>

        {phase === 'installing' && progress && progress.total > 0 && (
          <div aria-label="下载进度" style={{ margin: '8px 0', fontSize: 12 }}>
            <div style={{ height: 6, background: 'var(--border, #ccc)', borderRadius: 3, overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  width: `${Math.min(100, Math.round((progress.received / progress.total) * 100))}%`,
                  background: 'var(--accent, #2b579a)',
                }}
              />
            </div>
            <div style={{ marginTop: 4 }}>
              {Math.round(progress.received / 1024)} KB / {Math.round(progress.total / 1024)} KB
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
          {phase === 'failed' && manualUrlRef.current && (
            <button
              type="button"
              className="w-tri-btn"
              aria-label="手动下载"
              onClick={() => {
                void api.openManualPage?.(manualUrlRef.current!);
                onClose();
              }}
            >
              前往下载页
            </button>
          )}
          {(phase === 'failed' || phase === 'idle') && (
            <button type="button" className="w-tri-btn" aria-label="重新检查" onClick={() => void runCheck()}>
              重新检查
            </button>
          )}
          {check?.status === 'available' && phase === 'available' && (
            <button
              type="button"
              className="w-primary-btn"
              aria-label="立即更新"
              onClick={() => void startInstall(check.version, check.sourceId)}
            >
              立即更新
            </button>
          )}
          <button type="button" className="w-tri-btn" aria-label="稍后" onClick={onClose}>
            稍后
          </button>
        </div>
      </div>
    </div>
  );
}

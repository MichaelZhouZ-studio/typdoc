/**
 * v0.1.9 表格内右键菜单（Word 范式）：
 * 插入(I)▸ / 删除单元格(D)… / 拆分单元格(P)… / 合并单元格 /
 * 边框样式(B)▸（禁用+说明）/ 文字方向(X) / 表格属性(R)… / 链接(I)▸ / 新建批注(M)。
 * 非本轮能力一律禁用 + 说明；位置固定在光标处，点击外部关闭。
 */
import { useEffect, useRef, useState } from 'react';

export interface TableContextMenuState {
  x: number;
  y: number;
}

export function TableContextMenu({
  state,
  onCommand,
  onClose,
  onInsertLink,
  onAddComment,
}: {
  state: TableContextMenuState;
  onCommand: (cmd: string) => void;
  onClose: () => void;
  onInsertLink: () => void;
  onAddComment: () => void;
}) {
  const [insertOpen, setInsertOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const item = (label: string, cmd: string, opts?: { disabled?: boolean; title?: string; sep?: boolean }) => (
    <>
      <button
        key={label}
        type="button"
        role="menuitem"
        className="w-ctx-item"
        disabled={opts?.disabled}
        title={opts?.title}
        onClick={() => {
          if (opts?.disabled) return;
          onCommand(cmd);
          onClose();
        }}
      >
        {label}
      </button>
      {opts?.sep && <div className="w-ctx-sep" />}
    </>
  );

  const maxX = window.innerWidth - 220;
  const maxY = window.innerHeight - 320;
  return (
    <div
      ref={ref}
      className="w-table-context-menu"
      role="menu"
      aria-label="表格右键菜单"
      style={{
        position: 'fixed',
        left: Math.min(state.x, maxX),
        top: Math.min(state.y, maxY),
        zIndex: 1200,
        background: 'var(--surface, #fff)',
        border: '1px solid var(--border, #ccc)',
        borderRadius: 4,
        boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
        minWidth: 200,
        padding: '4px 0',
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          role="menuitem"
          className="w-ctx-item"
          aria-haspopup="menu"
          aria-expanded={insertOpen}
          onMouseEnter={() => setInsertOpen(true)}
          onClick={() => setInsertOpen((v) => !v)}
        >
          插入(I)▸
        </button>
        {insertOpen && (
          <div
            role="menu"
            aria-label="插入子菜单"
            style={{
              position: 'absolute',
              left: '100%',
              top: -4,
              background: 'var(--surface, #fff)',
              border: '1px solid var(--border, #ccc)',
              borderRadius: 4,
              boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
              minWidth: 170,
              padding: '4px 0',
            }}
            onMouseLeave={() => setInsertOpen(false)}
          >
            <button type="button" role="menuitem" className="w-ctx-item" onClick={() => { onCommand('insertRowAbove'); onClose(); }}>
              在上方插入行
            </button>
            <button type="button" role="menuitem" className="w-ctx-item" onClick={() => { onCommand('insertRowBelow'); onClose(); }}>
              在下方插入行
            </button>
            <button type="button" role="menuitem" className="w-ctx-item" onClick={() => { onCommand('insertColumnLeft'); onClose(); }}>
              在左侧插入列
            </button>
            <button type="button" role="menuitem" className="w-ctx-item" onClick={() => { onCommand('insertColumnRight'); onClose(); }}>
              在右侧插入列
            </button>
          </div>
        )}
      </div>
      {item('删除单元格(D)…', 'deleteCells')}
      {item('拆分单元格(P)…', 'splitCells')}
      {item('合并单元格', 'merge')}
      <div className="w-ctx-sep" />
      <button
        type="button"
        role="menuitem"
        className="w-ctx-item"
        disabled
        title="暂未实现：边框样式（留 W3-2 表格样式波次）"
      >
        边框样式(B)▸
      </button>
      {item('文字方向(X)', 'textDirection')}
      <div className="w-ctx-sep" />
      {item('表格属性(R)…', 'properties')}
      <button
        type="button"
        role="menuitem"
        className="w-ctx-item"
        onClick={() => {
          onInsertLink();
          onClose();
        }}
      >
        链接(I)▸
      </button>
      <button
        type="button"
        role="menuitem"
        className="w-ctx-item"
        onClick={() => {
          onAddComment();
          onClose();
        }}
      >
        新建批注(M)
      </button>
    </div>
  );
}

/** 右键菜单样式（全局注入一次）。 */
export const TABLE_CONTEXT_MENU_CSS = `
.w-table-context-menu .w-ctx-item {
  display: block;
  width: 100%;
  border: 0;
  background: transparent;
  text-align: left;
  padding: 6px 18px;
  font-size: 12px;
  cursor: pointer;
  color: var(--text-primary, #1f1f1f);
}
.w-table-context-menu .w-ctx-item:hover:not(:disabled) {
  background: var(--surface-alt, #eef2f7);
}
.w-table-context-menu .w-ctx-item:disabled {
  color: var(--text-muted, #999);
  cursor: default;
}
.w-table-context-menu .w-ctx-sep {
  height: 1px;
  background: var(--border, #ddd);
  margin: 4px 0;
}
`;

import { buildPageFrames } from '../editor/pageGeometry';
import type { PageRender } from '../services/types';

/**
 * 只读分页预览层（v0.1.7）：
 * 仅用于「分页预览」视图，只显示 Typst 真实排版页面，不叠加在编辑层上、也不与编辑层同时可见。
 * 每页尺寸来自 Typst 真实页面几何（pt → px；整体缩放由外层 .stage 的 transform 统一处理）。
 */
export function PageRenderLayer({
  pages,
}: {
  pages: PageRender[];
}) {
  const frames = buildPageFrames(pages, 100);
  if (frames.length === 0) return null;
  const gap = 24;
  let top = 0;
  const withOffsets = frames.map((f) => {
    const offset = top;
    top += f.heightPx + gap;
    return { ...f, offset };
  });
  return (
    <div
      className="page-render-layer"
      data-page-count={frames.length}
      aria-label="Typst 真实排版分页预览"
      style={{ height: top }}
    >
      {withOffsets.map((f) => (
        <div
          key={f.index}
          className="page-render-frame"
          data-page-index={f.index}
          aria-label={`第 ${f.index + 1} 页真实排版`}
          style={{ width: f.widthPx, height: f.heightPx, top: f.offset }}
          // Typst 生成的 SVG 由本地编译器产出，直接内联以保留字体/图片与精确几何
          dangerouslySetInnerHTML={{ __html: f.svg }}
        />
      ))}
    </div>
  );
}

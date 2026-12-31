import { buildPageFrames, clampRenderOpacity } from '../editor/pageGeometry';
import type { RenderStageMode } from '../editor/pageGeometry';
import type { PageRender } from '../services/types';

/**
 * 阶段 B 原型：真实 Typst 逐页渲染层。
 * - mode='underlay'：真实页面以可调透明度垫在编辑覆盖层下方（校准底图）
 * - mode='pages'：只显示真实渲染页面（编辑层隐藏，只读）
 * 每页尺寸来自 Typst 真实页面几何（pt → px，再乘缩放）。
 */
export function PageRenderLayer({
  pages,
  mode,
  opacity,
  zoom,
}: {
  pages: PageRender[];
  mode: RenderStageMode;
  opacity: number;
  zoom: number;
}) {
  if (mode === 'off') return null;
  const frames = buildPageFrames(pages, zoom);
  if (frames.length === 0) return null;
  const gap = Math.round((24 * Math.max(10, zoom)) / 100);
  let top = 0;
  const withOffsets = frames.map((f) => {
    const offset = top;
    top += f.heightPx + gap;
    return { ...f, offset };
  });
  return (
    <div
      className={`page-render-layer mode-${mode}`}
      data-render-mode={mode}
      data-page-count={frames.length}
      aria-label="Typst 真实渲染层"
      style={{
        opacity: mode === 'underlay' ? clampRenderOpacity(opacity) / 100 : 1,
        height: top,
      }}
    >
      {withOffsets.map((f) => (
        <div
          key={f.index}
          className="page-render-frame"
          data-page-index={f.index}
          aria-label={`第 ${f.index + 1} 页真实渲染`}
          style={{ width: f.widthPx, height: f.heightPx, top: f.offset }}
          // Typst 生成的 SVG 由本地编译器产出，直接内联以保留字体/图片与精确几何
          dangerouslySetInnerHTML={{ __html: f.svg }}
        />
      ))}
    </div>
  );
}

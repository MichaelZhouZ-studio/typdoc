/**
 * 字体规范化（与 Rust 侧 commands/fonts.rs 保持同一套规则）。
 * 目标：系统枚举 / 设置 / 文档模型 / Typst 编译只使用「系统真实存在」的字体族名。
 */
export const DEFAULT_FONT = 'DengXian';
export const CANONICAL_FALLBACK_CHAIN = ['DengXian', 'SimSun', 'Noto Serif CJK SC'] as const;

/** 常见中文名与旧名别名 → 优先匹配的规范名（按顺序尝试）。 */
const FONT_ALIASES: Record<string, string[]> = {
  dengxian: ['DengXian'],
  等线: ['DengXian'],
  simsun: ['SimSun', 'NSimSun'],
  宋体: ['SimSun'],
  'noto serif cjk sc': ['Noto Serif CJK SC', 'Noto Serif SC'],
  'noto serif sc': ['Noto Serif SC', 'Noto Serif CJK SC'],
  'microsoft yahei': ['Microsoft YaHei'],
  微软雅黑: ['Microsoft YaHei'],
  simhei: ['SimHei'],
  黑体: ['SimHei'],
  kaiti: ['KaiTi'],
  楷体: ['KaiTi'],
};

export function normalizeFontKey(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** 在系统字体列表中查找大小写/别名匹配的真实族名；找不到返回 null。 */
export function resolveFontFamily(name: string, installed: string[]): string | null {
  const key = normalizeFontKey(name);
  if (!key) return null;
  const byKey = new Map<string, string>();
  for (const family of installed) byKey.set(normalizeFontKey(family), family);
  const direct = byKey.get(key);
  if (direct) return direct;
  for (const candidate of FONT_ALIASES[key] ?? []) {
    const hit = byKey.get(normalizeFontKey(candidate));
    if (hit) return hit;
  }
  return null;
}

/** 回退链：首选（校验后）→ DengXian → SimSun → Noto Serif CJK SC（可映射 Noto Serif SC）。仅保留真实存在的字体。 */
export function resolveFontChain(preferred: string, installed: string[]): string[] {
  const out: string[] = [];
  const push = (family: string | null) => {
    if (family && !out.some((f) => normalizeFontKey(f) === normalizeFontKey(family))) out.push(family);
  };
  push(resolveFontFamily(preferred, installed));
  for (const fallback of CANONICAL_FALLBACK_CHAIN) {
    push(resolveFontFamily(fallback, installed));
  }
  return out;
}

/** 设置页/新建文档的默认字体：不存在则回退到 DengXian，再不行取回退链首个可用字体。 */
export function sanitizeDefaultFont(preferred: string, installed: string[]): string {
  // 只接受「选中名本身真实存在」的字体；旧配置中不存在的命名一律回退 DengXian。
  const key = normalizeFontKey(preferred);
  const exact = installed.find((f) => normalizeFontKey(f) === key);
  if (exact) return exact;
  const deng = resolveFontFamily(DEFAULT_FONT, installed);
  if (deng) return deng;
  const chain = resolveFontChain(preferred, installed);
  return chain[0] ?? DEFAULT_FONT;
}

/** 字体下拉选项：只列真实安装字体 + 当前值（若当前值尚未校验通过也保留以免下拉空白）。 */
export function buildFontChoices(current: string, installed: string[]): string[] {
  const list: string[] = [];
  const seen = new Set<string>();
  const add = (f: string) => {
    const key = normalizeFontKey(f);
    if (!key || seen.has(key)) return;
    seen.add(key);
    list.push(f);
  };
  if (current && current !== '混合') {
    add(resolveFontFamily(current, installed) ?? current);
  }
  for (const f of installed) add(f);
  return list;
}

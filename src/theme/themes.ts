/**
 * 主题模型（v0.1.6）：皮肤 × 颜色模式。
 * - 皮肤：内置（Word 风格）/ 液态玻璃 / 经典蓝（手动预设，不参与跟随系统）
 * - 模式：浅色 / 深色 / 跟随系统
 * 持久化 token 仍是 Settings.theme 的字符串，旧值（含 auto）自动迁移。
 */
export type ThemeSkin = 'builtin' | 'glass' | 'classic-blue';
export type ThemeScheme = 'light' | 'dark' | 'system';
export type ThemeMode =
  | 'light'
  | 'dark'
  | 'system'
  | 'auto'
  | 'classic-blue'
  | 'glass-light'
  | 'glass-dark'
  | 'glass-system';
export type ResolvedTheme = 'light' | 'dark' | 'classic-blue' | 'glass-light' | 'glass-dark';

export interface ThemeChoice {
  skin: ThemeSkin;
  scheme: ThemeScheme;
}

export const SYSTEM_DARK_QUERY = '(prefers-color-scheme: dark)';

export const SKIN_OPTIONS: { value: ThemeSkin; label: string; hint: string }[] = [
  { value: 'builtin', label: '内置（Word 风格）', hint: '沿用 TypDoc 原有浅/深配色' },
  { value: 'glass', label: '液态玻璃', hint: '半透明表面 + 模糊背景，含浅/深两套' },
  { value: 'classic-blue', label: '经典蓝（手动预设）', hint: '固定经典蓝，不参与跟随系统' },
];

export const SCHEME_OPTIONS: { value: ThemeScheme; label: string }[] = [
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
  { value: 'system', label: '跟随系统' },
];

/** 皮肤 + 模式 → 持久化 token。 */
export function toThemeToken(choice: ThemeChoice): ThemeMode {
  if (choice.skin === 'classic-blue') return 'classic-blue';
  if (choice.skin === 'glass') {
    if (choice.scheme === 'system') return 'glass-system';
    return choice.scheme === 'dark' ? 'glass-dark' : 'glass-light';
  }
  if (choice.scheme === 'system') return 'system';
  return choice.scheme === 'dark' ? 'dark' : 'light';
}

/** 持久化 token（含旧版 light/dark/auto/classic-blue/glass-light/glass-dark）→ 皮肤 + 模式。 */
export function parseThemeToken(token: unknown): ThemeChoice {
  switch (token) {
    case 'light':
      return { skin: 'builtin', scheme: 'light' };
    case 'dark':
      return { skin: 'builtin', scheme: 'dark' };
    case 'system':
    case 'auto':
      return { skin: 'builtin', scheme: 'system' };
    case 'classic-blue':
      return { skin: 'classic-blue', scheme: 'light' };
    case 'glass-light':
      return { skin: 'glass', scheme: 'light' };
    case 'glass-dark':
      return { skin: 'glass', scheme: 'dark' };
    case 'glass-system':
    case 'liquid-system':
      return { skin: 'glass', scheme: 'system' };
    default:
      return { skin: 'builtin', scheme: 'light' };
  }
}

/** 旧设置迁移：任何字符串都规整为合法 token（未知值回退内置浅色），不丢已知选择。 */
export function normalizeThemeToken(token: unknown): ThemeMode {
  return toThemeToken(parseThemeToken(token));
}

/** 是否需要跟随系统深浅色（内置·跟随系统、液态玻璃·跟随系统两套）。 */
export function followsSystem(token: unknown): boolean {
  return parseThemeToken(token).scheme === 'system';
}

export function resolveTheme(token: ThemeMode | string, systemDark: boolean): ResolvedTheme {
  const choice = parseThemeToken(token);
  if (choice.skin === 'classic-blue') return 'classic-blue';
  const dark = choice.scheme === 'dark' || (choice.scheme === 'system' && systemDark);
  if (choice.skin === 'glass') return dark ? 'glass-dark' : 'glass-light';
  return dark ? 'dark' : 'light';
}

export function applyThemeToDom(token: ThemeMode | string, systemDark: boolean): ResolvedTheme {
  const normalized = normalizeThemeToken(token);
  const resolved = resolveTheme(normalized, systemDark);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themeMode = normalized;
  return resolved;
}

/** 选项页下发的主题摘要文案，明确表达「跟随系统（内置）/ 跟随系统（液态玻璃）」。 */
export function themeSummary(token: unknown, systemDark: boolean): string {
  const choice = parseThemeToken(token);
  const resolved = resolveTheme(normalizeThemeToken(token), systemDark);
  const skinLabel = choice.skin === 'builtin' ? '内置' : choice.skin === 'glass' ? '液态玻璃' : '经典蓝';
  const schemeLabel =
    choice.skin === 'classic-blue'
      ? '手动预设'
      : choice.scheme === 'system'
        ? '跟随系统'
        : choice.scheme === 'dark'
          ? '深色'
          : '浅色';
  const resolvedLabel: Record<ResolvedTheme, string> = {
    light: '内置浅色',
    dark: '内置深色',
    'classic-blue': '经典蓝',
    'glass-light': '液态玻璃·浅色',
    'glass-dark': '液态玻璃·深色',
  };
  return `${skinLabel} · ${schemeLabel}（${resolvedLabel[resolved]}）`;
}

export type ThemeMode = 'light' | 'dark' | 'auto' | 'classic-blue';
export type ResolvedTheme = 'light' | 'dark' | 'classic-blue';

export const SYSTEM_DARK_QUERY = '(prefers-color-scheme: dark)';

export const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: '浅色' },
  { value: 'dark', label: '深色' },
  { value: 'auto', label: '跟随系统' },
  { value: 'classic-blue', label: '经典蓝' },
];

export function resolveTheme(mode: ThemeMode, systemDark: boolean): ResolvedTheme {
  if (mode === 'auto') return systemDark ? 'dark' : 'light';
  return mode;
}

export function applyThemeToDom(mode: ThemeMode, systemDark: boolean): ResolvedTheme {
  const resolved = resolveTheme(mode, systemDark);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.dataset.themeMode = mode;
  return resolved;
}

import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  applyThemeToDom,
  normalizeThemeToken,
  parseThemeToken,
  resolveTheme,
  SYSTEM_DARK_QUERY,
} from './themes';
import type { ResolvedTheme, ThemeChoice, ThemeMode } from './themes';

interface ThemeContextValue {
  mode: ThemeMode;
  choice: ThemeChoice;
  resolved: ResolvedTheme;
  systemDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  choice: { skin: 'builtin', scheme: 'light' },
  resolved: 'light',
  systemDark: false,
});

export function ThemeProvider({ mode, children }: { mode: ThemeMode; children: ReactNode }) {
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia(SYSTEM_DARK_QUERY).matches
      : false,
  );

  // 无论哪套皮肤，都监听系统深浅色；只有「跟随系统」的皮肤才会消费 systemDark。
  useEffect(() => {
    const mq = window.matchMedia(SYSTEM_DARK_QUERY);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const token = normalizeThemeToken(mode);

  // useLayoutEffect 在绘制前应用，主题切换无闪烁。
  useLayoutEffect(() => {
    applyThemeToDom(token, systemDark);
  }, [token, systemDark]);

  const resolved = resolveTheme(token, systemDark);
  const choice = parseThemeToken(token);
  return (
    <ThemeContext.Provider value={{ mode: token, choice, resolved, systemDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

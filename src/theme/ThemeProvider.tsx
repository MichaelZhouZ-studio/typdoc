import { createContext, useContext, useEffect, useLayoutEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { applyThemeToDom, resolveTheme, SYSTEM_DARK_QUERY } from './themes';
import type { ResolvedTheme, ThemeMode } from './themes';

interface ThemeContextValue {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  systemDark: boolean;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  resolved: 'light',
  systemDark: false,
});

export function ThemeProvider({ mode, children }: { mode: ThemeMode; children: ReactNode }) {
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia(SYSTEM_DARK_QUERY).matches
      : false,
  );

  useEffect(() => {
    const mq = window.matchMedia(SYSTEM_DARK_QUERY);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // useLayoutEffect 在绘制前应用，主题切换无闪烁。
  useLayoutEffect(() => {
    applyThemeToDom(mode, systemDark);
  }, [mode, systemDark]);

  const resolved = resolveTheme(mode, systemDark);
  return (
    <ThemeContext.Provider value={{ mode, resolved, systemDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}

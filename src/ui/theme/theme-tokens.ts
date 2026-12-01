import type { ThemeConfig } from 'antd';
import { theme as antdTheme } from 'antd';

export type ThemeMode = 'light' | 'dark' | 'high-contrast';

export function buildAntdTheme(mode: ThemeMode): ThemeConfig {
  if (mode === 'dark') {
    return {
      algorithm: antdTheme.darkAlgorithm,
      token: {
        colorPrimary: '#14b8a6',
        colorBgBase: '#0f172a',
        borderRadius: 8,
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif',
      },
    };
  }

  if (mode === 'high-contrast') {
    return {
      algorithm: antdTheme.defaultAlgorithm,
      token: {
        colorPrimary: '#000000',
        colorTextBase: '#000000',
        colorBgBase: '#ffffff',
        colorBorder: '#000000',
        borderRadius: 4,
        fontFamily: 'system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif',
      },
    };
  }

  return {
    algorithm: antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: '#0f766e',
      colorInfo: '#0369a1',
      colorSuccess: '#15803d',
      colorWarning: '#b45309',
      colorError: '#b91c1c',
      borderRadius: 8,
      fontFamily: 'system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif',
    },
  };
}

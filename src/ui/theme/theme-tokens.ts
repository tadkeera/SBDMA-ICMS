import type { ThemeConfig } from 'antd';
import { theme as antdTheme } from 'antd';

export type ThemeMode = 'light' | 'dark' | 'high-contrast';

export const ENTERPRISE_PALETTE = {
  primaryNavy: '#1a3668',
  primaryNavyLight: '#244785',
  secondaryBlue: '#2563eb',
  successGreen: '#16a34a',
  warningOrange: '#f59e0b',
  dangerRed: '#dc2626',
  bgLight: '#f1f5f9',
  cardBg: '#ffffff',
  borderLight: '#e2e8f0',
  textDark: '#0f172a',
  textMuted: '#64748b',
} as const;

export function buildAntdTheme(mode: ThemeMode): ThemeConfig {
  if (mode === 'dark') {
    return {
      algorithm: antdTheme.darkAlgorithm,
      token: {
        colorPrimary: '#3b82f6',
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
      colorPrimary: ENTERPRISE_PALETTE.primaryNavy,
      colorInfo: ENTERPRISE_PALETTE.secondaryBlue,
      colorSuccess: ENTERPRISE_PALETTE.successGreen,
      colorWarning: ENTERPRISE_PALETTE.warningOrange,
      colorError: ENTERPRISE_PALETTE.dangerRed,
      colorBgLayout: ENTERPRISE_PALETTE.bgLight,
      borderRadius: 8,
      fontFamily: 'system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif',
    },
  };
}

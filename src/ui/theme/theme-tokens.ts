import type { ThemeConfig } from 'antd';
import { theme as antdTheme } from 'antd';

export type ThemeMode = 'light' | 'dark' | 'high-contrast';

export const ENTERPRISE_PALETTE = {
  primaryNavy: '#3b5298',
  primaryNavyLight: '#3e56a3',
  secondaryBlue: '#4f6bed',
  accentOrange: '#f59e42',
  successGreen: '#16a34a',
  warningOrange: '#f59e0b',
  dangerRed: '#ef4444',
  bgLight: '#f7f8fc',
  tableHeaderBg: '#dde2f0',
  cardBg: '#ffffff',
  borderLight: '#e2e8f0',
  textDark: '#1e293b',
  textMuted: '#64748b',
} as const;

export function buildAntdTheme(mode: ThemeMode): ThemeConfig {
  if (mode === 'dark') {
    return {
      algorithm: antdTheme.darkAlgorithm,
      token: {
        colorPrimary: '#4f6bed',
        colorBgBase: '#0f172a',
        borderRadius: 12,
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
      borderRadius: 12,
      fontFamily: 'system-ui, -apple-system, "Segoe UI", Tahoma, Arial, sans-serif',
    },
  };
}

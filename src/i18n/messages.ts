export type SupportedLocale = 'ar' | 'en';

export const messages: Record<SupportedLocale, Record<string, string>> = {
  ar: {
    appTitle: 'نظام الرقابة والإدارة الدوائية (SBDMA-ICMS)',
    authorityName: 'الهيئة العليا للأدوية والمستلزمات الطبية — عدن',
  },
  en: {
    appTitle: 'Pharmaceutical Control & Inspection System (SBDMA-ICMS)',
    authorityName: 'Supreme Board of Drugs & Medical Appliances — Aden',
  },
};

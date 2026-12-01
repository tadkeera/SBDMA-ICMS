import React from 'react';

export default function HomePage(): React.ReactElement {
  return (
    <section style={{ maxWidth: 960, margin: '48px auto', padding: '0 24px' }}>
      <h1 style={{ color: '#0f172a', marginBottom: 8 }}>
        نظام الرقابة والإدارة الدوائية (SBDMA-ICMS)
      </h1>
      <p style={{ color: '#475569', fontSize: 16 }}>
        الهيئة العليا للأدوية والمستلزمات الطبية — عدن، الجمهورية اليمنية
      </p>
      <p style={{ color: '#0f766e', fontWeight: 600 }}>
        المرحلة 1: الأساس المعماري، قاعدة البيانات (8 مخططات)، المصادقة المستقلة، والأمن — جاهزة.
      </p>
    </section>
  );
}

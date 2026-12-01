# تقرير تسليم الإصدار 1.1.0 — SBDMA-ICMS Release v1.1.0 Report

**التاريخ:** 2026-12-01  
**الفرع:** `release/v1.1.0` ← مدمج في `main`  
**الجهة المالكة:** الهيئة العليا للأدوية والمستلزمات الطبية (SBDMA) — عدن، اليمن  

---

## تصنيف حالة الوظائف بشفافية (Classification Matrix)

| الوظيفة / الوحدة | التصنيف الدقيق | الدليل الفني |
| :--- | :---: | :--- |
| المعمارية الطبقية وحدود الاستيراد (`Modular Monolith`) | **TESTED** | `npm run lint:arch` (`0 errors`, `87 modules`) |
| الدقة العشرية (`src/helpers/decimal.ts` + `BatchLedger`) | **TESTED** | `tests/v1.1.0-decimal-and-sync.test.ts` + `stage2-regulatory-engine.test.ts` |
| المصادقة المستقلة (`Argon2id`, `TOTP 2FA`, `Idle Timeout`, `Rate Limit`) | **TESTED** | `tests/stage1-security-and-policies.test.ts` + `phase1-hardening.test.ts` |
| فصل المدير التقني عن الرقابي (`TC-16`) وعزل النطاقات (`TC-06/07`) | **TESTED** | `src/policies/regulatory.policy.ts` + اختبارات Vitest |
| دورة العمل الرقابية (شحنة ← تحريز ← مختبر ← إفراج ← نقل QR) | **TESTED** | `tests/v1.1.0-e2e-lifecycle.test.ts` |
| المزامنة الذرية (`Offline Sync` + `prisma.$transaction`) | **IMPLEMENTED** | `src/repositories/offline-sync.repository.ts` + `POST /api/v1/offline-sync` |
| واجهة `GET /api/v1/dashboard/summary` ولوحة `EnterpriseDashboard` (`ECharts`) | **IMPLEMENTED** | `src/ui/components/EnterpriseDashboard.tsx` + `next build` ناجح |
| تصدير التقارير (`GET /api/v1/reports/export`) ورفع الملفات (`POST /api/v1/documents/upload`) | **IMPLEMENTED** | فحص `Magic Bytes` + `SHA-256` + `reports.export` |
| النسخ الاحتياطي المشفر واختبار الاستعادة (`AES-256-GCM`) | **VERIFIED IN RUNTIME** | `npm run backup:create && npm run backup:test-restore` |
| التشغيل الفعلي على خادم PostgreSQL 16 + اختبار الـ 14 خطوة دون إنترنت (`TC-19`) | **PENDING TARGET HOST** | يتطلب تنفيذ `prisma migrate deploy` + `001_roles_and_append_only_guards.sql` على خادم الهيئة |

---

## تعليمات الترقية من 1.0.0 إلى 1.1.0
1. خذ نسخة احتياطية إلزامية: `npm run backup:create && npm run backup:test-restore`.
2. اسحب التحديثات: `git pull origin main`.
3. ثبّت التبعيات وولّد Prisma Client: `npm ci && npx prisma generate`.
4. نفّذ الترحيلات والبذر الآمن: `npx prisma migrate deploy && npm run prisma:seed`.
5. ابنِ وشغّل التطبيق: `npm run build && npm run start`.

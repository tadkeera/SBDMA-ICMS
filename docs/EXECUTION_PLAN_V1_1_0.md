# خطة التنفيذ المعتمدة — الإصدار 1.1.0 (`SBDMA-ICMS Enterprise Upgrade`)

**الفرع:** `release/v1.1.0` (متفرع من `main` الالتزام `2e54982`)  
**الهدف:** ترقية التصميم البصري المؤسسي وفق المرجع المرفق (`Inspection Management` — شريط علوي Navy `#1a3668`، قائمة جانبية قابلة للطي، بطاقات KPI، جدول احترافي، رسوم `ECharts`، لوحة نشاطات)، ومعالجة الدقة العشرية (`Exact Decimal`) في دفتر التشغيلات، وتطبيق التغيير الفعلي داخل معاملة واحدة في `Offline Sync`، وتوفير نقطة `GET /api/v1/dashboard/summary`.

## المراحل التنفيذية
1. **المرحلة 1 (v1.1.0 — البيانات والدقة العشرية والمزامنة):**
   * إنشاء `src/helpers/decimal.ts` (حساب عشري دقيق بـ `BigInt` بدون أخطاء Floating-Point) وترقية `batch-ledger.service.ts` و`batch-ledger.repository.ts`.
   * ترقية `src/repositories/offline-sync.repository.ts` لتطبيق `payload` فعلياً وتحديث `version` وتسجيل `PROCESSED` داخل معاملة قاعدة بيانات واحدة (`prisma.$transaction`).
   * إنشاء `src/repositories/dashboard.repository.ts` ونقطة `GET /api/v1/dashboard/summary` لمؤشرات لوحة المعلومات الحقيقية من قاعدة البيانات.
2. **المرحلة 2 (v1.1.0 — الهوية البصرية المؤسسية ولوحة المعلومات `ECharts`):**
   * ترقية `src/ui/theme/theme-tokens.ts` للوحة الألوان المؤسسية (`Primary Navy #1a3668`, `Secondary Blue #2563eb`, `Success #16a34a`, `Warning #f59e0b`, `Danger #dc2626`).
   * ترقية `src/ui/components/PortalShell.tsx` إلى تخطيط مؤسسي كامل (شريط علوي Navy داكن + قائمة جانبية قابلة للطي + مساحة عمل واسعة + تذييل حقوق التطوير).
   * إنشاء `src/ui/components/EnterpriseDashboard.tsx` (5 بطاقات KPI + شريط تصفية وبحث + جدول عمليات + رسم `Pass Rate Donut` ورسم `Trend Bar/Line` بـ `ECharts` + لوحة النشاطات الأخيرة والتنبيهات) متصل بـ `GET /api/v1/dashboard/summary`.
   * دمج اللوحة المؤسسية في `/employees` و`/control` و`/company` و`/branches`.
3. **المرحلة 3 (v1.1.0 — الاختبارات والتدقيق والرفع):**
   * إضافة `tests/v1.1.0-decimal-and-sync.test.ts` لاختبار الدقة العشرية (`0.1 + 0.2 === 0.3`) والمزامنة.
   * تشغيل `typecheck` + `lint:arch` + `test` + `build` + تحديث `VERSION` (`1.1.0`) و`CHANGELOG.md` والرفع إلى GitHub.

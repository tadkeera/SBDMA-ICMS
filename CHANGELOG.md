# سجل الإصدارات — CHANGELOG

## [1.6.0] — 2026-12-01
* **إكمال تسليم وحدة رقابة المنافذ والإفراج الجمركي (`v1.6.0`):**
  * إضافة نقطة API المحمية لفحص سلسلة التبريد وتوليد باركود العينات المحايد (`POST /api/v1/ports-clearance/cold-chain`).
  * إعداد التقرير الفني والتسليم النهائي الشامل للوحدة (`docs/PORTS_CLEARANCE_MODULE_REPORT.md`).

## [1.5.0] — 2026-12-01
* **واجهة عمليات المنافذ المتكاملة وإحصائيات الاستلام (`v1.5.0`):**
  * ترقية `/employees/ports-clearance` لتضم تبويبين تفاعليين: استلام المستندات الورقية + جدول السجل الحي، وتبويب إصدار قرارات الإفراج على مستوى التشغيلة (`POST /api/v1/ports-clearance/decisions`).
  * إضافة نقطة API إحصائيات المنافذ المحمية `GET /api/v1/ports-clearance/stats`.

## [1.4.0] — 2026-12-01
* **محرك قرارات الإفراج الجمركي على مستوى التشغيلة (`ClearanceDecisionEngineService`):**
  * دعم القرارات المتعددة (`TEMPORARY_RELEASE`, `FINAL_RELEASE`, `REJECTED`) مع التحقق الإلزامي من شهادة التحليل (`CoA`) وسلسلة التبريد والصلاحية المتبقية ونتائج المختبر.
  * دعم القرارات المختلطة داخل نفس الشحنة (`PARTIALLY_RELEASED`, `FULLY_RELEASED`, `FULLY_REJECTED`).
  * منع الانتقالات غير الصالحة للحالات وحفظ سجل قرارات غير قابل للتعديل (`ImmutableDecisionRecord`) عبر `POST /api/v1/ports-clearance/decisions`.

## [1.3.0] — 2026-12-01
* **وحدة رقابة المنافذ والإفراج الجمركي (`Ports & Clearance Module`):**
  * إضافة جدول `regulatory.import_document_receipts` لاستلام وتسجيل مستندات إذن الاستيراد الورقية يدوياً (`MANUAL_HARDCOPY`) مع جاهزية الربط الإلكتروني المستقبلي.
  * إضافة `PortsClearanceService` للتحقق اليدوي من مطابقة الشحنة لإذن الاستيراد (كشف الأصناف غير المدرجة، الكميات الزائدة، وانتهاء صلاحية الإذن) مع فرض قاعدة عدم الاعتماد التلقائي (`autoApprovesShipment: false`).
  * إضافة `GET/POST /api/v1/ports-clearance/receipts` وواجهة `/employees/ports-clearance`.

## [1.2.0] — 2026-12-01
* **التحقق من سلسلة التبريد (`ColdChainAndLabService`):** إلزامية رفع ملف `Data Logger` للشحنات المبردة مع تنبيه آلي عند تجاوز نطاق الحرارة المسموح (`2°C–8°C`).
* **باركود العينات المحايد (`Blind Lab Barcode`):** توليد رمز عينة مختبر مشفر ومحايد (`SBDMA-LAB-YYYY-XXXXXXXX`) خالٍ من اسم الوكيل لضمان حيادية الفحص.
* **بوابة التحقق من سداد الرسوم (`Fee Verification Gate`):** منع إصدار الوثيقة النهائية قبل التحقق من سداد الرسوم عند تفعيلها مركزياً.

## [1.1.0] — 2026-12-01
* **الهوية البصرية المؤسسية (`Inspection Management`):** ترقية `PortalShell` إلى شريط علوي Navy داكن (`#1a3668`) + قائمة جانبية قابلة للطي + مساحة عمل واسعة.
* **لوحة المعلومات المؤسسية (`EnterpriseDashboard` + `GET /api/v1/dashboard/summary`):** 5 بطاقات KPI، شريط تصفية وبحث، جدول تفتيش منظم، رسم `Pass Rate Donut` عبر `Apache ECharts`، ولوحة النشاطات الأخيرة متصلة بقاعدة البيانات الفعلية.
* **معالجة الدقة العشرية (`src/helpers/decimal.ts`):** استبدال الحساب العائم غير الآمن بحساب عشري دقيق (`BigInt` milli-units) في `batch-ledger.service.ts` و`batch-ledger.repository.ts`.
* **استكمال `Offline Sync` الذري:** تطبيق التغيير الحقيقي على الكيان وتحديث `version` وتسجيل `PROCESSED` داخل معاملة قاعدة بيانات واحدة (`prisma.$transaction`).

## [1.0.0] — 2026-12-01
* **المرحلة 0:** تحليل المتطلبات، مصفوفة `RTM`، `OPEN_QUESTIONS`، `RBAC_MATRIX`، `STANDARD_COMPLIANCE`، وسجلات `ADR-001..004`.
* **المرحلة 1:** معمارية Modular Monolith مع فرض الحدود آلياً (`eslint-plugin-boundaries` + `dependency-cruiser`)، قاعدة بيانات PostgreSQL 16 (8 مخططات منطقية)، أدوار `sbdma_app`/`sbdma_migrator` وحماية `Append-Only`، المصادقة المستقلة (`Argon2id` + `TOTP 2FA`)، والسياسات الأمنية (`TC-16`).
* **المرحلة 2:** المحرك الرقابي الأساسي، دفتر أستاذ التشغيلات بـ `SELECT ... FOR UPDATE`، الحجر والمختبر (`Hard-Lock`)، تصاريح النقل و`QR HMAC-SHA256` مع `Key Versioning`، وسجل التدقيق `Hash Chained` (`TC-17`).
* **المرحلة 3:** محرك تقييم التفتيش الموزون (GSP/GDP) و`CAPA`، الإنفاذ والحظر الإداري، التكاملات الموحدة (`IExternalAdapter`)، التخزين المحلي (`Magic Bytes`)، طابور المهام مع `DLQ`، ومحرك المزامنة الميدانية `Offline-First` (`TC-10`, `TC-20`).
* **المرحلة 4:** البوابات الأربع (`/control`, `/employees`, `/company`, `/branches`)، محرك الثيمات (`Light/Dark/High-Contrast`)، وقواعد العمليات الديناميكية (`Idempotency-Key` + حفظ المسودات) بدون أي CDN خارجي.
* **المرحلة 5:** حزمة التشغيل المحلي المستقل (`Dockerfile`, `docker-compose.yml`, `scripts/install-local.ps1`)، النسخ الاحتياطي المشفر واختبار الاستعادة (`scripts/backup.ts`, `scripts/test-restore.ts`)، وحزمة التوثيق النهائية.

# خطة التنفيذ المرحلية — نظام الرقابة والإدارة الدوائية (SBDMA-ICMS)

**الإصدار:** `3.0.0 — Professional Standards Compliant`  
**الجهة المالكة:** الهيئة العليا للأدوية والمستلزمات الطبية (SBDMA) — عدن، الجمهورية اليمنية  
**نموذج النشر:** سحابي للتطوير والاختبار (`Vercel + Supabase PostgreSQL 16`) ← ثم تشغيل محلي مستقل بالكامل دون إنترنت (`On-Premise Autonomous Deployment`)

---

## نظرة عامة على المراحل الست وبوابات القبول (6 Stages with Hard Gates)

تُنفَّذ المنظومة على **6 مراحل إلزامية متسلسلة**، ولا يُسمح بالانتقال إلى أي مرحلة تالية قبل استيفاء كافة عناصر بوابة القبول للمرحلة الحالية، ورفع التحديثات إلى مستودع GitHub، والحصول على أمر المتابعة (`اكمل`).

| المرحلة | الاسم | المخرجات الرئيسية | بوابة القبول (Hard Gate) | الحالة |
| :---: | :--- | :--- | :--- | :---: |
| **المرحلة 0** | تحليل المصادر والتحقق (`Discovery & Verification`) | `docs/RTM.md`, `docs/OPEN_QUESTIONS.md`, `docs/RBAC_MATRIX.md`, `docs/STANDARD_COMPLIANCE.md`, `docs/adr/ADR-001..004.md`, `docs/STAGE_0_SIGNOFF.md` | 100% من المتطلبات مصنفة ومربوطة بـ TC-ID، وتوثيق التعارضات والأسئلة المفتوحة | ✅ مكتملة (بانتظار الاعتماد) |
| **المرحلة 1** | الأساس المعماري، قاعدة البيانات، المصادقة، والأمن (`Foundation, DB & Security`) | هيكل `src/` الكامل، `eslint-plugin-boundaries` + `dependency-cruiser`، `prisma/schema.prisma` (8 مخططات)، `prisma/seed.ts`، أدوار PostgreSQL (`sbdma_app`/`sbdma_migrator`)، نظام المصادقة المستقل (Argon2id + 2FA + Sessions)، `AppError`، السجلات، الإعدادات المركزية | نجاح الترحيلات والبذر على PG 16، صفر أخطاء `lint:arch` وTS، نجاح `TC-16` واختبارات العزل | ⏳ قيد الانتظار |
| **المرحلة 2** | المحرك الرقابي الأساسي وسجل التشغيلات (`Clearance, Quarantine, Lab & Batch Ledger`) | وحدات التخليص الجمركي، الحجر والأختام، المختبر والعينات، سجل التشغيلات `Append-Only` مع `Row Locking`، تصاريح النقل و`QR HMAC` مع `Key Versioning`، `AuditService` + `External Hash Checkpoints`، `Maker-Checker` | استحالة الرصيد السالب تحت التزامن، نجاح `TC-01`..`TC-10` و`TC-17`، توثيق `OpenAPI` | ⏳ قيد الانتظار |
| **المرحلة 3** | التفتيش الميداني، الإنفاذ، التكاملات، والمزامنة (`Inspection, Enforcement, Offline Sync & Jobs`) | محرك تقييم المستودعات الموزون (GSP/GDP)، `CAPA`، المخالفات والحجز الإداري والإتلاف وإعادة التصدير، `IExternalAdapter`، الإشعارات، طابور المهام + `DLQ` + `pg_try_advisory_lock`، محرك `Offline-First Sync Engine` | نجاح `TC-11`..`TC-15` و`TC-20`، كشف وحل التعارضات، منع تكرار المهام الخلفية | ⏳ قيد الانتظار |
| **المرحلة 4** | البوابات الأربع، محرك الثيمات، والتقارير (`Portals UI/UX, Theme Engine & Reporting`) | بوابات `/control`، `/employees`، `/company`، `/branches`، محرك الثيمات (`Light/Dark/High-Contrast`)، `RTL/LTR`، خطوط وخرائط محلية، قواعد TanStack Query (`Idempotency` + `Draft Preservation`)، لوحات ECharts، تقارير PDF/Excel محلية | نجاح اختبارات Playwright E2E، تحقق WCAG 2.1 AA، صفر طلبات خارجية (`Zero External Requests`) | ⏳ قيد الانتظار |
| **المرحلة 5** | التشغيل المحلي المستقل، النسخ الاحتياطي، الأداء، والتسليم (`Local Deployment, DR & Handover`) | `Dockerfile`, `docker-compose.yml`, `scripts/install-local.ps1`, `scripts/backup.ts`, `scripts/test-restore.ts`, `scripts/audit-verify.ts`, `tests/load/`, `VERSION`, `CHANGELOG.md`، حزمة الوثائق النهائية | نجاح `TC-18` (النسخ والاستعادة)، `TC-19` (14 خطوة دون إنترنت)، `TC-21` (`P95 < 500ms` + `npm audit`) | ⏳ قيد الانتظار |

---

## آلية العمل والمتابعة
1. بعد انتهاء كل مرحلة يتم التحقق من كافة شروط القبول وتحديث `docs/RTM.md` وكتابة تقرير إغلاق المرحلة.
2. يتم رفع جميع التحديثات مباشرة إلى مستودع GitHub الرسمي للمشروع (`https://github.com/tadkeera/SBDMA-ICMS`).
3. يتوقف الوكيل بعد كل مرحلة ويطلب من المستخدم إرسال كلمة **"اكمل"** للانتقال إلى المرحلة التالية.

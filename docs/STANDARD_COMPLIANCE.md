# مصفوفة الامتثال لمعيار التطوير البرمجي الاحترافي — Standard Compliance Matrix

**المرجع:** `Professional Software Development Standard V1.0` (الأقسام الـ 34)  
**قاعدة التحقق:** Level-3 Compliance Rule — كل قسم مقترن بآلية تنفيذ برمجية واضحة + فحص آلي أو مراجعة موثقة.

| # | القسم في المعيار | آلية التنفيذ البرمجية | آلية التحقق والاختبار الآلي | المرحلة | الحالة |
| :-: | :--- | :--- | :--- | :---: | :---: |
| 1 | تحليل المتطلبات والتتبع | `docs/RTM.md`, `docs/OPEN_QUESTIONS.md` | مراجعة تغطية 100% في `Stage 0 Sign-Off` | 0 | ✅ مطبق |
| 2 | المعمارية وفصل الطبقات | Modular Monolith (`src/app`, `core`, `services`, `repositories`, `ui`) | `eslint-plugin-boundaries` + `dependency-cruiser` (`npm run lint:arch`) | 1 | ⏳ مجدول |
| 3 | مبادئ SOLID وDRY | خدمات مقسمة حسب النطاق + واجهات البنية التحتية | قواعد ESLint (`complexity`, `max-lines-per-function`) | 1 | ⏳ مجدول |
| 4 | جودة الكود والأنواع الصارمة | TypeScript `strict: true`, `noUncheckedIndexedAccess`, حظر `any` | `npm run typecheck` + `npm run lint` | 1 | ⏳ مجدول |
| 5 | فصل لوحات التحكم والبوابات | 4 بوابات منفصلة (`/control`, `/employees`, `/company`, `/branches`) | اختبارات Playwright E2E + Middleware Route Guards | 1, 4 | ⏳ مجدول |
| 6 | نظام الصلاحيات (RBAC & SoD) | 6-Dimension RBAC + `policies/` + `Maker-Checker` + حظر `sys_admin` | اختبارات `TC-06`, `TC-07`, `TC-15`, `TC-16` | 1, 2 | ⏳ مجدول |
| 7 | عزل المستأجرين والنطاقات | فرض `company_id`/`port_id`/`branch_id` في `ScopeContext` | اختبارات IDOR الآلية (`TC-06`, `TC-07`) | 1 | ⏳ مجدول |
| 8 | تجربة المستخدم ونظام التصميم | Ant Design v5 `ConfigProvider` + Design Tokens + `Light/Dark/HC` + `WCAG 2.1 AA` | Playwright A11y Audit (`axe-core`) | 4 | ⏳ مجدول |
| 9 | العمليات الديناميكية (AJAX) | TanStack Query v5 + `Idempotency-Key` + حظر النجاح المسبق + حفظ المسودات | اختبارات `TC-03`, `TC-10` + E2E Network Failure Test | 2, 4 | ⏳ مجدول |
| 10 | تعدد اللغات والاتجاهات (i18n) | `src/i18n/` (`ar` RTL افتراضي + `en` LTR) + توقيت `Asia/Aden` | اختبارات E2E لتبديل اللغة والاتجاه | 4 | ⏳ مجدول |
| 11 | تصميم قواعد البيانات | PostgreSQL 16 LTS + Prisma `multiSchema` (8 مخططات) + فهارس مركبة | `prisma validate` + `prisma migrate` + مراجعة `docs/DB_SCHEMA.md` | 1 | ⏳ مجدول |
| 12 | سلامة البيانات والمعاملات | `Append-Only` (`REVOKE UPDATE, DELETE` + Triggers) + `SELECT FOR UPDATE` | اختبارات `TC-02`, `TC-11`, `TC-13` | 1, 2 | ⏳ مجدول |
| 13 | التجزئة والأداء في DB | Partitioning لجداول السجلات و`batch_ledger_transactions` + `EXPLAIN ANALYZE` | اختبارات الحمل `tests/load/` (`TC-21`) | 1, 5 | ⏳ مجدول |
| 14 | المصادقة وإدارة الجلسات | Custom Auth (`Argon2id`, HTTP-only Cookies, `TOTP 2FA`, `user_sessions`, قفل تدريجي) | اختبارات الوحدة والتكامل للمصادقة | 1 | ⏳ مجدول |
| 15 | أمن التطبيقات (OWASP) | CSRF, CSP, HSTS, Zod Validation, Parameterized Queries, Magic Bytes | `docs/SECURITY_CHECKLIST.md` + Security Tests | 1, 5 | ⏳ مجدول |
| 16 | إدارة الأسرار والتشفير | `.env` محلي + Key Versioning (`kid`) لـ QR HMAC-SHA256 + منع الأسرار في Git | Secret Scanner + اختبارات `TC-08`, `TC-09` | 1, 2 | ⏳ مجدول |
| 17 | سجل التدقيق المقاوم للعبث | `audit.audit_logs` (`Hash Chaining`) + `External Hash Checkpoints` | `npm run audit:verify` + اختبار `TC-17` | 2 | ⏳ مجدول |
| 18 | تصميم واجهات API | REST API v1 + DTO Mappers + OpenAPI 3.1 Spec | `docs/API_OPENAPI.yaml` + API Contract Tests | 2 | ⏳ مجدول |
| 19 | التحقق من المدخلات | Zod Schemas منفصلة في `src/validators/` | اختبارات الوحدة للـ Validators | 1, 2 | ⏳ مجدول |
| 20 | معالجة الأخطاء الموحدة | `src/core/errors/` + صيغة `{code, message_ar, message_en, correlation_id}` | اختبارات API للتأكد من عدم تسريب Stack Traces | 1 | ⏳ مجدول |
| 21 | معمارية السجلات الموحدة | 9 فئات سجلات مربوطة بـ `correlation_id` + `Pino` + Redaction | اختبارات التحقق من إخفاء PII والأسرار | 1 | ⏳ مجدول |
| 22 | الإعدادات المركزية | `core.system_settings` + Zod + `CacheService` مع إبطال فوري وتدقيق | اختبارات التكامل للإعدادات | 1 | ⏳ مجدول |
| 23 | التكاملات الخارجية الموحدة | واجهة `IExternalAdapter` (HealthCheck, Timeout, Retry, Circuit Breaker, Logs) | اختبارات التكامل والمحاكاة | 3 | ⏳ مجدول |
| 24 | نظام الإشعارات | قوالب ثنائية اللغة + تفضيلات + سجل تسليم وإعادة إرسال | اختبارات التكامل للإشعارات | 3 | ⏳ مجدول |
| 25 | المهام الخلفية والمجدولة | DB-backed Queue + `pg_try_advisory_lock` + `DLQ` + Heartbeat | اختبارات منع التكرار والـ Retry/DLQ | 3 | ⏳ مجدول |
| 26 | إدارة الملفات والتخزين | `IStorageProvider` (Supabase/Local FS) + Magic Bytes + SHA-256 + Chunked Upload | اختبارات رفع الملفات والأمن | 1, 3 | ⏳ مجدول |
| 27 | التقارير ولوحات القيادة | Apache ECharts + توليد PDF/Excel محلي من استعلامات حقيقية | اختبارات `TC-19` (تصدير PDF دون إنترنت) | 4 | ⏳ مجدول |
| 28 | الأداء ومنع N+1 | استعلامات دقيقة + Lazy Loading + قياس عدد الاستعلامات | اختبارات الحمل `P95 < 500ms` (`TC-21`) | 5 | ⏳ مجدول |
| 29 | العمل دون إنترنت (Offline-First) | `IndexedDB` مشفر `AES-GCM` + `client_operation_uuid` + كشف التعارضات `base_version` | اختبارات `TC-10`, `TC-20` | 3 | ⏳ مجدول |
| 30 | التشغيل المحلي المستقل | Zero CDN + Local Fonts/GeoJSON + Docker + `install-local.ps1` | اختبار `TC-19` (14 خطوة دون إنترنت) | 4, 5 | ⏳ مجدول |
| 31 | حظر الممارسات الممنوعة | قواعد ESLint + `lint:arch` + مراجعة الكود | فشل CI/Build عند أي مخالفة (`TC-21`) | 1–5 | ⏳ مجدول |
| 32 | النسخ الاحتياطي والتعافي (DR) | نسخ متزامن مشفر `AES-256` لـ DB والملفات + `scripts/test-restore.ts` | اختبارات `TC-12`, `TC-18` | 5 | ⏳ مجدول |
| 33 | إدارة الإصدارات والترقيات | `VERSION` + `CHANGELOG.md` + `Expand-and-Contract` + `docs/RELEASE_RUNBOOK.md` | اختبار الترقية والنسخ الإلزامي قبل Migration | 5 | ⏳ مجدول |
| 34 | الاختبارات وضمان الجودة والتوثيق | Vitest + Playwright + k6 + `npm audit` + SBOM + حزمة التوثيق الكاملة | اجتياز `TC-01`..`TC-21` بالكامل | 1–5 | ⏳ مجدول |

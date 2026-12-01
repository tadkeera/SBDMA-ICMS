# مصفوفة تتبع المتطلبات — Requirements Traceability Matrix (RTM)

**النظام:** نظام الرقابة والإدارة الدوائية (SBDMA-ICMS)  
**الإصدار:** `1.0.0 (Stage 0 Baseline)`  
**التاريخ:** 2026-12-01  

## دليل التصنيفات المعتمدة
* **`Mandatory`**: متطلب معتمد وملزم من وثائق الهيئة الرسمية (ينفذ إلزامياً).
* **`Proposed`**: اقتراح تقني أو تشغيلي (يُعلّق تفعيله كقاعدة تنظيمية إلزامية حتى اعتماده رسمياً في `docs/OPEN_QUESTIONS.md`).
* **`Derived`**: استنتاج تقني ضروري لتحقيق متطلب معتمد.
* **`Out of Scope`**: خارج نطاق الإصدار الحالي.
* **`Pending`**: معلومة ناقصة أو متعارضة لم تُحسم بعد وتُرفع في `docs/OPEN_QUESTIONS.md`.

---

## مصفوفة المتطلبات الشاملة

| REQ-ID | المتطلب | التصنيف | المصدر | الوحدة | رقم الاختبار (TC-ID) | آلية التحقق | الحالة |
| :--- | :--- | :---: | :--- | :--- | :---: | :--- | :---: |
| **REQ-001** | إنشاء ملف الشحنة وربطه بإذن الاستيراد والمنفذ والشركة المستوردة والأصناف والتشغيلات | `Mandatory` | SRS / تقرير التحليل (القسم 2.1) | `regulatory` (Clearance) | `TC-01`, `TC-19` | Integration + E2E Test | موثق (Stage 0) |
| **REQ-002** | حساب نسبة الصلاحية المتبقية للتشغيلة تلقائياً مقارنة بالحد الأدنى المضبوط مركزياً | `Mandatory` | SRS / Master Prompt §8.1 | `regulatory` (Clearance) | `TC-01` | Unit + Integration Test | موثق (Stage 0) |
| **REQ-003** | تطبيق القرارات الرقابية (إفراج مؤقت / إفراج نهائي / رفض) على مستوى **التشغيلة** وليس الشحنة فقط | `Mandatory` | تقرير التحليل (القسم 2.1) | `regulatory` (Clearance) | `TC-01`, `TC-04` | Integration Test (State Machine) | موثق (Stage 0) |
| **REQ-004** | إدارة مستندات الشحنة وإصداراتها (`document_versions`) بحالات واضحة (غير مرفوع، مرفوع، قيد المراجعة، مقبول، مرفوض، استكمال) | `Mandatory` | SRS / تقرير التحليل (القسم 2.1، 4.3) | `regulatory` (Documents) | `TC-19` | Integration + File Magic Bytes Test | موثق (Stage 0) |
| **REQ-005** | تسجيل تاريخ قرارات الإفراج (`release_decisions`) كجدول إضافة فقط (`Append-Only`) دون فقدان القرارات السابقة | `Mandatory` | Master Prompt §4.1 / تقرير التحليل | `regulatory` (Clearance) | `TC-11`, `TC-17` | DB Privilege + Integration Test | موثق (Stage 0) |
| **REQ-006** | إنشاء سجل تحريز مستقل لكل تشغيلة (الكمية المحرزة، موقع التخزين، الأختام، صور التشميع) ودعم التحريز الجزئي | `Mandatory` | SRS / تقرير التحليل (القسم 2.2) | `regulatory` (Quarantine) | `TC-01`, `TC-04` | Integration Test | موثق (Stage 0) |
| **REQ-007** | سجل مستقل لحركات الأختام (`seal_movements` — Append-Only) يشمل التركيب والفك والسبب وصور الإثبات | `Mandatory` | Master Prompt §4.1 / تقرير التحليل | `regulatory` (Quarantine) | `TC-11` | DB Privilege + Integration Test | موثق (Stage 0) |
| **REQ-008** | سحب العينات وإصدار باركود للعينة وربطها بالمختبر وخصم كمية العينة من سجل التشغيلة | `Mandatory` | SRS / تقرير التحليل (القسم 2.2) | `regulatory` (Lab) + `inventory` | `TC-04`, `TC-19` | Integration Test | موثق (Stage 0) |
| **REQ-009** | دعم تعدد نتائج المختبر (`lab_results` — Append-Only): الفحص الأول، إعادة الفحص، الفحص التأكيدي | `Mandatory` | تقرير التحليل (القسم 2.2) | `regulatory` (Lab) | `TC-05` | Integration Test | موثق (Stage 0) |
| **REQ-010** | منع فك التحريز أو الإفراج النهائي قبل وصول نتيجة مختبر مطابقة واعتماد مدير الإدارة (Hard-Lock + Maker-Checker) | `Mandatory` | SRS / Master Prompt §5 | `regulatory` (Quarantine) | `TC-04`, `TC-05`, `TC-15` | Integration + Policy Test | موثق (Stage 0) |
| **REQ-011** | دفتر أستاذ حركات التشغيلة (`batch_ledger_transactions` — Append-Only) لحساب الرصيد المتاح ومنع تعديل أو حذف القيود | `Mandatory` | SRS / Master Prompt §4.1 | `inventory` (BatchLedger) | `TC-02`, `TC-11`, `TC-13` | DB Privilege + Trigger + Unit Test | موثق (Stage 0) |
| **REQ-012** | منع الرصيد السالب تحت الطلبات المتزامنة باستخدام `SELECT ... FOR UPDATE` و`CHECK` constraint والقيود العكسية (`reversal_of_id`) | `Derived` | Master Prompt §4.1 / تقرير التحليل | `inventory` (BatchLedger) | `TC-02`, `TC-13` | Concurrency Integration Test | موثق (Stage 0) |
| **REQ-013** | دورة تصاريح النقل بين المحافظات: طلب ← موافقة ← إصدار تصريح QR ← تأكيد مغادرة ← نقاط التفتيش ← تأكيد وصول ← إغلاق | `Mandatory` | SRS / تقرير التحليل (القسم 2.4) | `inventory` (Transit) | `TC-01`, `TC-02`, `TC-08`, `TC-09` | Integration + E2E Test | موثق (Stage 0) |
| **REQ-014** | منع نقل أي تشغيلة محرزة (`Hard-Lock`) أو كمية أكبر من الرصيد المتاح | `Mandatory` | SRS / تقرير التحليل (القسم 1.2، 2.4) | `inventory` (Transit) | `TC-01`, `TC-02` | Integration Test | موثق (Stage 0) |
| **REQ-015** | توقيع رموز QR بـ `HMAC-SHA256` مع دعم تدوير المفاتيح (`Key Versioning: kid`) والتحقق من الانتهاء والإلغاء من الخادم | `Derived` | Master Prompt §6 / تقرير التحليل | `inventory` (Transit) + `helpers` | `TC-08`, `TC-09`, `TC-19` | Unit + Integration Test | موثق (Stage 0) |
| **REQ-016** | إدارة ملفات المستودعات وزيارات التفتيش (GSP/GDP) مع محرك تقييم ديناميكي موزون (درجة + خطورة + بنود إلزامية) | `Mandatory` | SRS / تقرير التحليل (القسم 2.3) | `inspection` | `TC-14`, `TC-19` | Unit + Integration Test | موثق (Stage 0) |
| **REQ-017** | إدارة إشعارات الإجراءات التصحيحية (`CAPA`) من الإصدار والرد والأدلة حتى المراجعة واعتماد الإغلاق | `Mandatory` | SRS / تقرير التحليل (القسم 2.3) | `inspection` (CAPA) | `TC-14` | Integration Test | موثق (Stage 0) |
| **REQ-018** | الإيقاف التلقائي للمنشأة/المستودع عند انتهاء مهلة `CAPA` حرجة دون معالجة | `Proposed` | Master Prompt §1 / تقرير التحليل | `inspection` + `enforcement` | `TC-14` | Feature Flag + Integration Test (معلق لحين الاعتماد) | معلق (`Proposed`) |
| **REQ-019** | إدارة المخالفات والحظر الإداري (المؤقت والنهائي وبنطاق محدد: شركة/مستودع/تشغيلة/معاملة/منفذ) وأوامر الإتلاف وإعادة التصدير | `Mandatory` | SRS / تقرير التحليل (القسم 2.5) | `enforcement` | `TC-15` | Integration Test | موثق (Stage 0) |
| **REQ-020** | مسار الاعتراضات والتظلمات على المخالفات (`enforcement.violation_appeals`) | `Proposed` | Master Prompt §4 / تقرير التحليل | `enforcement` | `TC-15` | Integration Test (معلق لحين الاعتماد) | معلق (`Proposed`) |
| **REQ-021** | البوابات الأربع المنفصلة (`/control`, `/employees`, `/company`, `/branches`) بتصميم مخصص لكل بوابة ودعم `AR RTL` و`EN LTR` | `Mandatory` | SRS / Master Prompt §5, §7 | `app/(portals)` + `ui` | `TC-06`, `TC-19` | Playwright E2E + A11y Test | موثق (Stage 0) |
| **REQ-022** | نموذج الصلاحيات سداسي الأبعاد (`Execute, View, Edit, Approve, Export, User Admin`) وعزل البيانات (`company_id`, `port_id`, `branch_id`) | `Mandatory` | Master Prompt §5 / تقرير التحليل | `middleware` + `policies` | `TC-06`, `TC-07`, `TC-15` | Unit + Integration + IDOR Test | موثق (Stage 0) |
| **REQ-023** | الفصل الصارم بين المدير التقني (`sys_admin`) والمدير الرقابي: حظر اتخاذ أي قرار رقابي على المدير التقني | `Mandatory` | Master Prompt §5 | `policies` | `TC-16` | Automated Policy + API Test | موثق (Stage 0) |
| **REQ-024** | المصادقة المستقلة (`Argon2id` + HTTP-only Cookies + `TOTP 2FA`) وإدارة الجلسات وقفل الحساب التدريجي واستعادة كلمة المرور المحلية | `Derived` | Master Prompt §3, §6 | `services/auth` + `middleware` | `TC-06`, `TC-07` | Unit + Security Integration Test | موثق (Stage 0) |
| **REQ-025** | سجل التدقيق المقاوم للعبث (`audit.audit_logs` بـ `Hash Chaining` + `External Hash Checkpoints` + `npm run audit:verify`) | `Mandatory` | Master Prompt §6 / تقرير التحليل | `audit` + `scripts` | `TC-11`, `TC-17` | Automated Tamper Detection Test | موثق (Stage 0) |
| **REQ-026** | سجل تاريخ الحالات المركزي (`audit.status_histories`) واللقطات التاريخية (`JSONB Historical Snapshots`) للمستندات والتصاريح | `Derived` | Master Prompt §4.1 / تقرير التحليل | `audit` + `regulatory` + `inventory` | `TC-11` | Integration Test | موثق (Stage 0) |
| **REQ-027** | معمارية السجلات الموحدة (9 فئات مربوطة بـ `correlation_id`) ومعالجة الأخطاء الموحدة دون تسريب Stack Traces | `Derived` | Master Prompt §9 | `core/errors` + `audit` | `TC-21` | Unit + API Contract Test | موثق (Stage 0) |
| **REQ-028** | قواعد AJAX وTanStack Query: منع التكرار (`Idempotency-Key`)، حظر النجاح المسبق، وحفظ مسودات النماذج عند الفشل | `Mandatory` | Master Prompt §7.2 (Standard §9) | `ui` + `middleware` | `TC-03`, `TC-10` | Playwright E2E + API Test | موثق (Stage 0) |
| **REQ-029** | محرك العمل دون إنترنت للمفتش الميداني (`Offline-First Sync Engine`): تخزين مشفر `AES-GCM`، رفع مجزأ للصور، كشف وحل التعارضات (`base_version`) | `Mandatory` | SRS / Master Prompt §10.2 | `integration` + `ui/offline` | `TC-10`, `TC-20` | Sync Conflict & Idempotency Test | موثق (Stage 0) |
| **REQ-030** | التشغيل المحلي المستقل بالكامل دون إنترنت (`Zero External Runtime Calls`): خطوط وخرائط محلية، PDF محلي، Docker + `install-local.ps1` | `Mandatory` | Master Prompt §10.1 | `infra` + `ui` + `scripts` | `TC-19` | 14-Step Offline Operational Test | موثق (Stage 0) |
| **REQ-031** | النسخ الاحتياطي المتزامن والمشفر لقاعدة البيانات والملفات معاً + اختبار الاستعادة الفعلي (`scripts/test-restore.ts`) | `Mandatory` | Master Prompt §11.1 | `scripts` + `reporting` | `TC-12`, `TC-18` | Automated Backup & Restore Test | موثق (Stage 0) |
| **REQ-032** | العقد الموحد للتكاملات (`IExternalAdapter`) ونظام الإشعارات متعدد القنوات وطابور المهام مع `pg_try_advisory_lock` و`DLQ` | `Derived` | Master Prompt §8.2, §8.3, §9.3 | `integrations` + `jobs` + `reporting` | `TC-12` | Unit + Integration + Retry/DLQ Test | موثق (Stage 0) |
| **REQ-033** | فرض الحدود المعمارية آلياً (`eslint-plugin-boundaries` + `dependency-cruiser` + `TS strict`) واختبار الأداء (`P95 < 500ms`) | `Derived` | Master Prompt §2.2, §9.3 | `tooling` + `tests/load` | `TC-21` | `npm run lint:arch` + k6 Load Test | موثق (Stage 0) |
| **REQ-034** | التفتيش على المصانع المحلية (GMP)، الأدوية المخدرة والمؤثرات العقلية، سحب التشغيلات بعد التداول (Drug Recall)، والرقابة السعرية | `Out of Scope` | Master Prompt §1 / تقرير التحليل (القسم 8) | N/A | N/A | توثيق الاستثناء الرسمي | خارج النطاق |
| **REQ-035** | نقطة خصم الكمية من رصيد التشغيلة في دورة النقل (عند إصدار التصريح كحجز `RESERVED` أم عند تأكيد المغادرة) | `Pending` | تقرير التحليل (القسم 2.4) | `inventory` (BatchLedger) | `TC-02`, `TC-13` | مراجعة `docs/OPEN_QUESTIONS.md` (`OQ-01`) | معلق (`Pending`) |
| **REQ-036** | حدود صلاحيات الاعتماد التفصيلية (هل يتطلب فك التحريز توقيع مدير الإدارة فقط أم مدير عام أيضاً فوق حد كمي معين) | `Pending` | Master Prompt §1 / تقرير التحليل | `policies` + `regulatory` | `TC-15` | مراجعة `docs/OPEN_QUESTIONS.md` (`OQ-04`) | معلق (`Pending`) |

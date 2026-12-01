# سجل الإصدارات — CHANGELOG

## [1.0.0] — 2026-12-01
* **المرحلة 0:** تحليل المتطلبات، مصفوفة `RTM`، `OPEN_QUESTIONS`، `RBAC_MATRIX`، `STANDARD_COMPLIANCE`، وسجلات `ADR-001..004`.
* **المرحلة 1:** معمارية Modular Monolith مع فرض الحدود آلياً (`eslint-plugin-boundaries` + `dependency-cruiser`)، قاعدة بيانات PostgreSQL 16 (8 مخططات منطقية)، أدوار `sbdma_app`/`sbdma_migrator` وحماية `Append-Only`، المصادقة المستقلة (`Argon2id` + `TOTP 2FA`)، والسياسات الأمنية (`TC-16`).
* **المرحلة 2:** المحرك الرقابي الأساسي، دفتر أستاذ التشغيلات بـ `SELECT ... FOR UPDATE`، الحجر والمختبر (`Hard-Lock`)، تصاريح النقل و`QR HMAC-SHA256` مع `Key Versioning`، وسجل التدقيق `Hash Chained` (`TC-17`).
* **المرحلة 3:** محرك تقييم التفتيش الموزون (GSP/GDP) و`CAPA`، الإنفاذ والحظر الإداري، التكاملات الموحدة (`IExternalAdapter`)، التخزين المحلي (`Magic Bytes`)، طابور المهام مع `DLQ`، ومحرك المزامنة الميدانية `Offline-First` (`TC-10`, `TC-20`).
* **المرحلة 4:** البوابات الأربع (`/control`, `/employees`, `/company`, `/branches`)، محرك الثيمات (`Light/Dark/High-Contrast`)، وقواعد العمليات الديناميكية (`Idempotency-Key` + حفظ المسودات) بدون أي CDN خارجي.
* **المرحلة 5:** حزمة التشغيل المحلي المستقل (`Dockerfile`, `docker-compose.yml`, `scripts/install-local.ps1`)، النسخ الاحتياطي المشفر واختبار الاستعادة (`scripts/backup.ts`, `scripts/test-restore.ts`)، وحزمة التوثيق النهائية.

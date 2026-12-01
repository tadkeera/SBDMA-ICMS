# مخطط قاعدة البيانات — Database Schema Documentation (Stage 1)

**المحرك:** PostgreSQL 16 LTS  
**ORM:** Prisma (`multiSchema`)  
**الملفات:** `prisma/schema.prisma`, `prisma/sql/001_roles_and_append_only_guards.sql`, `prisma/seed.ts`

## المخططات المنطقية الثمانية (`8 Logical Schemas`)
1. **`core`**: `governorates`, `branches`, `ports`, `companies`, `warehouses`, `drug_catalog`, `roles`, `permissions`, `role_permissions`, `users`, `user_permissions`, `user_sessions`, `system_settings`.
2. **`regulatory`**: `import_shipments`, `shipment_items`, `shipment_batches`, `port_inspections`, `shipment_documents`, `document_versions`, `release_decisions` *(Append-Only)*, `quarantine_records`, `seal_movements` *(Append-Only)*, `lab_samples`, `lab_results` *(Append-Only)*, `quarantine_release_requests`.
3. **`inventory`**: `batch_ledger_transactions` *(Append-Only + CHECK >= 0)*, `transit_permits`, `transit_permit_items`, `transit_checkpoints`, `checkpoint_verifications`.
4. **`inspection`**: `inspection_checklists`, `checklist_categories`, `checklist_items`, `warehouse_inspections`, `inspection_answers`, `capa_notices`, `capa_responses`.
5. **`enforcement`**: `violations`, `violation_appeals`, `administrative_holds`, `disposal_orders`, `disposal_committee_members`, `re_export_orders`.
6. **`integration`**: `integration_configs`, `integration_logs`, `webhook_events`, `offline_sync_batches`, `offline_sync_conflicts`.
7. **`audit`**: `audit_logs` *(Append-Only Hash Chained)*, `status_histories` *(Append-Only)*, `hash_checkpoints`, `security_logs`, `login_logs`, `activity_logs`, `api_logs`, `error_logs`.
8. **`reporting`**: `notification_templates`, `notification_preferences`, `notification_logs`, `scheduled_jobs`, `cron_job_logs`, `dead_letter_jobs`, `report_jobs`, `report_exports`.

## ضوابط سلامة البيانات
* فصل حساب التطبيق `sbdma_app` (بدون `SUPERUSER`) عن حساب الترحيلات `sbdma_migrator`.
* تنفيذ `REVOKE UPDATE, DELETE` وTriggers حامية على الجداول الـ 6 الإضافية فقط (`Append-Only`).
* قيد `CHECK (balance_after >= 0)` على `inventory.batch_ledger_transactions` و`CHECK (available_balance >= 0)` على `regulatory.shipment_batches`.

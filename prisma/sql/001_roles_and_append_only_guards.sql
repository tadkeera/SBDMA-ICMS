-- =============================================================================
-- SBDMA-ICMS — PostgreSQL 16 Least-Privilege Roles & Append-Only Guards
-- Run with sbdma_migrator / database owner after initial Prisma migration.
-- =============================================================================

-- 1. Create Least-Privilege Application Role (non-SUPERUSER)
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'sbdma_app') THEN
    CREATE ROLE sbdma_app LOGIN PASSWORD 'CHANGE_ME_STRONG_PASSWORD' NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;
END
$$;

-- 2. Grant schema usage to sbdma_app
GRANT USAGE ON SCHEMA core, regulatory, inventory, inspection, enforcement, integration, audit, reporting TO sbdma_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA core, regulatory, inventory, inspection, enforcement, integration, audit, reporting TO sbdma_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA core, regulatory, inventory, inspection, enforcement, integration, audit, reporting TO sbdma_app;

-- 3. STRICTLY APPEND-ONLY TABLES: REVOKE UPDATE & DELETE from sbdma_app
REVOKE UPDATE, DELETE ON TABLE inventory.batch_ledger_transactions FROM sbdma_app;
REVOKE UPDATE, DELETE ON TABLE audit.audit_logs FROM sbdma_app;
REVOKE UPDATE, DELETE ON TABLE audit.status_histories FROM sbdma_app;
REVOKE UPDATE, DELETE ON TABLE regulatory.release_decisions FROM sbdma_app;
REVOKE UPDATE, DELETE ON TABLE regulatory.lab_results FROM sbdma_app;
REVOKE UPDATE, DELETE ON TABLE regulatory.seal_movements FROM sbdma_app;

-- 4. Protective Database Trigger preventing UPDATE/DELETE on Append-Only tables
CREATE OR REPLACE FUNCTION audit.prevent_append_only_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'Append-Only violation: % is forbidden on %.%', TG_OP, TG_TABLE_SCHEMA, TG_TABLE_NAME
    USING ERRCODE = '42501';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_no_mutate_batch_ledger ON inventory.batch_ledger_transactions;
CREATE TRIGGER trg_no_mutate_batch_ledger
  BEFORE UPDATE OR DELETE ON inventory.batch_ledger_transactions
  FOR EACH ROW EXECUTE FUNCTION audit.prevent_append_only_mutation();

DROP TRIGGER IF EXISTS trg_no_mutate_audit_logs ON audit.audit_logs;
CREATE TRIGGER trg_no_mutate_audit_logs
  BEFORE UPDATE OR DELETE ON audit.audit_logs
  FOR EACH ROW EXECUTE FUNCTION audit.prevent_append_only_mutation();

DROP TRIGGER IF EXISTS trg_no_mutate_status_histories ON audit.status_histories;
CREATE TRIGGER trg_no_mutate_status_histories
  BEFORE UPDATE OR DELETE ON audit.status_histories
  FOR EACH ROW EXECUTE FUNCTION audit.prevent_append_only_mutation();

DROP TRIGGER IF EXISTS trg_no_mutate_release_decisions ON regulatory.release_decisions;
CREATE TRIGGER trg_no_mutate_release_decisions
  BEFORE UPDATE OR DELETE ON regulatory.release_decisions
  FOR EACH ROW EXECUTE FUNCTION audit.prevent_append_only_mutation();

DROP TRIGGER IF EXISTS trg_no_mutate_lab_results ON regulatory.lab_results;
CREATE TRIGGER trg_no_mutate_lab_results
  BEFORE UPDATE OR DELETE ON regulatory.lab_results
  FOR EACH ROW EXECUTE FUNCTION audit.prevent_append_only_mutation();

DROP TRIGGER IF EXISTS trg_no_mutate_seal_movements ON regulatory.seal_movements;
CREATE TRIGGER trg_no_mutate_seal_movements
  BEFORE UPDATE OR DELETE ON regulatory.seal_movements
  FOR EACH ROW EXECUTE FUNCTION audit.prevent_append_only_mutation();

-- 5. Non-negative balance CHECK constraint on Batch Ledger & Shipment Batches
ALTER TABLE inventory.batch_ledger_transactions
  DROP CONSTRAINT IF EXISTS chk_batch_ledger_non_negative_balance;
ALTER TABLE inventory.batch_ledger_transactions
  ADD CONSTRAINT chk_batch_ledger_non_negative_balance CHECK (balance_after >= 0);

ALTER TABLE regulatory.shipment_batches
  DROP CONSTRAINT IF EXISTS chk_shipment_batch_non_negative_balance;
ALTER TABLE regulatory.shipment_batches
  ADD CONSTRAINT chk_shipment_batch_non_negative_balance CHECK (available_balance >= 0);

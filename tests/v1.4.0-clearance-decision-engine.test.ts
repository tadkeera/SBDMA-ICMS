import { describe, expect, it } from 'vitest';
import { BusinessRuleError } from '@/core/errors/AppError';
import { ClearanceDecisionEngineService } from '@/services/clearance-decision-engine.service';

describe('v1.4.0 — Ports & Clearance Decision Engine (Batch-Level & Mixed Decisions)', () => {
  const engine = new ClearanceDecisionEngineService();

  it('allows TEMPORARY_RELEASE from UNDER_INSPECTION and returns an immutable record', () => {
    const rec = engine.evaluateBatchDecision({
      batchId: 'B-1001',
      currentStatus: 'UNDER_INSPECTION',
      decision: 'TEMPORARY_RELEASE',
      decidedById: 2n,
      reasonAr: 'إفراج مؤقت تحت التحريز لحين صدور نتيجة المختبر',
      coaVerified: true,
      coldChainCompliant: true,
      shelfLifeCompliant: true,
      labPassedOrExempt: false,
    });
    expect(rec.newStatus).toBe('TEMPORARY_RELEASE');
    expect(Object.isFrozen(rec)).toBe(true);
  });

  it('blocks FINAL_RELEASE when CoA, Cold Chain, Shelf-Life, or Lab is not compliant', () => {
    expect(() =>
      engine.evaluateBatchDecision({
        batchId: 'B-1002',
        currentStatus: 'TEMPORARY_RELEASE',
        decision: 'FINAL_RELEASE',
        decidedById: 2n,
        reasonAr: 'طلب إفراج نهائي',
        coaVerified: true,
        coldChainCompliant: false,
        shelfLifeCompliant: true,
        labPassedOrExempt: true,
      }),
    ).toThrow(BusinessRuleError);
  });

  it('prevents invalid state transitions (e.g., re-releasing a REJECTED batch)', () => {
    expect(() =>
      engine.evaluateBatchDecision({
        batchId: 'B-1003',
        currentStatus: 'REJECTED',
        decision: 'FINAL_RELEASE',
        decidedById: 2n,
        reasonAr: 'محاولة إعادة إفراج',
        coaVerified: true,
        coldChainCompliant: true,
        shelfLifeCompliant: true,
        labPassedOrExempt: true,
      }),
    ).toThrow(BusinessRuleError);
  });

  it('accurately aggregates mixed batch decisions within a single shipment', () => {
    expect(engine.aggregateShipmentStatus(['FINAL_RELEASE', 'TEMPORARY_RELEASE', 'REJECTED'])).toBe('PARTIALLY_RELEASED');
    expect(engine.aggregateShipmentStatus(['FINAL_RELEASE', 'FINAL_RELEASE'])).toBe('FULLY_RELEASED');
    expect(engine.aggregateShipmentStatus(['REJECTED', 'REJECTED'])).toBe('FULLY_REJECTED');
  });
});

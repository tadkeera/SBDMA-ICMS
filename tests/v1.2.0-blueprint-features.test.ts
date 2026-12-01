import { describe, expect, it } from 'vitest';
import { BusinessRuleError } from '@/core/errors/AppError';
import { ColdChainAndLabService } from '@/services/cold-chain-and-lab.service';

describe('v1.2.0 — Blueprint Regulatory Controls (Cold Chain, Blind Lab Barcode & Fee Gate)', () => {
  const service = new ColdChainAndLabService();

  it('requires Data Logger for cold-chain shipments and triggers alert on temperature excursion', () => {
    expect(() =>
      service.verifyColdChain({
        requiresColdChain: true,
        minTempC: 2,
        maxTempC: 8,
        dataLoggerFileUploaded: false,
      }),
    ).toThrow(BusinessRuleError);

    const excursion = service.verifyColdChain({
      requiresColdChain: true,
      minTempC: 2,
      maxTempC: 8,
      recordedMinTempC: 3,
      recordedMaxTempC: 12.5,
      dataLoggerFileUploaded: true,
    });
    expect(excursion.compliant).toBe(false);
    expect(excursion.alertTriggered).toBe(true);

    const safe = service.verifyColdChain({
      requiresColdChain: true,
      minTempC: 2,
      maxTempC: 8,
      recordedMinTempC: 2.5,
      recordedMaxTempC: 7.4,
      dataLoggerFileUploaded: true,
    });
    expect(safe.compliant).toBe(true);
    expect(safe.alertTriggered).toBe(false);
  });

  it('generates blind anonymized lab sample barcode with no company identifier', () => {
    const code = service.generateBlindLabBarcode(2026);
    expect(code).toMatch(/^SBDMA-LAB-2026-[0-9A-F]{8}$/);
  });

  it('enforces fee payment verification gate when enabled', () => {
    expect(() => service.assertFeePaidIfRequired(true, null)).toThrow(BusinessRuleError);
    expect(() => service.assertFeePaidIfRequired(true, 'REC-2026-881')).not.toThrow();
    expect(() => service.assertFeePaidIfRequired(false, null)).not.toThrow();
  });
});

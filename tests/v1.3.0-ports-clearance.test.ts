import { describe, expect, it } from 'vitest';
import { PortsClearanceService } from '@/services/ports-clearance.service';

describe('v1.3.0 — Ports & Clearance Module (Manual Import Permit Verification)', () => {
  const service = new PortsClearanceService();

  it('detects unlisted products, excess quantities, and expired permits without ever auto-approving', () => {
    const res = service.verifyShipmentAgainstManualPermit({
      permitExpiryDate: new Date('2026-01-01T00:00:00Z'),
      arrivalDate: new Date('2026-06-01T00:00:00Z'),
      authorizedProducts: [{ drugCatalogId: 10n, authorizedQuantity: 500 }],
      shipmentProducts: [
        { drugCatalogId: 10n, declaredQuantity: 750 },
        { drugCatalogId: 99n, declaredQuantity: 100 },
      ],
    });

    expect(res.matchesPermit).toBe(false);
    expect(res.autoApprovesShipment).toBe(false);
    expect(res.discrepancies.map((d) => d.type)).toEqual([
      'PERMIT_EXPIRED',
      'EXCESS_QUANTITY',
      'UNLISTED_PRODUCT',
    ]);
  });

  it('passes compliant shipment verification while still keeping autoApprovesShipment = false', () => {
    const res = service.verifyShipmentAgainstManualPermit({
      permitExpiryDate: new Date('2027-01-01T00:00:00Z'),
      arrivalDate: new Date('2026-06-01T00:00:00Z'),
      authorizedProducts: [{ drugCatalogId: 10n, authorizedQuantity: 500 }],
      shipmentProducts: [{ drugCatalogId: 10n, declaredQuantity: 500 }],
    });

    expect(res.matchesPermit).toBe(true);
    expect(res.autoApprovesShipment).toBe(false);
    expect(res.discrepancies).toHaveLength(0);
  });
});

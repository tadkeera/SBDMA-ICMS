export interface PermitAuthorizedProduct {
  drugCatalogId: bigint;
  authorizedQuantity: number;
}

export interface ShipmentProductEntry {
  drugCatalogId: bigint;
  declaredQuantity: number;
}

export interface PermitDiscrepancy {
  drugCatalogId: string;
  type: 'UNLISTED_PRODUCT' | 'EXCESS_QUANTITY' | 'PERMIT_EXPIRED';
  messageAr: string;
  messageEn: string;
}

export interface ManualPermitVerificationResult {
  matchesPermit: boolean;
  autoApprovesShipment: false; // Section 5.F: Permit receipt NEVER auto-approves shipment
  discrepancies: PermitDiscrepancy[];
}

export class PortsClearanceService {
  /**
   * Section 5.D & 5.F:
   * Compares registered shipment products/quantities against manually entered Import Permit limits.
   * Explicitly never auto-approves the shipment.
   */
  verifyShipmentAgainstManualPermit(params: {
    permitExpiryDate: Date;
    arrivalDate: Date;
    authorizedProducts: PermitAuthorizedProduct[];
    shipmentProducts: ShipmentProductEntry[];
  }): ManualPermitVerificationResult {
    const discrepancies: PermitDiscrepancy[] = [];

    if (params.permitExpiryDate.getTime() < params.arrivalDate.getTime()) {
      discrepancies.push({
        drugCatalogId: 'ALL',
        type: 'PERMIT_EXPIRED',
        messageAr: 'إذن الاستيراد منتهي الصلاحية بتاريخ وصول الشحنة',
        messageEn: 'Import permit expired prior to shipment arrival date',
      });
    }

    const authMap = new Map<string, number>();
    for (const p of params.authorizedProducts) {
      authMap.set(p.drugCatalogId.toString(), p.authorizedQuantity);
    }

    for (const item of params.shipmentProducts) {
      const key = item.drugCatalogId.toString();
      const allowedQty = authMap.get(key);
      if (allowedQty === undefined) {
        discrepancies.push({
          drugCatalogId: key,
          type: 'UNLISTED_PRODUCT',
          messageAr: `الصنف (${key}) غير مدرج في إذن الاستيراد`,
          messageEn: `Product (${key}) is not listed in the import permit`,
        });
      } else if (item.declaredQuantity > allowedQty) {
        discrepancies.push({
          drugCatalogId: key,
          type: 'EXCESS_QUANTITY',
          messageAr: `الكمية الواردة (${item.declaredQuantity}) تتجاوز الكمية المصرح بها (${allowedQty})`,
          messageEn: `Declared quantity (${item.declaredQuantity}) exceeds authorized limit (${allowedQty})`,
        });
      }
    }

    return {
      matchesPermit: discrepancies.length === 0,
      autoApprovesShipment: false,
      discrepancies,
    };
  }
}

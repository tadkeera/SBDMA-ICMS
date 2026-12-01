import crypto from 'crypto';
import { BusinessRuleError } from '@/core/errors/AppError';

export interface ColdChainCheckInput {
  requiresColdChain: boolean;
  minTempC: number;
  maxTempC: number;
  recordedMinTempC?: number;
  recordedMaxTempC?: number;
  dataLoggerFileUploaded: boolean;
}

export interface ColdChainCheckResult {
  compliant: boolean;
  alertTriggered: boolean;
  reason?: string;
}

export class ColdChainAndLabService {
  /**
   * Blueprint §2.1: Mandatory Cold Chain Data Logger verification for refrigerated drugs.
   * Default safe range: 2°C to 8°C.
   */
  verifyColdChain(input: ColdChainCheckInput): ColdChainCheckResult {
    if (!input.requiresColdChain) {
      return { compliant: true, alertTriggered: false };
    }

    if (!input.dataLoggerFileUploaded) {
      throw new BusinessRuleError(
        'COLD_CHAIN_LOGGER_REQUIRED',
        'ملف قراءة جهاز تتبع الحرارة (Data Logger) إجباري للشحنات المبردة',
        'Cold-chain Data Logger report is mandatory for refrigerated shipments',
      );
    }

    if (
      input.recordedMinTempC === undefined ||
      input.recordedMaxTempC === undefined
    ) {
      throw new BusinessRuleError(
        'COLD_CHAIN_TEMPS_REQUIRED',
        'يجب تسجيل درجة الحرارة الدنيا والقصوى المسجلة للشحنة المبردة',
        'Recorded min and max temperatures are required for cold-chain verification',
      );
    }

    const outOfRange =
      input.recordedMinTempC < input.minTempC || input.recordedMaxTempC > input.maxTempC;

    if (outOfRange) {
      return {
        compliant: false,
        alertTriggered: true,
        reason: `TEMP_EXCURSION_${input.recordedMinTempC}C_TO_${input.recordedMaxTempC}C`,
      };
    }

    return { compliant: true, alertTriggered: false };
  }

  /**
   * Blueprint §2.2: Generates a blind, anonymized laboratory sample barcode
   * containing NO company/importer name to guarantee lab impartiality.
   */
  generateBlindLabBarcode(year: number = new Date().getFullYear()): string {
    const randomPart = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `SBDMA-LAB-${year}-${randomPart}`;
  }

  /**
   * Blueprint §1: Fee payment gate before issuing final release or transit permit.
   */
  assertFeePaidIfRequired(requireFeeVerification: boolean, feeReceiptNumber?: string | null): void {
    if (requireFeeVerification && (!feeReceiptNumber || feeReceiptNumber.trim().length < 3)) {
      throw new BusinessRuleError(
        'FEE_PAYMENT_REQUIRED',
        'لا يمكن إصدار الوثيقة النهائية قبل التحقق من سداد الرسوم المقررة',
        'Fee payment verification is required before issuing final regulatory document',
      );
    }
  }
}

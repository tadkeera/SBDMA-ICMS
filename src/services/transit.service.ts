import { getEnv } from '@/config/env';
import type { TransitStatus } from '@/core/state-machines/batch.state-machine';
import { signQrPayload, verifyQrPayload } from '@/helpers/crypto';

export interface TransitPermitQrRecord {
  permitNumber: string;
  status: TransitStatus;
  qrKeyVersion: string;
  qrSignature: string;
  expiresAt: Date;
  destGovernorateId: bigint;
}

export interface QrVerificationResponse {
  valid: boolean;
  status: 'VALID' | 'EXPIRED' | 'CANCELLED' | 'INVALID_SIGNATURE';
  permitNumber: string;
  messageAr: string;
  messageEn: string;
}

export class TransitService {
  private getKeysMap(): Record<string, string> {
    const env = getEnv();
    return JSON.parse(env.QR_HMAC_KEYS_JSON) as Record<string, string>;
  }

  buildQrPayload(permitNumber: string, destGovernorateId: bigint, expiresAtIso: string): string {
    return `${permitNumber}|${destGovernorateId.toString()}|${expiresAtIso}`;
  }

  signPermitQr(
    permitNumber: string,
    destGovernorateId: bigint,
    expiresAt: Date,
    keyVersion?: string,
  ): { keyVersion: string; signature: string; payload: string } {
    const env = getEnv();
    const activeKid = keyVersion ?? env.QR_ACTIVE_KEY_ID;
    const payload = this.buildQrPayload(permitNumber, destGovernorateId, expiresAt.toISOString());
    const signature = signQrPayload(payload, activeKid, this.getKeysMap());
    return { keyVersion: activeKid, signature, payload };
  }

  /**
   * TC-08 & TC-09: Server-side QR verification with Key Versioning, Expiry & Cancellation checks.
   */
  verifyPermitQr(
    permit: TransitPermitQrRecord,
    presentedSignature: string,
    presentedKeyVersion: string,
    now: Date = new Date(),
  ): QrVerificationResponse {
    const payload = this.buildQrPayload(
      permit.permitNumber,
      permit.destGovernorateId,
      permit.expiresAt.toISOString(),
    );

    const signatureOk = verifyQrPayload(
      payload,
      presentedKeyVersion,
      presentedSignature,
      this.getKeysMap(),
    );

    if (!signatureOk || presentedSignature !== permit.qrSignature) {
      return {
        valid: false,
        status: 'INVALID_SIGNATURE',
        permitNumber: permit.permitNumber,
        messageAr: 'توقيع رمز QR غير صالح أو مزور',
        messageEn: 'Invalid or forged QR signature',
      };
    }

    // TC-09: Cancelled permit
    if (permit.status === 'CANCELLED') {
      return {
        valid: false,
        status: 'CANCELLED',
        permitNumber: permit.permitNumber,
        messageAr: 'تم إلغاء تصريح النقل هذا ولا يجوز استخدامه',
        messageEn: 'This transit permit has been cancelled',
      };
    }

    // TC-08: Expired permit
    if (permit.expiresAt.getTime() <= now.getTime()) {
      return {
        valid: false,
        status: 'EXPIRED',
        permitNumber: permit.permitNumber,
        messageAr: 'انتهت صلاحية تصريح النقل هذا',
        messageEn: 'This transit permit has expired',
      };
    }

    return {
      valid: true,
      status: 'VALID',
      permitNumber: permit.permitNumber,
      messageAr: 'تصريح النقل سارٍ ومعتمد',
      messageEn: 'Transit permit is valid and active',
    };
  }
}

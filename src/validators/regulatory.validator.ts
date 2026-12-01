import { z } from 'zod';

export const createShipmentInputSchema = z.object({
  shipmentNumber: z.string().trim().min(3).max(60),
  importPermitNumber: z.string().trim().min(3).max(80),
  companyId: z.coerce.bigint(),
  portId: z.coerce.bigint(),
  arrivalDate: z.coerce.date(),
  coldChainCompliant: z.boolean().optional(),
  items: z
    .array(
      z.object({
        drugCatalogId: z.coerce.bigint(),
        totalQuantity: z.number().positive(),
        unit: z.string().trim().min(1).max(40),
        batches: z
          .array(
            z.object({
              batchNumber: z.string().trim().min(2).max(80),
              manufactureDate: z.coerce.date(),
              expiryDate: z.coerce.date(),
              importedQuantity: z.number().positive(),
            }),
          )
          .min(1),
      }),
    )
    .min(1),
});

export type CreateShipmentInput = z.infer<typeof createShipmentInputSchema>;

export const releaseDecisionInputSchema = z.object({
  decisionType: z.enum(['CONDITIONAL_QUARANTINE', 'FINAL_RELEASE', 'REJECTED']),
  quantity: z.number().positive(),
  reason: z.string().max(1000).optional(),
});

export type ReleaseDecisionInput = z.infer<typeof releaseDecisionInputSchema>;

export const verifyQrInputSchema = z.object({
  permitNumber: z.string().trim().min(3).max(60),
  signature: z.string().trim().min(32).max(128),
  keyVersion: z.string().trim().min(1).max(20),
  checkpointId: z.coerce.bigint(),
  notes: z.string().max(500).optional(),
});

export type VerifyQrInput = z.infer<typeof verifyQrInputSchema>;

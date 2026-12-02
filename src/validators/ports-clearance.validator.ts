import { z } from 'zod';

export const DOCUMENT_RECEIVING_STATUSES = [
  'EXPECTED',
  'RECEIVED',
  'PARTIALLY_RECEIVED',
  'UNDER_REVIEW',
  'COMPLETE',
  'MISSING_DOCUMENTS',
  'REQUIRES_ADDITIONAL_DOCUMENTS',
  'REJECTED_INCOMPLETE',
] as const;

export const registerPhysicalReceiptSchema = z.object({
  importPermitNumber: z.string().trim().min(3).max(80),
  permitIssueDate: z.coerce.date(),
  permitExpiryDate: z.coerce.date(),
  companyId: z.coerce.bigint(),
  importDeptRefNumber: z.string().trim().max(80).optional(),
  physicalRefNumber: z.string().trim().min(2).max(80),
  deliveringDepartment: z.string().trim().min(2).max(150).default('إدارة الاستيراد والتموين'),
  receivedDate: z.coerce.date(),
  documentCount: z.number().int().positive(),
  documentCategories: z.array(z.string().trim().min(2)).min(1),
  documentCondition: z.enum(['INTACT', 'DAMAGED', 'PARTIAL']),
  receivingStatus: z.enum(DOCUMENT_RECEIVING_STATUSES).default('RECEIVED'),
  notes: z.string().max(1000).optional(),
});

export type RegisterPhysicalReceiptInput = z.infer<typeof registerPhysicalReceiptSchema>;

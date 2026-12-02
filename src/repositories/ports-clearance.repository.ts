import { prisma } from './prisma.client';
import type { RegisterPhysicalReceiptInput } from '@/validators/ports-clearance.validator';

export interface PhysicalReceiptDto {
  id: string;
  importPermitNumber: string;
  companyId: string;
  physicalRefNumber: string;
  deliveringDepartment: string;
  documentCount: number;
  receivingStatus: string;
  sourceMode: string;
  receivedDate: string;
}

export class PortsClearanceRepository {
  async listReceipts(params: {
    page: number;
    pageSize: number;
  }): Promise<{ items: PhysicalReceiptDto[]; total: number }> {
    const [rows, total] = await Promise.all([
      prisma.importDocumentReceipt.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
      }),
      prisma.importDocumentReceipt.count(),
    ]);

    return {
      total,
      items: rows.map((r) => ({
        id: r.id.toString(),
        importPermitNumber: r.importPermitNumber,
        companyId: r.companyId.toString(),
        physicalRefNumber: r.physicalRefNumber,
        deliveringDepartment: r.deliveringDepartment,
        documentCount: r.documentCount,
        receivingStatus: r.receivingStatus,
        sourceMode: r.sourceMode,
        receivedDate: r.receivedDate.toISOString(),
      })),
    };
  }

  async createReceipt(
    input: RegisterPhysicalReceiptInput,
    receivingOfficerId: bigint,
  ): Promise<PhysicalReceiptDto> {
    const created = await prisma.importDocumentReceipt.create({
      data: {
        importPermitNumber: input.importPermitNumber,
        permitIssueDate: input.permitIssueDate,
        permitExpiryDate: input.permitExpiryDate,
        companyId: input.companyId,
        importDeptRefNumber: input.importDeptRefNumber,
        physicalRefNumber: input.physicalRefNumber,
        deliveringDepartment: input.deliveringDepartment,
        receivedDate: input.receivedDate,
        receivingOfficerId,
        documentCount: input.documentCount,
        documentCategoriesJson: input.documentCategories,
        documentCondition: input.documentCondition,
        receivingStatus: input.receivingStatus,
        sourceMode: 'MANUAL_HARDCOPY',
        notes: input.notes,
      },
    });

    return {
      id: created.id.toString(),
      importPermitNumber: created.importPermitNumber,
      companyId: created.companyId.toString(),
      physicalRefNumber: created.physicalRefNumber,
      deliveringDepartment: created.deliveringDepartment,
      documentCount: created.documentCount,
      receivingStatus: created.receivingStatus,
      sourceMode: created.sourceMode,
      receivedDate: created.receivedDate.toISOString(),
    };
  }
}

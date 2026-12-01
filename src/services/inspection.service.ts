export interface ChecklistAnswerInput {
  itemCode: string;
  maxScore: number;
  earnedScore: number;
  severity: 'CRITICAL' | 'MAJOR' | 'MINOR';
  isMandatory: boolean;
  compliant: boolean;
}

export interface InspectionEvaluationResult {
  percentageScore: number;
  hasCriticalFailure: boolean;
  failedMandatoryItems: string[];
  outcome: 'PASSED' | 'CONDITIONAL_CAPA' | 'FAILED_CRITICAL';
}

export interface CapaOverdueActionResult {
  escalatedToDirector: boolean;
  autoSuspended: boolean;
  reason: string;
}

export class InspectionService {
  /**
   * Weighted GSP/GDP Evaluation Engine:
   * A warehouse scoring >= 90% still fails if any CRITICAL or mandatory item is non-compliant.
   */
  evaluateInspection(
    answers: ChecklistAnswerInput[],
    passThresholdPct = 80,
  ): InspectionEvaluationResult {
    const totalMax = answers.reduce((sum, a) => sum + a.maxScore, 0);
    const totalEarned = answers.reduce((sum, a) => sum + a.earnedScore, 0);
    const percentageScore = totalMax > 0 ? Number(((totalEarned / totalMax) * 100).toFixed(2)) : 0;

    const hasCriticalFailure = answers.some((a) => a.severity === 'CRITICAL' && !a.compliant);
    const failedMandatoryItems = answers
      .filter((a) => a.isMandatory && !a.compliant)
      .map((a) => a.itemCode);

    if (hasCriticalFailure || failedMandatoryItems.length > 0) {
      return {
        percentageScore,
        hasCriticalFailure,
        failedMandatoryItems,
        outcome: 'FAILED_CRITICAL',
      };
    }

    if (percentageScore < passThresholdPct) {
      return {
        percentageScore,
        hasCriticalFailure: false,
        failedMandatoryItems: [],
        outcome: 'CONDITIONAL_CAPA',
      };
    }

    return {
      percentageScore,
      hasCriticalFailure: false,
      failedMandatoryItems: [],
      outcome: 'PASSED',
    };
  }

  /**
   * TC-14: Overdue Critical CAPA handler.
   * Respects Proposed PR-01 feature flag (`feature.capa_auto_suspend`).
   */
  evaluateOverdueCriticalCapa(params: {
    severity: 'CRITICAL' | 'MAJOR' | 'MINOR';
    dueDate: Date;
    status: string;
    autoSuspendFeatureEnabled: boolean;
    now?: Date;
  }): CapaOverdueActionResult {
    const now = params.now ?? new Date();
    const isOverdue = params.status !== 'CLOSED' && params.dueDate.getTime() < now.getTime();

    if (!isOverdue || params.severity !== 'CRITICAL') {
      return { escalatedToDirector: false, autoSuspended: false, reason: 'NOT_OVERDUE_CRITICAL' };
    }

    return {
      escalatedToDirector: true,
      autoSuspended: params.autoSuspendFeatureEnabled,
      reason: params.autoSuspendFeatureEnabled
        ? 'OVERDUE_CRITICAL_CAPA_AUTO_SUSPENDED'
        : 'OVERDUE_CRITICAL_CAPA_ESCALATED_ONLY',
    };
  }
}

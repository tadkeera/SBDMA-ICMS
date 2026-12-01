export interface AdvisoryLockProvider {
  tryAcquire(lockKey: string): Promise<boolean>;
  release(lockKey: string): Promise<void>;
}

export interface DeadLetterStore {
  push(jobName: string, payload: Record<string, unknown>, errorText: string): Promise<void>;
}

export interface JobRunResult {
  status: 'SUCCESS' | 'SKIPPED_LOCKED' | 'MOVED_TO_DLQ';
  attempts: number;
}

export class ReliableJobRunner {
  constructor(
    private readonly lockProvider: AdvisoryLockProvider,
    private readonly dlqStore: DeadLetterStore,
  ) {}

  /**
   * Prevents concurrent duplicate execution via advisory lock (pg_try_advisory_lock in PG)
   * and routes exhausted jobs to reporting.dead_letter_jobs.
   */
  async runJob(
    jobName: string,
    payload: Record<string, unknown>,
    handler: () => Promise<void>,
    maxAttempts = 3,
  ): Promise<JobRunResult> {
    const acquired = await this.lockProvider.tryAcquire(jobName);
    if (!acquired) {
      return { status: 'SKIPPED_LOCKED', attempts: 0 };
    }

    try {
      let lastError = 'Unknown error';
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          await handler();
          return { status: 'SUCCESS', attempts: attempt };
        } catch (err: unknown) {
          lastError = err instanceof Error ? err.message : String(err);
        }
      }

      await this.dlqStore.push(jobName, payload, lastError);
      return { status: 'MOVED_TO_DLQ', attempts: maxAttempts };
    } finally {
      await this.lockProvider.release(jobName);
    }
  }
}

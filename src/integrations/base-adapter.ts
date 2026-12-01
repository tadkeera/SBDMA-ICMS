import { ExternalServiceError } from '@/core/errors/AppError';
import type { IExternalAdapter } from '@/core/interfaces/providers';

export interface RetryOptions {
  maxAttempts: number;
  baseDelayMs: number;
  timeoutMs: number;
}

export abstract class BaseExternalAdapter implements IExternalAdapter {
  public abstract readonly code: string;
  private circuitOpen = false;
  private consecutiveFailures = 0;

  constructor(private readonly failureThreshold = 3) {}

  public abstract healthCheck(): Promise<{ ok: boolean; latencyMs: number; message?: string }>;
  public abstract isEnabled(): Promise<boolean>;

  protected async executeWithResilience<T>(
    operation: (signal: AbortSignal) => Promise<T>,
    options: RetryOptions = { maxAttempts: 3, baseDelayMs: 50, timeoutMs: 5000 },
  ): Promise<T> {
    if (this.circuitOpen) {
      throw new ExternalServiceError(
        `التكامل (${this.code}) متوقف مؤقتاً بسبب تكرار الأعطال`,
        `Circuit breaker open for external adapter (${this.code})`,
      );
    }

    let lastError: unknown;
    for (let attempt = 1; attempt <= options.maxAttempts; attempt++) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), options.timeoutMs);
      try {
        const result = await operation(controller.signal);
        clearTimeout(timer);
        this.consecutiveFailures = 0;
        return result;
      } catch (err: unknown) {
        clearTimeout(timer);
        lastError = err;
        this.consecutiveFailures += 1;
        if (this.consecutiveFailures >= this.failureThreshold) {
          this.circuitOpen = true;
        }
        if (attempt < options.maxAttempts && !this.circuitOpen) {
          const jitter = Math.floor(Math.random() * 20);
          await new Promise((r) => setTimeout(r, options.baseDelayMs * attempt + jitter));
        }
      }
    }

    throw new ExternalServiceError(
      `فشل الاتصال بالتكامل (${this.code}) بعد ${options.maxAttempts} محاولات`,
      `External adapter (${this.code}) failed after ${options.maxAttempts} attempts: ${String(lastError)}`,
    );
  }
}

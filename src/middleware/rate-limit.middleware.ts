import { AppError } from '@/core/errors/AppError';

export class RateLimitError extends AppError {
  public readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number) {
    super({
      statusCode: 429,
      code: 'RATE_LIMIT_EXCEEDED',
      messageAr: `تم تجاوز الحد المسموح من الطلبات — يرجى المحاولة بعد ${retryAfterSeconds} ثانية`,
      messageEn: `Too many requests — please retry after ${retryAfterSeconds} seconds`,
    });
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

interface Bucket {
  count: number;
  resetAt: number;
}

export class SlidingWindowRateLimiter {
  private readonly buckets = new Map<string, Bucket>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number,
  ) {}

  consume(key: string, nowMs: number = Date.now()): void {
    const existing = this.buckets.get(key);
    if (!existing || nowMs >= existing.resetAt) {
      this.buckets.set(key, { count: 1, resetAt: nowMs + this.windowMs });
      return;
    }

    if (existing.count >= this.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - nowMs) / 1000));
      throw new RateLimitError(retryAfterSeconds);
    }

    existing.count += 1;
  }
}

export const loginRateLimiter = new SlidingWindowRateLimiter(10, 15 * 60 * 1000);

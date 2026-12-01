export interface ApiErrorPayload {
  code: string;
  message_ar: string;
  message_en: string;
  correlation_id: string;
  field_errors?: Record<string, string[]>;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly messageAr: string;
  public readonly messageEn: string;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(params: {
    statusCode: number;
    code: string;
    messageAr: string;
    messageEn: string;
    fieldErrors?: Record<string, string[]>;
  }) {
    super(params.messageEn);
    this.name = this.constructor.name;
    this.statusCode = params.statusCode;
    this.code = params.code;
    this.messageAr = params.messageAr;
    this.messageEn = params.messageEn;
    this.fieldErrors = params.fieldErrors;
  }

  public toApiPayload(correlationId: string): ApiErrorPayload {
    return {
      code: this.code,
      message_ar: this.messageAr,
      message_en: this.messageEn,
      correlation_id: correlationId,
      ...(this.fieldErrors ? { field_errors: this.fieldErrors } : {}),
    };
  }
}

export class ValidationError extends AppError {
  constructor(messageAr: string, messageEn: string, fieldErrors?: Record<string, string[]>) {
    super({ statusCode: 422, code: 'VALIDATION_ERROR', messageAr, messageEn, fieldErrors });
  }
}

export class AuthenticationError extends AppError {
  constructor(messageAr = 'بيانات الدخول غير صحيحة أو الجلسة منتهية', messageEn = 'Invalid credentials or session expired') {
    super({ statusCode: 401, code: 'AUTHENTICATION_ERROR', messageAr, messageEn });
  }
}

export class AuthorizationError extends AppError {
  constructor(messageAr = 'ليس لديك صلاحية لتنفيذ هذا الإجراء', messageEn = 'You are not authorized to perform this action') {
    super({ statusCode: 403, code: 'AUTHORIZATION_ERROR', messageAr, messageEn });
  }
}

export class BusinessRuleError extends AppError {
  constructor(code: string, messageAr: string, messageEn: string) {
    super({ statusCode: 400, code, messageAr, messageEn });
  }
}

export class ConflictError extends AppError {
  constructor(messageAr: string, messageEn: string) {
    super({ statusCode: 409, code: 'CONFLICT_ERROR', messageAr, messageEn });
  }
}

export class NotFoundError extends AppError {
  constructor(messageAr = 'السجل المطلوب غير موجود', messageEn = 'Requested resource not found') {
    super({ statusCode: 404, code: 'NOT_FOUND', messageAr, messageEn });
  }
}

export class ExternalServiceError extends AppError {
  constructor(messageAr = 'تعذر الاتصال بالخدمة الخارجية', messageEn = 'External service unavailable') {
    super({ statusCode: 502, code: 'EXTERNAL_SERVICE_ERROR', messageAr, messageEn });
  }
}

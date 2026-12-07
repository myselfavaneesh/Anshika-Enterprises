export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode = 500,
    code = 'INTERNAL_ERROR',
    details?: unknown,
    isOperational = true
  ) {
    super(message);
    this.name = new.target.name;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
    Error.captureStackTrace?.(this, new.target);
  }
}

export class BadRequestError extends AppError {
  constructor(message: string, details?: unknown, code = 'BAD_REQUEST') {
    super(message, 400, code, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required.', code = 'UNAUTHORIZED') {
    super(message, 401, code);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Access denied.', code = 'FORBIDDEN') {
    super(message, 403, code);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found.', code = 'NOT_FOUND') {
    super(message, 404, code);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource conflict.', code = 'CONFLICT', details?: unknown) {
    super(message, 409, code, details);
  }
}

export interface TranslatedDbError {
  statusCode: number;
  message: string;
  code: string;
}

const UNIQUE_FIELD_MESSAGES: Record<string, string> = {
  serialNumber: 'A product unit with this serial number already exists.',
  invoiceNumber: 'Invoice number collision detected. Please retry.',
  quotationNumber: 'Quotation number collision detected. Please retry.',
  sku: 'A product with this SKU already exists.',
  email: 'A user with this email already exists.',
  referenceId: 'This reference ID / transaction number has already been used.',
  name: 'A record with this name already exists.',
  purchaseInvoiceNumber: 'A purchase with this invoice number already exists for this supplier.',
};

/**
 * Translates low-level Prisma / PostgreSQL driver error codes into safe,
 * client-friendly HTTP error responses without leaking SQL or schema internals.
 */
export function translatePrismaError(error: any): TranslatedDbError | null {
  const code = error?.code as string | undefined;
  if (!code || !code.startsWith('P')) {
    return null;
  }

  switch (code) {
    case 'P2002': {
      const target = Array.isArray(error?.meta?.target)
        ? error.meta.target
        : typeof error?.meta?.target === 'string'
        ? [error.meta.target]
        : [];
      for (const field of target) {
        if (UNIQUE_FIELD_MESSAGES[field]) {
          return {
            statusCode: 400,
            message: UNIQUE_FIELD_MESSAGES[field],
            code: 'UNIQUE_CONSTRAINT',
          };
        }
      }
      return {
        statusCode: 400,
        message: 'Duplicate value violates a unique constraint.',
        code: 'UNIQUE_CONSTRAINT',
      };
    }

    case 'P2003':
      return {
        statusCode: 400,
        message: 'Cannot complete operation because referenced record does not exist or is in use.',
        code: 'FOREIGN_KEY_CONSTRAINT',
      };

    case 'P2014':
      return {
        statusCode: 400,
        message: 'Required relation constraint prevented this operation.',
        code: 'RELATION_VIOLATION',
      };

    case 'P2025':
      return {
        statusCode: 404,
        message: 'Requested record was not found.',
        code: 'RECORD_NOT_FOUND',
      };

    case 'P2034':
      return {
        statusCode: 409,
        message: 'Concurrent modification conflict detected. Please retry.',
        code: 'TRANSACTION_CONFLICT',
      };

    case 'P2024':
    case 'P1001':
    case 'P1008':
    case 'P1017':
      return {
        statusCode: 503,
        message: 'Database temporarily unavailable or timed out. Please try again.',
        code: 'DB_UNAVAILABLE',
      };

    default:
      return {
        statusCode: 500,
        message: 'A database error occurred.',
        code: `DB_${code}`,
      };
  }
}

export function isRetryableDbError(error: any): boolean {
  const code = error?.code as string | undefined;
  // P2034: Prisma transaction conflict/deadlock
  // 40001: Postgres serialization_failure, 40P01: deadlock_detected
  return code === 'P2034' || code === '40001' || code === '40P01';
}

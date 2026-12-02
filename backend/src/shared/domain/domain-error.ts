/** Typed business errors. The presentation filter maps `kind` → HTTP status, `code` → error.code. */
export type DomainErrorKind =
  | 'VALIDATION'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNPROCESSABLE'
  | 'RATE_LIMITED';

export class DomainError extends Error {
  constructor(
    readonly code: string,
    readonly kind: DomainErrorKind,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends DomainError {
  constructor(resource: string, id?: string) {
    super(`${resource.toUpperCase()}_NOT_FOUND`, 'NOT_FOUND', `${resource} not found${id ? `: ${id}` : ''}`);
  }
}

export class ValidationError extends DomainError {
  constructor(message: string, details?: unknown) {
    super('VALIDATION_FAILED', 'VALIDATION', message, details);
  }
}

export class ConflictError extends DomainError {
  constructor(code: string, message: string) {
    super(code, 'CONFLICT', message);
  }
}

export class PermissionDeniedError extends DomainError {
  constructor(message = 'Permission denied') {
    super('PERMISSION_DENIED', 'FORBIDDEN', message);
  }
}

export class AccountLockedError extends DomainError {
  constructor() {
    super('ACCOUNT_LOCKED', 'FORBIDDEN', 'Account is locked');
  }
}

export class UnauthenticatedError extends DomainError {
  constructor(message = 'Authentication required') {
    super('UNAUTHENTICATED', 'UNAUTHENTICATED', message);
  }
}

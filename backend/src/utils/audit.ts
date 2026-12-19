import type { Request } from 'express';
import { AuditLog } from '../models/AuditLog';
import { logger } from '../config/logger';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordHash',
  'newPassword',
  'currentPassword',
  'token',
  'refreshToken',
  'accessToken',
  'razorpaySignature',
  'razorpay_signature',
  'secret',
]);

/** Recursively removes secrets before anything is written to the audit log. */
export function sanitizeForAudit(value: unknown, depth = 0): unknown {
  if (depth > 6) return '[depth-limit]';
  if (Array.isArray(value)) return value.map((entry) => sanitizeForAudit(entry, depth + 1));
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      result[key] = SENSITIVE_KEYS.has(key) ? '[redacted]' : sanitizeForAudit(entry, depth + 1);
    }
    return result;
  }
  return value;
}

export interface AuditInput {
  action: string;
  resource: string;
  resourceId?: string;
  before?: unknown;
  after?: unknown;
}

/** Writes an audit entry. Failure to audit never hides the original error. */
export async function recordAudit(req: Request, input: AuditInput): Promise<void> {
  try {
    await AuditLog.create({
      actorId: req.user?.id ?? null,
      actorEmail: req.user?.email ?? 'anonymous',
      action: input.action,
      resource: input.resource,
      resourceId: input.resourceId ?? '',
      before: input.before === undefined ? null : sanitizeForAudit(input.before),
      after: input.after === undefined ? null : sanitizeForAudit(input.after),
      ip: req.ip ?? '',
      userAgent: req.headers['user-agent']?.slice(0, 300) ?? '',
    });
  } catch (error) {
    logger.warn('Audit log write failed', error instanceof Error ? { name: error.name } : undefined);
  }
}

import type { Response } from 'express';
import type { PaginationMeta } from '@pandit/shared';

export function sendSuccess<T>(
  res: Response,
  data: T,
  options: { status?: number; message?: string; meta?: PaginationMeta } = {},
): void {
  res.status(options.status ?? 200).json({
    success: true,
    data,
    ...(options.meta ? { meta: options.meta } : {}),
    ...(options.message ? { message: options.message } : {}),
  });
}

export function buildPaginationMeta(page: number, limit: number, total: number): PaginationMeta {
  return { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

export interface PaginationQuery {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(query: Record<string, unknown>, maxLimit = 100): PaginationQuery {
  const page = Math.max(1, Number.parseInt(String(query.page ?? '1'), 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, Number.parseInt(String(query.limit ?? '12'), 10) || 12));
  return { page, limit, skip: (page - 1) * limit };
}

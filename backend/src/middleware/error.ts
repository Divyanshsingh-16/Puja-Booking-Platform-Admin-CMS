import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError';
import { logger } from '../config/logger';
import { isProd } from '../config/env';

export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

/** Central error handler. Never leaks stack traces or secrets in production. */
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  let apiError: ApiError;

  if (error instanceof ApiError) {
    apiError = error;
  } else if (error instanceof ZodError) {
    apiError = ApiError.unprocessable(
      'Validation failed',
      error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
    );
  } else if (error instanceof mongoose.Error.ValidationError) {
    apiError = ApiError.unprocessable(
      'Database validation failed',
      Object.values(error.errors).map((entry) => ({ path: entry.path, message: entry.message })),
    );
  } else if (error instanceof mongoose.Error.CastError) {
    apiError = ApiError.badRequest(`Invalid value for ${error.path}`);
  } else if (isDuplicateKeyError(error)) {
    apiError = ApiError.conflict('A record with these unique values already exists');
  } else if (error instanceof SyntaxError && 'body' in error) {
    apiError = ApiError.badRequest('Malformed JSON body');
  } else if (typeof error === 'object' && error !== null && (error as { name?: string }).name === 'MulterError') {
    const code = (error as { code?: string }).code;
    apiError = ApiError.badRequest(
      code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 8 MB)' : 'File upload failed',
      { code },
      'UPLOAD_ERROR',
    );
  } else {
    apiError = ApiError.internal();
    logger.error('Unhandled error', error);
  }

  if (apiError.statusCode >= 500) logger.error(apiError.message);

  res.status(apiError.statusCode).json({
    success: false,
    error: {
      code: apiError.code,
      message: apiError.message,
      ...(apiError.details !== undefined ? { details: apiError.details } : {}),
      ...(!isProd && error instanceof Error && !(error instanceof ApiError) ? { stack: error.stack } : {}),
    },
  });
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && (error as { code?: number }).code === 11000;
}

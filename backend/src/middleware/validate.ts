import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ZodTypeAny } from 'zod';

type Source = 'body' | 'query' | 'params';

interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

/**
 * Validates and *replaces* request input with the parsed result so controllers
 * only ever see typed, sanitised data.
 */
export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      for (const source of ['body', 'query', 'params'] as Source[]) {
        const schema = schemas[source];
        if (!schema) continue;
        const parsed = schema.parse(req[source]);
        if (source === 'query') {
          // Express 5 makes req.query a getter; Express 4 allows assignment.
          Object.defineProperty(req, 'query', { value: parsed, writable: true, configurable: true });
        } else {
          req[source] = parsed as never;
        }
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}

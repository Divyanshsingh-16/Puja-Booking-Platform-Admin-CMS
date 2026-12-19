import { env } from './env';

type Level = 'debug' | 'info' | 'warn' | 'error' | 'silent';

const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 };

function shouldLog(level: Level): boolean {
  return ORDER[level] >= ORDER[env.LOG_LEVEL];
}

function serialize(meta: unknown): string {
  if (meta === undefined) return '';
  try {
    return ` ${JSON.stringify(meta, (_key, value) => {
      if (value instanceof Error) return { name: value.name, message: value.message };
      return value;
    })}`;
  } catch {
    return ' [unserializable meta]';
  }
}

/**
 * Minimal structured logger. Never log request bodies, tokens, passwords or
 * payment payloads - callers pass only safe metadata.
 */
export const logger = {
  debug(message: string, meta?: unknown) {
    if (shouldLog('debug')) console.debug(`[debug] ${message}${serialize(meta)}`);
  },
  info(message: string, meta?: unknown) {
    if (shouldLog('info')) console.info(`[info] ${message}${serialize(meta)}`);
  },
  warn(message: string, meta?: unknown) {
    if (shouldLog('warn')) console.warn(`[warn] ${message}${serialize(meta)}`);
  },
  error(message: string, meta?: unknown) {
    if (shouldLog('error')) console.error(`[error] ${message}${serialize(meta)}`);
  },
};

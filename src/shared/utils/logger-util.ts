/**
 * Application-wide structured logger backed by Pino and environment configuration.
 *
 * @module shared/utils/logger-util
 * @remarks
 * Log level and pretty-print transport are derived from {@link env.NODE_ENV} and {@link env.LOG_LEVEL}.
 * Used by {@link mapErrorToHttp} and other shared modules for consistent structured logging.
 *
 * **Development** (`NODE_ENV !== 'production'`)
 * - Default level: `debug` (unless `LOG_LEVEL` overrides)
 * - `pino-pretty` transport with colorized, timestamped single/multi-line output
 *
 * **Production**
 * - Default level: `info`
 * - JSON logs to stdout (no pretty transport)
 *
 * @see {@link logger}
 */

import { createRequire } from 'node:module'
import pino, { type Logger } from 'pino'
import { env } from '@config/env'

const isDev = env.NODE_ENV !== 'production'

/**
 * Root Pino logger instance for the application.
 *
 * @remarks
 * Import this singleton rather than creating child loggers at module scope unless you need
 * request-scoped bindings (`logger.child({ requestId })`).
 */
/**
 * Pino redaction paths for credentials and session material.
 *
 * @remarks Applied to every log line; assertion target for redaction tests.
 */
export const LOG_REDACT_PATHS = [
  'email',
  '*.email',
  'Authorization',
  'Cookie',
  'Set-Cookie',
  '*.Authorization',
  '*.Cookie',
  '*.Set-Cookie',
  'req.headers.cookie',
  'req.headers.authorization',
  'headers.cookie',
  'headers.authorization',
  '*.password',
  '*.token',
  '*.cookie',
  '*.cookies',
  '*.authorization',
  '*.set-cookie',
  '*.session_token',
  '*.session_data',
  'password',
  'token',
  'cookie',
  'cookies',
  'authorization',
  'set-cookie',
  'session_token',
  'session_data',
]

export const logger: Logger = pino({
  level: env.LOG_LEVEL || (isDev ? 'debug' : 'info'),
  redact: {
    paths: LOG_REDACT_PATHS,
    censor: '[redacted]',
  },
  transport: isDev
    ? {
        // Resolved here: pino looks from the caller's path, which the dev
        // server garbles on Windows.
        target: createRequire(import.meta.url).resolve('pino-pretty'),
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
          singleLine: false,
        },
      }
    : undefined,
})

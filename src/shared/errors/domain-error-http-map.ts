/**
 * HTTP mapping for {@link DomainError}: status by code subset.
 *
 * @module shared/errors/domain-error-http-map
 * @remarks Consumed by {@link mapErrorToHttp}; split from
 * `error-http-maps.ts` to keep each mapper file focused.
 */
import type { DomainError } from '@shared/errors/app-error'
import {
  buildAppErrorBody,
  toLoggableError,
} from '@shared/errors/error-http-maps'
import type { HttpErrorResponse } from '@shared/errors/http-error-types'
import { logger } from '@utils/logger-util'
import {
  CONFLICT_DOMAIN_CODES,
  FORBIDDEN_DOMAIN_CODES,
  NOT_FOUND_DOMAIN_CODES,
  PAYLOAD_TOO_LARGE_DOMAIN_CODES,
  RANGE_NOT_SATISFIABLE_DOMAIN_CODES,
  UNAUTHORIZED_DOMAIN_CODES,
  UNSUPPORTED_MEDIA_DOMAIN_CODES,
} from './domain-error-codes'

/**
 * Maps {@link DomainError} instances to 404, 401, 403, 409, 413, 415, 416 or 400 responses.
 *
 * @param error - Business-rule violation from domain logic
 * @returns **404** when `error.code` is in {@link NOT_FOUND_DOMAIN_CODES};
 * **401** when it is in {@link UNAUTHORIZED_DOMAIN_CODES}; **403** when it is in
 * {@link FORBIDDEN_DOMAIN_CODES}; otherwise **400**
 *
 * @remarks
 * Expected 4xx domain codes (not found, unauthorized, forbidden, conflict, too large, media type, range) are logged at `debug`; other domain errors at `error`. Neither path reports
 * to Sentry here — capture happens once in the top-level mapper.
 *
 * @internal
 */
export const mapDomainErrorToHttp = (error: DomainError): HttpErrorResponse => {
  if (NOT_FOUND_DOMAIN_CODES.has(error.code)) {
    logger.debug({ err: toLoggableError(error) }, 'Domain error - not found')
    return {
      status: 404,
      body: buildAppErrorBody(error),
    }
  }

  if (UNAUTHORIZED_DOMAIN_CODES.has(error.code)) {
    logger.debug({ err: toLoggableError(error) }, 'Domain error - unauthorized')
    return {
      status: 401,
      body: buildAppErrorBody(error),
    }
  }

  if (FORBIDDEN_DOMAIN_CODES.has(error.code)) {
    logger.debug({ err: toLoggableError(error) }, 'Domain error - forbidden')
    return {
      status: 403,
      body: buildAppErrorBody(error),
    }
  }

  if (CONFLICT_DOMAIN_CODES.has(error.code)) {
    logger.debug({ err: toLoggableError(error) }, 'Domain error - conflict')
    return {
      status: 409,
      body: buildAppErrorBody(error),
    }
  }

  if (PAYLOAD_TOO_LARGE_DOMAIN_CODES.has(error.code)) {
    logger.debug({ err: toLoggableError(error) }, 'Domain error - too large')
    return {
      status: 413,
      body: buildAppErrorBody(error),
    }
  }

  if (UNSUPPORTED_MEDIA_DOMAIN_CODES.has(error.code)) {
    logger.debug({ err: toLoggableError(error) }, 'Domain error - media type')
    return {
      status: 415,
      body: buildAppErrorBody(error),
    }
  }

  if (RANGE_NOT_SATISFIABLE_DOMAIN_CODES.has(error.code)) {
    logger.debug({ err: toLoggableError(error) }, 'Domain error - range')
    return {
      status: 416,
      body: buildAppErrorBody(error),
    }
  }

  logger.error({ err: toLoggableError(error) }, 'Domain error')
  return {
    status: 400,
    body: buildAppErrorBody(error),
  }
}

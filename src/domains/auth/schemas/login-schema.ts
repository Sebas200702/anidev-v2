/**
 * Zod schemas for authentication API payloads.
 *
 * @module domains/auth/schemas/login-schema
 * @remarks
 * Validates request bodies for Better Auth email/password flows before they reach
 * {@link credentialsService}. Password minimum length aligns with common credential
 * security baselines; email fields use Zod's built-in RFC-style email validation
 * (`z.email()`).
 *
 * @see {@link credentialsService.login} — consumes {@link LoginInput}
 * @see {@link credentialsService.register} — consumes {@link RegisterInput}
 * @see {@link sessionResponseSchema} — validates session lookup responses
 * @see {@link withZodValidation} — HTTP wrapper that applies these schemas
 */
import { z } from 'zod'
import { PASSWORD_MAX_LENGTH } from '@auth/constants'
import { emailField, personNameField } from '@shared/schemas/text-fields'

// sessionResponseSchema is re-exported via the barrel at `@auth/schemas`.
// Import it from there or from `@auth/schemas/session-schema` directly.

/**
 * Validates email/password login request bodies.
 *
 * @remarks
 * **Fields** (`body`):
 * - `email` — `string`, must be a valid email address (`z.email()`)
 * - `password` — `string`, minimum 8 characters (`z.string().min(8)`)
 *
 * Wraps fields in a top-level `body` key to match API route validation conventions.
 *
 * @see {@link LoginInput} — inferred TypeScript type for `body`
 * @see {@link credentialsService.login} — Better Auth `signInEmail` consumer
 *
 * @example
 * ```typescript
 * const { body } = loginSchema.parse({
 *   body: { email: 'user@example.com', password: 'secret123' },
 * })
 * await credentialsService.login(body, request.headers)
 * ```
 */
export const loginSchema = z.object({
  body: z.object({
    /** User email address; RFC-style, at most 254 characters. */
    email: emailField,
    /** Plain-text password; 8–128 characters (Better Auth's limits). */
    password: z.string().min(8).max(128),
  }),
})

/**
 * Validates email/password registration request bodies.
 *
 * @remarks
 * **Fields** (`body`):
 * - `email` — `string`, must be a valid email address (`z.email()`)
 * - `password` — `string`, at most 128 characters; its strength is checked by
 *   `assertPasswordPolicy`
 * - `name` — `string`, minimum 1 non-empty character (`z.string().min(1)`)
 *
 * Wraps fields in a top-level `body` key to match API route validation conventions.
 *
 * @see {@link RegisterInput} — inferred TypeScript type for `body`
 * @see {@link credentialsService.register} — Better Auth `signUpEmail` consumer
 *
 * @example
 * ```typescript
 * const { body } = registerSchema.parse({
 *   body: { email: 'new@example.com', password: 'secret123', name: 'Alice' },
 * })
 * await credentialsService.register(body, request.headers)
 * ```
 */
export const registerSchema = z.object({
  body: z.object({
    /** Account email address; RFC-style, at most 254 characters. */
    email: emailField,
    /** New password; `assertPasswordPolicy` also checks how strong it is. */
    password: z.string().max(PASSWORD_MAX_LENGTH),
    /** Display name; 1-80 characters, no control characters (NUL). */
    name: personNameField,
  }),
})

/**
 * Parsed login request body after {@link loginSchema} validation.
 *
 * @remarks
 * Inferred as `{ email: string; password: string }`. Passed directly to
 * Better Auth `signInEmail` via {@link credentialsService.login}.
 *
 * @see {@link loginSchema} — source schema
 * @see {@link credentialsService.login} — consumer
 *
 * @example
 * ```typescript
 * const input: LoginInput = { email: 'user@example.com', password: 'password123' }
 * ```
 */
export type LoginInput = z.infer<typeof loginSchema>['body']

/**
 * Parsed registration request body after {@link registerSchema} validation.
 *
 * @remarks
 * Inferred as `{ email: string; password: string; name: string }`. Passed directly to
 * Better Auth `signUpEmail` via {@link credentialsService.register}.
 *
 * @see {@link registerSchema} — source schema
 * @see {@link credentialsService.register} — consumer
 *
 * @example
 * ```typescript
 * const input: RegisterInput = {
 *   email: 'new@example.com',
 *   password: 'password123',
 *   name: 'Alice',
 * }
 * ```
 */
export type RegisterInput = z.infer<typeof registerSchema>['body']

export * from './account-schema'

# auth/email-verification Specification

## Purpose

Confirm that the person owns the email address, once the onboarding ends.

## Requirements

### Requirement: Step after the onboarding

The last onboarding step SHALL lead to `/onboarding/verify-email`. The page
goes straight to `/onboarding/done` when the email is already verified or
when email is not configured (`SMTP_URL` and `EMAIL_FROM`). The person can
leave it for later.

### Requirement: Code

`POST /api/auth/verify-email/send` SHALL email a 6-digit code that lasts 10
minutes, works once, allows 5 attempts and is stored hashed.
`POST /api/auth/verify-email` SHALL check it. Both need a session.

#### Scenario: Wrong or old code

- **WHEN** the code does not match, or it expired
- **THEN** the answer is `VERIFICATION_CODE_INVALID` or
  `VERIFICATION_CODE_EXPIRED` and the email stays unverified

#### Scenario: Asking again

- **WHEN** a new code is requested within 60 seconds, or more than 5 times in
  an hour
- **THEN** the answer is `429` and no email is sent

### Requirement: Look of the emails

System emails SHALL use `renderEmail` of `@lib/email/template`. Its pictures
live in `public/email/` and load from `APP_BASE_URL`, so they need a public
host to show in a real inbox.

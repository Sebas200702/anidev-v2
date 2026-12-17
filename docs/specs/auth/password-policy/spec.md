# auth/password-policy Specification

## Purpose

Stop new accounts from using passwords that are easy to guess or already
public, with one set of rules decided on the server.

## Requirements

### Requirement: Rules for a new password

Registration SHALL accept a password only when it has 12 to 128 characters,
scores 3 or more out of 4 with zxcvbn (name and email count as known words)
and does not appear in Have I Been Pwned. Otherwise it answers `400` with
`PASSWORD_TOO_WEAK` or `PASSWORD_BREACHED`. Accounts created before this rule
keep signing in: login does not check strength.

#### Scenario: Breach service unavailable

- **WHEN** Have I Been Pwned does not answer within 3 seconds
- **THEN** that check is skipped and the registration continues

#### Scenario: Privacy of the breach check

- **WHEN** a password is checked
- **THEN** only the first 5 characters of its SHA-1 hash leave the server

### Requirement: Strength while typing

`POST /api/auth/password-strength` SHALL return the score and a hint. It is
never cached and is limited to 60 requests a minute per IP. When it fails,
the form does not block: the server decides on submit.

### Requirement: Repeated password

The registration form SHALL ask for the password twice and refuse to send
when they differ. This is a check of the form only; the API takes one
password.

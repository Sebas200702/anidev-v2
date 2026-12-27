/** Removes secrets and account identifiers before anything is printed. */
const secrets = (): string[] =>
  Object.entries(process.env)
    .filter(([name]) => name.startsWith('AI_') && !name.endsWith('LIST'))
    .filter(([name]) => name !== 'AI_KEYLESS_PROVIDERS')
    .map(([, value]) => value ?? '')
    .filter((value) => value.length > 5)

const PATTERNS = [
  /bearer\s+\S+/gi,
  /https?:\/\/[^\s"']+/gi,
  /\b(org|proj|user|acct|key)[_-][A-Za-z0-9_-]{8,}/g,
  /\b[A-Fa-f0-9]{24,}\b/g,
  /\b(sk|gsk|nvapi|AIza)[-_A-Za-z0-9]{8,}/g,
  /[\w.+-]+@[\w-]+\.\w+/g,
]

export const redact = (text: string): string => {
  const known = secrets().reduce(
    (out, secret) => out.replaceAll(secret, '***'),
    text
  )
  return PATTERNS.reduce((out, pattern) => out.replace(pattern, '***'), known)
}

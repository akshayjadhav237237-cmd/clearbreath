# Security Policy

## Reporting a vulnerability

Please open a private security advisory on GitHub (Security tab, "Report a vulnerability") instead of a public issue. Include reproduction steps and the affected commit. We aim to acknowledge reports within 72 hours.

## Security posture

- Strict CSP (`script-src 'self'`, no inline scripts or styles, `object-src 'none'`, `frame-ancestors 'none'` via HTTP header) kept in sync by `tests/csp-sync.test.ts`.
- Hardened response headers in `vercel.json`: HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, COOP and CORP.
- The optional Gemini API key lives in memory only and is never persisted; cloud calls require explicit consent and send allowlisted fields only (see README).
- Free-text input is sanitized before leaving the browser; CSV exports neutralize spreadsheet formula injection.
- Dependencies are pinned and audited (`npm audit --omit=dev`).

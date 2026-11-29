import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';

/** Reads a repo-relative file as UTF-8 text. */
function read(rel: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), rel), 'utf-8');
}

describe('HTTP hardening headers', () => {
  const parsed = JSON.parse(read('vercel.json')) as {
    headers: Array<{ headers: Array<{ key: string; value: string }> }>;
  };
  const byKey = new Map(
    (parsed.headers[0]?.headers ?? []).map((h) => [h.key, h.value])
  );

  it.each([
    ['Strict-Transport-Security', /max-age=\d{8,}/],
    ['X-Content-Type-Options', /^nosniff$/],
    ['X-Frame-Options', /^DENY$/],
    ['Referrer-Policy', /^no-referrer$/],
    ['Permissions-Policy', /camera=\(\)/],
    ['Cross-Origin-Opener-Policy', /^same-origin$/],
    ['Cross-Origin-Resource-Policy', /^same-origin$/],
  ])('serves %s', (key, pattern) => {
    expect(byKey.get(key)).toMatch(pattern);
  });
});

describe('Accessibility stylesheet safeguards', () => {
  const css = read('src/index.css');

  it('honours prefers-reduced-motion', () => {
    expect(css).toContain('prefers-reduced-motion: reduce');
  });

  it('keeps focus visible in forced-colors mode', () => {
    expect(css).toContain('forced-colors: active');
  });
});

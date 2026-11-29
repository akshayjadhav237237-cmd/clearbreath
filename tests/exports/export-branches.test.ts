import { describe, it, expect } from 'vitest';
import { DEFAULT_HOUSEHOLD_PERSONA } from '../../src/config/persona';
import type { DailyPlan } from '../../src/domain/contracts';
import type { Clock, IdGenerator } from '../../src/shared/ports';
import {
  exportDailyPlanIcs,
  foldIcsLine,
  importProfileJson,
  MAX_IMPORT_SIZE_BYTES,
} from '../../src/exports';

const clock: Clock = { now: () => 1700000000000 };
const idGen: IdGenerator = { next: () => 'fixed-id' };

const planWithWindow: DailyPlan = {
  outdoorWindows: [],
  bestVentilationWindow: { startHour: 13, endHour: 15 },
  purifierSchedule: [],
  hourlyAqi: [],
  advisorySummary: 'Smog peak; ventilate between 13:00 and 15:00.',
};

describe('ICS export branches', () => {
  it('omits the ventilation event when no window exists', () => {
    const ics = exportDailyPlanIcs(
      { ...planWithWindow, bestVentilationWindow: null },
      clock,
      idGen
    );
    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(1);
    expect(ics).toContain('Air Purifier Night Boost');
    expect(ics).not.toContain('Optimal Ventilation Window');
  });

  it('emits Hindi calendar text and a HI product id', () => {
    const ics = exportDailyPlanIcs(planWithWindow, clock, idGen, 'hi');
    expect(ics).toContain('//HI');
    expect(ics.replace(/\r\n /g, '')).toContain('क्लियरब्रेथ');
    expect(ics.endsWith('\r\n')).toBe(true);
  });

  it('folds multibyte lines without splitting a character', () => {
    const line = 'SUMMARY:' + 'वायु'.repeat(40);
    const unfolded = foldIcsLine(line).replace(/\r\n /g, '');
    expect(unfolded).toBe(line);
    for (const part of foldIcsLine(line).split('\r\n')) {
      expect(new TextEncoder().encode(part).length).toBeLessThanOrEqual(75);
    }
  });

  it('returns short lines unchanged', () => {
    expect(foldIcsLine('VERSION:2.0')).toBe('VERSION:2.0');
  });
});

describe('JSON import error branches', () => {
  it('localizes the size error in Hindi', () => {
    const res = importProfileJson(' '.repeat(MAX_IMPORT_SIZE_BYTES + 1), 'hi');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('50 KiB');
    if (!res.ok) expect(res.error).toContain('आयात');
  });

  it('localizes the syntax error in Hindi', () => {
    const res = importProfileJson('{ nope', 'hi');
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain('अमान्य JSON');
  });

  it.each([
    ['en', 'Profile validation failed'],
    ['hi', 'प्रोफ़ाइल सत्यापन विफल'],
  ] as const)('reports schema issues in %s', (lang, prefix) => {
    const res = importProfileJson('{"members": "wrong"}', lang);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error.startsWith(prefix)).toBe(true);
  });

  it('rejects well-formed JSON that is not an object', () => {
    expect(importProfileJson('42').ok).toBe(false);
    expect(importProfileJson('null').ok).toBe(false);
  });

  it('keeps the persona round-trippable', () => {
    const res = importProfileJson(JSON.stringify(DEFAULT_HOUSEHOLD_PERSONA));
    expect(res.ok).toBe(true);
  });
});

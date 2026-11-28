import * as fs from 'node:fs';
import * as path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { calculateAqi } from '../src/domain/aqi';
import type { HourlyReading } from '../src/domain/contracts';
import { DEFAULT_HOUSEHOLD_PERSONA } from '../src/config/persona';
import { PRESETS } from '../src/config';
import {
  selectAqiAndPlan,
  selectCurrentAqi,
  selectCurrentReading,
  selectDayPlan,
  type SelectorState,
} from '../src/domain/selectors';

type PlannerMod = typeof import('../src/domain/planner');

const mockState = vi.hoisted(() => ({
  overrideSeries: null as readonly HourlyReading[] | null,
}));

vi.mock('../src/domain/planner', async (importOriginal) => {
  const actual = await importOriginal<PlannerMod>();
  return {
    ...actual,
    interpolateHourlySeries: (readings: readonly HourlyReading[]) =>
      mockState.overrideSeries !== null
        ? { ok: true as const, value: mockState.overrideSeries }
        : actual.interpolateHourlySeries(readings),
  };
});

afterEach(() => {
  mockState.overrideSeries = null;
  vi.restoreAllMocks();
});

const FALLBACK_READING = { hour: 12, pm25: 84, pm10: 140 };
const FALLBACK_AQI = { value: 180, category: 'moderate', dominant: 'pm25' };
const GRADIENT_SERIES: readonly HourlyReading[] = Array.from(
  { length: 24 },
  (_, hour) => ({ hour, pm25: 20 + hour * 10, pm10: 40 + hour * 10 })
);

function makeSeries(pm25: number, pm10: number): readonly HourlyReading[] {
  return Array.from({ length: 24 }, (_, hour) => ({ hour, pm25, pm10 }));
}

function makeState(
  hourlySeries: SelectorState['hourlySeries'],
  profile: SelectorState['profile'] = DEFAULT_HOUSEHOLD_PERSONA
): SelectorState {
  return { hourlySeries, profile };
}

describe('selectCurrentAqi and selectCurrentReading fallbacks', () => {
  it('returns shared hour-12 fallback curve for null or empty series', () => {
    const nullState = makeState(null);
    const emptyState = makeState({ readings: [] });

    expect(selectCurrentReading(nullState)).toEqual(FALLBACK_READING);
    expect(selectCurrentAqi(nullState)).toEqual(FALLBACK_AQI);
    expect(selectCurrentAqi(emptyState)).toEqual(FALLBACK_AQI);
  });

  it('falls back cleanly on negative, non-finite, or invalid-hour readings', () => {
    const invalidCases: readonly (readonly HourlyReading[])[] = [
      [{ hour: 12, pm25: -5, pm10: 10 }],
      [{ hour: 12, pm25: 50, pm10: -1 }],
      [{ hour: 12, pm25: Number.NaN, pm10: 50 }],
      [{ hour: 12, pm25: 50, pm10: Number.POSITIVE_INFINITY }],
      [{ hour: -1, pm25: 30, pm10: 40 }],
      [{ hour: 24, pm25: 30, pm10: 40 }],
      [{ hour: 12.5, pm25: 30, pm10: 40 }],
    ];

    for (const readings of invalidCases) {
      expect(selectCurrentAqi(makeState({ readings }))).toEqual(FALLBACK_AQI);
    }
  });
});

describe('selectCurrentAqi and selectDayPlan synchronization', () => {
  it('computes headline AQI and 24h plan from the exact same series', () => {
    const severeState = makeState({ readings: makeSeries(380, 520) });
    const aqi = selectCurrentAqi(severeState);
    const plan = selectDayPlan(severeState);
    const expected = calculateAqi({ pm25: 380, pm10: 520 });

    expect(expected.ok).toBe(true);
    if (expected.ok) expect(aqi).toEqual(expected.value);
    expect(plan.hourlyAqi).toHaveLength(24);
    expect(plan.hourlyAqi[12]).toEqual(aqi);
    expect(plan.outdoorWindows).toEqual([]);
  });

  it('interpolates partial series consistently across AQI and daily plan', () => {
    const partialState = makeState(
      {
        readings: [
          { hour: 6, pm25: 20, pm10: 40 },
          { hour: 18, pm25: 40, pm10: 60 },
        ],
      },
      PRESETS.puneStudent
    );
    const aqi = selectCurrentAqi(partialState);
    const plan = selectDayPlan(partialState);

    expect(selectCurrentReading(partialState)).toEqual({
      hour: 12,
      pm25: 30,
      pm10: 50,
    });
    expect(plan.hourlyAqi[12]).toEqual(aqi);
    expect(plan.outdoorWindows.length).toBeGreaterThan(0);
  });

  it('produces deterministic fallback 24h plan synchronized with AQI 180', () => {
    const { aqi, plan } = selectAqiAndPlan(makeState(null));

    expect(plan.hourlyAqi).toHaveLength(24);
    expect(plan.hourlyAqi[12]).toEqual(aqi);
    expect(plan.outdoorWindows[0]).toEqual({
      startHour: 13,
      endHour: 14,
      averageAqi: 180,
    });
  });
});

describe('selectCurrentReading nowMs and timezone contract', () => {
  it('resolves 02:00, 12:00, and 21:00 with positive and negative utcOffsetSeconds', () => {
    const cases: readonly [number, number, number][] = [
      [19800, Date.UTC(2026, 10, 27, 20, 30), 2],
      [19800, Date.UTC(2026, 10, 28, 6, 30), 12],
      [19800, Date.UTC(2026, 10, 28, 15, 30), 21],
      [-18000, Date.UTC(2026, 10, 28, 7, 0), 2],
      [-18000, Date.UTC(2026, 10, 28, 17, 0), 12],
      [-18000, Date.UTC(2026, 10, 29, 2, 0), 21],
    ];
    for (const [utcOffsetSeconds, nowMs, expectedHour] of cases) {
      const state = makeState({ readings: GRADIENT_SERIES, utcOffsetSeconds });
      expect(selectCurrentReading(state, nowMs).hour).toBe(expectedHour);
      expect(selectCurrentAqi(state, nowMs)).toEqual(
        selectAqiAndPlan(state, nowMs).aqi
      );
    }
  });

  it('falls back to local hour without offset and hour 12 without nowMs', () => {
    const state = makeState({ readings: GRADIENT_SERIES });
    for (const targetHour of [2, 12, 21]) {
      const localMs = new Date(2026, 10, 28, targetHour, 15, 0).getTime();
      expect(selectCurrentReading(state, localMs).hour).toBe(
        new Date(localMs).getHours()
      );
    }
    expect(selectCurrentReading(state).hour).toBe(12);
    expect(selectCurrentReading(state, undefined).hour).toBe(12);
    expect(selectCurrentReading(state, Number.NaN).hour).toBe(12);
  });
});

describe('selectCurrentReading nearest-hour fallback and purity', () => {
  it('picks nearest reading when target hour is absent and avoids Date.now', () => {
    const sparse: readonly HourlyReading[] = [
      { hour: 4, pm25: 15, pm10: 30 },
      { hour: 20, pm25: 90, pm10: 150 },
    ];
    mockState.overrideSeries = sparse;
    const state = makeState({ readings: GRADIENT_SERIES, utcOffsetSeconds: 0 });
    const dateNowSpy = vi.spyOn(Date, 'now');

    expect(selectCurrentReading(state, Date.UTC(2026, 10, 28, 10, 0))).toEqual(
      sparse[0]
    );
    expect(selectCurrentReading(state, Date.UTC(2026, 10, 28, 15, 0))).toEqual(
      sparse[1]
    );
    mockState.overrideSeries = [];
    expect(selectCurrentReading(state, Date.UTC(2026, 10, 28, 15, 0))).toEqual(
      FALLBACK_READING
    );
    expect(dateNowSpy).not.toHaveBeenCalled();

    const source = fs.readFileSync(
      path.resolve(process.cwd(), 'src/domain/selectors/selectors.ts'),
      'utf-8'
    );
    expect(source).not.toContain('Date.now');
  });
});

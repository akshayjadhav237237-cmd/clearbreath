import { calculateAqi } from '../aqi';
import { generateDailyPlan, interpolateHourlySeries } from '../planner';
import { determineHouseholdSensitivity } from '../profile';
import type {
  AqiResult,
  DailyPlan,
  HouseholdProfile,
  HourlyReading,
} from '../contracts';

/** Minimal state slice required by domain AQI and daily-plan selectors. */
export interface SelectorState {
  readonly selectedCity?: string;
  readonly hourlySeries: {
    readonly readings: readonly HourlyReading[];
    readonly utcOffsetSeconds?: number;
  } | null;
  readonly profile: HouseholdProfile;
}

const HEADLINE_HOUR = 12;

const FALLBACK_HOURLY_READINGS: readonly HourlyReading[] = Array.from(
  { length: 24 },
  (_, hour) => ({
    hour,
    pm25: hour >= 11 && hour <= 16 ? 84 : 190,
    pm10: hour >= 11 && hour <= 16 ? 140 : 300,
  })
);

const DEFAULT_FALLBACK_READING: HourlyReading = {
  hour: HEADLINE_HOUR,
  pm25: 84,
  pm10: 140,
};

const FALLBACK_AQI: AqiResult = {
  value: 180,
  category: 'moderate',
  dominant: 'pm25',
};

const EMERGENCY_PLAN: DailyPlan = {
  outdoorWindows: [{ startHour: 11, endHour: 16, averageAqi: 180 }],
  bestVentilationWindow: { startHour: 12, endHour: 15 },
  purifierSchedule: Array.from({ length: 24 }, (_, hour) => ({
    hour,
    operationalState: hour >= 11 && hour <= 16 ? 'low' : 'high',
  })),
  hourlyAqi: [],
  advisorySummary:
    'Follow diurnal clean-air windows and keep rooms sealed during smog peaks.',
};

function isFiniteNonNegative(value: number): boolean {
  return Number.isFinite(value) && value >= 0;
}

function isValidReading(reading: HourlyReading): boolean {
  return (
    Number.isInteger(reading.hour) &&
    reading.hour >= 0 &&
    reading.hour <= 23 &&
    isFiniteNonNegative(reading.pm25) &&
    isFiniteNonNegative(reading.pm10)
  );
}

function resolveSeries(state: SelectorState): readonly HourlyReading[] {
  const readings = state.hourlySeries?.readings;
  if (!readings || readings.length === 0 || !readings.every(isValidReading)) {
    return FALLBACK_HOURLY_READINGS;
  }
  const interpolated = interpolateHourlySeries(readings);
  return interpolated.ok ? interpolated.value : FALLBACK_HOURLY_READINGS;
}

function resolveTargetHour(
  utcOffsetSeconds: number | undefined,
  nowMs: number | undefined
): number {
  if (nowMs === undefined || !Number.isFinite(nowMs)) {
    return HEADLINE_HOUR;
  }
  if (utcOffsetSeconds !== undefined && Number.isFinite(utcOffsetSeconds)) {
    return new Date(nowMs + utcOffsetSeconds * 1000).getUTCHours();
  }
  return new Date(nowMs).getHours();
}

function findNearestReading(
  readings: readonly HourlyReading[],
  targetHour: number
): HourlyReading {
  const exact = readings.find((r) => r.hour === targetHour);
  if (exact) {
    return exact;
  }
  let nearest = readings[0] ?? DEFAULT_FALLBACK_READING;
  let bestDiff = Math.abs(nearest.hour - targetHour);
  for (const reading of readings) {
    const diff = Math.abs(reading.hour - targetHour);
    if (diff < bestDiff) {
      nearest = reading;
      bestDiff = diff;
    }
  }
  return nearest;
}

/** Selects the reading for the city's current hour (or hour 12 when nowMs is undefined). */
export function selectCurrentReading(
  state: SelectorState,
  nowMs?: number
): HourlyReading {
  const readings = resolveSeries(state);
  const targetHour = resolveTargetHour(
    state.hourlySeries?.utcOffsetSeconds,
    nowMs
  );
  return findNearestReading(readings, targetHour);
}

/** Selects the headline AQI result from the resolved reading for the city's current hour. */
export function selectCurrentAqi(
  state: SelectorState,
  nowMs?: number
): AqiResult {
  const reading = selectCurrentReading(state, nowMs);
  const res = calculateAqi({ pm25: reading.pm25, pm10: reading.pm10 });
  return res.ok ? res.value : FALLBACK_AQI;
}

/** Selects the personalized 24-hour diurnal plan synchronized with the resolved telemetry series. */
export function selectDayPlan(state: SelectorState): DailyPlan {
  const readings = resolveSeries(state);
  const sensitivity = determineHouseholdSensitivity(state.profile.members);
  const planRes = generateDailyPlan(
    readings,
    sensitivity,
    state.profile.lifestyle
  );
  return planRes.ok ? planRes.value : EMERGENCY_PLAN;
}

/** Selects synchronized headline AQI for nowMs and 24-hour daily plan from shared telemetry. */
export function selectAqiAndPlan(
  state: SelectorState,
  nowMs?: number
): {
  readonly aqi: AqiResult;
  readonly plan: DailyPlan;
} {
  return {
    aqi: selectCurrentAqi(state, nowMs),
    plan: selectDayPlan(state),
  };
}

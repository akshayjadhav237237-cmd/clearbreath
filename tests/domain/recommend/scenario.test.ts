import { describe, expect, it } from 'vitest';
import { DEFAULT_HOUSEHOLD_PERSONA } from '../../../src/config/persona';
import { getActionById, getActionCatalog } from '../../../src/domain/actions';
import type {
  AqiResult,
  HouseholdProfile,
} from '../../../src/domain/contracts';
import { calculateIndoorPm25 } from '../../../src/domain/exposure';
import {
  aqiToPm25,
  calculateActionDoseReduction,
  calculateHouseholdBaselineDose,
  compareChoices,
  generateRecommendations,
  summarizeScenario,
} from '../../../src/domain/recommend';
import { STANDARD_EXPOSURE_ASSUMPTIONS } from '../../../src/domain/recommend/constants';
import { TEST_DAILY_PLAN } from './fixtures';

const SEAL_ID = 'act-indoor-seal-gaps';
const INCENSE_ID = 'act-indoor-no-incense-candles';
const PURIFIER_ON_NOTE = 'Purifier status: Active CADR 250 m³/h';
const PURIFIER_OFF_NOTE = 'Purifier status: No active purifier';
const P = DEFAULT_HOUSEHOLD_PERSONA;
const AQI: AqiResult = { value: 350, category: 'veryPoor', dominant: 'pm25' };
const NOIDA = { value: 104, category: 'moderate', dominant: 'pm25' } as const;
const UNPURIFIED: HouseholdProfile = {
  ...P,
  home: { ...P.home, purifierCadrM3h: null },
};

function expectAllIntegers(s: ReturnType<typeof summarizeScenario>): void {
  for (const [k, v] of Object.entries(s)) {
    if (k !== 'assumptions') expect(Number.isInteger(v)).toBe(true);
  }
}

describe('Purifier CADR impact on baseline and scenario doses', () => {
  it('reduces baseline, recommendation, and scenario doses when purifier is active', () => {
    const baseOn = calculateHouseholdBaselineDose(P, 185);
    const baseOff = calculateHouseholdBaselineDose(UNPURIFIED, 185);
    expect(baseOn).toBeLessThan(baseOff);
    const seal = getActionById(SEAL_ID);
    if (!seal) throw new Error('Missing seal action');
    expect(calculateActionDoseReduction(seal, P, 185, baseOn)).toBeLessThan(
      calculateActionDoseReduction(seal, UNPURIFIED, 185, baseOff)
    );
    const scenOn = summarizeScenario(P, AQI, [], 185);
    const scenOff = summarizeScenario(UNPURIFIED, AQI, [], 185);
    expect(scenOn.baselineIndoorPm25).toBeLessThan(scenOff.baselineIndoorPm25);
    expect(scenOn.baselineDoseUg).toBeLessThan(scenOff.baselineDoseUg);
    expect(scenOn.assumptions).toContain(PURIFIER_ON_NOTE);
    expect(scenOff.assumptions).toContain(PURIFIER_OFF_NOTE);
  });
});

describe('Purifier CADR impact on compareChoices', () => {
  it('reflects home purifier CADR inside compareChoices indoor evaluation', () => {
    const seal = getActionById(SEAL_ID);
    const n95 = getActionById('act-outdoor-wear-n95-transit');
    if (!seal || !n95) throw new Error('Missing compare actions');
    const ctx = { commuteKm: 12, currentOutdoorPm25: 250 };
    const cmpOn = compareChoices(seal, n95, { ...ctx, home: P.home });
    const cmpOff = compareChoices(seal, n95, { ...ctx, home: UNPURIFIED.home });
    expect(cmpOn.doseDeltaUg).toBeLessThan(cmpOff.doseDeltaUg);
  });
});

describe('summarizeScenario multi-action combination', () => {
  it('combines multi-action reductions multiplicatively with bounded integer outputs', () => {
    const carProfile: HouseholdProfile = {
      ...P,
      lifestyle: {
        ...P.lifestyle,
        commute: { mode: 'car', distanceKm: 10, minutes: 30 },
      },
    };
    const actions = [
      'act-indoor-box-fan',
      SEAL_ID,
      'act-indoor-close-windows-smog',
      'act-indoor-kitchen-exhaust',
      'act-outdoor-wear-n95-transit',
      'act-outdoor-wear-ffp2-mask',
      'act-mobility-metro-shift',
    ];
    const s = summarizeScenario(carProfile, AQI, actions, 185);
    expectAllIntegers(s);
    expect(s.mitigatedIndoorPm25).toBeGreaterThan(0);
    expect(s.mitigatedIndoorPm25).toBeLessThan(s.baselineIndoorPm25);
    expect(s.mitigatedDoseUg).toBeGreaterThanOrEqual(0);
    expect(s.mitigatedDoseUg).toBeLessThan(s.baselineDoseUg);
    expect(s.doseSavedBasisPoints).toBeGreaterThan(0);
    expect(s.doseSavedBasisPoints).toBeLessThanOrEqual(10000);
    expect(s.totalCostRupees).toBe(3330);
    expect(s.totalCo2eSavedGrams).toBe(560);
    for (const std of STANDARD_EXPOSURE_ASSUMPTIONS) {
      expect(s.assumptions).toContain(std);
    }
  });
});

describe('summarizeScenario filtering and edge inputs', () => {
  it('deduplicates repeated IDs and filters unknown or ineligible actions', () => {
    const tight: HouseholdProfile = {
      ...UNPURIFIED,
      home: { ...UNPURIFIED.home, sealing: 'tight', hasKitchenExhaust: false },
    };
    const single = summarizeScenario(P, AQI, [SEAL_ID], 185);
    const dup = summarizeScenario(P, AQI, [SEAL_ID, SEAL_ID, 'unknown'], 185);
    expect(dup).toEqual(single);
    const blocked = [
      'act-household-chulha-to-clean',
      SEAL_ID,
      'act-indoor-kitchen-exhaust',
      'act-mobility-metro-shift',
    ];
    const filtered = summarizeScenario(tight, AQI, blocked, 185);
    expect(filtered.mitigatedIndoorPm25).toBe(filtered.baselineIndoorPm25);
    expect(filtered.mitigatedDoseUg).toBe(filtered.baselineDoseUg);
    expect(filtered.doseSavedBasisPoints).toBe(0);
    expect(filtered.totalCostRupees).toBe(0);
    expect(filtered.totalCo2eSavedGrams).toBe(0);
  });

  it('handles negative or non-finite inputs and empty-member edges safely', () => {
    const empty: HouseholdProfile = { ...P, members: [] };
    const negAqi = { value: -10, category: 'good', dominant: 'pm25' } as const;
    const zero = summarizeScenario(empty, negAqi, ['act-indoor-box-fan'], 0);
    expectAllIntegers(zero);
    expect(zero.outdoorPm25).toBe(0);
    expect(zero.baselineDoseUg).toBe(0);
    expect(zero.mitigatedDoseUg).toBe(0);
    expect(zero.doseSavedBasisPoints).toBe(0);
    expect(summarizeScenario(empty, AQI, [], -15).outdoorPm25).toBe(0);
    expect(summarizeScenario(empty, AQI, [], Number.NaN).outdoorPm25).toBe(0);
  });
});

describe('summarizeScenario explicit outdoorPm25 and parity', () => {
  it('uses supplied outdoorPm25 directly for Noida reading instead of AQI inversion', () => {
    const summary = summarizeScenario(P, NOIDA, [], 62);
    const indoorRes = calculateIndoorPm25(62, P.home, true);
    expect(aqiToPm25(104)).toBe(61);
    expect(summary.outdoorPm25).toBe(62);
    expect(indoorRes.ok ? indoorRes.value : -1).toBe(20);
    expect(summary.baselineIndoorPm25).toBe(20);
    expect(summary.baselineDoseUg).toBe(1064);
    expect(summary.baselineDoseUg).toBe(calculateHouseholdBaselineDose(P, 62));
    expect(calculateHouseholdBaselineDose(P, 61)).toBe(1020);
  });

  it('matches previous results when supplied outdoorPm25 equals aqiToPm25(aqi.value)', () => {
    const s = summarizeScenario(P, AQI, [SEAL_ID], aqiToPm25(AQI.value));
    expect(s).toEqual({
      outdoorPm25: 185,
      baselineIndoorPm25: 58,
      mitigatedIndoorPm25: 46,
      baselineDoseUg: 3107,
      mitigatedDoseUg: 2603,
      doseSavedBasisPoints: 1622,
      totalCostRupees: 500,
      totalCo2eSavedGrams: 0,
      assumptions: [
        ...STANDARD_EXPOSURE_ASSUMPTIONS,
        PURIFIER_ON_NOTE,
        'Multiple eligible indoor and exposure effects are combined multiplicatively.',
      ],
    });
  });
});

describe('act-indoor-no-incense-candles low confidence and combustion assumption', () => {
  it('marks incense elimination as low confidence and attaches explicit assumptions', () => {
    const action = getActionById(INCENSE_ID);
    if (!action) throw new Error('Missing incense action');
    expect(action.confidence).toBe('low');
    expect(action.description.toLowerCase()).toContain('prior regular indoor');
    expect(action.description.toLowerCase()).toContain('no indoor source term');
    const hasNote = (items: readonly string[]) =>
      items.some((a) => /prior indoor incense/i.test(a));
    const incScen = summarizeScenario(P, AQI, [INCENSE_ID], 185);
    const sealScen = summarizeScenario(P, AQI, [SEAL_ID], 185);
    expect(hasNote(incScen.assumptions)).toBe(true);
    expect(hasNote(sealScen.assumptions)).toBe(false);
    const cat = getActionCatalog();
    const rec = generateRecommendations(P, AQI, TEST_DAILY_PLAN, cat);
    if (!rec.ok) throw new Error('Expected recommendation ok');
    const inc = rec.value.items.find((i) => i.action.id === INCENSE_ID);
    const seal = rec.value.items.find((i) => i.action.id === SEAL_ID);
    expect(hasNote(inc?.explanation.assumptions ?? [])).toBe(true);
    expect(hasNote(seal?.explanation.assumptions ?? [])).toBe(false);
  });
});

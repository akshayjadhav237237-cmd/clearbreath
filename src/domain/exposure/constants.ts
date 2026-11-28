import type { AgeGroup } from '../contracts';
import type {
  BreathingRateParam,
  DepositionParam,
  MaskEfficiencyParam,
  MaskType,
  PenetrationParam,
  SealingRateMap,
  SourceReference,
} from './types';

const SOURCE_ASHRAE = 'ashrae-62-2-residential';
const SOURCE_EFH_19 = 'epa-efh-chapter-19';
const SOURCE_PENETRATION = 'epa-indoor-pm';
const SOURCE_THATCHER = 'thatcher-deposition-pm25';
const SOURCE_NIOSH_FIT = 'ecfr-niosh-42cfr84';
const SOURCE_CDC_MASK = 'cdc-mask-study';
const SOURCE_CLOTH_MASK = 'epa-cloth-mask-efficiency';
const SOURCE_EPA_EXPOSURE = 'epa-exposure-factors-handbook';

/** Verified academic and regulatory scientific literature source references. */
export const EXPOSURE_SOURCES: Readonly<Record<string, SourceReference>> = {
  [SOURCE_ASHRAE]: {
    id: SOURCE_ASHRAE,
    title:
      'ASHRAE Standard 62.2-2022: Ventilation and Acceptable Indoor Air Quality in Residential Buildings (PNNL Mirror)',
    url: 'https://basc.pnnl.gov/library/standard-622-2022-ventilation-and-acceptable-indoor-air-quality-residential-buildings',
  },
  [SOURCE_EFH_19]: {
    id: SOURCE_EFH_19,
    title:
      'US EPA Exposure Factors Handbook Chapter 19 (2018 Update): Building Characteristics & Particle Deposition',
    url: 'https://www.epa.gov/expobox/exposure-factors-handbook-chapter-19',
  },
  [SOURCE_PENETRATION]: {
    id: SOURCE_PENETRATION,
    title:
      'US EPA Indoor Particulate Matter: Infiltration, Combustion & Kitchen Ventilation',
    url: 'https://www.epa.gov/indoor-air-quality-iaq/indoor-particulate-matter',
  },
  [SOURCE_THATCHER]: {
    id: SOURCE_THATCHER,
    title:
      'Thatcher & Layton (1995) & Thatcher et al. (2002 via EPA EFH Table 19-35): Indoor Particle Deposition',
    url: 'https://doi.org/10.1016/1352-2310(95)00016-R',
  },
  [SOURCE_NIOSH_FIT]: {
    id: SOURCE_NIOSH_FIT,
    title:
      '42 CFR Part 84 Subpart K (§ 84.170): NIOSH Nonpowered Particulate Respirators (N95 95% Minimum)',
    url: 'https://www.ecfr.gov/api/versioner/v1/full/2026-01-01/title-42.xml?part=84&subpart=K',
  },
  [SOURCE_CDC_MASK]: {
    id: SOURCE_CDC_MASK,
    title:
      'Brooks et al. (MMWR 2021, PMC7891692): Maximizing Fit for Cloth and Medical Procedure Masks',
    url: 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&id=PMC7891692&retmode=xml',
  },
  [SOURCE_CLOTH_MASK]: {
    id: SOURCE_CLOTH_MASK,
    title:
      'US EPA Research: Evaluating the Effectiveness of Facial Coverings and Masks (links Clapp et al. PMC7729588)',
    url: 'https://www.epa.gov/emergency-response-research/evaluating-effectiveness-facial-coverings-and-masks',
  },
  [SOURCE_EPA_EXPOSURE]: {
    id: SOURCE_EPA_EXPOSURE,
    title:
      'US EPA Exposure Factors Handbook Chapter 6: Inhalation Rates (2011)',
    url: 'https://www.epa.gov/expobox/exposure-factors-handbook-chapter-6',
  },
};

/** Residential air exchange rate parameters categorized by building envelope sealing class. */
export const AIR_EXCHANGE_RATES: Readonly<SealingRateMap> = {
  leaky: {
    ratePerHour: 3 / 2,
    sourceId: SOURCE_ASHRAE,
    minPerHour: 1.0,
    maxPerHour: 3.0,
  },
  average: {
    ratePerHour: 0.8,
    sourceId: SOURCE_ASHRAE,
    minPerHour: 0.5,
    maxPerHour: 1.0,
  },
  tight: {
    ratePerHour: 0.35,
    sourceId: SOURCE_ASHRAE,
    minPerHour: 0.2,
    maxPerHour: 0.5,
  },
};

/** Ambient fine particulate penetration factor through building envelopes. */
export const PENETRATION_FACTOR: Readonly<PenetrationParam> = {
  factor: 0.8,
  sourceId: SOURCE_PENETRATION,
  min: 0.6,
  max: 1.0,
};

/** Indoor surface deposition loss rate for fine particulate matter. */
export const SURFACE_DEPOSITION_RATE: Readonly<DepositionParam> = {
  ratePerHour: 0.24,
  sourceId: SOURCE_THATCHER,
  minPerHour: 0.1,
  maxPerHour: 0.5,
};

/** Mask filtration and inward leakage performance specifications across mask classifications. */
export const MASK_EFFICIENCIES: Readonly<
  Record<MaskType, MaskEfficiencyParam>
> = {
  n95: {
    nominalBps: 9500,
    effectiveBps: 8500,
    sourceId: SOURCE_NIOSH_FIT,
  },
  surgical: {
    nominalBps: 6000,
    effectiveBps: 4000,
    sourceId: SOURCE_CDC_MASK,
  },
  cloth: {
    nominalBps: 3000,
    effectiveBps: 1500,
    sourceId: SOURCE_CLOTH_MASK,
  },
  none: {
    nominalBps: 0,
    effectiveBps: 0,
    sourceId: 'none',
  },
};

/** Age-specific baseline resting inhalation volumetric rates. */
export const RESTING_BREATHING_RATES: Readonly<
  Record<AgeGroup, BreathingRateParam>
> = {
  infant: {
    rateM3h: 0.25,
    sourceId: SOURCE_EPA_EXPOSURE,
  },
  child: {
    rateM3h: 0.5,
    sourceId: SOURCE_EPA_EXPOSURE,
  },
  adult: {
    rateM3h: 0.75,
    sourceId: SOURCE_EPA_EXPOSURE,
  },
  older: {
    rateM3h: 0.65,
    sourceId: SOURCE_EPA_EXPOSURE,
  },
};

/** Adult active inhalation volumetric rate parameter. */
export const ADULT_ACTIVE_BREATHING_RATE: Readonly<BreathingRateParam> = {
  rateM3h: 3 / 2,
  sourceId: SOURCE_EPA_EXPOSURE,
};

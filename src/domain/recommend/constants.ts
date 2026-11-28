import type { CommuteMode } from '../contracts';
import type { RecommendationSource } from './types';

/** Specific lifecycle greenhouse gas emissions factors in grams CO2e per passenger-km. */
export const COMMUTE_EMISSION_FACTORS: Readonly<Record<CommuteMode, number>> = {
  walk: 0,
  cycle: 0,
  metro: 18,
  bus: 35,
  twoWheeler: 45,
  autoRickshaw: 65,
  car: 150,
};

/** Average working days per calendar month for recurring commute calculations. */
export const WORKING_DAYS_PER_MONTH = 22;

/** Minutes in a standard 24-hour diurnal cycle. */
export const MINUTES_PER_DAY = 1440;

/** Verified bibliographic citations for recommendation and emission models. */
export const RECOMMENDATION_SOURCES: Readonly<
  Record<string, RecommendationSource>
> = {
  'dmrc-sustainability-report': {
    id: 'dmrc-sustainability-report',
    title: 'Delhi Metro Rail Corporation Sustainability Report 2015-16',
    url: 'https://delhimetrorail.com/otherdocuments/Sustainability-Report.pdf',
  },
  'cpcb-arai-vehicular-emissions-2008': {
    id: 'cpcb-arai-vehicular-emissions-2008',
    title:
      'CPCB & ARAI Emission Factor Development for Indian Vehicles (ICAP Draft Report, Rev. 4, 2008)',
    url: 'https://cpcb.gov.in/source-apportioment-studies/Emission_Factors_Vehicles.pdf',
  },
  'ashrae-62-2-residential': {
    id: 'ashrae-62-2-residential',
    title:
      'ASHRAE Standard 62.2-2022: Ventilation and Acceptable Indoor Air Quality in Residential Buildings (PNNL Mirror)',
    url: 'https://basc.pnnl.gov/library/standard-622-2022-ventilation-and-acceptable-indoor-air-quality-residential-buildings',
  },
  'epa-efh-chapter-19': {
    id: 'epa-efh-chapter-19',
    title:
      'US EPA Exposure Factors Handbook Chapter 19 (2018 Update): Building Characteristics & Particle Deposition',
    url: 'https://www.epa.gov/expobox/exposure-factors-handbook-chapter-19',
  },
  'ecfr-niosh-42cfr84': {
    id: 'ecfr-niosh-42cfr84',
    title:
      '42 CFR Part 84 Subpart K (§ 84.170): NIOSH Nonpowered Particulate Respirators (N95 95% Minimum)',
    url: 'https://www.ecfr.gov/api/versioner/v1/full/2026-01-01/title-42.xml?part=84&subpart=K',
  },
  'cpcb-naqi-2014': {
    id: 'cpcb-naqi-2014',
    title: 'CPCB National Air Quality Index Guidelines',
    url: 'https://cpcb.gov.in/National-Air-Quality-Index/',
  },
  'epa-indoor-pm': {
    id: 'epa-indoor-pm',
    title:
      'US EPA Indoor Particulate Matter: Infiltration, Combustion & Kitchen Ventilation',
    url: 'https://www.epa.gov/indoor-air-quality-iaq/indoor-particulate-matter',
  },
};

/** Standard computational assumptions attached to recommendation explanations. */
export const STANDARD_EXPOSURE_ASSUMPTIONS: readonly string[] = [
  'Standard diurnal exposure pattern with average indoor occupancy',
  'Indoor infiltration based on building envelope sealing class',
  'Commute exposure calculated for round-trip travel',
  'Dose reductions aggregated across all living household members',
];

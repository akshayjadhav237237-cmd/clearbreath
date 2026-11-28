/** Verified scientific citation and regulatory source reference. */
export interface ActionSource {
  readonly id: string;
  readonly title: string;
  readonly organization: string;
  readonly url: string;
}

export const SOURCE_WHO = 'who-air-quality-guidelines-2021';
export const SOURCE_WHO_INTERVENTIONS = 'who-personal-interventions-2020';
export const SOURCE_WHO_COOKING = 'who-household-fuel-2014';
export const SOURCE_SAMEER = 'cpcb-sameer-app';
export const SOURCE_CPCB_DOS = 'cpcb-dos-and-donts';
export const SOURCE_CPCB_NAQI_REPORT = 'cpcb-naqi-report-2014';
export const SOURCE_EPA_CLEANERS = 'epa-indoor-air-cleaners';
export const SOURCE_EPA_PM = 'epa-indoor-pm';
export const SOURCE_EPA_SOURCES_PM = 'epa-sources-indoor-pm';
export const SOURCE_EPA_DIY = 'epa-diy-air-cleaners';
export const SOURCE_IITK = 'iitk-delhi-air-study';
export const SOURCE_ARAI = 'cpcb-arai-vehicular-emissions-2008';
export const SOURCE_DMRC = 'dmrc-sustainability-report';
export const SOURCE_ECFR_N95 = 'ecfr-niosh-42cfr84';
export const SOURCE_WRI_TRANSPORT = 'wri-india-transport-ef-2015';

const ORG_CPCB = 'Central Pollution Control Board';
const ORG_EPA = 'US Environmental Protection Agency';
const ORG_WHO = 'World Health Organization';

/** Curated registry of verified empirical evidence sources. */
export const ACTION_SOURCES: readonly ActionSource[] = [
  {
    id: SOURCE_ARAI,
    title:
      'CPCB & ARAI Emission Factor Development for Indian Vehicles (ICAP Draft Report, Rev. 4, 2008)',
    organization: 'Central Pollution Control Board & ARAI',
    url: 'https://cpcb.gov.in/source-apportioment-studies/Emission_Factors_Vehicles.pdf',
  },
  {
    id: SOURCE_WRI_TRANSPORT,
    title: 'India Specific Road Transport Emission Factors (2015)',
    organization: 'India GHG Program (WRI India, TERI, CII)',
    url: 'https://shaktifoundation.in/wp-content/uploads/2017/06/WRI-2015-India-Specific-Road-Transport-Emission-Factors.pdf',
  },
  {
    id: SOURCE_DMRC,
    title: 'Delhi Metro Rail Corporation Sustainability Report 2015-16',
    organization: 'Delhi Metro Rail Corporation',
    url: 'https://delhimetrorail.com/otherdocuments/Sustainability-Report.pdf',
  },
  {
    id: SOURCE_WHO,
    title: 'WHO Global Air Quality Guidelines 2021',
    organization: ORG_WHO,
    url: 'https://www.who.int/publications/i/item/9789240034228',
  },
  {
    id: SOURCE_WHO_INTERVENTIONS,
    title:
      'Personal Interventions and Risk Communication on Air Pollution (2020)',
    organization: ORG_WHO,
    url: 'https://www.who.int/publications/i/item/9789240000278',
  },
  {
    id: SOURCE_WHO_COOKING,
    title:
      'WHO Guidelines for Indoor Air Quality: Household Fuel Combustion (2014)',
    organization: ORG_WHO,
    url: 'https://www.who.int/publications/i/item/9789241548885',
  },
  {
    id: SOURCE_SAMEER,
    title: 'CPCB Mobile Applications Overview: Sameer App',
    organization: ORG_CPCB,
    url: 'https://cpcb.gov.in/APPs_CPCB.pdf',
  },
  {
    id: SOURCE_CPCB_DOS,
    title: "CPCB Public Do's and Don'ts (Carpool, Active Commute, Rush Hours)",
    organization: ORG_CPCB,
    url: 'https://cpcb.gov.in/Do-s-and-Don-ts/',
  },
  {
    id: SOURCE_CPCB_NAQI_REPORT,
    title: 'CPCB National Air Quality Index Expert Group Report (2014)',
    organization: ORG_CPCB,
    url: 'https://cpcb.gov.in/displaypdf.php?id=bmF0aW9uYWwtYWlyLXF1YWxpdHktaW5kZXgvRklOQUwtUkVQT1JUX0FRSV8ucGRm',
  },
  {
    id: SOURCE_EPA_CLEANERS,
    title:
      'Air Cleaners and Air Filters in the Home (Guide to Air Cleaners, 2nd Ed., Aug 2018)',
    organization: ORG_EPA,
    url: 'https://www.epa.gov/indoor-air-quality-iaq/air-cleaners-and-air-filters-home',
  },
  {
    id: SOURCE_EPA_PM,
    title: 'US EPA Indoor Particulate Matter & Exhaust Ventilation Guidance',
    organization: ORG_EPA,
    url: 'https://www.epa.gov/indoor-air-quality-iaq/indoor-particulate-matter',
  },
  {
    id: SOURCE_EPA_SOURCES_PM,
    title: 'US EPA Sources of Indoor Particulate Matter (PM)',
    organization: ORG_EPA,
    url: 'https://www.epa.gov/indoor-air-quality-iaq/sources-indoor-particulate-matter-pm',
  },
  {
    id: SOURCE_EPA_DIY,
    title: 'US EPA Research on DIY Box-Fan Air Cleaners for Wildfire Smoke',
    organization: ORG_EPA,
    url: 'https://www.epa.gov/air-research/research-diy-air-cleaners-reduce-wildfire-smoke-indoors',
  },
  {
    id: SOURCE_IITK,
    title: 'IIT Kanpur Comprehensive Study on Air Pollution in Delhi (2016)',
    organization: 'Indian Institute of Technology Kanpur',
    url: 'https://environment.delhi.gov.in/sites/default/files/environment/generic_multiple_files/final_report09jan2016_1.pdf',
  },
  {
    id: SOURCE_ECFR_N95,
    title:
      '42 CFR Part 84 Subpart K (§ 84.170): Nonpowered Particulate Respirators (N95 95% Minimum)',
    organization: 'US National Archives eCFR / NIOSH',
    url: 'https://www.ecfr.gov/api/versioner/v1/full/2026-01-01/title-42.xml?part=84&subpart=K',
  },
];

/** Map of action sources indexed by identifier. */
export const ACTION_SOURCES_MAP: ReadonlyMap<string, ActionSource> = new Map(
  ACTION_SOURCES.map((source) => [source.id, source])
);

/** Retrieves a source citation by unique identifier. */
export function getActionSourceById(id: string): ActionSource | undefined {
  return ACTION_SOURCES_MAP.get(id);
}

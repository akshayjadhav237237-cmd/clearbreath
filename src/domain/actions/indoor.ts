import type { Action } from '../contracts';
import {
  SOURCE_EPA_DIY,
  SOURCE_EPA_PM,
  SOURCE_EPA_SOURCES_PM,
  SOURCE_WHO,
  SOURCE_WHO_INTERVENTIONS,
} from './sources';

const CAT_INDOOR = 'indoor';
const TYPE_INDOOR_PM25 = 'indoorPm25Reduction';
const CONF_HIGH = 'high';

/** Curated particulate mitigation actions for indoor living environments. */
export const INDOOR_ACTIONS: readonly Action[] = [
  {
    id: 'act-indoor-seal-gaps',
    category: CAT_INDOOR,
    title: 'Seal window and door gaps with foam weatherstripping',
    description:
      'Apply self-adhesive high-density foam or EPDM rubber weatherstripping along window frames and door perimeters to block ambient PM2.5 infiltration.',
    costRupees: 500,
    effort: 2,
    effects: [
      {
        type: TYPE_INDOOR_PM25,
        formulaId: 'infiltration-reduction-weatherstrip',
        reductionBasisPoints: 2000,
      },
    ],
    sourceIds: [SOURCE_EPA_SOURCES_PM],
    confidence: CONF_HIGH,
  },
  {
    id: 'act-indoor-box-fan',
    category: CAT_INDOOR,
    title: 'DIY box-fan air cleaner with MERV-13 filter',
    description:
      'Fasten a 20-inch MERV-13 furnace filter to the intake side of a standard domestic box fan with duct tape to build an effective high-CADR particulate air cleaner.',
    costRupees: 2500,
    effort: 2,
    effects: [
      {
        type: TYPE_INDOOR_PM25,
        formulaId: 'cadr-merv13-boxfan',
        reductionBasisPoints: 6500,
      },
    ],
    sourceIds: [SOURCE_EPA_DIY, SOURCE_WHO_INTERVENTIONS],
    confidence: CONF_HIGH,
  },
  {
    id: 'act-indoor-close-windows-smog',
    category: CAT_INDOOR,
    title: 'Close windows during peak morning and evening smog hours',
    description:
      'Keep all exterior windows, balconies, and ventilation dampers shut tight during morning and evening inversion hours (06:00-10:00 and 19:00-23:00).',
    costRupees: 0,
    effort: 1,
    effects: [
      {
        type: TYPE_INDOOR_PM25,
        formulaId: 'inversion-window-closure',
        reductionBasisPoints: 3000,
      },
    ],
    sourceIds: [SOURCE_WHO_INTERVENTIONS],
    confidence: CONF_HIGH,
  },
  {
    id: 'act-indoor-wet-mopping',
    category: CAT_INDOOR,
    title: 'Wet mopping rather than dry sweeping',
    description:
      'Clean indoor tile and hard floors using a damp microfiber mop rather than dry brooms to avoid re-suspending settled hazardous fine dust particles.',
    costRupees: 200,
    effort: 1,
    effects: [
      {
        type: TYPE_INDOOR_PM25,
        formulaId: 'dust-resuspension-reduction',
        reductionBasisPoints: 1500,
      },
    ],
    sourceIds: [SOURCE_EPA_SOURCES_PM],
    confidence: 'medium',
  },
  {
    id: 'act-indoor-kitchen-exhaust',
    category: CAT_INDOOR,
    title: 'Operate kitchen exhaust during cooking',
    description:
      'Run the range hood or kitchen exhaust fan at maximum setting during all frying, tadka, and baking to evacuate cooking aerosols and ultrafine particles.',
    costRupees: 0,
    effort: 1,
    effects: [
      {
        type: TYPE_INDOOR_PM25,
        formulaId: 'kitchen-source-exhaust',
        reductionBasisPoints: 4000,
      },
    ],
    sourceIds: [SOURCE_EPA_PM],
    confidence: CONF_HIGH,
  },
  {
    id: 'act-indoor-no-incense-candles',
    category: CAT_INDOOR,
    title: 'Eliminate indoor incense and candle burning',
    description:
      'Avoid lighting agarbatti, dhoop, and paraffin candles indoors to eliminate domestic carbon soot and VOC peaks. Estimate assumes prior regular indoor incense or candle burning, as the steady-state ambient balance model has no indoor source term.',
    costRupees: 0,
    effort: 1,
    effects: [
      {
        type: TYPE_INDOOR_PM25,
        formulaId: 'incense-combustion-elimination',
        reductionBasisPoints: 4500,
      },
    ],
    sourceIds: [SOURCE_EPA_SOURCES_PM, SOURCE_WHO],
    confidence: 'low',
  },
];

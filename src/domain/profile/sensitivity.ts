import type { Member, SensitivityLevel } from '../contracts';

/** Internal Clearbreath clinical triage rule identifier (informed generally by CPCB NAQI Table 3.12). */
export const SENSITIVITY_RULE_BASIS = 'clearbreath-sensitivity-heuristic';

/** Determines member sensitivity level strictly for exposure advisory tiering. */
export function determineMemberSensitivity(member: Member): SensitivityLevel {
  if (
    member.respiratoryCondition ||
    member.ageGroup === 'infant' ||
    member.ageGroup === 'older'
  ) {
    return 'high';
  }
  if (member.ageGroup === 'child') {
    return 'elevated';
  }
  return 'low';
}

/** Determines household sensitivity as the maximum sensitivity across all members. */
export function determineHouseholdSensitivity(
  members: readonly Member[]
): SensitivityLevel {
  let hasElevated = false;
  for (const member of members) {
    const level = determineMemberSensitivity(member);
    if (level === 'high') {
      return 'high';
    }
    if (level === 'elevated') {
      hasElevated = true;
    }
  }
  return hasElevated ? 'elevated' : 'low';
}

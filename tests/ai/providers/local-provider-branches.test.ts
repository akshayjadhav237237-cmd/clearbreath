import { describe, expect, it } from 'vitest';
import type { LlmSafeContext } from '../../../src/ai/contracts';
import { LocalProvider } from '../../../src/ai/providers';

const BASE: LlmSafeContext = {
  city: 'Delhi',
  aqiCategory: 'severe',
  aqiValue: 430,
  sensitivityLevel: 'high',
  ageGroupsPresent: ['child'],
  homeType: 'apartment',
  sealing: 'average',
  cookingFuel: 'png',
  commuteMode: 'metro',
  budgetBand: 'medium',
  language: 'en',
  facts: [],
  question: null,
};

const provider = new LocalProvider();

/** Builds `count` action facts with predictable ids. */
function actionFacts(count: number): LlmSafeContext['facts'] {
  return Array.from({ length: count }, (_, i) => ({
    id: `act-${i}`,
    kind: 'action' as const,
    text: `Action text ${i}.`,
  }));
}

describe('LocalProvider branch coverage', () => {
  it('caps plan highlights at five and truncates long reasons', async () => {
    const facts = actionFacts(8).map((f) => ({ ...f, text: 'x'.repeat(500) }));
    const res = await provider.explainPlan({ ...BASE, facts });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.highlights).toHaveLength(5);
      expect(res.value.highlights[0]?.reason).toHaveLength(200);
    }
  });

  it('localizes the city label in Hindi', async () => {
    const res = await provider.explainPlan({ ...BASE, language: 'hi' });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.value.summary).not.toMatch(/^Delhi:/);
  });

  it('keeps unknown Hindi city names verbatim', async () => {
    const res = await provider.explainPlan({
      ...BASE,
      language: 'hi',
      city: 'Atlantis',
    });
    expect(res.ok && res.value.summary.startsWith('Atlantis:')).toBe(true);
  });

  it('ignores non-action facts in plan highlights', async () => {
    const res = await provider.explainPlan({
      ...BASE,
      facts: [{ id: 'm1', kind: 'aqi', text: 'PM2.5 high' }],
    });
    expect(res.ok && res.value.highlights).toEqual([]);
  });
});

describe('LocalProvider answer branches', () => {
  it.each(['inhaler', 'fever', 'इनहेलर'])(
    'answers medical question %s with the disclaimer only',
    async (question) => {
      const res = await provider.answer({
        ...BASE,
        facts: actionFacts(2),
        question,
      });
      expect(res.ok && res.value.usedActionIds).toEqual([]);
    }
  );

  it('uses at most three facts and caps answers at 600 characters', async () => {
    const facts = actionFacts(6).map((f) => ({ ...f, text: 'y'.repeat(400) }));
    const res = await provider.answer({ ...BASE, facts, question: 'what now' });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.value.usedActionIds).toHaveLength(3);
      expect(res.value.answer.length).toBeLessThanOrEqual(600);
    }
  });

  it('returns the generic answer when no action facts exist', async () => {
    const res = await provider.answer({ ...BASE, question: 'hello' });
    expect(res.ok && res.value.usedActionIds).toEqual([]);
    expect(res.ok && res.value.refusal).toBe(false);
  });

  it('answers in Hindi', async () => {
    const res = await provider.answer({
      ...BASE,
      language: 'hi',
      facts: actionFacts(1),
      question: 'क्या करें',
    });
    expect(res.ok && /[ऀ-ॿ]/.test(res.value.answer)).toBe(true);
  });
});

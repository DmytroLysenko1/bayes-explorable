import { describe, expect, it } from 'vitest';
import { AgeCurve, Catalog, HYPOTHETICAL_TEST } from '../src/data/catalog';
import { Outcome } from '../src/domain/outcome';
import { ExplorerState } from '../src/state/explorerState';
import { Highlight } from '../src/state/highlight';
import { counted, PEOPLE_GENITIVE, percent } from '../src/ui/format';

const ageCurve = new AgeCurve('синдром Дауна', HYPOTHETICAL_TEST.id, { citation: '', url: '' }, [
  { age: 20, prevalence: 0.001 },
  { age: 30, prevalence: 0.002 },
  { age: 40, prevalence: 0.01 },
]);

function freshState(): ExplorerState {
  return new ExplorerState(new Catalog([HYPOTHETICAL_TEST], ageCurve), HYPOTHETICAL_TEST);
}

describe('percent', () => {
  it.each([
    [0.0902, '9%'],
    [0.9996, '99,96%'],
    [0.99999, '> 99,99%'],
    [0.000001, '< 0,01%'],
    [1, '100%'],
    [0, '0%'],
  ])('formats %f as %s', (probability, text) => {
    expect(percent(probability)).toBe(text);
  });
});

describe('counted', () => {
  it.each([
    [1, '1 людини'],
    [11, '11 людей'],
    [21, '21 людини'],
    [94, '94 людей'],
    [1000, '1 000 людей'],
  ])('agrees %i with its noun', (value, text) => {
    expect(counted(value, PEOPLE_GENITIVE).replace(/\s/g, ' ')).toBe(text);
  });
});

describe('AgeCurve', () => {
  it('maps a prevalence back to the age it came from', () => {
    expect(ageCurve.ageAt(ageCurve.prevalenceAt(34))).toBeCloseTo(34, 9);
  });

  it('clamps prevalences outside the curve to its ends', () => {
    expect(ageCurve.ageAt(0.5)).toBe(40);
    expect(ageCurve.ageAt(0.00001)).toBe(20);
  });

  it('rejects a decreasing curve', () => {
    expect(
      () =>
        new AgeCurve('x', 'x', { citation: '', url: '' }, [
          { age: 20, prevalence: 0.01 },
          { age: 30, prevalence: 0.001 },
        ]),
    ).toThrow(RangeError);
  });
});

describe('ExplorerState', () => {
  it('tells an own prevalence apart from own accuracy', () => {
    const state = freshState();
    state.change({ prevalence: 0.2 });
    expect([state.hasOwnPrevalence(), state.hasOwnAccuracy()]).toEqual([true, false]);
  });

  it('restores the parameters it had before', () => {
    const state = freshState();
    const before = state.parameters.get();
    state.change({ prevalence: 0.2, sensitivity: 0.6 });
    state.restore(before);
    expect(state.parameters.get()).toEqual(before);
  });

  it('keeps a pinned outcome highlighted after the pointer leaves', () => {
    const state = freshState();
    state.togglePin(Outcome.falsePositive);
    state.inspect(Outcome.truePositive);
    state.inspect(null);
    expect(state.highlight.get().equals(Highlight.of(Outcome.falsePositive))).toBe(true);
  });

  it('clears the highlight when the same outcome is unpinned', () => {
    const state = freshState();
    state.togglePin(Outcome.falsePositive);
    state.togglePin(Outcome.falsePositive);
    expect([state.pinned.get(), state.highlight.get().active]).toEqual([null, false]);
  });
});

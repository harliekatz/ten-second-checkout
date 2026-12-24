import { describe, expect, it } from 'vitest';
import {
  MIN_TIME_AWAY,
  newVisit,
  restoreVisit,
  visitReducer,
  type VisitAction,
  type VisitState,
} from './useStoreVisit';

const NEW20 = { id: 'vp-new20', code: 'NEW20' };
const AFFBMSM = { id: 'vp-affbmsm', code: 'AFFBMSM' };

const run = (...actions: VisitAction[]): VisitState => actions.reduce(visitReducer, newVisit());
const copied = (offer = NEW20): VisitAction => ({ type: 'copied', offer, copy: 'copied' });
const opened: VisitAction = { type: 'opened', at: 1000 };
const back = (after = MIN_TIME_AWAY): VisitAction => ({ type: 'back', at: 1000 + after });
const answered = (outcome: 'saved' | 'refused' | 'same' | 'up'): VisitAction => ({
  type: 'answered',
  outcome,
});

describe('offering to hear how it went', () => {
  it('waits until they have opened the store with the code and come back', () => {
    expect(run(copied()).back).toBe(false);
    expect(run(copied(), opened).back).toBe(false);
    expect(run(copied(), opened, back()).back).toBe(true);
  });
  it('ignores a glance at another tab', () => {
    expect(run(copied(), opened, back(MIN_TIME_AWAY - 1)).back).toBe(false);
  });
  it('does not take time away as a sign that they tried it', () => {
    expect(run(copied(), { type: 'left', at: 1000 }, back(MIN_TIME_AWAY * 60)).back).toBe(false);
  });
  it('needs a code in hand', () => {
    expect(run(opened, back())).toEqual(newVisit());
  });
  it('goes away when they copy again or say they have not tried it', () => {
    expect(run(copied(), opened, back(), copied(AFFBMSM))).toMatchObject({
      back: false,
      held: AFFBMSM,
    });
    expect(run(copied(), opened, back(), { type: 'ask' }, { type: 'not-yet' })).toMatchObject({
      back: false,
      asking: false,
      held: NEW20,
    });
  });
});

describe('answers', () => {
  it('sets a code aside only when the store turned it down', () => {
    expect(run(copied(), answered('refused')).refused).toEqual(['vp-new20']);
    for (const outcome of ['saved', 'same', 'up'] as const)
      expect(run(copied(), answered(outcome)).refused).toEqual([]);
  });
  it('can be changed', () => {
    const visit = run(copied(), answered('refused'), { type: 'ask' }, answered('saved'));
    expect(visit).toMatchObject({ outcome: 'saved', refused: [] });
  });
  it('remembers refused codes when the next one is copied', () => {
    expect(run(copied(), answered('refused'), copied(AFFBMSM)).refused).toEqual(['vp-new20']);
  });
});

describe('after a reload', () => {
  it('never says a code is still copied', () => {
    expect(restoreVisit(run(copied(), opened)).copy).toBe('idle');
  });
  it('counts as coming back from the store', () => {
    const left = run(copied(), opened);
    expect(restoreVisit(left, 1000 + MIN_TIME_AWAY).back).toBe(true);
    expect(restoreVisit(left, 1500).back).toBe(false);
  });
  it('keeps the code and the answer', () => {
    expect(restoreVisit(run(copied(), answered('up')))).toMatchObject({
      held: NEW20,
      outcome: 'up',
    });
  });
});

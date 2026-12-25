import { beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('location', { search: '' });
  vi.stubGlobal('addEventListener', () => {});
});

it('records whether a code worked or failed, once for each answer', async () => {
  const { giveFeedback } = await import('./feedback');
  const { eventLog } = await import('./events');
  giveFeedback('FINISH', { worked: true });
  giveFeedback('CREW20', { worked: false });
  // Suggesting a label adds to an answer. It isn't another one, and what was typed stays out of the event.
  giveFeedback('CREW20', { worked: false, label: 'Members only' });
  expect(eventLog.map(({ name, code, detail }) => [name, code, detail])).toEqual([
    ['code_worked', 'FINISH', undefined],
    ['code_failed', 'CREW20', undefined],
  ]);
});

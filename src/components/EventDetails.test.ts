import { describe, expect, it } from 'vitest';
import { dinnerDate, remainingTime } from './EventDetails';

describe('dinner date countdown', () => {
  const end = Date.parse(dinnerDate);
  it('uses midnight in East Africa Time', () => {
    expect(new Date(end).toISOString()).toBe('2027-04-09T21:00:00.000Z');
  });
  it('splits the remaining time into calendar display units', () => {
    expect(remainingTime(end - (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000)).toEqual([2, 3, 4, 5]);
  });
  it('does not show negative time after the date arrives', () => {
    expect(remainingTime(end + 60000)).toEqual([0, 0, 0, 0]);
  });
});

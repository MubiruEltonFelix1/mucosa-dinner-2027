import { describe, expect, it } from 'vitest';
import { tickets, initialReservations, selectSeats, verifyTicket, projectedRevenue } from '@/lib/seating';
const ticket = (type: string) => tickets.find(t => t.type === type)!;
describe('MUCOSA ticket and seating rules', () => {
  it('normalizes codes, rejects invalid and redeemed tickets', () => {
    expect(verifyTicket(' muc-s-101 ', []).ticket?.seats).toBe(1);
    expect(verifyTicket('invalid', []).error).toBeTruthy();
    expect(verifyTicket('MUC-S-101', ['MUC-S-101']).error).toContain('already');
  });
  it('single tickets move their one seat and cannot book VIP tables', () => {
    expect(selectSeats(ticket('single'), 4, 2, ['3-3'], []).selected).toEqual(['4-2']);
    expect(selectSeats(ticket('single'), 1, 2, [], []).selected).toEqual([]);
  });
  it('lecturers book only VIP tables and move their one seat', () => {
    expect(selectSeats(ticket('lecturer'), 2, 3, ['1-2'], []).selected).toEqual(['2-3']);
    expect(selectSeats(ticket('lecturer'), 3, 3, [], []).error).toBeTruthy();
  });
  it('couples can select two seats across tables, never a third', () => {
    expect(selectSeats(ticket('couple'), 4, 1, ['3-3'], []).selected).toEqual(['3-3', '4-1']);
    expect(selectSeats(ticket('couple'), 5, 1, ['3-3','4-1'], []).selected).toHaveLength(2);
  });
  it('full table selects all eight seats only at a free student table', () => {
    expect(selectSeats(ticket('table'), 10, 1, [], initialReservations()).selected).toHaveLength(8);
    expect(selectSeats(ticket('table'), 3, 3, [], initialReservations()).error).toBeTruthy();
    expect(selectSeats(ticket('table'), 1, 2, [], []).selected).toHaveLength(0);
  });
  it('booked seats cannot be selected', () => {
    expect(selectSeats(ticket('single'), 3, 1, [], initialReservations()).selected).toEqual([]);
  });
  it('uses ticket prices once, excluding the unpriced full table', () => {
    expect(projectedRevenue(['MUC-S-101','MUC-C-201','MUC-L-301','MUC-T-401'])).toBe(285000);
  });
});

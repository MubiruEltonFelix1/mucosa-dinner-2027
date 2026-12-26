import { describe, expect, it } from 'vitest';
import { tickets, initialReservations, selectSeats, verifyTicket, projectedRevenue, verifyAndHold, tableAvailability, adjacentPairs, areAdjacent } from '@/lib/seating';
const ticket = (type: string) => tickets.find(t => t.type === type)!;
describe('MUCOSA ticket and seating rules', () => {
  it('holds the exact first clicked seat for singles and lecturers', () => {
    expect(verifyAndHold('MUC-S-101', [], 4, 3, []).selected).toEqual(['4-3']);
    expect(verifyAndHold('MUC-L-301', [], 1, 4, []).selected).toEqual(['1-4']);
  });
  it('holds one clicked couple seat before the second pick', () => {
    const held = verifyAndHold('MUC-C-201', [], 4, 3, []);
    expect(held.selected).toEqual(['4-3']);
    expect(selectSeats(held.ticket!, 4, 4, held.selected, []).selected).toEqual(['4-3','4-4']);
  });
  it('holds all eight seats for a full-table ticket', () => {
    expect(verifyAndHold('MUC-T-401', [], 10, 3, []).selected).toEqual(Array.from({ length: 8 }, (_, i) => `10-${i+1}`));
  });
  it('does not hold VIP seats for student tickets or booked seats for anyone', () => {
    const denied = verifyAndHold('MUC-S-101', [], 1, 4, []);
    expect(denied.selected).toEqual([]);
    expect(denied.ticket).toBeUndefined();
    expect(denied.error).toBe('This table is reserved for Lecturers & VIP guests. Pick any seat from Tables 03–10.');
    expect(verifyAndHold('MUC-S-101', [], 3, 1, initialReservations()).selected).toEqual([]);
  });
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

describe('hybrid hall recommendations', () => {
  it('recommends only completely free guest tables for a full-table ticket', () => {
    const booked = initialReservations();
    expect(Array.from({ length: 10 }, (_, i) => i + 1).filter(n => tableAvailability(ticket('table'), n, booked).recommended)).toEqual([10]);
    expect(tableAvailability(ticket('table'), 1, []).selectable).toBe(false);
  });
  it('recommends an adjacent pair across the circular numbering boundary', () => {
    const booked = Array.from({ length: 6 }, (_, i) => ({ table: 4, seat: i + 2, name: 'Demo', code: 'demo' }));
    expect(adjacentPairs(4, booked)).toEqual([[8, 1]]);
    expect(areAdjacent(['4-8', '4-1'])).toBe(true);
    expect(areAdjacent(['4-1', '5-2'])).toBe(false);
    expect(areAdjacent(['4-1', '4-3'])).toBe(false);
  });
  it('does not recommend a separated pair but permits the existing separate-seat option', () => {
    const booked = [2,4,6,8].map(seat => ({ table: 4, seat, name: 'Demo', code: 'demo' }));
    const info = tableAvailability(ticket('couple'), 4, booked);
    expect(info.selectable).toBe(true);
    expect(info.recommended).toBe(false);
    expect(info.pairs).toEqual([]);
    expect(tableAvailability(ticket('lecturer'), 4, booked).selectable).toBe(false);
  });
});

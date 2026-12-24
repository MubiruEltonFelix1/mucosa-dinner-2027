export type TicketType = 'single' | 'couple' | 'lecturer' | 'table';
export type Ticket = { code: string; type: TicketType; seats: number; price: number | null; label: string };
export type Reservation = { table: number; seat: number; name: string; code: string };
export const tickets: Ticket[] = [
  ...['MUC-S-101', 'MUC-S-102'].map(code => ({ code, type: 'single' as const, seats: 1, price: 65000, label: 'Single' })),
  ...['MUC-C-201', 'MUC-C-202'].map(code => ({ code, type: 'couple' as const, seats: 2, price: 120000, label: 'Couple' })),
  ...['MUC-L-301', 'MUC-L-302'].map(code => ({ code, type: 'lecturer' as const, seats: 1, price: 100000, label: 'Lecturer / VIP' })),
  { code: 'MUC-T-401', type: 'table', seats: 8, price: null, label: 'Full Table' },
];
export const seatKey = (table: number, seat: number) => `${table}-${seat}`;
export function initialReservations(): Reservation[] {
  const names = ['Dr. Sarah Namubiru', 'Prof. James Kato', 'Dr. Grace Nambi', 'Dr. David Mugisha', 'Patricia Auma', 'Brian Ssebuufu', 'Diana Nakato', 'Daniel Okello', 'Esther Atim', 'Ivan Ssemakula', 'Joan Akello', 'Kenneth Ouma', 'Linda Nansubuga', 'Mark Kizza', 'Mercy Namutebi', 'Peter Ochieng', 'Ruth Nankya', 'Samuel Wasswa'];
  const positions = [[1,1],[1,3],[2,2],[2,6],[3,1],[3,2],[3,5],[4,3],[4,7],[5,2],[5,4],[6,1],[6,8],[7,3],[7,6],[8,4],[8,7],[9,2]];
  return positions.map(([table, seat], i) => ({ table: table!, seat: seat!, name: names[i]!, code: `DEMO-${String(i + 1).padStart(3, '0')}` }));
}
export function verifyTicket(code: string, redeemed: string[]): { ticket?: Ticket; error?: string } {
  const normalized = code.trim().toUpperCase();
  const ticket = tickets.find(t => t.code === normalized);
  if (!ticket) return { error: 'This ticket code is not recognized. Please check it and try again.' };
  if (redeemed.includes(normalized)) return { error: 'This ticket has already been redeemed. Your seats are reserved.' };
  return { ticket };
}
export function selectSeats(ticket: Ticket, table: number, seat: number, selected: string[], booked: Reservation[]): { selected: string[]; error?: string } {
  if ((table <= 2) !== (ticket.type === 'lecturer')) return { selected, error: table <= 2 ? 'These tables are reserved for Lecturer / VIP tickets.' : 'Your VIP ticket includes a seat at tables 1–2.' };
  if (ticket.type === 'table') {
    if (booked.some(r => r.table === table)) return { selected, error: 'Choose a completely available table for your group of 8.' };
    return { selected: selected[0]?.startsWith(`${table}-`) ? [] : Array.from({ length: 8 }, (_, i) => seatKey(table, i + 1)) };
  }
  const key = seatKey(table, seat);
  if (booked.some(r => seatKey(r.table, r.seat) === key)) return { selected, error: 'This seat is already reserved.' };
  if (selected.includes(key)) return { selected: selected.filter(s => s !== key) };
  if (ticket.seats === 1) return { selected: [key] };
  if (selected.length >= ticket.seats) return { selected, error: 'Two seats selected. Deselect one to choose a different seat.' };
  return { selected: [...selected, key] };
}
export function projectedRevenue(redeemed: string[]) {
  return tickets.filter(t => redeemed.includes(t.code)).reduce((total, t) => total + (t.price ?? 0), 0);
}
export function verifyAndHold(code: string, redeemed: string[], table: number, seat: number, booked: Reservation[]): { ticket?: Ticket; selected: string[]; error?: string } {
  const verified = verifyTicket(code, redeemed);
  if (!verified.ticket) return { selected: [], error: verified.error ?? 'Check your ticket code.' };
  const result = selectSeats(verified.ticket, table, seat, [], booked);
  if (result.error) return { selected: [], error: table <= 2 && verified.ticket.type !== 'lecturer' ? 'This table is reserved for Lecturers & VIP guests. Pick any seat from Tables 03–10.' : result.error };
  return { ticket: verified.ticket, selected: result.selected };
}

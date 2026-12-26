import type { TicketType } from './seating';
export const dinnerApi = (import.meta.env['VITE_DINNER_API_URL'] as string | undefined)?.trim();
export const liveBooking = !!dinnerApi;
export type SeatCoordinate = { table:number; seat:number };
export type GuestTicket = { type:TicketType; seats:number; price:number; assignments:SeatCoordinate[] };
export async function dinnerRequest<T>(body?:object, session?:string):Promise<T> {
  if(!dinnerApi) throw new Error('Live booking is not enabled.');
  const response=await fetch(dinnerApi,{method:body?'POST':'GET',cache:'no-store',headers:body?{'Content-Type':'application/json',...(session?{Authorization:'Bearer '+session}:{})}:{},...(body?{body:JSON.stringify(body)}:{})});
  const result=await response.json();
  if(!response.ok) throw new Error(typeof result.error==='string'?result.error:'Booking service is unavailable.');
  return result as T;
}

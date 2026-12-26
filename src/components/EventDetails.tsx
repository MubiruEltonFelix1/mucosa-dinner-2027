import { useEffect, useState } from 'react';
import { CalendarDays, MapPin, Shirt } from 'lucide-react';

// The event's start time is still unconfirmed. Count down to the start of
// the calendar date in Uganda (East Africa Time, UTC+03:00).
export const dinnerDate = '2027-04-10T00:00:00+03:00';
export const whatsappNumber = (import.meta.env['VITE_TICKET_WHATSAPP_NUMBER'] as string | undefined)?.replace(/[\s+-]/g, '') ?? '';
export const ticketMessage = 'Hello MUCOSA Dinner team! I would like to get a ticket for the MUCOSA Annual Dinner on 10 April 2027. Please share the available ticket options. Thank you!';
export const whatsappLink = /^[1-9]\d{7,14}$/.test(whatsappNumber)
  ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(ticketMessage)}`
  : null;

export function remainingTime(now: number) {
  const total = Math.max(0, Math.floor((Date.parse(dinnerDate) - now) / 1000));
  return [Math.floor(total / 86400), Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60];
}

export function EventDetails() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const parts = now === null ? null : remainingTime(now);
  const labels = ['Days', 'Hours', 'Minutes', 'Seconds'];

  return <section className="event-details" aria-labelledby="event-details-heading">
    <div className="event-details-top">
      <div className="event-information">
        <h2 id="event-details-heading">The evening awaits<span>.</span></h2>
        <dl className="event-facts">
          <div><CalendarDays aria-hidden="true" size={20}/><dt>Date</dt><dd><time dateTime="2027-04-10">Saturday, 10 April 2027</time></dd></div>
          <div><MapPin aria-hidden="true" size={20}/><dt>Venue</dt><dd>To be confirmed</dd></div>
          <div><Shirt aria-hidden="true" size={20}/><dt>Dress code</dt><dd>To be confirmed</dd></div>
        </dl>
      </div>
      <div className="event-countdown" aria-label="Countdown to the dinner date">
        {parts && parts.every(value => value === 0) ? <p className="countdown-complete">The dinner date has arrived.</p> : <>
          <h3>Counting down to the dinner</h3>
          <div className="countdown-digits" aria-live="off">
            {labels.map((label, index) => <div key={label}><b>{parts ? String(parts[index]).padStart(2, '0') : '—'}</b><span>{label}</span></div>)}
          </div>
          <p>Until 10 April · East Africa Time</p>
        </>}
      </div>
    </div>
  </section>;
}

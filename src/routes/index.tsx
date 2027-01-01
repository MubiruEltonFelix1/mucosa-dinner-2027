import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { MessageCircle, Images, ArrowRight, ArrowUpRight, Check, CheckCheck, ChevronUp, CalendarDays, Pause, Play, Crown, Download, Eye, Headphones, LockKeyhole, Minus, Plus, RotateCcw, Search, ShieldCheck, Sparkles, Ticket as TicketIcon, Users, Volume2, VolumeX, Wine, X } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { HeroPhotoCarousel } from '@/components/HeroPhotoCarousel';
import { EventDetails, ticketMessage, whatsappLink } from '@/components/EventDetails';
import { dinnerRequest, liveBooking, type SeatCoordinate, type GuestTicket } from '@/lib/live-booking';
import { HybridSeating } from '@/components/HybridSeating';
import { initialReservations, projectedRevenue, seatKey, selectSeats, adjacentPairs, verifyTicket, type Reservation, type Ticket } from '@/lib/seating';

export const Route = createFileRoute('/')({
  validateSearch: (search: Record<string, unknown>): { returning?: boolean } => search['returning'] === true || search['returning'] === 'true' ? { returning: true } : {},
  head: () => ({ meta: [
    { title: 'MUCOSA Dinner 2027 — A seat. A connection. A night to remember.' },
    { name: 'description', content: 'Enter the MUCOSA Annual Dinner. Verify your ticket, explore the banquet hall, and reserve your seat at the table.' },
    { property: 'og:title', content: 'MUCOSA Annual Dinner 2027' },
    { property: 'og:description', content: 'Claim your seat at the table. An evening of connection and celebration.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: Dinner,
});

const localTracks = import.meta.glob<string>('/src/audio/event.mp3', {
  eager: true, query: '?url', import: 'default',
});
const eventAudio = (import.meta.env['VITE_EVENT_AUDIO_URL'] as string | undefined) || localTracks['/src/audio/event.mp3'];

function Dinner() {
  const { returning } = Route.useSearch();
  const [envelope, setEnvelope] = useState(!returning);
  const [openingEnvelope, setOpeningEnvelope] = useState(false);
  const [highlight, setHighlight] = useState(!returning);
  const booking = useRef<HTMLElement | null>(null);
  const hero = useRef<HTMLHeadingElement | null>(null);
  const fade = useRef(0);
  const reducedMotion = useReducedMotion();
  const entering = useRef(false);
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<'opening' | 'venue' | 'organizer'>('opening');
  const [preview, setPreview] = useState(false);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [reservations, setReservations] = useState(()=>liveBooking?[]:initialReservations());
  const [session,setSession]=useState('');
  const [magicToken,setMagicToken]=useState('');
  const [magicError,setMagicError]=useState('');
  const [mailStatus,setMailStatus]=useState<'unknown'|'sent'|'pending'>('unknown');
  useEffect(()=>{
    if(!liveBooking)return;
    const hash=window.location.hash;
    if(!hash.startsWith('#magic='))return;
    const value=hash.slice(7);
    // Remove credential before any user navigation, never persist in local storage.
    window.history.replaceState(window.history.state,'',window.location.pathname+window.location.search+'#booking');
    if(/^[a-f0-9]{64}$/.test(value))setMagicToken(value);
    else setMagicError('This private link is invalid. Verify using your booking ID below.');
    setEnvelope(false);setHighlight(false);setPreview(true);
    requestAnimationFrame(()=>booking.current?.scrollIntoView({block:'start'}));
  },[]);

  const [holdUntil,setHoldUntil]=useState('');
  const [liveBusy,setLiveBusy]=useState(false);
  const [liveError,setLiveError]=useState('');
  const [availabilityError,setAvailabilityError]=useState('');
  const [availabilityReady,setAvailabilityReady]=useState(!liveBooking);
  const [redeemed, setRedeemed] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const [groupName, setGroupName] = useState('');
  const [pass, setPass] = useState<Reservation[] | null>(null);
  const [search, setSearch] = useState('');
  const [playing, setPlaying] = useState(false);
  const [ticketContact, setTicketContact] = useState(false);
  const [audioError, setAudioError] = useState('');
  const music = useRef<HTMLAudioElement | null>(null);
  const wantsMusic = useRef(true);
  const startingMusic = useRef(false);
  useEffect(() => { setReady(true); return () => cancelAnimationFrame(fade.current); }, []);
  useEffect(()=>{if(ready&&returning&&window.location.hash==='#booking')booking.current?.scrollIntoView({block:'start'});},[ready,returning]);
  useEffect(() => {
    if (!highlight) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [highlight]);
  async function sound(on: boolean) {
    const player = music.current;
    if (!player) return;
    wantsMusic.current = on;
    if (on && (startingMusic.current || !player.paused)) return;
    cancelAnimationFrame(fade.current);
    if (!on) { player.pause(); setAudioError(''); return; }
    startingMusic.current = true;
    try {
      player.volume = 0;
      await player.play();
      if (!wantsMusic.current) { player.pause(); return; }
      setAudioError('');
      const start = performance.now();
      const ramp = (now: number) => {
        player.volume = Math.max(0, Math.min(0.65, (now - start) / 1500 * 0.65));
        if (player.volume < 0.65 && !player.paused) fade.current = requestAnimationFrame(ramp);
      };
      fade.current = requestAnimationFrame(ramp);
    } catch { setPlaying(false); setAudioError('Sound could not start. Use the player to try again.'); }
    finally { startingMusic.current = false; }
  }
  function openEnvelope() {
    if (openingEnvelope) return;
    if (eventAudio) void sound(true);
    setOpeningEnvelope(true);
  }
  function dismissHighlight() {
    if (entering.current) return;
    entering.current = true;
    setHighlight(false);
  }
  function enter() {
    setPreview(true);
    booking.current?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
  }
  async function refreshAvailability(){
    if(!liveBooking)return;
    try{const data=await dinnerRequest<{seats:SeatCoordinate[]}>();setReservations(data.seats.map(s=>({...s,name:'Reserved',code:''})));setAvailabilityError('');setAvailabilityReady(true);}
    catch{setAvailabilityError('Live availability unavailable. Please try again shortly.');setAvailabilityReady(false);}
  }
  useEffect(()=>{if(!liveBooking)return;void refreshAvailability();const timer=setInterval(()=>void refreshAvailability(),10000);return()=>clearInterval(timer);},[]);
  async function requestOtp(reference:string){return (await dinnerRequest<{challenge:string}>({action:'request',reference})).challenge;}
  function showLivePass(assignments:SeatCoordinate[]){setPass(assignments.map((s,i)=>({...s,name:'Guest '+(i+1),code:'Reservation confirmed'})));setTicket(null);clearSelection();void refreshAvailability();}
  async function verifyOtp(challenge:string,code:string){
    const data=await dinnerRequest<{ticket:GuestTicket;session:string}>({action:'verify',challenge,code});
    acceptVerified(data);
  }
  function acceptVerified(data:{ticket:GuestTicket;session:string}){
    setSession(data.session);setMailStatus('unknown');
    if(data.ticket.assignments.length){showLivePass(data.ticket.assignments);return;}
    const labels={single:'Single',couple:'Couple',lecturer:'Lecturer / VIP',table:'Full Table'};
    setSession(data.session);setTicket({...data.ticket,label:labels[data.ticket.type],code:'Verified'});clearSelection();void refreshAvailability();
  }
  async function redeemMagic(){
    if(liveBusy||!magicToken)return;
    setLiveBusy(true);setMagicError('');
    try{const data=await dinnerRequest<{ticket:GuestTicket;session:string}>({action:'magic',token:magicToken});setMagicToken('');acceptVerified(data);}
    catch(e){setMagicToken('');setMagicError(e instanceof Error?e.message:'Secure link unavailable. Verify using your booking ID.');}
    finally{setLiveBusy(false);}
  }
  async function retryConfirmationEmail(){
    if(liveBusy||!session)return;setLiveBusy(true);
    try{const data=await dinnerRequest<{emailSent:boolean}>({action:'confirmation-email'},session);setMailStatus(data.emailSent?'sent':'pending');}
    catch{setMailStatus('pending');}finally{setLiveBusy(false);}
  }
  function addDinnerCalendar(){
    const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MUCOSA//Annual Dinner 2027//EN','BEGIN:VEVENT','UID:mucosa-dinner-2027@mucosadinner.online','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,''),'DTSTART;VALUE=DATE:20270410','DTEND;VALUE=DATE:20270411','SUMMARY:MUCOSA Annual Dinner - An Emerald Reverie','DESCRIPTION:Venue and exact time to be confirmed.','END:VEVENT','END:VCALENDAR'].join('\r\n');
    const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='MUCOSA-Dinner-2027.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function startBooking(){
    if(!liveBooking){setConfirming(true);return;}
    if(liveBusy||!session)return;
    if(!availabilityReady){setError('Live availability is unavailable. Refresh and try again.');return;}
    setLiveBusy(true);setLiveError('');setError('');
    try{const seats=selected.map(key=>{const [table,seat]=key.split('-').map(Number);return {table,seat};});const result=await dinnerRequest<{expiresAt:string}>({action:'hold',seats},session);setHoldUntil(result.expiresAt);setConfirming(true);}
    catch(e){setError(e instanceof Error?e.message:'Unable to hold seats.');void refreshAvailability();}
    finally{setLiveBusy(false);}
  }
  async function confirmLive(){
    if(liveBusy)return;setLiveBusy(true);setLiveError('');
    try{const data=await dinnerRequest<{assignments:SeatCoordinate[];emailSent?:boolean}>({action:'confirm'},session);setConfirming(false);showLivePass(data.assignments);setMailStatus(data.emailSent?'sent':'pending');}
    catch(e){setLiveError(e instanceof Error?e.message:'Unable to confirm seats.');}
    finally{setLiveBusy(false);}
  }
  function clearSelection() { setSelected([]); setError(''); setNames({}); setGroupName(''); }
  function changeTicket() { setSession('');setTicket(null); clearSelection(); }
  function verifyCode(value: string) {
    if(liveBooking)return 'Verify using your short booking ID or original reference and email code.';
    const result = verifyTicket(value, redeemed);
    if (!result.ticket) return result.error ?? 'Check your ticket code.';
    setTicket(result.ticket); clearSelection();
    return null;
  }
  function pick(table: number, seat: number) {
    if (!ticket) return;
    const result = selectSeats(ticket, table, seat, selected, reservations);
    setSelected(result.selected); setError(result.error ?? '');
  }
  function recommendPair(table: number, pair: [number, number]) {
    if (ticket?.type !== 'couple' || table <= 2 || !adjacentPairs(table, reservations).some(p => p[0] === pair[0] && p[1] === pair[1])) return;
    setSelected(pair.map(seat => seatKey(table, seat))); setError('');
  }
  function submit() {
    if (!ticket || selected.length !== ticket.seats) return;
    if (ticket.type === 'table' ? !groupName.trim() : selected.some(key => !(names[key] ?? '').trim())) return;
    if (selected.some(key => reservations.some(r => seatKey(r.table, r.seat) === key))) { setError('A selected seat is no longer available. Please choose again.'); setConfirming(false); return; }
    const booked = selected.map(key => { const [table, seat] = key.split('-').map(Number); return { table: table!, seat: seat!, name: names[key]?.trim() || `${groupName.trim()} — Guest ${seat}`, code: ticket.code }; });
    setReservations(prev => [...prev, ...booked]); setRedeemed(prev => [...prev, ticket.code]); setPass(booked); setConfirming(false); setSelected([]); setTicket(null); setNames({}); setGroupName('');
  }
  function downloadPass() {
    if (!pass) return;
    const text = ['MUCOSA ANNUAL DINNER', 'YOUR SEAT PASS', '', `Ticket: ${pass[0]?.code}`, ...pass.map(r => `${r.name} — Table ${r.table}, Seat ${r.seat}`), '', 'Please present your ticket code on arrival.'].join('\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `MUCOSA-${pass[0]?.code}-seat-pass.txt`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const filtered = reservations.filter(r => `${r.name} ${r.code} ${r.table}`.toLowerCase().includes(search.toLowerCase()));
  return <main className="dinner-app">
    {eventAudio && <audio ref={music} src={eventAudio} loop preload="none" aria-hidden="true" onPlay={() => { setPlaying(true); setAudioError(''); }} onPause={() => setPlaying(false)} onError={() => { setPlaying(false); setAudioError('The track could not load. Please try Play again.'); }} />}
    <div inert={highlight}>
    {screen === 'organizer' && <header className="staff-nav">
      <button className="quiet-button" onClick={() => setScreen('opening')}><ArrowRight style={{ transform: 'rotate(180deg)' }} size={16}/> Back to dinner</button>
    </header>}
    <AnimatePresence mode="wait">
    {screen !== 'organizer' ? <><motion.section key="opening" className="opening" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.025 }} transition={{ duration: 0.55 }}>
      <div className="opening-main"><div className="opening-heading"><div className="date-badge"><CalendarDays size={14}/> Saturday, 10th April 2027</div>
        <h1 ref={hero} tabIndex={-1} className="gala-hero-title" aria-label="MUCOSA Annual Dinner 2027"><span className="title-first">MUCOSA</span><span>Annual Dinner</span><span className="hero-year">2027<span className="title-dot">.</span></span></h1></div>
      <HeroPhotoCarousel enabled={!highlight}/>
        <motion.div className="opening-action" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}><p className="opening-tagline">Claim your seat at the table.</p><p className="opening-description">Good company. Meaningful connections.<br />A night made for memories.</p>
        <div className="hero-actions">
          <button className="gold-button enter-button" onClick={enter} disabled={!ready}>Book Your Seat <ArrowRight size={18}/></button>
          {whatsappLink ? <a className="ticket-contact-button" href={whatsappLink} target="_blank" rel="noopener noreferrer"><MessageCircle size={18}/> Get a Ticket</a> : <button type="button" className="ticket-contact-button" onClick={() => setTicketContact(true)} disabled={!ready}><MessageCircle size={18}/> Get a Ticket</button>}
        </div><div className="entry-note"><TicketIcon size={14}/> Book your seat if you already have a ticket code</div><Link to="/memory-lane" className="memory-entry-link"><Images size={17} strokeWidth={1.5}/> <span>Memory Lane <small>The 2026 dinner</small></span><ArrowUpRight size={17}/></Link></motion.div>
      </div>
      <EventDetails/>
      <div className="hero-pricing">{[{ icon: <TicketIcon size={20}/>, title: 'Single Ticket', price: '65,000', detail: '1 Seat' }, { icon: <Users size={20}/>, title: 'Couple Ticket', price: '120,000', detail: '2 Seats' }, { icon: <Crown size={20}/>, title: 'Lecturer / VIP', price: '100,000', detail: '1 Seat • High Table / Reserved' }].map(item => <article className="hero-price-card" key={item.title}>{item.icon}<h2>{item.title}</h2><p>{item.price} <small>UGX</small></p><span>{item.detail}</span></article>)}</div>
      <div className="opening-bottom"><div className="evening-note"><Wine size={24} /><div><span>MORE THAN A DINNER</span><p>An evening that brings us together.</p></div></div><div className="feature-note"><Users size={17}/><span>10 tables. 80 stories.</span></div><div className="feature-note"><Crown size={17}/><span>A touch of distinction.</span></div><button className="preview-link" onClick={enter}>Take a look inside <ArrowUpRight size={17} /></button></div>

    </motion.section><motion.section ref={booking} id="booking" key="venue" className="venue" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <div className="venue-heading"><div><div className="eyebrow">YOUR EVENING STARTS HERE</div><h1>A seat at the table<span className="text-primary">.</span></h1><p>Find your people. Make yourself at home.</p></div></div>
      {availabilityError&&<div role="alert" className="hybrid-error">{availabilityError} <button type="button" className="hybrid-outline" onClick={()=>void refreshAvailability()}>Retry connection</button></div>}
      {magicToken&&<div className="magic-invite"><ShieldCheck size={28}/><div><h3>Your private invitation</h3><p>Continue securely to your ticket. No verification code needed.</p></div><button type="button" className="gold-button" disabled={liveBusy} onClick={()=>void redeemMagic()}>{liveBusy?'Verifying…':'Continue to my reservation'} <ArrowRight size={16}/></button><button type="button" className="hybrid-outline" disabled={liveBusy} onClick={()=>setMagicToken('')}>Use booking ID instead</button></div>}
      {magicError&&<p className="hybrid-error" role="alert">{magicError}</p>}{!availabilityReady&&!availabilityError&&<p role="status">Checking live seat availability…</p>}
      {(!magicToken||ticket)&&availabilityReady&&<HybridSeating live={liveBooking} onRequestOtp={requestOtp} onVerifyOtp={verifyOtp} ticket={ticket} reservations={reservations} selected={selected} error={error} onVerify={verifyCode} onChangeTicket={changeTicket} onPick={pick} onPair={recommendPair} onClear={clearSelection} onClearError={() => setError('')} onContinue={()=>void startBooking()}/>}
      <footer className="event-footer">
        <span>MUCOSA Dinner 2027</span>
        {!liveBooking&&<button className="quiet-button" onClick={() => { setScreen('organizer'); window.scrollTo(0, 0); }}><ShieldCheck size={15} /> Demo organizer</button>}
      </footer>
    </motion.section></> : <motion.section key="organizer" className="organizer venue" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><div className="venue-heading"><div><div className="eyebrow">BEHIND THE EVENING</div><h1>The organizer’s table.</h1><p>Every guest. Every seat. One exceptional evening.</p></div><button className="outline-button" onClick={() => { if (window.confirm('Reset all demo reservations and redeemed tickets?')) { setReservations(initialReservations()); setRedeemed([]); setTicket(null); setSelected([]); setPass(null); setError(''); setNames({}); setGroupName(''); } }}><RotateCcw size={15}/>Reset Demo Data</button></div><div className="stats-grid"><div><span>SEATS RESERVED</span><b>{reservations.length}<small> / 80</small></b><p>{Math.round(reservations.length / 80 * 100)}% of the room is filled</p></div><div><span>SEATS AVAILABLE</span><b>{80 - reservations.length}</b><p>A place for more connections</p></div><div><span>PROJECTED REVENUE</span><b>{projectedRevenue(redeemed).toLocaleString()}<small> UGX</small></b><p>Redeemed priced demo tickets only</p></div><div><span>TICKETS REDEEMED</span><b>{redeemed.length}</b><p>Full-table price not provided</p></div></div><div className="reservations-panel"><div className="reservations-header"><h2>The guest list <small>{reservations.length}</small></h2><div className="search-box"><Search size={16}/><input aria-label="Search reservations" placeholder="Search name, table or ticket…" value={search} onChange={e => setSearch(e.target.value)}/></div></div><div className="table-scroll"><table><thead><tr><th>GUEST NAME</th><th>TABLE</th><th>SEAT</th><th>TICKET CODE</th><th>STATUS</th></tr></thead><tbody>{filtered.map(r => <tr key={seatKey(r.table,r.seat)}><td><span className="guest-avatar">{r.name.split(' ').map(n => n[0]).slice(0,2).join('')}</span>{r.name}</td><td>Table {String(r.table).padStart(2,'0')}</td><td>{String(r.seat).padStart(2,'0')}</td><td className="code-cell">{r.code}</td><td><span className="reserved-status"><Check size={12}/>Reserved</span></td></tr>)}</tbody></table>{filtered.length === 0 && <p className="empty-state">No guests match your search.</p>}</div></div><p className="organizer-note"><ShieldCheck size={14}/>Demo organizer view · Not password protected · Sample guests are fictional</p></motion.section>}
    </AnimatePresence>
    </div>
    <AnimatePresence onExitComplete={() => hero.current?.focus({ preventScroll: true })}>{highlight && !envelope && <HighlightScreen ready={ready} onEnter={dismissHighlight} reducedMotion={!!reducedMotion}/>}</AnimatePresence>
    <AnimatePresence>{envelope && <EnvelopeInvitation ready={ready} opening={openingEnvelope} onOpen={openEnvelope} onOpened={() => setEnvelope(false)} reducedMotion={!!reducedMotion}/>}</AnimatePresence>
    {eventAudio && !envelope && <div className={highlight ? 'sound-dock intro-sound' : 'sound-dock'}>
      <button type="button" className="header-audio" onClick={() => void sound(!playing)} aria-label={playing ? 'Pause background music' : 'Play background music'} aria-pressed={playing}>{playing ? <Volume2 size={17}/> : <VolumeX size={17}/>}</button>
      {audioError && <span role="status">{audioError}</span>}
    </div>}
    <Dialog open={ticketContact} onOpenChange={setTicketContact}><DialogContent className="confirmation-modal ticket-contact-modal">
      <div className="card-icon"><MessageCircle size={24}/></div>
      <DialogTitle className="modal-title">Get a dinner ticket.</DialogTitle>
      <DialogDescription>The ticket team will be available on WhatsApp. Their number is being confirmed.</DialogDescription>
      <div className="whatsapp-preview"><div className="whatsapp-preview-header"><MessageCircle size={18}/> MUCOSA Dinner tickets <small>Preview</small></div><p>{ticketMessage}</p><span>Message preview · No message has been sent</span></div>
      <button className="gold-button" onClick={() => setTicketContact(false)}>Back to dinner <ArrowRight size={16}/></button>
    </DialogContent></Dialog>
    {liveBooking?<Dialog open={confirming} onOpenChange={setConfirming}><DialogContent className="confirmation-modal booking-confirmation"><DialogTitle className="modal-title">Confirm your seats.</DialogTitle><DialogDescription>Your selected seats are held until {holdUntil?new Date(holdUntil).toLocaleTimeString('en-UG',{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Kampala'}):'the hold expires'} (Uganda time). They will be assigned to the guests on your verified ticket.</DialogDescription><div className="guest-fields">{selected.map(key=><p key={key}>Table {key.split('-')[0]} · Seat {key.split('-')[1]}</p>)}</div>{liveError&&<p role="alert" className="hybrid-error">{liveError}</p>}<button className="gold-button" disabled={liveBusy} onClick={()=>void confirmLive()}>{liveBusy?'Confirming…':'Confirm reservation'} <Check size={17}/></button></DialogContent></Dialog>:<Dialog open={confirming} onOpenChange={setConfirming}><DialogContent className="confirmation-modal booking-confirmation"><div className="card-icon"><Wine size={25}/></div><DialogTitle className="modal-title">{ticket?.type === 'table' ? 'Reserve your table.' : 'Who’s joining the evening?'}</DialogTitle><DialogDescription>{ticket?.type === 'table' ? 'Enter your group name. Individual guest names are optional for this demo.' : 'A name for every place card. Enter your guests’ names to confirm these seats.'}</DialogDescription><form onSubmit={e => { e.preventDefault(); submit(); }}><div className="guest-fields">{ticket?.type === 'table' && <label>GROUP NAME<input aria-label="Group name" value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="Name of group or table host" required maxLength={80}/></label>}{ticket?.type === 'table' ? <details className="group-names"><summary>Add individual guest names (optional)</summary>{selected.map((key, i) => <label key={key}>GUEST {i+1} · SEAT {key.split('-')[1]}<input aria-label={`Guest ${i+1} name`} placeholder="Full guest name" value={names[key] ?? ''} maxLength={80} onChange={e => setNames(prev => ({ ...prev, [key]: e.target.value }))}/></label>)}</details> : selected.map((key, i) => <label key={key}>GUEST {i+1} · TABLE {key.split('-')[0]}, SEAT {key.split('-')[1]}<input aria-label={`Guest ${i+1} name`} placeholder="Full guest name" value={names[key] ?? ''} required maxLength={80} onChange={e => setNames(prev => ({ ...prev, [key]: e.target.value }))}/></label>)}</div><button className="gold-button" type="submit">{ticket?.type === 'table' ? 'Reserve entire table' : `Reserve my ${selected.length === 1 ? 'seat' : 'seats'}`} <Check size={17}/></button><p className="modal-note"><LockKeyhole size={12}/>Your demo ticket will be redeemed upon confirmation.</p></form></DialogContent></Dialog>}
    <Dialog open={!!pass} onOpenChange={open => { if (!open) setPass(null); }}><DialogContent className="seat-pass-modal"><div className="celebration-stars" aria-hidden="true">✦ <span>✧</span> ✦</div><div className="eyebrow">YOUR PLACE IS RESERVED</div><DialogTitle className="modal-title">See you at the table.</DialogTitle><DialogDescription>{liveBooking?'Your booking is confirmed. Bring your individual QR admission pass and university ID.':'Your demo digital seat pass for the MUCOSA Annual Dinner.'}</DialogDescription><div className="digital-pass"><span className="pass-brand">MUCOSA <b>ANNUAL DINNER</b></span><div className="pass-divider"/>{pass?.map(r => <div key={seatKey(r.table,r.seat)} className="pass-guest"><h3>{r.name}</h3><div><span>TABLE <b>{String(r.table).padStart(2,'0')}</b></span><span>SEAT <b>{String(r.seat).padStart(2,'0')}</b></span><span><CheckCheck size={24}/> RESERVED</span></div></div>)}<div className="pass-divider"/><span className="pass-code">{pass?.[0]?.code}</span><small>Keep this pass. Bring your ticket. Enjoy the evening.</small></div><div className="pass-actions">{liveBooking&&<><p role="status">{mailStatus==='sent'?'Updated ticket email accepted by our mail provider. Check your inbox.':mailStatus==='pending'?'Your seats are secured. The confirmation email is pending.':'Your reservation is secured.'}</p>{mailStatus!=='sent'&&session&&<button className="outline-button" disabled={liveBusy} onClick={()=>void retryConfirmationEmail()}>{liveBusy?'Checking…':'Check / retry confirmation email'}</button>}<button className="outline-button" onClick={addDinnerCalendar}><CalendarDays size={16}/> Add to calendar</button></>}{!liveBooking&&<button className="gold-button" onClick={downloadPass}><Download size={16}/>Download Pass</button>}<button className="outline-button" onClick={() => window.print()}>Print Pass</button></div></DialogContent></Dialog>
  </main>;
}
function HighlightScreen({ ready, onEnter, reducedMotion }: { ready: boolean; onEnter: () => void; reducedMotion: boolean }) {
  const touch = useRef<{ x: number; y: number } | null>(null);
  const wheel = useRef(0);
  const [photo, setPhoto] = useState('/media/mucosa-2026.jpg');
  return <motion.section className="highlight-screen vibe-on" aria-label="MUCOSA Dinner 2027 introduction" initial={false} exit={{ y: '-100%' }} transition={{ duration: reducedMotion ? 0 : 0.95, ease: [0.76, 0, 0.24, 1] }}
    onTouchStart={e => { const point = e.touches[0]; if (point) touch.current = { x: point.clientX, y: point.clientY }; }}
    onTouchEnd={e => { const point = e.changedTouches[0]; const start = touch.current; touch.current = null; if (ready && point && start && start.y - point.clientY > 60 && start.y - point.clientY > Math.abs(start.x - point.clientX)) onEnter(); }}
    onWheel={e => { if (e.deltaY > 0) wheel.current += e.deltaY; else wheel.current = 0; if (ready && wheel.current > 70) onEnter(); }}>
    <img className="highlight-photo" src={photo} width={1920} height={1280} fetchPriority="high" alt="" onError={() => { if (photo !== '/media/gala-2-1000.webp') setPhoto('/media/gala-2-1000.webp'); }}/>
    <div className="highlight-vignette"/>
    <div className="highlight-topline" aria-hidden="true"><span>MUCOSA</span><span>THE ANNUAL GATHERING · 2027</span></div>
    <div className="gold-dust" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 100}%`, animationDelay: `${-i * 0.7}s`, animationDuration: `${7 + i % 5}s` }}/>)}</div>
    <div className="highlight-copy"><motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 1 }}>Mbarara University Computing Students' Association</motion.p>
      <h1 aria-label="MUCOSA DINNER 2027">{['MUCOSA', 'DINNER', '2027'].map((word, i) => <span className="highlight-mask" key={word}><motion.span className="metallic-title" initial={reducedMotion ? false : { y: '110%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.18, duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }}>{word}</motion.span></span>)}</h1>
      <motion.p className="highlight-subtitle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 1 }}>A night to remember. A place to belong.</motion.p>
    </div>
    <motion.button className="swipe-prompt" onClick={onEnter} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}><ChevronUp size={24}/><span>Swipe up to explore</span></motion.button>
    <span className="highlight-edition" aria-hidden="true">THE 2027 EDITION</span>
  </motion.section>;
}

function EnvelopeInvitation({ ready, opening, onOpen, onOpened, reducedMotion }: { ready: boolean; opening: boolean; onOpen: () => void; onOpened: () => void; reducedMotion: boolean }) {
  return <motion.section className="envelope-screen invitation-luxe" aria-label="MUCOSA Dinner invitation" exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.6 }}>
    <div className="invitation-frame" aria-hidden="true"><span/><span/><span/><span/></div>
    <div className="invitation-micro"><span className="invitation-brand-mark">M</span><span>MUCOSA ANNUAL DINNER</span></div>
    <button className={`paper-envelope ${opening ? 'is-opening' : ''}`} aria-label={eventAudio ? 'Tap to Open invitation with music' : 'Tap to Open invitation'} disabled={!ready || opening} onClick={onOpen}>
      <span className="envelope-inner-border" aria-hidden="true"/>
      <motion.span className="invitation-letter" initial={false} animate={{ y: opening ? -45 : 0 }} transition={{ duration: reducedMotion ? 0 : 0.85, delay: opening && !reducedMotion ? 0.28 : 0, ease: 'easeInOut' }}>
        <span className="invitation-star" aria-hidden="true">✦</span>
        <span className="invitation-title">You’re invited.</span>
        <span className="invitation-event">MUCOSA <i>Annual Dinner</i></span>
        <span className="invitation-date">Saturday, 10 April 2027</span>
      </motion.span>
      <span className="envelope-pocket" aria-hidden="true"/>
      <motion.span className="envelope-flap" initial={false} animate={opening ? { rotateX: -165, opacity: 0.25 } : { rotateX: 0, opacity: 1 }} transition={{ duration: reducedMotion ? 0 : 1.12, ease: [0.3, 0, 0.2, 1] }} onAnimationComplete={() => { if (opening) onOpened(); }}/>
      <span className="wax-seal"><span>M</span></span>
      <span className="open-caption">Tap to Open <ArrowRight size={17} strokeWidth={1.65} aria-hidden="true"/></span>
      {eventAudio && <span className="sound-note"><Volume2 size={14}/> Opens with music</span>}
    </button>
  </motion.section>;
}

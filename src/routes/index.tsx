import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Check, CheckCheck, ChevronUp, CalendarDays, Pause, Play, Crown, Download, Eye, Headphones, LockKeyhole, Minus, Plus, RotateCcw, Search, ShieldCheck, Sparkles, Ticket as TicketIcon, Users, Volume2, VolumeX, Wine, X } from 'lucide-react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useIsMobile } from '@/hooks/use-mobile';
import galaPhoto from '@/assets/mucosa-2026.jpg.asset.json';
import { initialReservations, projectedRevenue, seatKey, selectSeats, tickets, verifyAndHold, verifyTicket, type Reservation, type Ticket } from '@/lib/seating';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'MUCOSA Dinner 2027 — A seat. A connection. A night to remember.' },
    { name: 'description', content: 'Enter the MUCOSA Annual Dinner. Verify your ticket, explore the banquet hall, and reserve your seat at the table.' },
    { property: 'og:title', content: 'MUCOSA Annual Dinner 2027' },
    { property: 'og:description', content: 'Claim your seat at the table. An evening of connection and celebration.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
  ] }), component: Dinner,
});

function Dinner() {
  const [envelope, setEnvelope] = useState(true);
  const [openingEnvelope, setOpeningEnvelope] = useState(false);
  const [focusedTable, setFocusedTable] = useState<number | null>(null);
  const [seatInfo, setSeatInfo] = useState('');
  const mobile = useIsMobile();
  const [gate, setGate] = useState<{ table: number; seat: number } | null>(null);
  const [highlight, setHighlight] = useState(true);
  const booking = useRef<HTMLElement | null>(null);
  const hero = useRef<HTMLHeadingElement | null>(null);
  const fade = useRef(0);
  const reducedMotion = useReducedMotion();
  const entering = useRef(false);
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<'opening' | 'venue' | 'organizer'>('opening');
  const [preview, setPreview] = useState(false);
  const [code, setCode] = useState('');
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [reservations, setReservations] = useState(initialReservations);
  const [redeemed, setRedeemed] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [names, setNames] = useState<Record<string, string>>({});
  const [pass, setPass] = useState<Reservation[] | null>(null);
  const [search, setSearch] = useState('');
  const [playing, setPlaying] = useState(false);
  const [audioError, setAudioError] = useState('');
  const music = useRef<HTMLAudioElement | null>(null);
  const wantsMusic = useRef(true);
  const startingMusic = useRef(false);
  useEffect(() => { setReady(true); return () => cancelAnimationFrame(fade.current); }, []);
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
    void sound(true);
    setOpeningEnvelope(true);
  }
  function jumpTable(table: number) {
    setFocusedTable(table);
    document.getElementById(`room-table-${table}`)?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'center' });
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
  function verify() {
    if (!gate) return;
    const result = verifyAndHold(code, redeemed, gate.table, gate.seat, reservations);
    setError(result.error ?? '');
    if (result.ticket) { setTicket(result.ticket); setSelected(result.selected); setGate(null); setCode(''); }
  }
  function pick(table: number, seat: number) {
    if (reservations.some(r => r.table === table && r.seat === seat)) return;
    if (!ticket) { setGate({ table, seat }); setCode(''); setError(''); return; }
    const result = selectSeats(ticket, table, seat, selected, reservations);
    setSelected(result.selected); setError(result.error ?? '');
  }
  function submit() {
    if (!ticket || selected.length !== ticket.seats) return;
    if (selected.some(key => !(names[key] ?? '').trim())) return;
    if (selected.some(key => reservations.some(r => seatKey(r.table, r.seat) === key))) { setError('A selected seat is no longer available. Please choose again.'); setConfirming(false); return; }
    const booked = selected.map(key => { const [table, seat] = key.split('-').map(Number); return { table: table!, seat: seat!, name: names[key]!.trim(), code: ticket.code }; });
    setReservations(prev => [...prev, ...booked]); setRedeemed(prev => [...prev, ticket.code]); setPass(booked); setConfirming(false); setSelected([]); setTicket(null); setCode(''); setNames({});
  }
  function downloadPass() {
    if (!pass) return;
    const text = ['MUCOSA ANNUAL DINNER', 'YOUR SEAT PASS', '', `Ticket: ${pass[0]?.code}`, ...pass.map(r => `${r.name} — Table ${r.table}, Seat ${r.seat}`), '', 'Please present your ticket code on arrival.'].join('\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = `MUCOSA-${pass[0]?.code}-seat-pass.txt`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  const splitTables = new Set(selected.map(s => s.split('-')[0])).size > 1;
  const filtered = reservations.filter(r => `${r.name} ${r.code} ${r.table}`.toLowerCase().includes(search.toLowerCase()));
  return <TooltipProvider delayDuration={100}><main className="dinner-app">
    <audio ref={music} src="/audio/odeal-blame-u.mp3" loop preload="none" aria-hidden="true" onPlay={() => { setPlaying(true); setAudioError(''); }} onPause={() => setPlaying(false)} onError={() => { setPlaying(false); setAudioError('The track could not load. Please try Play again.'); }} />
    <div inert={highlight}>
    <header className="topbar">
      <button className="brand" onClick={() => { setScreen('opening'); window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' }); }} aria-label="MUCOSA Dinner home"><span className="brand-mark">M<span>✦</span></span><span>MUCOSA <b>DINNER</b></span></button>
      <div className="header-right"><span className="event-label">THE ANNUAL GATHERING</span><button className="quiet-button" onClick={() => setScreen(screen === 'organizer' ? 'venue' : 'organizer')}><ShieldCheck size={15} />{screen === 'organizer' ? 'Back to venue' : 'Organizer'}<ArrowUpRight size={13} /></button></div>
    </header>
    <AnimatePresence mode="wait">
    {screen !== 'organizer' ? <><motion.section key="opening" className="opening" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.025 }} transition={{ duration: 0.55 }}>
      <div className="opening-main"><div className="opening-copy"><div className="date-badge"><CalendarDays size={14}/> Saturday, 10th April 2027</div><div className="eyebrow"><span className="line" /> AN EVENING, EXTRAORDINARY.</div>
        <h1 ref={hero} tabIndex={-1} className="gala-hero-title" aria-label="MUCOSA Annual Dinner 2027"><span className="title-first">MUCOSA</span><span>Annual Dinner</span><span className="hero-year">2027<span className="title-dot">.</span></span></h1>
        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}><p className="opening-tagline">Claim your seat at the table.</p><p className="opening-description">Good company. Meaningful connections.<br />A night made for memories.</p>
        <button className="gold-button enter-button" onClick={enter} disabled={!ready}>Book Your Seat <ArrowRight size={19} /></button><div className="entry-note"><LockKeyhole size={12} /> YOUR TICKET. YOUR PLACE. YOUR EVENING.</div></motion.div>
      </div>
      <div className="gala-art" aria-hidden="true"><div className="art-grid" /><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" /><div className="art-cross top-cross">✦</div><div className="art-cross bottom-cross">✦</div><div className="art-caption">A PLACE FOR EVERY STORY</div><div className="banquet-illustration"><div className="illustrated-table"><span className="table-ornament">✦</span><span className="illustrated-m">M</span><span className="illustrated-sub">TOGETHER, AT THE TABLE</span><div className="table-inner-ring" /></div>{Array.from({length: 8}, (_, i) => <div key={i} className="illustrated-chair" style={{ left: `${50 + 43 * Math.cos(i * Math.PI / 4)}%`, top: `${50 + 43 * Math.sin(i * Math.PI / 4)}%`, transform: `translate(-50%, -50%) rotate(${i * 45 + 90}deg)` }} />)}</div><div className="art-footnote"><span /> CONNECTION IS THE OCCASION. <span /></div></div>
      </div>
      <div className="hero-pricing">{[{ icon: <TicketIcon size={20}/>, title: 'Single Ticket', price: '65,000', detail: '1 Seat' }, { icon: <Users size={20}/>, title: 'Couple Ticket', price: '120,000', detail: '2 Seats' }, { icon: <Crown size={20}/>, title: 'Lecturer / VIP', price: '100,000', detail: '1 Seat • High Table / Reserved' }].map(item => <article className="hero-price-card" key={item.title}>{item.icon}<h2>{item.title}</h2><p>{item.price} <small>UGX</small></p><span>{item.detail}</span></article>)}</div>
      <div className="opening-bottom"><div className="evening-note"><Wine size={24} /><div><span>MORE THAN A DINNER</span><p>An evening that brings us together.</p></div></div><div className="feature-note"><Users size={17}/><span>10 tables. 80 stories.</span></div><div className="feature-note"><Crown size={17}/><span>A touch of distinction.</span></div><button className="preview-link" onClick={() => { setScreen('venue'); setPreview(true); }}>Take a look inside <ArrowUpRight size={17} /></button></div>
      <footer className="opening-footer"><span>MADE FOR CONNECTION. DESIGNED FOR CELEBRATION.</span><span>MUCOSA ANNUAL DINNER <span className="tiny-star">✦</span> AN INVITATION TO BELONG</span></footer>
    </motion.section><motion.section ref={booking} id="booking" key="venue" className="venue" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
      <div className="venue-heading"><div><div className="eyebrow">YOUR EVENING STARTS HERE</div><h1>A seat at the table<span className="text-primary">.</span></h1><p>Find your people. Make yourself at home.</p></div><span className="live-badge"><span />{80 - reservations.length} seats available</span></div>
      <div className="venue-layout"><div className="room-panel architectural-room"><div className="panel-top"><span><Sparkles size={15} /> THE BANQUET HALL</span><span>10 TABLES · 8 SEATS EACH</span></div>
        <nav className="table-jump-strip" aria-label="Jump to table">{Array.from({length:10},(_,i) => { const table = i+1; const free=8-reservations.filter(r=>r.table===table).length; return <button key={table} aria-label={`Jump to Table ${table}`} aria-pressed={focusedTable===table} onClick={() => jumpTable(table)}><i className={free ? 'has-space' : ''}/><b>{table<=2 ? 'VIP' : 'Table'} {String(table).padStart(2,'0')}</b><small>{free} free</small></button>; })}</nav>
        <div className="room-map"><TransformWrapper disabled={mobile} initialScale={0.9} minScale={0.35} maxScale={1.8} centerOnInit wheel={{ step: 0.08 }} doubleClick={{ disabled: true }} panning={{ excluded: ['button'] }}><TransformComponent wrapperStyle={{ width: '100%', height: '1020px' }}><div className="floorplan architectural-plan">
          <div className="stage"><span>✦</span> STAGE & HIGH TABLE <span>✦</span></div><div className="stage-spotlight"/>
          <div className="map-legend architectural-legend"><span><i className="legend-available"/>Available</span><span><i className="legend-selected"/>Selected</span><span><i className="legend-booked"/>Booked</span><span><i className="legend-vip"/>VIP / Lecturer</span></div>
          <div className="vip-zone"><span>LECTURER & VIP ZONE</span></div><div className="gold-aisle"><span>THE GOLDEN AISLE</span></div>
          {Array.from({length: 10}, (_, i) => {
            const table = i + 1; const vip = table <= 2;
            const x = vip ? 325 + i * 350 : [125, 335, 665, 875][(i - 2) % 4] ?? 125;
            const y = vip ? 300 : 590 + Math.floor((i - 2) / 4) * 270;
            const count = reservations.filter(r => r.table === table).length;
            const firstFree = Array.from({ length: 8 }, (_, j) => j + 1).find(seat => !reservations.some(r => r.table === table && r.seat === seat));
            return <div className={`round-table ${vip ? 'vip-table' : ''} ${focusedTable === table ? 'focused-table' : ''}`} id={`room-table-${table}`} key={table} style={{ left: x, top: y }}>
              <svg className="occupancy-arc" viewBox="0 0 112 112" aria-hidden="true"><circle className="arc-track" cx="56" cy="56" r="53"/><circle className="arc-fill" cx="56" cy="56" r="53" pathLength="8" strokeDasharray={`${count} 8`} transform="rotate(-90 56 56)"/></svg>
              <button className="table-center" onClick={() => { if (firstFree) pick(table, firstFree); }} aria-label={`Select Table ${table}`} aria-disabled={!firstFree}><span>{vip && <Crown size={13}/>} TABLE</span><b>{String(table).padStart(2,'0')}</b><small>{8-count}/8 free</small></button>
              {Array.from({length: 8}, (_, j) => {
                const seat = j+1; const key = seatKey(table,seat); const booked = reservations.find(r => r.table === table && r.seat === seat); const active = selected.includes(key); const pending = gate?.table === table && gate.seat === seat;
                return <Tooltip key={key}><TooltipTrigger asChild><button className={`seat ${booked ? 'booked' : active ? 'selected' : 'available'} ${pending ? 'pending-seat' : ''}`} style={{ left: `${50 + 76 * Math.cos(j * Math.PI / 4 - Math.PI/2)}%`, top: `${50 + 76 * Math.sin(j * Math.PI / 4 - Math.PI/2)}%` }} aria-label={`Table ${table}, Seat ${seat}${booked ? ', booked' : ''}`} aria-disabled={!mobile && !!booked} aria-pressed={active} onClick={() => { if (booked) setSeatInfo(`Table ${String(table).padStart(2,'0')}, Seat ${seat} — Reserved by ${booked.name}`); else { setSeatInfo(''); pick(table, seat); } }}>{booked ? <span className="seat-initials">{booked.name.split(' ').map(n => n[0]).slice(0,2).join('')}</span> : active ? <Check size={13}/> : seat}</button></TooltipTrigger><TooltipContent className="seat-tooltip">{booked ? `Reserved • ${booked.name}` : `Table ${String(table).padStart(2,'0')} • Seat ${seat} — ${active ? 'Selected' : 'Available'}`}</TooltipContent></Tooltip>;
              })}
            </div>;
          })}<div className="entrance">MAIN ENTRANCE <ArrowRight size={14}/></div>
        </div></TransformComponent>{!mobile && <MapControls />}</TransformWrapper></div>
        <p className="map-hint">Scroll to zoom · Drag to explore · Click any available seat to verify & hold</p></div></div>
        {!ticket && <p className="floorplan-note">Explore freely. Your ticket code is only needed when you choose your place.</p>}
        {ticket && <div className="verified-map-note"><CheckCheck size={16}/>{ticket.label} ticket verified <button className="text-button" onClick={() => { setTicket(null); setSelected([]); setError(''); }}>Use a different ticket</button></div>}
        {error && !gate && <p className="error-message" role="alert">{error}</p>}
        {splitTables && ticket?.type === 'couple' && <p className="nudge">A little closer? Your seats are at different tables. You can keep them or choose seats together.</p>}
      <AnimatePresence>{ticket && selected.length > 0 && <motion.div className="reservation-bar" initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }}><div><CheckCheck size={21}/><span>{ticket.type === 'couple' && selected.length < 2 ? 'Couple Ticket Verified (1 of 2) — Pick 1 more seat next to you' : selected.length === 1 ? `Table ${String(selected[0]?.split('-')[0]).padStart(2,'0')} • Seat ${selected[0]?.split('-')[1]} selected` : `${selected.length} seats selected`}<small>{selected.map(k => `Table ${k.split('-')[0]} · Seat ${k.split('-')[1]}`).join(' / ')}</small></span></div>{selected.length === ticket.seats && <button className="gold-button" onClick={() => setConfirming(true)}>Confirm Reservation <ArrowRight size={17}/></button>}</motion.div>}</AnimatePresence>
    </motion.section></> : <motion.section key="organizer" className="organizer venue" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><div className="venue-heading"><div><div className="eyebrow">BEHIND THE EVENING</div><h1>The organizer’s table.</h1><p>Every guest. Every seat. One exceptional evening.</p></div><button className="outline-button" onClick={() => { if (window.confirm('Reset all demo reservations and redeemed tickets?')) { setReservations(initialReservations()); setRedeemed([]); setTicket(null); setSelected([]); setPass(null); setError(''); } }}><RotateCcw size={15}/>Reset Demo Data</button></div><div className="stats-grid"><div><span>SEATS RESERVED</span><b>{reservations.length}<small> / 80</small></b><p>{Math.round(reservations.length / 80 * 100)}% of the room is filled</p></div><div><span>SEATS AVAILABLE</span><b>{80 - reservations.length}</b><p>A place for more connections</p></div><div><span>PROJECTED REVENUE</span><b>{projectedRevenue(redeemed).toLocaleString()}<small> UGX</small></b><p>Redeemed priced demo tickets only</p></div><div><span>TICKETS REDEEMED</span><b>{redeemed.length}</b><p>Full-table price not provided</p></div></div><div className="reservations-panel"><div className="reservations-header"><h2>The guest list <small>{reservations.length}</small></h2><div className="search-box"><Search size={16}/><input aria-label="Search reservations" placeholder="Search name, table or ticket…" value={search} onChange={e => setSearch(e.target.value)}/></div></div><div className="table-scroll"><table><thead><tr><th>GUEST NAME</th><th>TABLE</th><th>SEAT</th><th>TICKET CODE</th><th>STATUS</th></tr></thead><tbody>{filtered.map(r => <tr key={seatKey(r.table,r.seat)}><td><span className="guest-avatar">{r.name.split(' ').map(n => n[0]).slice(0,2).join('')}</span>{r.name}</td><td>Table {String(r.table).padStart(2,'0')}</td><td>{String(r.seat).padStart(2,'0')}</td><td className="code-cell">{r.code}</td><td><span className="reserved-status"><Check size={12}/>Reserved</span></td></tr>)}</tbody></table>{filtered.length === 0 && <p className="empty-state">No guests match your search.</p>}</div></div><p className="organizer-note"><ShieldCheck size={14}/>Demo organizer view · Not password protected · Sample guests are fictional</p></motion.section>}
    </AnimatePresence>
    </div>
    <AnimatePresence onExitComplete={() => hero.current?.focus({ preventScroll: true })}>{highlight && !envelope && <HighlightScreen ready={ready} onEnter={dismissHighlight} reducedMotion={!!reducedMotion}/>}</AnimatePresence>
    <AnimatePresence>{envelope && <EnvelopeInvitation ready={ready} opening={openingEnvelope} onOpen={openEnvelope} onOpened={() => setEnvelope(false)} reducedMotion={!!reducedMotion}/>}</AnimatePresence>
    {seatInfo && <div className="seat-info-toast" role="status">{seatInfo}<button aria-label="Dismiss seat information" onClick={() => setSeatInfo('')}><X size={14}/></button></div>}
    <button className={`audio-pill ${playing ? 'is-playing' : ''}`} onClick={() => void sound(!playing)} disabled={!ready || envelope} aria-label={playing ? 'Pause Odeal — Blame U' : 'Play Odeal — Blame U'}>{playing ? <Pause size={15}/> : <Play size={15}/>}<span>Odeal — Blame U</span><span className="audio-bars"><i/><i/><i/></span></button>{audioError && <div className="audio-error" role="status">{audioError}</div>}
    <Dialog open={!!gate} onOpenChange={open => { if (!open) { setGate(null); setError(''); } }}><DialogContent className="ticket-gate-modal confirmation-modal"><div className="card-icon"><TicketIcon size={25}/></div><div className="eyebrow">TABLE {String(gate?.table ?? 0).padStart(2,'0')} • SEAT {gate?.seat} SELECTED</div><DialogTitle className="modal-title">Claim this seat.</DialogTitle><DialogDescription>Enter your ticket code to unlock booking and hold this spot.</DialogDescription><form onSubmit={e => { e.preventDefault(); verify(); }}><label htmlFor="gate-code">Ticket code</label><input id="gate-code" placeholder="e.g. MUC-S-101" value={code} onChange={e => { setCode(e.target.value.toUpperCase()); setError(''); }} required autoComplete="off"/>{error && <motion.p key={error} className="error-message" role="alert" initial={{ x: -5 }} animate={{ x: [0, -5, 5, -3, 0] }} transition={{ duration: 0.35 }}>{error}</motion.p>}<button className="gold-button" type="submit">Verify & Hold Seat <ArrowRight size={16}/></button><p className="modal-note">Demo codes: MUC-S-101 · MUC-C-201 · MUC-L-301 · MUC-T-401</p></form></DialogContent></Dialog>
    <Dialog open={confirming} onOpenChange={setConfirming}><DialogContent className="confirmation-modal"><div className="card-icon"><Wine size={25}/></div><div className="eyebrow">MAKE IT YOURS</div><DialogTitle className="modal-title">Who’s joining the evening?</DialogTitle><DialogDescription>A name for every place card. Enter your guests’ names to confirm these seats.</DialogDescription><form onSubmit={e => { e.preventDefault(); submit(); }}><div className="guest-fields">{selected.map((key, i) => <label key={key}>GUEST {i+1} · TABLE {key.split('-')[0]}, SEAT {key.split('-')[1]}<input aria-label={`Guest ${i+1} name`} placeholder="Full guest name" value={names[key] ?? ''} required maxLength={80} onChange={e => setNames(prev => ({ ...prev, [key]: e.target.value }))}/></label>)}</div><button className="gold-button" type="submit">Reserve my {selected.length === 1 ? 'seat' : 'seats'} <Check size={17}/></button><p className="modal-note"><LockKeyhole size={12}/>Your ticket will be redeemed upon confirmation.</p></form></DialogContent></Dialog>
    <Dialog open={!!pass} onOpenChange={open => { if (!open) setPass(null); }}><DialogContent className="seat-pass-modal"><div className="celebration-stars" aria-hidden="true">✦ <span>✧</span> ✦</div><div className="eyebrow">YOUR PLACE IS RESERVED</div><DialogTitle className="modal-title">See you at the table.</DialogTitle><DialogDescription>Your digital seat pass for the MUCOSA Annual Dinner.</DialogDescription><div className="digital-pass"><span className="pass-brand">MUCOSA <b>ANNUAL DINNER</b></span><div className="pass-divider"/>{pass?.map(r => <div key={seatKey(r.table,r.seat)} className="pass-guest"><h3>{r.name}</h3><div><span>TABLE <b>{String(r.table).padStart(2,'0')}</b></span><span>SEAT <b>{String(r.seat).padStart(2,'0')}</b></span><span><CheckCheck size={24}/> RESERVED</span></div></div>)}<div className="pass-divider"/><span className="pass-code">{pass?.[0]?.code}</span><small>Keep this pass. Bring your ticket. Enjoy the evening.</small></div><div className="pass-actions"><button className="gold-button" onClick={downloadPass}><Download size={16}/>Download Pass</button><button className="outline-button" onClick={() => window.print()}>Print Pass</button></div></DialogContent></Dialog>
  </main></TooltipProvider>;
}
import { useControls } from 'react-zoom-pan-pinch';
function MapControls() { const { zoomIn, zoomOut, resetTransform } = useControls(); return <div className="map-controls"><button aria-label="Zoom out" onClick={() => zoomOut()}><Minus size={15}/></button><button aria-label="Reset map zoom" onClick={() => resetTransform()}>Fit</button><button aria-label="Zoom in" onClick={() => zoomIn()}><Plus size={15}/></button></div>; }

function HighlightScreen({ ready, onEnter, reducedMotion }: { ready: boolean; onEnter: () => void; reducedMotion: boolean }) {
  const touch = useRef<{ x: number; y: number } | null>(null);
  const wheel = useRef(0);
  const [photo, setPhoto] = useState('/images/mucosa-2026.jpg');
  const fallback = 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=2400&q=85';
  return <motion.section className="highlight-screen vibe-on" aria-label="MUCOSA Dinner 2027 introduction" initial={false} exit={{ y: '-100%' }} transition={{ duration: reducedMotion ? 0 : 0.95, ease: [0.76, 0, 0.24, 1] }}
    onTouchStart={e => { const point = e.touches[0]; if (point) touch.current = { x: point.clientX, y: point.clientY }; }}
    onTouchEnd={e => { const point = e.changedTouches[0]; const start = touch.current; touch.current = null; if (ready && point && start && start.y - point.clientY > 60 && start.y - point.clientY > Math.abs(start.x - point.clientX)) onEnter(); }}
    onWheel={e => { if (e.deltaY > 0) wheel.current += e.deltaY; else wheel.current = 0; if (ready && wheel.current > 70) onEnter(); }}>
    <img className="highlight-photo" src={photo} width={1920} height={1280} fetchPriority="high" alt="" onError={() => setPhoto(photo === '/images/mucosa-2026.jpg' ? galaPhoto.url : fallback)}/>
    <div className="highlight-vignette"/>
    <div className="highlight-topline" aria-hidden="true"><span>MUCOSA</span><span>THE ANNUAL GATHERING · 2027</span></div>
    <div className="gold-dust" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 100}%`, animationDelay: `${-i * 0.7}s`, animationDuration: `${7 + i % 5}s` }}/>)}</div>
    <div className="highlight-copy"><motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 1 }}>Mbarara University Computing Students' Association</motion.p>
      <h1 aria-label="MUCOSA DINNER 2027">{['MUCOSA', 'DINNER', '2027'].map((word, i) => <span className="highlight-mask" key={word}><motion.span className="metallic-title" initial={reducedMotion ? false : { y: '110%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25 + i * 0.18, duration: 1.1, ease: [0.2, 0.7, 0.2, 1] }}>{word}</motion.span></span>)}</h1>
      <motion.p className="highlight-subtitle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 1 }}>A night to remember. A place to belong.</motion.p>
    </div>
    <motion.button className="swipe-prompt" onClick={onEnter} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}><ChevronUp size={24}/><span>Swipe up to explore</span><small>THE EVENING AWAITS</small></motion.button>
    <span className="highlight-edition" aria-hidden="true">THE 2027 EDITION</span>
  </motion.section>;
}

function EnvelopeInvitation({ ready, opening, onOpen, onOpened, reducedMotion }: { ready: boolean; opening: boolean; onOpen: () => void; onOpened: () => void; reducedMotion: boolean }) {
  return <motion.section className="envelope-screen" aria-label="MUCOSA Dinner invitation" exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.8 }}>
    <span className="invitation-micro">MUCOSA • MBARARA UNIVERSITY</span>
    <button className={`paper-envelope ${opening ? 'is-opening' : ''}`} aria-label="Tap to Open invitation" disabled={!ready || opening} onClick={onOpen} onTouchEnd={e => { e.preventDefault(); if (ready && !opening) onOpen(); }}>
      <span className="envelope-inner-border"/>
      <span className="invitation-letter"><span className="invitation-star">✦</span><span className="invitation-title">You are invited</span><span className="invitation-date">Saturday, 10th April 2027</span><span className="invitation-note">An evening of connection & celebration</span></span>
      <motion.span className="envelope-flap" initial={false} animate={{ rotateX: opening ? -170 : 0 }} transition={{ duration: reducedMotion ? 0 : 0.9, ease: [0.3, 0, 0.2, 1] }} onAnimationComplete={() => { if (opening) onOpened(); }}/>
      <span className="wax-seal"><span>M</span></span>
      <span className="open-caption">Tap to Open<small>Sound on</small></span>
    </button>
    <span className="invitation-footer">A PLACE AT THE TABLE. A NIGHT TO REMEMBER.</span>
  </motion.section>;
}

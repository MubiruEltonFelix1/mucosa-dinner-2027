import { useRef, useState } from 'react';
import { ArrowRight, Check, CheckCheck, ChevronRight, Crown, LayoutList, LockKeyhole, Map, Maximize2, Minus, Plus, RotateCcw, Sparkles, Users, Ticket as TicketIcon } from 'lucide-react';
import { TransformComponent, TransformWrapper, useControls } from 'react-zoom-pan-pinch';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useIsMobile } from '@/hooks/use-mobile';
import { areAdjacent, seatKey, tableAvailability, type Reservation, type Ticket } from '@/lib/seating';

type Props = {
  ticket: Ticket | null; reservations: Reservation[]; selected: string[]; error: string;
  onVerify: (code: string) => string | null; live?: boolean | undefined; onRequestOtp?: ((reference:string)=>Promise<string>) | undefined; onVerifyOtp?: ((challenge:string,code:string)=>Promise<void>) | undefined; onChangeTicket: () => void;
  onPick: (table: number, seat: number) => void; onPair: (table: number, seats: [number, number]) => void;
  onClear: () => void; onClearError: () => void; onContinue: () => void;
};
const formatTable = (table: number) => String(table).padStart(2, '0');
const seatPosition = (seat: number, radius: number) => ({
  left: `${50 + radius * Math.sin((seat - 1) * Math.PI / 4)}%`,
  top: `${50 - radius * Math.cos((seat - 1) * Math.PI / 4)}%`,
  '--chair-angle': `${(seat - 1) * 45}deg`,
});
const seats = Array.from({ length: 8 }, (_, index) => index + 1);

function selectionText(selected: string[], ticket: Ticket | null) {
  if (!selected.length) return 'No seats selected';
  const tables = [...new Set(selected.map(key => Number(key.split('-')[0])))];
  if (ticket?.type === 'table' && tables.length === 1) return `Table ${formatTable(tables[0]!)} · All 8 seats`;
  return tables.map(table => `Table ${formatTable(table)} · Seat${selected.filter(k => k.startsWith(table + '-')).length > 1 ? 's' : ''} ${selected.filter(k => k.startsWith(table + '-')).map(k => k.split('-')[1]).join(', ')}`).join(' / ');
}
function Legend({ ticket }: { ticket: Ticket | null }) {
  return <div className="hybrid-legend"><span><i className="available-mark"/>Available</span><span><i className="selected-mark"/>Selected</span><span><i className="reserved-mark"/>Reserved</span>{ticket?.type === 'couple' && <span><i className="recommended-mark"/>Adjacent pair</span>}</div>;
}
function ZoomControls() {
  const { zoomIn, zoomOut, resetTransform } = useControls();
  return <div className="hybrid-zoom"><button type="button" aria-label="Zoom out" onClick={() => zoomOut()}><Minus size={16}/></button><button type="button" aria-label="Reset hall zoom" onClick={() => resetTransform()}><RotateCcw size={14}/></button><button type="button" aria-label="Zoom in" onClick={() => zoomIn()}><Plus size={16}/></button></div>;
}
function TicketForm({ onVerify,live,onRequestOtp,onVerifyOtp }: Pick<Props,'onVerify'|'live'|'onRequestOtp'|'onVerifyOtp'>) {
  const [code, setCode] = useState('');
  const [message, setMessage] = useState('');
  const [challenge,setChallenge]=useState('');
  const [otp,setOtp]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(){
    if(busy)return;
    if(!live){setMessage(onVerify(code)??'');return;}
    setBusy(true);setMessage('');
    try{if(challenge){await onVerifyOtp?.(challenge,otp);}else{const id=await onRequestOtp?.(code.trim());if(id)setChallenge(id);}}
    catch(e){setMessage(e instanceof Error?e.message:'Verification unavailable.');}
    finally{setBusy(false);}
  }
  return <form className="hybrid-ticket-form" onSubmit={event => { event.preventDefault(); void submit(); }}>
    <label htmlFor="hybrid-ticket-code">{live?challenge?"Email verification code":"Booking ID or full reference":"Ticket code"}</label>
    <div><input id="hybrid-ticket-code" aria-label="Ticket code" value={challenge?otp:code} onChange={event => { if(challenge)setOtp(event.target.value.replace(/[^0-9]/g,'').slice(0,8));else setCode(event.target.value.toUpperCase()); setMessage(''); }} placeholder={live?challenge?"8-digit code":"e.g. AB3D-7K9M":"e.g. MUC-C-201"} maxLength={challenge?8:48} autoCapitalize="characters" spellCheck={false} autoComplete={challenge?"one-time-code":"off"} inputMode={challenge?"numeric":"text"} required/><button disabled={busy} type="submit" className="gold-button">{busy?"Working…":live&&!challenge?"Send code":"Verify"} <ArrowRight size={16}/></button></div>
    {message && <p role="alert" className="hybrid-error">{message}</p>}
    {live?<><p className="hybrid-demo-codes">{challenge?"If eligible, a code was sent to the payer email. Check your inbox.":"Enter the 8-character booking ID on your ticket, with or without the dash. Your original long booking reference also works."}</p>{challenge&&<button type="button" className="hybrid-outline" disabled={busy} onClick={()=>{setChallenge('');setOtp('');setMessage('');}}>Start again</button>}</>:<p className="hybrid-demo-codes">Demo codes: MUC-S-101 · MUC-C-201 · MUC-L-301 · MUC-T-401</p>}
  </form>;
}
export function HybridSeating({ ticket, reservations, selected, error, onVerify, onChangeTicket, onPick, onPair, onClear, onClearError, onContinue,live,onRequestOtp,onVerifyOtp }: Props) {
  const mobile = useIsMobile();
  const [view, setView] = useState<'quick' | 'plan' | null>(null);
  const [fullPlan, setFullPlan] = useState(false);
  const [activeTable, setActiveTable] = useState<number | null>(null);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [lastTable, setLastTable] = useState<number | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const continuing = useRef(false);
  const openTable = (table: number, element?: HTMLElement) => {
    if (element) trigger.current = element;
    continuing.current = false; onClearError(); setLastTable(table); setActiveTable(table);
  };
  const close = () => { setActiveTable(null); setVerifyOpen(false); onClearError(); };
  const continueBooking = () => { continuing.current = true; close(); onContinue(); };
  const full = !!ticket && selected.length === ticket.seats;
  const table = activeTable ?? lastTable ?? 3;
  const availability = tableAvailability(ticket, table, reservations);
  const selectedAtTable = selected.filter(key => key.startsWith(table + '-'));
  const pair = availability.pairs.find(candidate => selectedAtTable.length === 1 && candidate.includes(Number(selectedAtTable[0]!.split('-')[1]))) ?? availability.pairs[0];
  const tableChosen = ticket?.type === 'table' && selectedAtTable.length === 8;
  const pairChosen = ticket?.type === 'couple' && selectedAtTable.length === 2 && areAdjacent(selectedAtTable);
  const matches = Array.from({ length: 10 }, (_, i) => i + 1).filter(n => tableAvailability(ticket, n, reservations).recommended);
  const currentView = view ?? (mobile ? 'quick' : 'plan');
  const planTrigger = useRef<HTMLButtonElement | null>(null);
  const tableButton = (number: number, quick = false) => {
    const info = tableAvailability(ticket, number, reservations);
    const chosen = selected.some(key => key.startsWith(number + '-'));
    return <button type="button" key={number} className={`hybrid-table-button ${quick ? 'quick-table-button' : ''} ${chosen ? 'has-selection' : ''} ${ticket && !info.selectable ? 'not-eligible' : ''} ${ticket?.type === 'couple' && info.recommended ? 'pair-available' : ''} ${lastTable === number ? 'last-opened' : ''}`} onClick={event => { if (fullPlan) { setFullPlan(false); openTable(number, planTrigger.current ?? undefined); } else openTable(number, event.currentTarget); }} aria-label={`Table ${formatTable(number)}, ${info.free.length} seats available${ticket && !info.selectable ? ', not eligible' : ticket?.type === 'couple' && info.recommended ? ', adjacent pair available' : ''}`}>
      <span className="hybrid-table-mini">
        <span className="hybrid-table-core">{number <= 2 && <Crown size={12} aria-hidden="true"/>}<b>{formatTable(number)}</b></span>
        {seats.map(seat => <span key={seat} className={`hybrid-mini-seat ${selected.includes(seatKey(number, seat)) ? 'is-selected' : info.free.includes(seat) ? 'is-free' : 'is-booked'}`} style={seatPosition(seat, 44)} aria-hidden="true"/>)}
      </span>
      {quick && <span className="quick-table-copy"><b>Table {formatTable(number)}</b><span>{number <= 2 ? 'Lecturer / VIP' : ticket?.type === 'couple' && info.recommended ? 'Adjacent seats available' : info.free.length === 8 ? 'Entire table available' : 'Guest table'}</span></span>}
      <span className="hybrid-table-meta"><i aria-hidden="true" className="hybrid-capacity"><i style={{width: `${info.free.length / 8 * 100}%`}}/></i>{info.free.length}/8{ticket?.type === 'couple' && info.recommended && <span className="pair-dot" title="Adjacent pair available"/>}</span>{quick && <ChevronRight size={17} className="quick-table-arrow" aria-hidden="true"/>}
    </button>;
  };
  const hall = <div className="hybrid-floorplan">
    <div className="hybrid-stage"><span aria-hidden="true">✦</span><span>Stage &amp; high table</span><span aria-hidden="true">✦</span></div>
    <p className="hybrid-zone-label"><Crown size={12}/> Lecturer / VIP</p>
    <div className="hybrid-vip-tables">{[1, 2].map(n => tableButton(n))}</div>
    <div className="hybrid-divider"/>
    <p className="hybrid-zone-label">Guest tables</p>
    <div className="hybrid-guest-tables">{[3,4,5,6,7,8,9,10].map(n => tableButton(n))}</div>
    <div className="hybrid-entrance"><span aria-hidden="true">↑</span> Main entrance</div>
  </div>;
  return <div className="hybrid-seating">{!live&&<p className="hybrid-map-hint" role="status">Seating preview · demo codes do not reserve real seats.</p>}{error&&activeTable===null&&<p role="alert" className="hybrid-error">{error}</p>}
    <div className="hybrid-ticket-panel">
      <div><span className="hybrid-ticket-label">{ticket ? <><CheckCheck size={17}/> {ticket.label} ticket verified</> : <><TicketIcon size={17}/> Have a ticket code?</>}</span><p>{ticket ? `${selected.length} of ${ticket.seats} seats selected` : 'Explore the hall, then verify to reserve.'}</p></div>
      <button type="button" className="hybrid-outline" onClick={event => { if (ticket) { onChangeTicket(); } else { trigger.current = event.currentTarget; setVerifyOpen(true); } }}>{ticket ? 'Change ticket' : 'Verify ticket'}</button>
    </div>
    {ticket && <div className="hybrid-match" role="status">{ticket.type === 'couple' ? `${matches.length} tables have adjacent seats. Other available seats can still be selected.` : ticket.type === 'table' ? `${matches.length} complete ${matches.length === 1 ? 'table' : 'tables'} available for your group.` : ticket.type === 'lecturer' ? 'Choose an available seat at Tables 01–02.' : 'Choose one available seat at Tables 03–10.'}</div>}
    <div className="hybrid-hall-panel">
      <div className="hybrid-hall-top"><div><h2>The banquet hall</h2><p>10 tables · 80 seats</p></div><div className="hybrid-availability"><b>{80 - reservations.length}<small> / 80</small></b><span>Seats available</span><i aria-hidden="true"><i style={{width: `${(80-reservations.length)/80*100}%`}}/></i></div></div>
      <div className="hybrid-view-toolbar"><div className="hybrid-view-switch" role="group" aria-label="Seating view"><button type="button" aria-pressed={currentView === 'quick'} onClick={() => setView('quick')}><LayoutList size={15}/> Quick selection</button><button type="button" aria-pressed={currentView === 'plan'} onClick={() => setView('plan')}><Map size={15}/> Floor plan</button></div><button type="button" ref={planTrigger} className="hybrid-expand" onClick={() => setFullPlan(true)} aria-label="Open full-screen floor plan"><Maximize2 size={18}/><span>Expand</span></button></div>
      {currentView === 'quick' ? <div className="hybrid-quick-list">
        <p className="hybrid-quick-zone"><Crown size={13}/> Lecturer / VIP</p>
        <div className="hybrid-quick-grid">{[1,2].map(n => tableButton(n,true))}</div>
        <p className="hybrid-quick-zone">Guest tables</p>
        <div className="hybrid-quick-grid">{[3,4,5,6,7,8,9,10].map(n => tableButton(n,true))}</div>
      </div> : <TransformWrapper disabled={mobile} initialScale={1} minScale={1} maxScale={1.6} wheel={{ disabled: true }} panning={{ excluded: ['button'], velocityDisabled: true }} doubleClick={{ disabled: true }} centerOnInit={false} limitToBounds>
        <div className="hybrid-map-wrapper"><TransformComponent wrapperClass="hybrid-transform-wrapper" contentClass="hybrid-transform-content">{hall}</TransformComponent></div>
        {!mobile && <ZoomControls/>}
      </TransformWrapper>}
      <Legend ticket={ticket}/>
      <p className="hybrid-map-hint">{currentView === 'quick' ? 'Choose a table to see individual seats.' : 'Tap a table to explore all eight seats, or expand to zoom and pan.'}</p>
    </div>
    {ticket && selected.length > 0 && <div className="hybrid-selection-dock"><div><b>{selectionText(selected, ticket)}</b><p>{selected.length} of {ticket.seats} selected{ticket.type === 'couple' && selected.length === 2 ? areAdjacent(selected) ? ' · Adjacent seats' : ' · Separate seats' : ''}</p></div><div className="hybrid-dock-actions"><button className="hybrid-outline" onClick={onClear}>Clear</button>{full ? <button className="gold-button" onClick={continueBooking}>Continue <ArrowRight size={16}/></button> : <button className="hybrid-outline" onClick={event => openTable(lastTable ?? Number(selected[0]!.split('-')[0]), event.currentTarget)}>Choose seat</button>}</div></div>}
    <Dialog open={fullPlan} onOpenChange={setFullPlan}>
      <DialogContent className="hybrid-full-plan" onCloseAutoFocus={event => { event.preventDefault(); if (activeTable === null) planTrigger.current?.focus({preventScroll:true}); }}>
        <div className="hybrid-full-heading"><DialogTitle>The banquet hall</DialogTitle><DialogDescription>Pinch to zoom, drag to pan, or tap a table to choose seats.</DialogDescription></div>
        <TransformWrapper initialScale={1} minScale={1} maxScale={3.5} wheel={{ step:0.15 }} panning={{ velocityDisabled:true }} doubleClick={{ mode:'zoomIn' }} centerOnInit limitToBounds>
          <div className="hybrid-full-canvas"><TransformComponent wrapperClass="hybrid-full-wrapper" contentClass="hybrid-full-content">{hall}</TransformComponent></div>
          <ZoomControls/>
        </TransformWrapper>
        <Legend ticket={ticket}/>
      </DialogContent>
    </Dialog>
    <Dialog open={activeTable !== null || verifyOpen} onOpenChange={value => { if (!value) close(); }}>
      <DialogContent className="hybrid-sheet" onOpenAutoFocus={event => { event.preventDefault(); document.getElementById('hybrid-sheet-title')?.focus({ preventScroll: true }); }} onCloseAutoFocus={event => { event.preventDefault(); if (!continuing.current) trigger.current?.focus({ preventScroll: true }); }}>
        <div className="hybrid-sheet-grip" aria-hidden="true"/>
        <div className="hybrid-sheet-heading"><DialogTitle id="hybrid-sheet-title" tabIndex={-1}>{activeTable !== null ? `Table ${formatTable(table)}` : 'Verify your ticket.'}</DialogTitle><DialogDescription>{activeTable !== null ? `${table <= 2 ? 'Lecturer / VIP table' : 'Guest table'} · ${availability.free.length} of 8 seats available` : 'Enter your ticket code to unlock the seating options for your ticket type.'}</DialogDescription></div>
        {!ticket && <TicketForm live={live} onRequestOtp={onRequestOtp} onVerifyOtp={async(challenge,code)=>{await onVerifyOtp?.(challenge,code);if(activeTable===null)setVerifyOpen(false);}} onVerify={value => { const message = onVerify(value); if (!message && activeTable === null) setVerifyOpen(false); return message; }}/>}
        {activeTable !== null && <>
          {ticket && <div className="hybrid-ticket-verified"><span><CheckCheck size={16}/> {ticket.label} ticket verified</span><span>{selected.length} of {ticket.seats} selected</span></div>}
          {ticket && !availability.selectable && <p className="hybrid-restriction"><LockKeyhole size={15}/> {availability.reason}. Choose another table from the hall.</p>}
          {ticket?.type === 'couple' && availability.selectable && <p className="hybrid-sheet-instruction">{pairChosen ? 'You’ve selected two adjacent seats.' : pair ? 'Choose two seats together, or select a recommended pair.' : 'No adjacent pair is free here. You can select separate seats.'}</p>}
          <div className="hybrid-seat-map" aria-label={`Seat layout for table ${formatTable(table)}`}>
            <div className="hybrid-large-table"><span>TABLE</span><b>{formatTable(table)}</b><small>8 seats</small>{seats.map(seat => <i className="hybrid-place-setting" key={seat} style={seatPosition(seat, 41)} aria-hidden="true"/>)}</div>
            {seats.map(seat => {
              const key = seatKey(table, seat), booked = !availability.free.includes(seat), chosen = selected.includes(key);
              return <button key={seat} type="button" className={`hybrid-seat ${booked ? 'is-booked' : chosen ? 'is-selected' : 'is-free'}`} style={seatPosition(seat, 38.5)} disabled={booked || !ticket || !availability.selectable || ticket.type === 'table'} aria-label={`Seat ${seat}${booked ? ', reserved' : chosen ? ', selected' : ''}`} aria-pressed={chosen} onClick={() => onPick(table, seat)}><span className="hybrid-seat-back" aria-hidden="true"/><span className="hybrid-seat-number">{seat}</span>{chosen && <Check className="hybrid-seat-check" size={11}/>}</button>;
            })}
          </div>
          <Legend ticket={null}/>
          {ticket?.type === 'couple' && availability.selectable && pair && !pairChosen && <button type="button" className="hybrid-pair-button" onClick={() => onPair(table, pair)}><Sparkles size={15}/><span>Choose adjacent seats {pair[0]} &amp; {pair[1]}</span><ArrowRight size={16}/></button>}
          {ticket?.type === 'table' && availability.selectable && <button className="hybrid-pair-button" type="button" onClick={() => onPick(table, availability.free[0]!)}>{tableChosen ? <CheckCheck size={16}/> : <Users size={16}/>}{tableChosen ? 'Deselect entire table' : 'Select entire table · 8 seats'}<ArrowRight size={16}/></button>}
          {error && <p role="alert" className="hybrid-error">{error}</p>}
          {ticket && <div className="hybrid-sheet-footer"><div><b>{selectionText(selected, ticket)}</b><span>{ticket.type === 'couple' && full ? areAdjacent(selected) ? 'Adjacent seats' : 'Separate seats selected' : `${selected.length} of ${ticket.seats} selected`}</span></div><button className="gold-button" disabled={!full} onClick={continueBooking}>{ticket.type === 'table' ? 'Continue with full table' : full ? `Continue with ${ticket.seats} ${ticket.seats === 1 ? 'seat' : 'seats'}` : `Choose ${ticket.seats - selected.length} more ${ticket.seats - selected.length === 1 ? 'seat' : 'seats'}`} <ArrowRight size={18}/></button></div>}
        </>}
      </DialogContent>
    </Dialog>
  </div>;
}

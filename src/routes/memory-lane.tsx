import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Expand, Images } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { memoryImage, memoryPhotos, type MemoryCategory, type MemoryPhoto } from '@/lib/memory-photos';

export const Route = createFileRoute('/memory-lane')({
  head: () => ({ meta: [
    { title: 'Memory Lane — MUCOSA Dinner 2026' },
    { name: 'description', content: 'Relive the moments, people and style of the MUCOSA Annual Dinner 2026.' },
    { property: 'og:title', content: 'Memory Lane — MUCOSA Dinner 2026' },
    { property: 'og:description', content: 'The moments that brought us together.' },
  ] }),
  component: MemoryLane,
});

const filters = ['All photos','The evening','Together','Portraits'] as const;
type Filter = 'All photos' | MemoryCategory;
const batch = 12;

function MemoryLane() {
  const [filter, setFilter] = useState<Filter>('All photos');
  const [limit, setLimit] = useState(batch);
  const [viewing, setViewing] = useState<MemoryPhoto | null>(null);
  const [failed, setFailed] = useState(false);
  const trigger = useRef<HTMLElement | null>(null);
  const swipe = useRef<{x: number; y: number} | null>(null);
  const list = filter === 'All photos' ? memoryPhotos : memoryPhotos.filter(p => p.category === filter);
  const current = viewing ? list.findIndex(photo => photo.id === viewing.id) : -1;
  const activeList = current >= 0 ? list : memoryPhotos;
  const activeIndex = viewing ? activeList.findIndex(p => p.id === viewing.id) : -1;
  const featured = memoryPhotos[0]!;
  const navigate = (offset: number) => {
    if (activeIndex < 0) return;
    const next = activeList[(activeIndex + offset + activeList.length) % activeList.length];
    if (next) { setFailed(false); setViewing(next); }
  };
  useEffect(() => {
    if (!viewing) return;
    for (const offset of [-1,1]) {
      const next = activeList[(activeIndex + offset + activeList.length) % activeList.length];
      if (next) { const img = new Image(); img.src = memoryImage(next); }
    }
  }, [viewing, activeIndex, filter]);
  const show = (photo: MemoryPhoto, el: HTMLElement) => { trigger.current = el; setFailed(false); setViewing(photo); };
  const resetFilter = (value: Filter) => { setFilter(value); setLimit(batch); };
  return <main className="memory-page">
    <header className="memory-nav">
      <Link to="/" search={{returning:true}} className="memory-back"><ArrowLeft size={17}/> <span>2027 Dinner</span></Link>
      <span className="memory-wordmark">MUCOSA<span>ANNUAL DINNER</span></span>
      <Link to="/" search={{returning:true}} hash="booking" className="memory-nav-cta">Book a seat <ArrowUpRight size={16}/></Link>
    </header>
    <section className="memory-intro">
      <div className="memory-intro-copy">
        <p className="memory-eyebrow"><span/> THE 2026 DINNER</p>
        <h1>Memory <i>Lane.</i></h1>
        <p>The faces, the laughter, the moments we’ll always carry with us.</p>
        <a href="#memories" className="memory-explore">Explore the photographs <ArrowRight size={17}/></a>
      </div>
      <button type="button" className="memory-featured" onClick={event => show(featured,event.currentTarget)} aria-label="Open featured photograph">
        <img src={memoryImage(featured)} width={featured.width} height={featured.height} alt={featured.alt} fetchPriority="high"/>
        <span className="memory-featured-caption"><span>THE CLASS OF MEMORIES <small>MUCOSA · 2026</small></span><Expand size={20}/></span>
      </button>
    </section>
    <section className="memory-gallery" id="memories" aria-labelledby="memories-title">
      <div className="memory-gallery-heading"><div><h2 id="memories-title">A night in photographs<span>.</span></h2><p>Revisit the evening, one frame at a time.</p></div><span className="memory-count"><Images size={17}/> {list.length} photographs</span></div>
      <div className="memory-filters" aria-label="Filter photographs">{filters.map(value => <button key={value} type="button" aria-pressed={filter===value} onClick={() => resetFilter(value)}>{value}</button>)}</div>
      <div className="memory-grid">
        {list.slice(0,limit).map(photo => <button key={photo.id} type="button" className="memory-photo" aria-label={`Open photo: ${photo.alt}`} onClick={event => show(photo,event.currentTarget)}>
          <img src={memoryImage(photo,true)} srcSet={photo.id === '17' ? undefined : `${memoryImage(photo,true)} ${Math.round(photo.width * 480 / Math.max(photo.width, photo.height))}w, ${memoryImage(photo)} ${photo.width}w`} sizes="(max-width: 650px) 46vw, (max-width: 1000px) 31vw, 280px" width={photo.width} height={photo.height} loading="lazy" decoding="async" alt={photo.alt}/>
          <span className="memory-photo-expand"><Expand size={16}/></span>
        </button>)}
      </div>
      <div className="memory-more"><p aria-live="polite">Showing {Math.min(limit,list.length)} of {list.length}</p>{limit < list.length && <button className="memory-more-button" type="button" onClick={() => setLimit(n => n+batch)}>More memories <ArrowRight size={18}/></button>}</div>
    </section>
    <section className="memory-next"><p className="memory-eyebrow">THE NEXT CHAPTER · 10 APRIL 2027</p><h2>Let’s make <i>new memories.</i></h2><Link className="gold-button" to="/" search={{returning:true}} hash="booking">Book your 2027 seat <ArrowRight size={18}/></Link></section>
    <footer className="memory-footer"><span>MUCOSA Dinner 2026</span><span>Photography · B.M Corporate Photography</span></footer>
    <Dialog open={!!viewing} onOpenChange={open => { if (!open) setViewing(null); }}>
      <DialogContent className="memory-lightbox" onCloseAutoFocus={event => { event.preventDefault(); trigger.current?.focus({preventScroll:true}); }} onKeyDown={event => { if (event.key==='ArrowLeft') {event.preventDefault();navigate(-1);} else if(event.key==='ArrowRight') {event.preventDefault();navigate(1);} }}>
        <DialogTitle>Memory Lane <span>2026</span></DialogTitle>
        <DialogDescription className="sr-only">Browse the photographs using left and right arrows or swipe.</DialogDescription>
        {viewing && <>
          <div className="memory-view-frame" onTouchStart={e => {const t=e.touches[0]; if(t)swipe.current={x:t.clientX,y:t.clientY};}} onTouchEnd={e => {const start=swipe.current;swipe.current=null;const t=e.changedTouches[0];if(start&&t){const dx=t.clientX-start.x; if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(t.clientY-start.y))navigate(dx<0?1:-1);}}}>
            {failed ? <p>Photograph could not load. Try another image.</p> : <img key={viewing.id} src={memoryImage(viewing)} alt={viewing.alt} width={viewing.width} height={viewing.height} onError={() => setFailed(true)}/>}
            <button type="button" className="memory-prev" onClick={() => navigate(-1)} aria-label="Previous photograph"><ChevronLeft size={24}/></button>
            <button type="button" className="memory-next-photo" onClick={() => navigate(1)} aria-label="Next photograph"><ChevronRight size={24}/></button>
          </div>
          <div className="memory-view-caption"><span>{viewing.category}</span><span aria-live="polite">{activeIndex+1} / {activeList.length}</span></div>
        </>}
      </DialogContent>
    </Dialog>
  </main>;
}

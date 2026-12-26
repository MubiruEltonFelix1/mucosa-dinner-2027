import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';
export const heroPhotos = [
  { id: 'elegance', src: "/media/gala-1-1000.webp", small: "/media/gala-1-640.webp", alt: 'A guest in a tailored brown suit seated on a terrace', position: '58% 50%' },
  { id: 'connection', src: "/media/gala-2-1000.webp", small: "/media/gala-2-640.webp", alt: 'Two elegantly dressed guests together at a banquet table', position: '48% 48%' },
  { id: 'music', src: "/media/gala-3-1000.webp", small: "/media/gala-3-640.webp", alt: 'A saxophonist performing beside the dinner tables', position: '43% 45%' },
  { id: 'celebration', src: "/media/gala-4-1000.webp", small: "/media/gala-4-640.webp", alt: 'Smiling dinner guests sharing a microphone during the evening', position: '49% 42%' },
] as const;
const positions = [
  { x: -6, y: 0, rotate: 8, scale: 1, z: 4 },
  { x: -48, y: -25, rotate: -9, scale: .8, z: 3 },
  { x: 43, y: -35, rotate: 7, scale: .75, z: 2 },
  { x: 52, y: 30, rotate: 14, scale: .8, z: 1 },
] as const;
const compactPositions = [
  { x: 0, y: -2, rotate: 2, scale: 1, z: 4 },
  { x: -53, y: -10, rotate: -10, scale: .80, z: 3 },
  { x: 38, y: -28, rotate: 7, scale: .78, z: 2 },
  { x: 52, y: 12, rotate: 12, scale: .75, z: 1 },
] as const;
const slot = (image: number, active: number) => (image - active + 4) % 4;

export const HeroPhotoCarousel = memo(function HeroPhotoCarousel({ enabled = true }: { enabled?: boolean }) {
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const layoutPositions = mobile ? compactPositions : positions;
  const root = useRef<HTMLElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const locked = useRef(false);
  const unlock = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [active, setActive] = useState(0);
  const [previous, setPrevious] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [loaded, setLoaded] = useState<string[]>([]);
  const [cycle, setCycle] = useState(0);
  const [shuffling, setShuffling] = useState(false);
  const show = enabled && visible;
  const navigate = useCallback((target: number) => {
    if (locked.current) return;
    const next = (target + 4) % 4;
    setCycle(c => c + 1);
    if (next === active || !loaded.includes(heroPhotos[next]!.id)) return;
    setPrevious(active);
    setActive(next);
    locked.current = true;
    setShuffling(true);
    unlock.current = setTimeout(() => { locked.current = false; setShuffling(false); }, reduced ? 0 : 1100);
  }, [active, loaded, reduced]);
  useEffect(() => {
    const cached = Array.from(root.current?.querySelectorAll('img') ?? []).filter(image => image.complete && image.naturalWidth > 0).map(image => image.dataset['photoId']).filter((id): id is string => !!id);
    setLoaded(current => Array.from(new Set([...current, ...cached])));
    const observer = new IntersectionObserver(entries => setVisible(!!entries[0]?.isIntersecting), { threshold: .35 });
    if (root.current) observer.observe(root.current);
    const onVisibility = () => setTabVisible(!document.hidden);
    onVisibility();
    document.addEventListener('visibilitychange', onVisibility);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', onVisibility); };
  }, []);
  useEffect(() => () => { if (unlock.current) clearTimeout(unlock.current); }, []);
  useEffect(() => {
    if (!show || !tabVisible || paused || hovered || focused || reduced !== false || loaded.length !== 4) return;
    const timer = setTimeout(() => navigate(active + 1), 5000);
    return () => clearTimeout(timer);
  }, [show, tabVisible, paused, hovered, focused, reduced, loaded.length, active, cycle, navigate]);
  return <section ref={root} className="hero-photo-carousel" data-shuffling={shuffling} role="region" aria-roledescription="carousel" aria-label="MUCOSA dinner photographs" tabIndex={0}
    onPointerEnter={e => { if (e.pointerType === 'mouse') setHovered(true); }} onPointerLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)} onBlurCapture={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}
    onKeyDown={e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); navigate(active + (e.key === 'ArrowRight' ? 1 : -1)); } }}>
    <div className="hero-photo-stage" onTouchStart={e => { const p = e.touches[0]; if (p) touch.current = { x: p.clientX, y: p.clientY }; }}
      onTouchCancel={() => { touch.current = null; }} onTouchEnd={e => { const p = e.changedTouches[0], start = touch.current; touch.current = null; if (p && start && Math.abs(p.clientX-start.x) > 40 && Math.abs(p.clientX-start.x) > Math.abs(p.clientY-start.y)) navigate(active + (p.clientX < start.x ? 1 : -1)); }}>
      {heroPhotos.map((photo, i) => {
        const rank = slot(i, active), oldRank = slot(i, previous);
        const target = layoutPositions[rank]!, from = layoutPositions[oldRank]!;
        const outgoing = oldRank === 0 && rank !== 0 && !reduced;
        const changed = previous !== active;
        return <motion.div className="hero-photo-position" key={photo.id} data-photo={photo.id} data-position={rank}
          initial={false} animate={{
            x: outgoing ? [`${from.x}%`, `${from.x - 12}%`, mobile ? '52%' : '70%', `${target.x}%`] : `${target.x}%`,
            y: outgoing ? [`${from.y}%`, '-16%', '-12%', `${target.y}%`] : `${target.y}%`,
            rotate: outgoing ? [from.rotate, 2, 17, target.rotate] : target.rotate,
            scale: outgoing ? [1, .94, .78, target.scale] : target.scale,
            zIndex: changed && !reduced ? [from.z, from.z, target.z, target.z] : target.z,
          }} transition={{ duration: reduced || !changed ? 0 : 1.1, ease: [.45, 0, .2, 1], times: [0, .22, .6, 1] }}>
          <motion.div initial={false} animate={{ opacity: show ? 1 : 0, y: show ? 0 : 20 }} transition={{ duration: reduced ? 0 : .7, delay: show && !reduced ? i * .12 : 0 }}>
            <motion.button type="button" className="hero-photo-card" aria-label={`Bring photograph ${i+1} to front: ${photo.alt}`} aria-pressed={rank === 0} onClick={() => navigate(i)}
              whileHover={reduced ? {} : { y: -7, rotate: -2 }} transition={{ duration: .25 }}>
              <motion.img src={photo.src} srcSet={`${photo.small} 640w, ${photo.src} 1000w`} sizes="(max-width: 767px) 55vw, 28vw" alt={photo.alt} width={800} height={1000}
                data-photo-id={photo.id} loading='eager' fetchPriority={i === 0 ? 'high' : 'low'} style={{ objectPosition: photo.position }}
                onLoad={() => setLoaded(current => current.includes(photo.id) ? current : [...current, photo.id])}
                initial={false} animate={{ scale: rank === 0 && show && !reduced && !paused && !hovered && !focused ? 1.04 : 1 }} transition={{ duration: reduced ? 0 : rank === 0 ? 5 : 1.1, ease: 'linear' }}/>
            </motion.button>
          </motion.div>
        </motion.div>;
      })}
    </div>
    <div className="hero-photo-controls">
      <button type="button" aria-label="Previous photograph" onClick={() => navigate(active-1)}><ArrowLeft size={18}/></button>
      <div className="hero-photo-dots">{heroPhotos.map((photo, i) => <button type="button" key={photo.id} aria-label={`Show photograph ${i+1}`} aria-current={active === i ? 'true' : undefined} onClick={() => navigate(i)}><span/></button>)}</div>
      <button type="button" aria-label="Next photograph" onClick={() => navigate(active+1)}><ArrowRight size={18}/></button>
      <button type="button" aria-label={paused || reduced ? 'Play photo carousel' : 'Pause photo carousel'} disabled={!!reduced} onClick={() => setPaused(p => !p)}>{paused || reduced ? <Play size={13}/> : <Pause size={13}/>}</button>
    </div>
  </section>;
});

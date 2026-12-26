import { CSSProperties, RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import { getRoomImageUrls } from '../../api';
import { getScrollBehavior } from '../../helpers/motion';
import { useI18n } from '../../i18n';
import RoomName from './RoomName';
import RoomPhotoSlideshow from './RoomPhotoSlideshow';
import './MobileRoomJourney.css';

export type JourneyRoom = {
  id: string;
  name: string;
  accent: string;
  imageUrl?: string | null;
  imageUrls?: string[];
  capacity: string;
  vibe: string;
  longDescription: string;
  gear: string[];
  priceLabel: string;
};

// The photo, name and price remain the booking trigger.
const SHOW_CHOOSE_BUTTON = false;

type Props = {
  rooms: JourneyRoom[];
  onChoose: (roomId: string) => void;
};

function RoomChapter({ room, onChoose }: { room: JourneyRoom; onChoose: Props['onChoose'] }) {
  const { translations } = useI18n();
  const coverId = `room-cover-${room.id}`;
  const detailsId = `room-story-${room.id}`;
  const description = room.longDescription || room.vibe;

  return (
    <article className="room-journey-chapter"
      style={{ '--journey-accent': room.accent } as CSSProperties}
      aria-labelledby={`${coverId}-title`}>
      <section id={coverId} className="room-journey-cover" tabIndex={-1} aria-labelledby={`${coverId}-title`}>
        <div className="room-card card room-journey-original">
          <div className="room-journey-summary" role="button" tabIndex={0}
            aria-label={`${room.name} — ${translations.rooms.choose}`}
            onClick={() => onChoose(room.id)}
            onKeyDown={(event) => {
              if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault();
                onChoose(room.id);
              }
            }}>
            <RoomPhotoSlideshow images={getRoomImageUrls(room)} roomName={room.name} />
            <div className="room-card-header"><div>
              <h2 id={`${coverId}-title`}><RoomName name={room.name} accent={room.accent} /></h2>
              <p className="room-card-meta">{room.capacity}{room.capacity ? ' • ' : ''}{room.priceLabel}</p>
            </div></div>
            {room.vibe && room.longDescription ? <p className="room-card-description">{room.vibe}</p> : null}
          </div>

          <div id={detailsId} className="room-journey-details" role="group" aria-label={translations.rooms.discoverRoom}>
            {description ? <p className={`room-journey-description${room.longDescription ? '' : ' is-summary'}`}>{description}</p> : null}
            {room.gear.length > 0 ? (
              <section className="room-journey-equipment" aria-labelledby={`${detailsId}-equipment`}>
                <h3 id={`${detailsId}-equipment`}>{translations.rooms.equipment.replace(/:\s*$/, '')}</h3>
                <ul className="gear-list">{room.gear.map((item, itemIndex) => (
                  // Keep quantities together with their equipment names.
                  <li key={`${itemIndex}-${item}`}>{item.replace(/^(\d+)\s+/, '$1\u00a0')}</li>
                ))}</ul>
              </section>
            ) : null}
          </div>
          {SHOW_CHOOSE_BUTTON ? (
            <div className="room-details-actions">
              <button type="button" className="room-journey-book room-details-choose" onClick={() => onChoose(room.id)}>
                {translations.rooms.choose}
              </button>
            </div>
          ) : null}
        </div>
      </section>
    </article>
  );
}

// Keep the navigation cue above the fixed mobile footer.
function ScrollCue({ stageRef, onNext, onTop }: { stageRef: RefObject<HTMLElement>; onNext: () => void; onTop: () => void }) {
  const { translations } = useI18n();
  const cueRef = useRef<HTMLButtonElement>(null);
  const [atEnd, setAtEnd] = useState(false);

  useEffect(() => {
    const scroller = stageRef.current?.closest<HTMLElement>('.page-shell');
    const cue = cueRef.current;
    if (!scroller || !cue) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const viewport = scroller.getBoundingClientRect();
      cue.style.top = `${Math.round(viewport.bottom - cue.offsetHeight - 4)}px`;
      setAtEnd(scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 48);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    const resize = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(schedule);
    resize?.observe(scroller);
    scroller.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      resize?.disconnect();
      scroller.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [stageRef]);

  const cue = (
    <button ref={cueRef} type="button" className={`room-journey-cue${atEnd ? ' is-at-end' : ''}`}
      aria-label={atEnd ? translations.rooms.backToTop : translations.rooms.scrollMore} onClick={atEnd ? onTop : onNext}>
      <ChevronDown size={38} aria-hidden="true" />
    </button>
  );
  return typeof document === 'undefined' ? cue : createPortal(cue, document.body);
}

export default function MobileRoomJourney({ rooms, onChoose }: Props) {
  const stageRef = useRef<HTMLElement>(null);

  // Progressive enhancement: content remains accessible without an observer.
  useEffect(() => {
    const journey = stageRef.current;
    const scroller = journey?.closest<HTMLElement>('.page-shell');
    if (!journey || !scroller || typeof IntersectionObserver === 'undefined') return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const chapters = Array.from(journey.querySelectorAll<HTMLElement>('.room-journey-chapter'));
    let observer: IntersectionObserver | undefined;
    const setup = () => {
      observer?.disconnect();
      chapters.forEach((chapter) => chapter.classList.remove('is-reveal-pending'));
      if (motion.matches) return;
      const viewport = scroller.getBoundingClientRect();
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.remove('is-reveal-pending');
          observer?.unobserve(entry.target);
        });
      }, { root: scroller, threshold: 0, rootMargin: '0px 0px -24px 0px' });
      chapters.forEach((chapter) => {
        if (chapter.getBoundingClientRect().top < viewport.bottom) return;
        chapter.classList.add('is-reveal-pending');
        observer?.observe(chapter);
      });
    };
    setup();
    motion.addEventListener('change', setup);
    return () => {
      observer?.disconnect();
      motion.removeEventListener('change', setup);
      chapters.forEach((chapter) => chapter.classList.remove('is-reveal-pending'));
    };
  }, [rooms]);

  const next = useCallback(() => {
    const journey = stageRef.current;
    const scroller = journey?.closest<HTMLElement>('.page-shell');
    if (!journey || !scroller) return;
    const heading = scroller.querySelector<HTMLElement>('.booking-heading');
    const viewport = scroller.getBoundingClientRect();
    const top = Math.max(viewport.top, heading?.getBoundingClientRect().bottom ?? viewport.top);
    const chapters = Array.from(journey.querySelectorAll<HTMLElement>('.room-journey-chapter'));
    const target = chapters.find((chapter) => chapter.getBoundingClientRect().top > top + 24);
    const studio = document.getElementById('explore-studio');
    if (target) {
      target.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
    } else if (studio && studio.getBoundingClientRect().top > top + 24) {
      studio.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' });
    } else {
      scroller.scrollBy({ top: scroller.clientHeight * 0.85, behavior: getScrollBehavior() });
    }
  }, []);

  const backToTop = useCallback(() => {
    stageRef.current?.closest<HTMLElement>('.page-shell')?.scrollTo({ top: 0, behavior: getScrollBehavior() });
  }, []);

  return (
    <>
      <section ref={stageRef} className="room-journey" aria-labelledby="booking-title">
        {rooms.map((room) => <RoomChapter key={room.id} room={room} onChoose={onChoose} />)}
      </section>
      {rooms.length > 0 ? <ScrollCue stageRef={stageRef} onNext={next} onTop={backToTop} /> : null}
    </>
  );
}

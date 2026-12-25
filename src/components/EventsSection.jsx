import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CLUB_EVENTS } from '../constants/events';
import { EVENTS_STORAGE_KEY, STORE_EVENT, getEffectiveEvents } from '../utils/clubStore';

// Exact portrait 2:3 vintage ticket silhouette (C=22 concave corners + 9 top/bottom punch notches)
const TICKET_SVG_PATH = (() => {
  const w = 360;
  const h = 540;
  const c = 22;
  const notches = 9;
  const r = 9;
  const gap = 14;
  const span = notches * (r * 2) + (notches - 1) * gap;
  const startX = c + (w - 2 * c - span) / 2;

  let d = `M 0 ${c} A ${c} ${c} 0 0 0 ${c} 0 `;
  for (let i = 0; i < notches; i++) {
    const x1 = startX + i * (r * 2 + gap);
    const x2 = x1 + r * 2;
    d += `L ${x1} 0 A ${r} ${r} 0 0 0 ${x2} 0 `;
  }
  d += `L ${w - c} 0 A ${c} ${c} 0 0 0 ${w} ${c} L ${w} ${h - c} A ${c} ${c} 0 0 0 ${w - c} ${h} `;
  for (let i = notches - 1; i >= 0; i--) {
    const x1 = startX + i * (r * 2 + gap);
    const x2 = x1 + r * 2;
    d += `L ${x2} ${h} A ${r} ${r} 0 0 0 ${x1} ${h} `;
  }
  d += `L ${c} ${h} A ${c} ${c} 0 0 0 0 ${h - c} Z`;
  return d;
})();

function EventEmblem({ kind }) {
  if (kind === 'chip') {
    return (
      <svg className="ev-emblem" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
        <rect x="18" y="18" width="28" height="28" rx="3" />
        <rect x="24" y="24" width="16" height="16" fill="#cbb28c" />
        <rect x="28" y="28" width="8" height="8" />
        <path d="M24 10v8M32 10v8M40 10v8M24 46v8M32 46v8M40 46v8M10 24h8M10 32h8M10 40h8M46 24h8M46 32h8M46 40h8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === 'reel') {
    return (
      <svg className="ev-emblem" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
        <circle cx="24" cy="20" r="9" />
        <circle cx="42" cy="18" r="7" />
        <rect x="16" y="30" width="28" height="16" rx="2" />
        <polygon points="44,34 54,29 54,47 44,42" />
        <path d="M28 46 L20 60 M32 46 L40 60 M30 46 V58" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg className="ev-emblem" viewBox="0 0 64 64" fill="currentColor" aria-hidden="true">
      <line x1="16" y1="20" x2="48" y2="20" stroke="currentColor" strokeWidth="3.2" />
      <line x1="16" y1="20" x2="32" y2="48" stroke="currentColor" strokeWidth="3.2" />
      <line x1="48" y1="20" x2="32" y2="48" stroke="currentColor" strokeWidth="3.2" />
      <circle cx="16" cy="20" r="7" />
      <circle cx="48" cy="20" r="7" />
      <circle cx="32" cy="48" r="8" />
    </svg>
  );
}

export default function EventsSection() {
  const [eventsList, setEventsList] = useState(CLUB_EVENTS);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [attendeeName, setAttendeeName] = useState('');
  const [attendeeEmail, setAttendeeEmail] = useState('');
  const [issuedPass, setIssuedPass] = useState(null);
  const closeBtnRef = useRef(null);

  useEffect(() => {
    const sync = () => {
      const next = getEffectiveEvents(CLUB_EVENTS);
      setEventsList(next);
      setCurrentIdx((idx) => (next.length ? idx % next.length : 0));
    };
    sync();
    const onStorage = (e) => {
      if (e.key === EVENTS_STORAGE_KEY) sync();
    };
    const onStore = (e) => {
      if (!e.detail?.scope || e.detail.scope === 'events') sync();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(STORE_EVENT, onStore);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(STORE_EVENT, onStore);
    };
  }, []);

  const hasEvents = eventsList.length > 0;
  const activeEvent = hasEvents ? eventsList[currentIdx % eventsList.length] : null;

  const stepEvent = (delta) => {
    if (!hasEvents) return;
    setIssuedPass(null);
    setCurrentIdx((prev) => (prev + delta + eventsList.length) % eventsList.length);
  };

  useEffect(() => {
    if (!modalOpen) {
      document.body.style.overflow = '';
      return undefined;
    }
    document.body.style.overflow = 'hidden';
    if (closeBtnRef.current) closeBtnRef.current.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [modalOpen]);

  const handleClaimPass = (e) => {
    e.preventDefault();
    if (!activeEvent || !attendeeName.trim() || !attendeeEmail.trim()) return;
    if (activeEvent.registerUrl) {
      window.open(activeEvent.registerUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const suffix = String(1000 + ((attendeeName.length * 137 + currentIdx * 71) % 8999));
    setIssuedPass({
      code: `TV26-${activeEvent.title.replace(/\s+/g, '').slice(0, 4).toUpperCase()}-${suffix}`,
      name: attendeeName.trim(),
      email: attendeeEmail.trim(),
      eventTitle: activeEvent.title,
    });
  };

  return (
    <div className="ev-track" id="eventsTrack">
      <section className="ev-section" id="eventsSection" aria-label="Upcoming Club Events">

        <header className="ev-header">
          <p className="ev-header-label">
            Upcoming <strong className="ev-header-bold">Events</strong>
          </p>
          <p className="ev-header-sub">
            {hasEvents ? `Event ${currentIdx + 1} of ${eventsList.length} · Click ticket to register` : 'Schedule updated by Technovation'}
          </p>
        </header>

        <div className="ev-stage">
          {hasEvents && eventsList.length > 1 && (
            <button
              type="button"
              className="ev-arrow-btn"
              aria-label="Previous upcoming event"
              onClick={() => stepEvent(-1)}
            >
              ‹
            </button>
          )}

          <div className="ev-ticket-stack">
            {hasEvents ? (
              <button
                type="button"
                className="ev-ticket-card"
                aria-label={`Open ticket pass for ${activeEvent.title}`}
                onClick={() => {
                  setIssuedPass(null);
                  setModalOpen(true);
                }}
              >
                <svg className="ev-ticket-svg" viewBox="0 0 360 540" aria-hidden="true">
                  <path d={TICKET_SVG_PATH} fill="#cbb28c" />
                </svg>

                <div className="ev-ticket-inner">
                  <p className="ev-stars" aria-hidden="true">✶✶✶✶✶✶</p>

                  <EventEmblem kind={activeEvent.icon} />

                  <div className="ev-titles">
                    <p className="ev-club-mark">{activeEvent.clubBrand}</p>
                    <h2 className="ev-event-title">{activeEvent.title}</h2>
                    <p className="ev-event-sub">{activeEvent.subEdition}</p>
                  </div>

                  <div className="ev-date-table">
                    <div className="ev-date-left">
                      <div className="ev-ym">
                        <span className="ev-year">{activeEvent.year}</span>
                        <span className="ev-month">{activeEvent.month}</span>
                      </div>
                      <span className="ev-daynum">{activeEvent.dayNum}</span>
                    </div>
                    <div className="ev-date-right">
                      <span className="ev-weekday">{activeEvent.weekday}</span>
                      <span className="ev-time">{activeEvent.shortTime}</span>
                    </div>
                  </div>

                  <div className="ev-credits">
                    {activeEvent.credits.map((line, i) => (
                      <p key={i} className="ev-credit-line">{line}</p>
                    ))}
                  </div>

                  <p className="ev-stars" aria-hidden="true">✶✶✶✶✶✶</p>
                </div>
              </button>
            ) : (
              <div className="ev-ticket-card" role="status">
                <svg className="ev-ticket-svg" viewBox="0 0 360 540" aria-hidden="true">
                  <path d={TICKET_SVG_PATH} fill="#cbb28c" />
                </svg>
                <div className="ev-ticket-inner">
                  <p className="ev-stars" aria-hidden="true">✶✶✶✶✶✶</p>
                  <EventEmblem kind="node" />
                  <div className="ev-titles">
                    <p className="ev-club-mark">TECHNOVATION</p>
                    <h2 className="ev-event-title">Stay Tuned</h2>
                    <p className="ev-event-sub">No Live Events Yet</p>
                  </div>
                  <div className="ev-credits">
                    <p className="ev-credit-line">NEW WORKSHOPS &amp; HACKATHONS ANNOUNCED SOON</p>
                    <p className="ev-credit-line">TECHNOVATION · UPCOMING SCHEDULE</p>
                  </div>
                  <p className="ev-stars" aria-hidden="true">✶✶✶✶✶✶</p>
                </div>
              </div>
            )}
          </div>

          {hasEvents && eventsList.length > 1 && (
            <button
              type="button"
              className="ev-arrow-btn"
              aria-label="Next upcoming event"
              onClick={() => stepEvent(1)}
            >
              ›
            </button>
          )}
        </div>

        <footer className="ev-footer">
          {hasEvents && (
            <>
              <div className="ev-actions-row">
                <button
                  type="button"
                  className="tv-pill tv-pill--peach"
                  onClick={() => {
                    setIssuedPass(null);
                    setModalOpen(true);
                  }}
                >
                  {activeEvent.headlineStatus} · {activeEvent.price}
                </button>
              </div>

              {eventsList.length > 1 && (
                <div className="ev-dots" role="tablist" aria-label="Select upcoming event">
                  {eventsList.map((ev, idx) => (
                    <button
                      key={ev.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === currentIdx}
                      aria-label={ev.title}
                      className={`ev-dot${idx === currentIdx ? ' is-active' : ''}`}
                      onClick={() => {
                        setIssuedPass(null);
                        setCurrentIdx(idx);
                      }}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </footer>
      </section>

      {modalOpen && activeEvent && typeof document !== 'undefined' && createPortal(
        <div
          className="ev-modal"
          id="eventTicketModal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="evModalTitle"
          data-lenis-prevent
        >
          <div className="ev-modal-box">
            <div className="ev-modal-head">
              <div>
                <span className="ev-status-pill">
                  {activeEvent.status} · {activeEvent.seatsLeft} / {activeEvent.seatsTotal} seats left
                </span>
                <h2 className="ev-modal-title" id="evModalTitle">{activeEvent.title}</h2>
                <p className="ev-modal-meta">
                  {activeEvent.date} · {activeEvent.time} · {activeEvent.location}
                </p>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="tv-pill tv-pill--dark"
                onClick={() => setModalOpen(false)}
              >
                Close ✕
              </button>
            </div>

            <ul className="ev-highlights">
              {activeEvent.highlights.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>

            {issuedPass ? (
              <div className="ev-issued-pass">
                <div>
                  <div className="ev-header-label">Confirmed Admit Stub · {issuedPass.eventTitle}</div>
                  <div className="ev-pass-code">{issuedPass.code}</div>
                  <div className="ev-modal-meta">Issued to {issuedPass.name} ({issuedPass.email})</div>
                </div>
                <button
                  type="button"
                  className="tv-pill tv-pill--dark"
                  onClick={() => setIssuedPass(null)}
                >
                  Claim Another
                </button>
              </div>
            ) : (
              <form className="ev-form" onSubmit={handleClaimPass}>
                <label className="ev-field">
                  <span>Full Name</span>
                  <input
                    type="text"
                    required
                    placeholder="Rohan Verma"
                    value={attendeeName}
                    onChange={(e) => setAttendeeName(e.target.value)}
                  />
                </label>
                <label className="ev-field">
                  <span>Email</span>
                  <input
                    type="email"
                    required
                    placeholder="rohan@technovation.club"
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                  />
                </label>
                <div className="ev-form-actions">
                  <span className="ev-modal-meta">Entry Fee: <strong>{activeEvent.price}</strong></span>
                  <button type="submit" className="tv-pill tv-pill--peach">
                    {activeEvent.registerUrl ? 'Open Official Registration ↗' : 'Issue Digital Pass →'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

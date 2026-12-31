import { useEffect, useRef, useState } from 'react';
import FooterPhotoStrip from './FooterPhotoStrip.jsx';
import ArcReactor from './hero/ArcReactor.jsx';
import {
  FOOTER_BRAND,
  FOOTER_COLUMNS,
  FOOTER_CONTACT,
  FOOTER_SOCIALS,
} from '../constants/footer';

function BrandMark() {
  return (
    <img
      className="ft-brand-mark"
      src="/assets/footer/technovation-logo.jpg"
      alt="Technovation — The Networking Club logo"
      width="42"
      height="42"
      loading="lazy"
      decoding="async"
    />
  );
}

function InstagramIcon() {
  return (
    <svg
      className="ft-social-icon"
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg
      className="ft-social-icon"
      viewBox="0 0 24 24"
      width="15"
      height="15"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg
      className="ft-accordion-chevron"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function FooterLinkItem({ item }) {
  return (
    <li className="ft-link-item">
      <a
        href={item.href}
        className="ft-link"
        target={item.external ? '_blank' : undefined}
        rel={item.external ? 'noopener noreferrer' : undefined}
        data-placeholder={item.isPlaceholder ? 'true' : undefined}
        onClick={item.isPlaceholder ? (e) => e.preventDefault() : undefined}
        title={item.isPlaceholder ? `${item.label} (link pending)` : undefined}
      >
        <span className="ft-link-text">{item.label}</span>
      </a>
    </li>
  );
}

function FooterAccordion({ id, title, defaultOpen = false, children, className = '' }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className={`ft-group ${isOpen ? 'is-open' : ''} ${className}`}>
      <h2 className="ft-group-heading">
        <button
          type="button"
          className="ft-accordion-trigger"
          aria-expanded={isOpen}
          aria-controls={`${id}-panel`}
          onClick={() => setIsOpen((prev) => !prev)}
        >
          <span>{title}</span>
          <ChevronIcon />
        </button>
        <span className="ft-desktop-heading">{title}</span>
      </h2>
      <div className="ft-group-panel" id={`${id}-panel`}>
        {children}
      </div>
    </div>
  );
}

export default function Footer() {
  const [hasHover, setHasHover] = useState(false);
  const spotWrapRef = useRef(null);
  const spotStateRef = useRef({
    curX: 0,
    curY: 0,
    targetX: 0,
    targetY: 0,
    rafId: 0,
    initialized: false,
  });

  useEffect(() => {
    const state = spotStateRef.current;
    return () => {
      if (state.rafId) cancelAnimationFrame(state.rafId);
    };
  }, []);

  const tickSpotlight = () => {
    const el = spotWrapRef.current;
    const s = spotStateRef.current;
    if (!el) {
      s.rafId = 0;
      return;
    }
    const dx = s.targetX - s.curX;
    const dy = s.targetY - s.curY;
    s.curX += dx * 0.048;
    s.curY += dy * 0.048;
    el.style.setProperty('--mx', `${s.curX.toFixed(1)}px`);
    el.style.setProperty('--my', `${s.curY.toFixed(1)}px`);

    if (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35) {
      s.rafId = requestAnimationFrame(tickSpotlight);
    } else {
      s.curX = s.targetX;
      s.curY = s.targetY;
      el.style.setProperty('--mx', `${s.curX.toFixed(1)}px`);
      el.style.setProperty('--my', `${s.curY.toFixed(1)}px`);
      s.rafId = 0;
    }
  };

  const handleSpotlightEnter = (event) => {
    const el = spotWrapRef.current;
    if (!el) return;
    const bounds = el.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const s = spotStateRef.current;
    s.targetX = x;
    s.targetY = y;
    if (!s.initialized) {
      s.curX = x;
      s.curY = y;
      s.initialized = true;
      el.style.setProperty('--mx', `${x.toFixed(1)}px`);
      el.style.setProperty('--my', `${y.toFixed(1)}px`);
    }
    setHasHover(true);
    if (!s.rafId) s.rafId = requestAnimationFrame(tickSpotlight);
  };

  const handleSpotlightMove = (event) => {
    const el = spotWrapRef.current;
    if (!el) return;
    const bounds = el.getBoundingClientRect();
    const s = spotStateRef.current;
    s.targetX = event.clientX - bounds.left;
    s.targetY = event.clientY - bounds.top;
    if (!s.initialized) {
      s.curX = s.targetX;
      s.curY = s.targetY;
      s.initialized = true;
      el.style.setProperty('--mx', `${s.curX.toFixed(1)}px`);
      el.style.setProperty('--my', `${s.curY.toFixed(1)}px`);
    }
    if (!hasHover) setHasHover(true);
    if (!s.rafId) s.rafId = requestAnimationFrame(tickSpotlight);
  };

  const handleSpotlightPointerDown = (event) => {
    const el = spotWrapRef.current;
    if (!el) return;
    const bounds = el.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const s = spotStateRef.current;
    s.targetX = x;
    s.targetY = y;
    s.curX = x;
    s.curY = y;
    s.initialized = true;
    el.style.setProperty('--mx', `${x.toFixed(1)}px`);
    el.style.setProperty('--my', `${y.toFixed(1)}px`);
    setHasHover(true);
  };

  const hideSpotlight = () => {
    spotStateRef.current.initialized = false;
    setHasHover(false);
  };

  const kickerLine = FOOTER_BRAND.taglines
    .map((word) => word.replace(/\.$/, ''))
    .join(' · ')
    .toUpperCase();

  return (
    <footer className="site-footer" id="siteFooter" aria-label="Site footer">
      {/* Upper Showcase Band with Tucked Pull-Up Polaroid Shelf */}
      <FooterPhotoStrip />

      {/* Lower Matte Shelf Surface (clean horizon seam directly below tucked cards) */}
      <div className="ft-lower-shelf">
        <div className="ft-lower-inner">
          <div className="ft-main-grid">
            {/* Left Brand Column: Logo + Bio + Socials + Tagline */}
            <div className="ft-brand-col">
              <div className="ft-brand-top">
                <a
                  href="#mainSite"
                  className="ft-brand-link"
                  aria-label="Back to top — TECHNOVATION, The Networking Club"
                >
                  <BrandMark />
                  <span className="ft-brand-meta">
                    <span className="ft-brand-name">{FOOTER_BRAND.name}</span>
                    <span className="ft-brand-club">{FOOTER_BRAND.club}</span>
                  </span>
                </a>

                <p className="ft-brand-bio">{FOOTER_BRAND.bio}</p>

                <div className="ft-social-links" aria-label="Club social media">
                  {FOOTER_SOCIALS.map((social) => (
                    <a
                      key={social.id}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ft-social-btn"
                      aria-label={`${social.name}: ${social.label}`}
                    >
                      {social.id === 'instagram' ? <InstagramIcon /> : <LinkedInIcon />}
                      <span>{social.label}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Multi-Column Link Matrix */}
            <div className="ft-matrix">
              {FOOTER_COLUMNS.map((col) => (
                <nav key={col.id} aria-label={col.title} className="ft-nav-region">
                  <FooterAccordion id={col.id} title={col.title}>
                    <ul className="ft-link-list">
                      {col.links.map((item) => (
                        <FooterLinkItem key={item.label} item={item} />
                      ))}
                    </ul>
                  </FooterAccordion>
                </nav>
              ))}

              <div className="ft-contact-region" id="footerContact">
                <FooterAccordion
                  id="ft-contact"
                  title="Contact"
                  defaultOpen
                  className="ft-group--contact"
                >
                  <address className="ft-address">
                    <div className="ft-contact-block">
                      <span className="ft-contact-label">{FOOTER_CONTACT.collabLabel}</span>
                      <a href={FOOTER_CONTACT.collabHref} className="ft-link ft-contact-link">
                        <span className="ft-link-text">{FOOTER_CONTACT.collabDisplay}</span>
                      </a>
                    </div>

                    <div className="ft-contact-block">
                      <span className="ft-contact-label">{FOOTER_CONTACT.campusBaseLabel}</span>
                      <p className="ft-contact-value">{FOOTER_CONTACT.campusBase}</p>
                    </div>

                    <a href="#teamSection" className="ft-join-btn">Join Us ↗</a>
                  </address>
                </FooterAccordion>
              </div>
            </div>
          </div>

          <div
            ref={spotWrapRef}
            className={`ft-spotlight-wrap${hasHover ? ' is-lit' : ''}`}
            onMouseEnter={handleSpotlightEnter}
            onMouseMove={handleSpotlightMove}
            onMouseLeave={hideSpotlight}
            onPointerDown={handleSpotlightPointerDown}
          >
            <div className="ft-motto-stage" role="img" aria-label={`TECHNOVATION — ${kickerLine}`}>
              <div className="ft-motto-outline">
                <span className="ft-motto-single">
                  <span>TECHN</span>
                  <ArcReactor idPrefix="footerReactor" disableShockwave silverTheme />
                  <span>VATION</span>
                </span>
                <span className="ft-motto-kicker">{kickerLine}</span>
              </div>
              <div className="ft-motto-fill" aria-hidden="true">
                <span className="ft-motto-single">
                  <span>TECHN</span>
                  <i className="ft-motto-reactor-slot" />
                  <span>VATION</span>
                </span>
                <span className="ft-motto-kicker">{kickerLine}</span>
            <div className="ft-wordmark-wrap" role="img" aria-label="TECHNOVATION">
              <div className="ft-wordmark-base"><span>TECHN</span><ArcReactor idPrefix="footerReactor" /><span>VATION</span></div>
            </div>
            <p className="ft-kicker">{mottoLine}</p>
            <div className="ft-spotlight-overlay" aria-hidden="true">
              <div className="ft-wordmark-wrap">
                <div className="ft-wordmark-base"><span>TECHN</span><i className="ft-wordmark-reactor-slot" /><span>VATION</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

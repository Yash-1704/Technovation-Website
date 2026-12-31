import {
  memo,
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import FooterPhotoStrip from './FooterPhotoStrip.jsx';
import ArcReactor from './hero/ArcReactor.jsx';
import {
  FOOTER_BRAND,
  FOOTER_COLUMNS,
  FOOTER_CONTACT,
  FOOTER_SOCIALS,
} from '../constants/footer';

const KICKER_LINE = FOOTER_BRAND.taglines
  .map((word) => word.replace(/\.$/, ''))
  .join(' · ')
  .toUpperCase();

const BRAND_MARK = (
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

const INSTAGRAM_ICON = (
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

const LINKEDIN_ICON = (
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

const CHEVRON_ICON = (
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

function preventPlaceholderClick(e) {
  e.preventDefault();
}

const FooterLinkItem = memo(function FooterLinkItem({ item }) {
  return (
    <li className="ft-link-item">
      <a
        href={item.href}
        className="ft-link"
        target={item.external ? '_blank' : undefined}
        rel={item.external ? 'noopener noreferrer' : undefined}
        data-placeholder={item.isPlaceholder ? 'true' : undefined}
        onClick={item.isPlaceholder ? preventPlaceholderClick : undefined}
        title={item.isPlaceholder ? `${item.label} (link pending)` : undefined}
      >
        <span className="ft-link-text">{item.label}</span>
      </a>
    </li>
  );
});

const FooterAccordion = memo(function FooterAccordion({
  id,
  title,
  defaultOpen = false,
  children,
  className = '',
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const handleToggle = useCallback(() => setIsOpen((prev) => !prev), []);

  return (
    <div className={`ft-group ${isOpen ? 'is-open' : ''} ${className}`}>
      <h2 className="ft-group-heading">
        <button
          type="button"
          className="ft-accordion-trigger"
          aria-expanded={isOpen}
          aria-controls={`${id}-panel`}
          onClick={handleToggle}
        >
          <span>{title}</span>
          {CHEVRON_ICON}
        </button>
        <span className="ft-desktop-heading">{title}</span>
      </h2>
      <div className="ft-group-panel" id={`${id}-panel`}>
        {children}
      </div>
    </div>
  );
});

function Footer() {
  const [hasHover, setHasHover] = useState(false);
  const footerRef = useRef(null);
  const spotWrapRef = useRef(null);
  const isInViewRef = useRef(true);
  const hasHoverRef = useRef(false);
  const spotBoundsRef = useRef(null);
  const spotBoundsDirtyRef = useRef(true);
  const spotStateRef = useRef({
    curX: 0,
    curY: 0,
    targetX: 0,
    targetY: 0,
    lastMx: '',
    lastMy: '',
    rafId: 0,
    initialized: false,
  });

  const getSpotBounds = useCallback(() => {
    const el = spotWrapRef.current;
    if (!el) return null;
    if (spotBoundsDirtyRef.current || !spotBoundsRef.current) {
      spotBoundsRef.current = el.getBoundingClientRect();
      spotBoundsDirtyRef.current = false;
    }
    return spotBoundsRef.current;
  }, []);

  const stopSpotlightRaf = useCallback(() => {
    const s = spotStateRef.current;
    if (s.rafId) {
      cancelAnimationFrame(s.rafId);
      s.rafId = 0;
    }
  }, []);

  // Pause ArcReactor animations and spotlight rAF when footer is offscreen or tab is hidden;
  // lazily invalidate cached spotlight rect on scroll/resize (zero layout reads during scroll).
  useEffect(() => {
    const footerEl = footerRef.current;
    if (!footerEl || typeof window === 'undefined') return undefined;

    const markBoundsDirty = () => {
      spotBoundsDirtyRef.current = true;
    };

    const applyPauseState = () => {
      const shouldPause = document.hidden || !isInViewRef.current;
      footerEl.classList.toggle('is-offscreen', shouldPause);
      if (shouldPause) {
        stopSpotlightRaf();
        spotBoundsDirtyRef.current = true;
      }
    };

    let io = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          isInViewRef.current = entry.isIntersecting;
          applyPauseState();
        },
        { rootMargin: '140px 0px' }
      );
      io.observe(footerEl);
    }

    window.addEventListener('scroll', markBoundsDirty, { passive: true });
    window.addEventListener('resize', markBoundsDirty, { passive: true });
    document.addEventListener('visibilitychange', applyPauseState);

    return () => {
      if (io) io.disconnect();
      window.removeEventListener('scroll', markBoundsDirty);
      window.removeEventListener('resize', markBoundsDirty);
      document.removeEventListener('visibilitychange', applyPauseState);
      stopSpotlightRaf();
    };
  }, [stopSpotlightRaf]);

  const setLit = useCallback((next) => {
    if (hasHoverRef.current === next) return;
    hasHoverRef.current = next;
    startTransition(() => setHasHover(next));
  }, []);

  const writeSpotlightVars = useCallback((el, s) => {
    const mx = `${s.curX.toFixed(1)}px`;
    const my = `${s.curY.toFixed(1)}px`;
    if (s.lastMx !== mx) {
      s.lastMx = mx;
      el.style.setProperty('--mx', mx);
    }
    if (s.lastMy !== my) {
      s.lastMy = my;
      el.style.setProperty('--my', my);
    }
  }, []);

  const tickSpotlight = useCallback(() => {
    const el = spotWrapRef.current;
    const s = spotStateRef.current;
    if (!el || !isInViewRef.current || (typeof document !== 'undefined' && document.hidden)) {
      s.rafId = 0;
      return;
    }
    const dx = s.targetX - s.curX;
    const dy = s.targetY - s.curY;
    s.curX += dx * 0.048;
    s.curY += dy * 0.048;
    writeSpotlightVars(el, s);

    if (Math.abs(dx) > 0.35 || Math.abs(dy) > 0.35) {
      s.rafId = requestAnimationFrame(tickSpotlight);
    } else {
      s.curX = s.targetX;
      s.curY = s.targetY;
      writeSpotlightVars(el, s);
      s.rafId = 0;
    }
  }, [writeSpotlightVars]);

  const handleSpotlightEnter = useCallback((event) => {
    const el = spotWrapRef.current;
    if (!el) return;
    spotBoundsDirtyRef.current = true;
    const bounds = getSpotBounds();
    if (!bounds) return;
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const s = spotStateRef.current;
    s.targetX = x;
    s.targetY = y;
    if (!s.initialized) {
      s.curX = x;
      s.curY = y;
      s.initialized = true;
      writeSpotlightVars(el, s);
    }
    setLit(true);
    if (!s.rafId && isInViewRef.current && !document.hidden) {
      s.rafId = requestAnimationFrame(tickSpotlight);
    }
  }, [getSpotBounds, setLit, tickSpotlight, writeSpotlightVars]);

  const handleSpotlightMove = useCallback((event) => {
    const el = spotWrapRef.current;
    if (!el) return;
    const bounds = getSpotBounds();
    if (!bounds) return;
    const s = spotStateRef.current;
    s.targetX = event.clientX - bounds.left;
    s.targetY = event.clientY - bounds.top;
    if (!s.initialized) {
      s.curX = s.targetX;
      s.curY = s.targetY;
      s.initialized = true;
      writeSpotlightVars(el, s);
    }
    setLit(true);
    if (!s.rafId && isInViewRef.current && !document.hidden) {
      s.rafId = requestAnimationFrame(tickSpotlight);
    }
  }, [getSpotBounds, setLit, tickSpotlight, writeSpotlightVars]);

  const handleSpotlightPointerDown = useCallback((event) => {
    const el = spotWrapRef.current;
    if (!el) return;
    spotBoundsDirtyRef.current = true;
    const bounds = getSpotBounds();
    if (!bounds) return;
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const s = spotStateRef.current;
    s.targetX = x;
    s.targetY = y;
    s.curX = x;
    s.curY = y;
    s.initialized = true;
    writeSpotlightVars(el, s);
    setLit(true);
  }, [getSpotBounds, setLit, writeSpotlightVars]);

  const hideSpotlight = useCallback(() => {
    spotStateRef.current.initialized = false;
    setLit(false);
  }, [setLit]);

  return (
    <footer ref={footerRef} className="site-footer" id="siteFooter" aria-label="Site footer">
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
                  {BRAND_MARK}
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
                      {social.id === 'instagram' ? INSTAGRAM_ICON : LINKEDIN_ICON}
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
            <div className="ft-motto-stage" role="img" aria-label={`TECHNOVATION — ${KICKER_LINE}`}>
              <div className="ft-motto-outline">
                <span className="ft-motto-single">
                  <span>TECHN</span>
                  <ArcReactor idPrefix="footerReactor" disableShockwave silverTheme useNLogo />
                  <span>VATION</span>
                </span>
                <span className="ft-motto-kicker">{KICKER_LINE}</span>
              </div>
              <div className="ft-motto-fill" aria-hidden="true">
                <span className="ft-motto-single">
                  <span>TECHN</span>
                  <i className="ft-motto-reactor-slot" />
                  <span>VATION</span>
                </span>
                <span className="ft-motto-kicker">{KICKER_LINE}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default memo(Footer);

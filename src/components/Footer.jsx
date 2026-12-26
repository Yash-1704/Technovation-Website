import { useEffect, useRef, useState } from 'react';
import FooterPhotoStrip from './FooterPhotoStrip.jsx';
import {
  FOOTER_BRAND,
  FOOTER_COLUMNS,
  FOOTER_CONTACT,
  FOOTER_COPYRIGHT,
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
  const [isLit, setIsLit] = useState(false);
  const wideGradRef = useRef(null);
  const mobileGradRef = useRef(null);
  const targetRef = useRef({ x: 50, y: 50 });
  const currentRef = useRef({ x: 50, y: 50 });
  const rafRef = useRef(0);
  const touchFadeTimerRef = useRef(0);
  const lastInputRef = useRef('mouse');
  const mottoLine = FOOTER_BRAND.taglines.join(' ');

  const clearTouchFade = () => {
    if (touchFadeTimerRef.current) {
      window.clearTimeout(touchFadeTimerRef.current);
      touchFadeTimerRef.current = 0;
    }
  };

  const scheduleTouchFade = () => {
    clearTouchFade();
    touchFadeTimerRef.current = window.setTimeout(() => {
      touchFadeTimerRef.current = 0;
      setIsLit(false);
    }, 1500);
  };

  const applyGradientCoords = (xPct, yPct) => {
    const wx = ((xPct / 100) * 1400).toFixed(1);
    const wy = ((yPct / 100) * 118).toFixed(1);
    const wg = wideGradRef.current;
    if (wg) {
      wg.setAttribute('cx', wx);
      wg.setAttribute('cy', wy);
      wg.setAttribute('fx', wx);
      wg.setAttribute('fy', wy);
    }

    const mx = ((xPct / 100) * 680).toFixed(1);
    const my = ((yPct / 100) * 184).toFixed(1);
    const mg = mobileGradRef.current;
    if (mg) {
      mg.setAttribute('cx', mx);
      mg.setAttribute('cy', my);
      mg.setAttribute('fx', mx);
      mg.setAttribute('fy', my);
    }
  };

  useEffect(() => () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    clearTouchFade();
  }, []);

  const stepGlow = () => {
    const cur = currentRef.current;
    const tgt = targetRef.current;
    const dx = tgt.x - cur.x;
    const dy = tgt.y - cur.y;
    if (Math.abs(dx) < 0.05 && Math.abs(dy) < 0.05) {
      cur.x = tgt.x;
      cur.y = tgt.y;
      applyGradientCoords(cur.x, cur.y);
      rafRef.current = 0;
      return;
    }
    cur.x += dx * 0.24;
    cur.y += dy * 0.24;
    applyGradientCoords(cur.x, cur.y);
    rafRef.current = requestAnimationFrame(stepGlow);
  };

  const getClientPct = (currentTarget, clientX, clientY) => {
    const rect = currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100)),
    };
  };

  const snapGlowTo = (pt) => {
    if (!pt) return;
    targetRef.current = pt;
    currentRef.current = { ...pt };
    applyGradientCoords(pt.x, pt.y);
    setIsLit(true);
  };

  const trackGlowTo = (pt) => {
    if (!pt) return;
    targetRef.current = pt;
    if (!isLit) setIsLit(true);
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(stepGlow);
    }
  };

  const handleMegaEnter = (e) => {
    if (e?.pointerType) lastInputRef.current = e.pointerType;
    clearTouchFade();
    snapGlowTo(getClientPct(e.currentTarget, e.clientX, e.clientY));
  };

  const handleMegaMove = (e) => {
    if (e?.pointerType) lastInputRef.current = e.pointerType;
    clearTouchFade();
    trackGlowTo(getClientPct(e.currentTarget, e.clientX, e.clientY));
  };

  const handleMegaLeave = (e) => {
    const pType = e?.pointerType || lastInputRef.current;
    if (pType !== 'mouse') {
      scheduleTouchFade();
      return;
    }
    clearTouchFade();
    setIsLit(false);
  };

  const handleMegaTouchStart = (e) => {
    lastInputRef.current = e?.pointerType || 'touch';
    clearTouchFade();
    const touch = e.touches?.[0];
    const clientX = touch ? touch.clientX : e.clientX;
    const clientY = touch ? touch.clientY : e.clientY;
    if (typeof clientX !== 'number' || typeof clientY !== 'number') return;
    snapGlowTo(getClientPct(e.currentTarget, clientX, clientY));
  };

  const handleMegaTouchMove = (e) => {
    lastInputRef.current = e?.pointerType || 'touch';
    clearTouchFade();
    const touch = e.touches?.[0];
    const clientX = touch ? touch.clientX : e.clientX;
    const clientY = touch ? touch.clientY : e.clientY;
    if (typeof clientX !== 'number' || typeof clientY !== 'number') return;
    trackGlowTo(getClientPct(e.currentTarget, clientX, clientY));
  };

  const handleMegaTouchEnd = (e) => {
    if (e?.pointerType === 'mouse') return;
    scheduleTouchFade();
  };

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
                      <span className="ft-contact-label">{FOOTER_CONTACT.campusBaseLabel}</span>
                      <p className="ft-contact-value">{FOOTER_CONTACT.campusBase}</p>
                    </div>

                    <div className="ft-contact-block">
                      <span className="ft-contact-label">{FOOTER_CONTACT.socialsLabel}</span>
                      <div className="ft-contact-socials">
                        {FOOTER_SOCIALS.map((social) => (
                          <a
                            key={social.id}
                            href={social.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ft-link ft-contact-link"
                          >
                            <span className="ft-link-text">{social.name} ({social.label})</span>
                          </a>
                        ))}
                      </div>
                    </div>

                    <div className="ft-contact-block">
                      <span className="ft-contact-label">{FOOTER_CONTACT.collabLabel}</span>
                      <a href={FOOTER_CONTACT.collabHref} className="ft-link ft-contact-link">
                        <span className="ft-link-text">{FOOTER_CONTACT.collabDisplay}</span>
                      </a>
                    </div>
                  </address>
                </FooterAccordion>
              </div>
            </div>
          </div>

          {/* Full-Width Vector Outlined & Cursor/Touch-Lit Consolidated Motto (Color on Hover/Touch Only) */}
          <div
            className={`ft-mega-stage${isLit ? ' is-lit' : ''}`}
            onMouseEnter={handleMegaEnter}
            onMouseMove={handleMegaMove}
            onMouseLeave={handleMegaLeave}
            onPointerEnter={handleMegaEnter}
            onPointerMove={handleMegaMove}
            onPointerDown={handleMegaTouchStart}
            onPointerUp={handleMegaTouchEnd}
            onPointerLeave={handleMegaLeave}
            onPointerCancel={handleMegaTouchEnd}
            onTouchStart={handleMegaTouchStart}
            onTouchMove={handleMegaTouchMove}
            onTouchEnd={handleMegaTouchEnd}
          >
            {/* Desktop / Tablet Single-Line Vector SVG */}
            <svg
              className="ft-mega-svg ft-mega-svg--wide"
              viewBox="0 0 1400 118"
              role="img"
              aria-label={mottoLine}
            >
              <defs>
                <radialGradient
                  ref={wideGradRef}
                  id="ftMegaEmberWide"
                  gradientUnits="userSpaceOnUse"
                  cx="700"
                  cy="59"
                  r="135"
                  fx="700"
                  fy="59"
                >
                  <stop offset="0%" stopColor="#d95c26" stopOpacity="0.98" />
                  <stop offset="28%" stopColor="#b8441a" stopOpacity="0.86" />
                  <stop offset="56%" stopColor="#6e220b" stopOpacity="0.5" />
                  <stop offset="82%" stopColor="#2b0c03" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#0a090b" stopOpacity="0" />
                </radialGradient>
              </defs>

              <text
                x="50%"
                y="90"
                textAnchor="middle"
                className="ft-mega-svg-outline"
                paintOrder="stroke fill"
              >
                {mottoLine}
              </text>
              <text
                x="50%"
                y="90"
                textAnchor="middle"
                className="ft-mega-svg-fill"
                fill="url(#ftMegaEmberWide)"
                aria-hidden="true"
              >
                {mottoLine}
              </text>
            </svg>

            {/* Mobile Stacked Vector SVG */}
            <svg
              className="ft-mega-svg ft-mega-svg--mobile"
              viewBox="0 0 680 184"
              aria-hidden="true"
            >
              <defs>
                <radialGradient
                  ref={mobileGradRef}
                  id="ftMegaEmberMobile"
                  gradientUnits="userSpaceOnUse"
                  cx="340"
                  cy="92"
                  r="118"
                  fx="340"
                  fy="92"
                >
                  <stop offset="0%" stopColor="#d95c26" stopOpacity="0.98" />
                  <stop offset="30%" stopColor="#b8441a" stopOpacity="0.86" />
                  <stop offset="60%" stopColor="#6e220b" stopOpacity="0.48" />
                  <stop offset="100%" stopColor="#0a090b" stopOpacity="0" />
                </radialGradient>
              </defs>

              <text
                x="50%"
                y="76"
                textAnchor="middle"
                className="ft-mega-svg-outline ft-mega-svg-outline--sm"
                paintOrder="stroke fill"
              >
                Learn. Build.
              </text>
              <text
                x="50%"
                y="156"
                textAnchor="middle"
                className="ft-mega-svg-outline ft-mega-svg-outline--sm"
                paintOrder="stroke fill"
              >
                Innovate. Lead.
              </text>
              <text
                x="50%"
                y="76"
                textAnchor="middle"
                className="ft-mega-svg-fill ft-mega-svg-fill--sm"
                fill="url(#ftMegaEmberMobile)"
              >
                Learn. Build.
              </text>
              <text
                x="50%"
                y="156"
                textAnchor="middle"
                className="ft-mega-svg-fill ft-mega-svg-fill--sm"
                fill="url(#ftMegaEmberMobile)"
              >
                Innovate. Lead.
              </text>
            </svg>
          </div>

          {/* Bottom Copyright Bar */}
          <div className="ft-bottom-bar">
            <p className="ft-copyright">
              <span className="ft-copyright-label">{FOOTER_COPYRIGHT.prefix}</span>
              <span className="ft-copyright-sep" aria-hidden="true">·</span>
              <span>{FOOTER_COPYRIGHT.statement}</span>
            </p>

            <a href="#mainSite" className="ft-back-top">
              <span>Back to top</span>
              <span aria-hidden="true">↑</span>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}

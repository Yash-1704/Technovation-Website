import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import FooterPhotoStrip from './FooterPhotoStrip.jsx';
import {
  FOOTER_BRAND,
  FOOTER_CONTACT,
  FOOTER_COPYRIGHT,
  IMPORTANT_LINKS,
  MANDATORY_DISCLOSURES,
  SITE_SECTION_LINKS,
} from '../constants/footer';

const SPLIT_DISCLOSURES_AT = Math.ceil(MANDATORY_DISCLOSURES.length / 2);
const DISCLOSURE_COLS = [
  MANDATORY_DISCLOSURES.slice(0, SPLIT_DISCLOSURES_AT),
  MANDATORY_DISCLOSURES.slice(SPLIT_DISCLOSURES_AT),
];

const SPLIT_IMPORTANT_AT = Math.ceil(IMPORTANT_LINKS.length / 2);
const IMPORTANT_COLS = [
  IMPORTANT_LINKS.slice(0, SPLIT_IMPORTANT_AT),
  IMPORTANT_LINKS.slice(SPLIT_IMPORTANT_AT),
];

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

function SearchIcon() {
  return (
    <svg
      className="ft-inline-icon"
      viewBox="0 0 24 24"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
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

function FooterLinkItem({ item, onOpenSearch }) {
  if (item.action === 'search') {
    return (
      <li className="ft-link-item">
        <button
          type="button"
          className="ft-link ft-link--button"
          onClick={(e) => onOpenSearch(e.currentTarget)}
        >
          <SearchIcon />
          <span className="ft-link-text">{item.label}</span>
        </button>
      </li>
    );
  }

  return (
    <li className="ft-link-item">
      <a
        href={item.href}
        className="ft-link"
        data-placeholder={item.isPlaceholder ? 'true' : undefined}
        onClick={item.isPlaceholder ? (e) => e.preventDefault() : undefined}
        title={item.isPlaceholder ? `${item.label} (link pending official URL)` : undefined}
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const openerRef = useRef(null);

  const searchableItems = useMemo(() => [
    ...SITE_SECTION_LINKS,
    ...MANDATORY_DISCLOSURES.map((item) => ({ ...item, group: 'Mandatory Disclosures' })),
    ...IMPORTANT_LINKS.filter((item) => item.action !== 'search').map((item) => ({
      ...item,
      group: 'Important Links',
    })),
  ], []);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return searchableItems.slice(0, 12);
    return searchableItems.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q)
    );
  }, [query, searchableItems]);

  const openSearch = (triggerEl) => {
    openerRef.current = triggerEl || document.activeElement;
    setSearchOpen(true);
  };

  const closeSearch = () => {
    setSearchOpen(false);
    setQuery('');
  };

  useEffect(() => {
    if (!searchOpen) {
      if (openerRef.current && typeof openerRef.current.focus === 'function') {
        openerRef.current.focus();
        openerRef.current = null;
      }
      return undefined;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      if (inputRef.current) inputRef.current.focus();
    }, 20);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeSearch();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [searchOpen]);

  return (
    <footer className="site-footer" id="siteFooter" aria-label="Site footer">
      {/* Upper Showcase Band with Tucked Pull-Up Polaroid Shelf */}
      <FooterPhotoStrip />

      {/* Lower Matte Shelf Surface (clean horizon seam directly below tucked cards) */}
      <div className="ft-lower-shelf">
        <div className="ft-lower-inner">
          <div className="ft-main-grid">
            {/* Left Brand Column: Mark top-left, Tagline stack bottom-left (mirrors video) */}
            <div className="ft-brand-col">
              <a
                href="#mainSite"
                className="ft-brand-link"
                aria-label="Back to top — ABES Engineering College"
              >
                <BrandMark />
                <span className="ft-brand-meta">
                  <span className="ft-brand-name">{FOOTER_BRAND.name}</span>
                  <span className="ft-brand-club">{FOOTER_BRAND.club}</span>
                </span>
              </a>

              <div className="ft-brand-bottom">
                <p className="ft-tagline-stack">
                  {FOOTER_BRAND.taglines.map((word) => (
                    <span key={word} className="ft-tagline-word">
                      {word}
                    </span>
                  ))}
                </p>
              </div>
            </div>

            {/* Right Multi-Column Link Matrix */}
            <div className="ft-matrix">
              <nav aria-label="Mandatory Disclosures" className="ft-nav-region">
                <FooterAccordion
                  id="ft-disclosures"
                  title="Mandatory Disclosures"
                  className="ft-group--disclosures"
                >
                  <div className="ft-subcols">
                    {DISCLOSURE_COLS.map((col, colIdx) => (
                      <ul key={colIdx} className="ft-link-list">
                        {col.map((item) => (
                          <FooterLinkItem
                            key={item.label}
                            item={item}
                            onOpenSearch={openSearch}
                          />
                        ))}
                      </ul>
                    ))}
                  </div>
                </FooterAccordion>
              </nav>

              <nav aria-label="Important Links" className="ft-nav-region">
                <FooterAccordion
                  id="ft-important"
                  title="Important Links"
                  className="ft-group--important"
                >
                  <div className="ft-subcols">
                    {IMPORTANT_COLS.map((col, colIdx) => (
                      <ul key={colIdx} className="ft-link-list">
                        {col.map((item) => (
                          <FooterLinkItem
                            key={item.label}
                            item={item}
                            onOpenSearch={openSearch}
                          />
                        ))}
                      </ul>
                    ))}
                  </div>
                </FooterAccordion>
              </nav>

              <div className="ft-contact-region" id="footerContact">
                <FooterAccordion
                  id="ft-contact"
                  title="Address & Contact"
                  defaultOpen
                  className="ft-group--contact"
                >
                  <address className="ft-address">
                    <div className="ft-contact-block">
                      <span className="ft-contact-label">{FOOTER_CONTACT.addressLabel}</span>
                      <p className="ft-contact-value">{FOOTER_CONTACT.address}</p>
                    </div>

                    <div className="ft-contact-block">
                      <span className="ft-contact-label">{FOOTER_CONTACT.phoneLabel}</span>
                      <a href={FOOTER_CONTACT.phoneHref} className="ft-link ft-contact-link">
                        <span className="ft-link-text">{FOOTER_CONTACT.phoneDisplay}</span>
                      </a>
                    </div>

                    <div className="ft-contact-block">
                      <span className="ft-contact-label">{FOOTER_CONTACT.emailLabel}</span>
                      <a href={FOOTER_CONTACT.emailHref} className="ft-link ft-contact-link">
                        <span className="ft-link-text">{FOOTER_CONTACT.email}</span>
                      </a>
                    </div>
                  </address>
                </FooterAccordion>
              </div>
            </div>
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

      {/* Accessible Search Dialog */}
      {searchOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="ft-search-backdrop"
          role="presentation"
          onClick={closeSearch}
          data-lenis-prevent
        >
          <div
            className="ft-search-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ftSearchTitle"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ft-search-head">
              <h2 id="ftSearchTitle" className="ft-search-title">
                Search Disclosures &amp; Links
              </h2>
              <button
                type="button"
                className="ft-search-close"
                aria-label="Close search dialog"
                onClick={closeSearch}
              >
                ×
              </button>
            </div>

            <label htmlFor="ftSearchInput" className="ft-sr-only">
              Search site sections, disclosures, and portals
            </label>
            <div className="ft-search-field">
              <SearchIcon />
              <input
                ref={inputRef}
                id="ftSearchInput"
                type="search"
                className="ft-search-input"
                placeholder="Type AICTE, Admissions, Library, Ombudsman, Team..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <ul className="ft-search-results" role="list">
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => (
                  <li key={`${item.group}-${item.label}`} className="ft-search-result-item">
                    <a
                      href={item.href}
                      className="ft-search-result-link"
                      onClick={(e) => {
                        if (item.isPlaceholder) e.preventDefault();
                        closeSearch();
                      }}
                    >
                      <span className="ft-search-result-label">{item.label}</span>
                      <span className="ft-search-result-group">{item.group}</span>
                    </a>
                  </li>
                ))
              ) : (
                <li className="ft-search-empty">
                  No links match &ldquo;{query}&rdquo;. Try another keyword.
                </li>
              )}
            </ul>
          </div>
        </div>,
        document.body
      )}
    </footer>
  );
}

import { useEffect, useState } from 'react';
import '../styles/tokens.css';
import '../styles/admin.css';
import { showDataLoader, hideDataLoader } from '../engine/appLoader';
import { CLUB_EVENTS } from '../constants/events';
import { FOLDER_PALETTE, PROJECTS, normalizeProject } from '../constants/projects';
import {
  MAX_IMAGE_FILE_BYTES,
  MAX_VIDEO_FILE_BYTES,
  downscaleImageFile,
  extractVideoPosterAndMeta,
  getEffectiveEvents,
  loadCustomProjects,
  loadLegacyPhotos,
  sanitizeSafeUrl,
  saveAdminEvents,
  saveCustomProjects,
  saveLegacyPhotos,
} from '../utils/clubStore';

const AUTH_SESSION_KEY = 'technovation.adminAuth.v2';
const AUTH_ATTEMPTS_KEY = 'technovation.adminAttempts.v1';
const ADMIN_HASH_SALT = 'technovation-admin-salt-v1:';
const DEFAULT_PASSCODE_SHA256 = '734a29083f23c6ecf4b1f16f96ba4ba352243945d3f45d36e18e81ac76f2df60';
const CONFIGURED_ENV_HASH = import.meta.env.VITE_ADMIN_PASSCODE_HASH || '';
const CONFIGURED_ENV_PLAIN = import.meta.env.VITE_ADMIN_PASSCODE || '';

async function sha256Hex(str) {
  const bytes = new TextEncoder().encode(str);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeHexEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function readAttemptState() {
  try {
    const raw = window.sessionStorage.getItem(AUTH_ATTEMPTS_KEY);
    if (!raw) return { count: 0, lockUntil: 0 };
    const parsed = JSON.parse(raw);
    return {
      count: Number.isFinite(parsed?.count) ? parsed.count : 0,
      lockUntil: Number.isFinite(parsed?.lockUntil) ? parsed.lockUntil : 0,
    };
  } catch {
    return { count: 0, lockUntil: 0 };
  }
}

function writeAttemptState(state) {
  try {
    window.sessionStorage.setItem(AUTH_ATTEMPTS_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage restriction
  }
}

const TABS = [
  { id: 'legacy', label: 'Legacy Gallery' },
  { id: 'projects', label: 'Project Folders' },
];

export default function AdminPage() {
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return window.sessionStorage.getItem(AUTH_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [passInput, setPassInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState('legacy');
  const [notice, setNotice] = useState('');

  // Legacy gallery state
  const [legacyPhotos, setLegacyPhotos] = useState([]);
  const [legacyBusy, setLegacyBusy] = useState(false);

  // Events state
  const [eventsList, setEventsList] = useState(() => getEffectiveEvents(CLUB_EVENTS));
  const [evTitle, setEvTitle] = useState('');
  const [evSub, setEvSub] = useState('');
  const [evMonth, setEvMonth] = useState('MAY');
  const [evDay, setEvDay] = useState('24');
  const [evWeekday, setEvWeekday] = useState('SATURDAY');
  const [evTime, setEvTime] = useState('10AM');
  const [evLocation, setEvLocation] = useState('Main Auditorium');
  const [evPrice, setEvPrice] = useState('FREE PASS');
  const [evSeats, setEvSeats] = useState('120');
  const [evUrl, setEvUrl] = useState('');

  // Projects state
  const [customProjects, setCustomProjects] = useState(() => loadCustomProjects());
  const [projTitle, setProjTitle] = useState('');
  const [projTagline, setProjTagline] = useState('');
  const [projBuilders, setProjBuilders] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projSummary, setProjSummary] = useState('');
  const [projUrl, setProjUrl] = useState('');
  const [projImageData, setProjImageData] = useState('');
  const [projColor, setProjColor] = useState(FOLDER_PALETTE[0].color);

  useEffect(() => {
    document.title = 'Technovation Admin Console';
    let metaRobots = document.querySelector('meta[name="robots"]');
    const prevRobots = metaRobots ? metaRobots.getAttribute('content') : null;
    if (!metaRobots) {
      metaRobots = document.createElement('meta');
      metaRobots.setAttribute('name', 'robots');
      document.head.appendChild(metaRobots);
    }
    metaRobots.setAttribute('content', 'noindex, nofollow');

    if (unlocked) {
      const token = showDataLoader(140);
      loadLegacyPhotos()
        .then(setLegacyPhotos)
        .finally(() => hideDataLoader(token));
    }

    return () => {
      if (metaRobots && prevRobots !== null) {
        metaRobots.setAttribute('content', prevRobots);
      }
    };
  }, [unlocked]);

  const flashNotice = (msg) => {
    setNotice(msg);
    window.clearTimeout(flashNotice._t);
    flashNotice._t = window.setTimeout(() => setNotice(''), 3200);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const now = Date.now();
    const attempts = readAttemptState();
    if (attempts.lockUntil > now) {
      const secs = Math.ceil((attempts.lockUntil - now) / 1000);
      setAuthError(`Too many failed attempts. Try again in ${secs}s.`);
      return;
    }

    const inputTrimmed = passInput.trim();
    if (!inputTrimmed) {
      setAuthError('Please enter your admin passcode.');
      return;
    }

    try {
      const inputDigest = await sha256Hex(`${ADMIN_HASH_SALT}${inputTrimmed}`);
      let expectedDigest = DEFAULT_PASSCODE_SHA256;
      if (/^[0-9a-f]{64}$/i.test(CONFIGURED_ENV_HASH)) {
        expectedDigest = CONFIGURED_ENV_HASH.toLowerCase();
      } else if (CONFIGURED_ENV_PLAIN) {
        expectedDigest = await sha256Hex(`${ADMIN_HASH_SALT}${CONFIGURED_ENV_PLAIN}`);
      }

      if (timingSafeHexEqual(inputDigest, expectedDigest)) {
        writeAttemptState({ count: 0, lockUntil: 0 });
        try {
          window.sessionStorage.setItem(AUTH_SESSION_KEY, '1');
        } catch {
          // Ignore storage restrictions
        }
        setUnlocked(true);
        setAuthError('');
        setPassInput('');
        return;
      }
    } catch {
      setAuthError('Browser cryptography is unavailable in this context.');
      return;
    }

    const nextCount = attempts.count + 1;
    const cooldownMs = nextCount >= 5 ? Math.min(180000, 30000 * Math.pow(2, nextCount - 5)) : 0;
    writeAttemptState({ count: nextCount, lockUntil: cooldownMs ? now + cooldownMs : 0 });
    setAuthError(
      cooldownMs
        ? `Too many failed attempts. Locked for ${Math.round(cooldownMs / 1000)}s.`
        : 'Incorrect admin passcode.'
    );
  };

  const handleLogout = () => {
    try {
      window.sessionStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // Ignore
    }
    setUnlocked(false);
  };

  const handleLegacyFiles = async (fileList) => {
    const files = Array.from(fileList || []).filter(
      (f) => /^image\/(png|jpe?g|webp|gif|avif)$/i.test(f.type) || /^video\/(mp4|webm|ogg)$/i.test(f.type)
    );
    if (!files.length) {
      flashNotice('Only PNG, JPEG, WebP, GIF, AVIF images and MP4/WebM/OGG videos are allowed.');
      return;
    }
    setLegacyBusy(true);
    const token = showDataLoader(100);
    try {
      const remaining = Math.max(0, 24 - legacyPhotos.length);
      const picked = files.slice(0, remaining);
      const yearNow = new Date().getFullYear();
      const processed = [];
      for (const file of picked) {
        const isVideo = file.type.startsWith('video/');
        const limit = isVideo ? MAX_VIDEO_FILE_BYTES : MAX_IMAGE_FILE_BYTES;
        if (file.size > limit) {
          flashNotice(`Skipped "${file.name}" (exceeds ${isVideo ? '45 MB' : '12 MB'} limit).`);
          continue;
        }
        const res = isVideo
          ? await extractVideoPosterAndMeta(file, 960)
          : await downscaleImageFile(file, 1280);
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 72) || 'Club Moment';
        processed.push({
          id: `leg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: cleanName,
          series: 'Technovation Archive',
          mood: isVideo ? 'Captured Reel' : 'Club Moment',
          shot: yearNow,
          subtitle: isVideo ? 'Video moment from the Technovation club archive.' : 'Photo moment from the Technovation club archive.',
          mediaType: isVideo ? 'video' : 'image',
          videoBlob: res.videoBlob || null,
          dataUrl: res.dataUrl,
          aspect: res.aspect,
        });
      }
      if (!processed.length) return;
      const next = [...legacyPhotos, ...processed];
      setLegacyPhotos(next);
      await saveLegacyPhotos(next);
      flashNotice(`Published ${processed.length} item(s) to Legacy archive.`);
    } catch (err) {
      flashNotice(err?.message || 'Unable to process uploaded media.');
    } finally {
      hideDataLoader(token);
      setLegacyBusy(false);
    }
  };

  const handleLegacyMetaChange = async (id, field, value) => {
    const next = legacyPhotos.map((item) => (item.id === id ? { ...item, [field]: value } : item));
    setLegacyPhotos(next);
    await saveLegacyPhotos(next);
  };

  const handleRemoveLegacyPhoto = async (id) => {
    const next = legacyPhotos.filter((item) => item.id !== id);
    setLegacyPhotos(next);
    await saveLegacyPhotos(next);
    flashNotice(next.length ? 'Removed photo from Legacy gallery.' : 'Restored default Legacy plates.');
  };

  const handleResetLegacy = async () => {
    setLegacyPhotos([]);
    await saveLegacyPhotos([]);
    flashNotice('Restored default Legacy gallery plates.');
  };

  const handleAddEvent = (e) => {
    e.preventDefault();
    const title = evTitle.trim();
    if (!title) return;
    const total = Math.max(10, parseInt(evSeats, 10) || 100);
    const month = evMonth.trim().toUpperCase() || 'MAY';
    const dayNum = evDay.trim().padStart(2, '0') || '24';
    const weekday = evWeekday.trim().toUpperCase() || 'SATURDAY';
    const shortTime = evTime.trim().toUpperCase() || '10AM';
    const year = String(new Date().getFullYear());
    const location = evLocation.trim() || 'Main Auditorium';
    const price = evPrice.trim().toUpperCase() || 'FREE PASS';

    const entry = {
      id: `event-${Date.now()}`,
      status: 'live',
      headlineStatus: 'Tickets Are Live',
      clubBrand: 'TECHNOVATION',
      title,
      subEdition: evSub.trim() || 'Club Session',
      year,
      month,
      dayNum,
      weekday,
      shortTime,
      date: `${dayNum} ${month} ${year}`,
      time: `${shortTime} ONWARDS`,
      location,
      price,
      seatsTotal: total,
      seatsLeft: total,
      registerUrl: evUrl.trim(),
      icon: 'chip',
      credits: [
        location.toUpperCase(),
        `${dayNum} ${month} ${year} · ${shortTime}`,
        `${price} · ${total} PASSES AVAILABLE`,
      ],
      highlights: [
        `Hosted live at ${location}`,
        `Organized by Technovation — The Networking Club`,
        `Scheduled ${dayNum} ${month} ${year} starting ${shortTime}`,
      ],
    };

    const next = [entry, ...eventsList];
    setEventsList(next);
    saveAdminEvents(next);
    setEvTitle('');
    setEvSub('');
    setEvUrl('');
    flashNotice(`Published event "${entry.title}" to Upcoming Events.`);
  };

  const handleAdjustSeats = (id, delta) => {
    const next = eventsList.map((ev) => {
      if (ev.id !== id) return ev;
      const seatsLeft = Math.max(0, Math.min(ev.seatsTotal, ev.seatsLeft + delta));
      return { ...ev, seatsLeft };
    });
    setEventsList(next);
    saveAdminEvents(next);
  };

  const handleDeleteEvent = (id) => {
    const next = eventsList.filter((ev) => ev.id !== id);
    setEventsList(next);
    saveAdminEvents(next);
    flashNotice('Updated Upcoming Events schedule.');
  };

  const handleResetEvents = () => {
    setEventsList(CLUB_EVENTS);
    saveAdminEvents(null);
    flashNotice('Restored default Upcoming Events schedule.');
  };

  const handleAddProject = (e) => {
    e.preventDefault();
    const title = projTitle.trim();
    if (!title) return;
    const preset = FOLDER_PALETTE[(PROJECTS.length + customProjects.length) % FOLDER_PALETTE.length];
    const picked = FOLDER_PALETTE.find((f) => f.color === projColor) || preset;
    const rawUrl = projUrl.trim();
    const safeUrl = sanitizeSafeUrl(rawUrl);
    if (rawUrl && !safeUrl) {
      flashNotice('Please provide a valid https:// or http:// project URL.');
      return;
    }
    const entry = {
      id: `custom-${Date.now()}`,
      title: title.slice(0, 80),
      shortTitle: title.slice(0, 16).toUpperCase(),
      tagline: projTagline.trim().slice(0, 180) || 'Student-built engineering project shipped inside Technovation.',
      builders: projBuilders.trim().slice(0, 80) || 'Technovation Builders',
      stack: projStack.trim().slice(0, 180) || 'React, Hardware, Systems',
      summary: (projSummary.trim() || projTagline.trim() || 'Engineered and shipped by Technovation builders.').slice(0, 600),
      url: safeUrl,
      imageDataUrl: projImageData || '',
      impact: 'Published to the live Technovation project showcase.',
      year: String(new Date().getFullYear()),
      color: picked.color,
      peekAccent: picked.rim || '#e8602e',
      isCustom: true,
    };
    const next = [...customProjects, entry];
    setCustomProjects(next);
    saveCustomProjects(next);
    setProjTitle('');
    setProjTagline('');
    setProjBuilders('');
    setProjStack('');
    setProjSummary('');
    setProjUrl('');
    setProjImageData('');
    flashNotice(`Added project folder "${entry.title}".`);
  };

  const handleProjImageUpload = async (file) => {
    if (!file || !/^image\/(png|jpe?g|webp|gif|avif)$/i.test(file.type)) {
      flashNotice('Please choose a PNG, JPEG, WebP, GIF, or AVIF image.');
      return;
    }
    if (file.size > MAX_IMAGE_FILE_BYTES) {
      flashNotice('Project image must be 12 MB or smaller.');
      return;
    }
    const token = showDataLoader(100);
    try {
      const res = await downscaleImageFile(file, 1200);
      setProjImageData(res.dataUrl);
    } catch (err) {
      flashNotice(err?.message || 'Unable to process image.');
    } finally {
      hideDataLoader(token);
    }
  };

  const handleDeleteProject = (id) => {
    const next = customProjects.filter((p) => p.id !== id);
    setCustomProjects(next);
    saveCustomProjects(next);
    flashNotice('Removed custom project folder.');
  };

  const allProjectsPreview = [...PROJECTS, ...customProjects].map((p, i) => normalizeProject(p, i));

  if (!unlocked) {
    return (
      <main className="admin-root admin-root--gate">
        <div className="admin-login-card">
          <p className="admin-eyebrow">TECHNOVATION · RESTRICTED</p>
          <h1 className="admin-title">Admin Console<span className="admin-dot">.</span></h1>
          <p className="admin-sub">
            Sign in with your club admin passcode to upload Legacy gallery photos, manage Upcoming Events, and publish Projects.
          </p>

          <form className="admin-login-form" onSubmit={handleLogin}>
            <label className="admin-field">
              <span>Admin Passcode</span>
              <input
                type="password"
                autoComplete="current-password"
                maxLength={128}
                autoFocus
                required
                placeholder="Enter passcode"
                value={passInput}
                onChange={(e) => setPassInput(e.target.value)}
              />
            </label>
            {authError && <p className="admin-error" role="alert">{authError}</p>}
            <div className="admin-login-actions">
              <a href="/" className="tv-pill tv-pill--dark">← Public Website</a>
              <button type="submit" className="tv-pill tv-pill--peach">Unlock Admin</button>
            </div>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-root">
      <header className="admin-topbar">
        <div>
          <p className="admin-eyebrow">TECHNOVATION · CLUB MANAGEMENT</p>
          <h1 className="admin-heading">Admin Studio<span className="admin-dot">.</span></h1>
        </div>
        <div className="admin-top-actions">
          <a href="/" className="tv-pill tv-pill--dark">← Public Website</a>
          <button type="button" className="tv-pill tv-pill--dark" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      {notice && (
        <div className="admin-toast" role="status">
          {notice}
        </div>
      )}

      <nav className="admin-tabs" aria-label="Admin sections">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`admin-tab${activeTab === tab.id ? ' is-active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === 'legacy' && (
        <section className="admin-panel" aria-label="Manage Legacy Gallery Photos">
          <div className="admin-panel-head">
            <div>
              <h2 className="admin-panel-title">Legacy Photos &amp; Videos</h2>
              <p className="admin-panel-desc">
                Upload real club photos and videos here. When published, the public Legacy 3D ring displays them with a description panel on the right.
              </p>
            </div>
            {legacyPhotos.length > 0 && (
              <button type="button" className="tv-pill tv-pill--dark" onClick={handleResetLegacy}>
                Restore Default Plates
              </button>
            )}
          </div>

          <label
            className="admin-dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleLegacyFiles(e.dataTransfer.files);
            }}
          >
            <input
              type="file"
              accept="image/*,video/*"
              multiple
              disabled={legacyBusy || legacyPhotos.length >= 24}
              onChange={(e) => {
                handleLegacyFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <span className="admin-drop-cta tv-pill tv-pill--peach">
              {legacyBusy ? 'Processing Media…' : '+ Select or Drop Photos & Videos'}
            </span>
            <span className="admin-drop-meta">
              {legacyPhotos.length} / 24 custom media items active · Photos &amp; MP4/WebM supported
            </span>
          </label>

          {legacyPhotos.length > 0 && (
            <div className="admin-photo-grid">
              {legacyPhotos.map((photo) => (
                <article key={photo.id} className="admin-photo-card">
                  <div className="admin-photo-thumb-wrap">
                    <img src={photo.dataUrl} alt={photo.title} className="admin-photo-thumb" />
                  </div>
                  <div className="admin-photo-fields">
                    <input
                      type="text"
                      aria-label="Title"
                      placeholder="Event or moment title"
                      value={photo.title}
                      onChange={(e) => handleLegacyMetaChange(photo.id, 'title', e.target.value)}
                    />
                    <input
                      type="text"
                      aria-label="Description"
                      placeholder="Description shown in info card..."
                      value={photo.subtitle || ''}
                      onChange={(e) => handleLegacyMetaChange(photo.id, 'subtitle', e.target.value)}
                    />
                    <div className="admin-photo-row">
                      <input
                        type="number"
                        aria-label="Year"
                        value={photo.shot}
                        onChange={(e) => handleLegacyMetaChange(photo.id, 'shot', Number(e.target.value) || 2026)}
                      />
                      <button
                        type="button"
                        className="admin-remove-btn"
                        onClick={() => handleRemoveLegacyPhoto(photo.id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === 'events' && (
        <section className="admin-panel" aria-label="Manage Upcoming Events">
          <div className="admin-panel-head">
            <div>
              <h2 className="admin-panel-title">Upcoming Events &amp; Passes</h2>
              <p className="admin-panel-desc">
                Publish new events, update seat availability, or clear past events shown in the public Events section.
              </p>
            </div>
            <button type="button" className="tv-pill tv-pill--dark" onClick={handleResetEvents}>
              Restore Defaults
            </button>
          </div>

          <form className="admin-form-grid" onSubmit={handleAddEvent}>
            <label className="admin-field">
              <span>Event Title *</span>
              <input type="text" required placeholder="e.g. Hardware Night" value={evTitle} onChange={(e) => setEvTitle(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Edition / subtitle</span>
              <input type="text" placeholder="e.g. Buildathon · Block B" value={evSub} onChange={(e) => setEvSub(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Month</span>
              <input type="text" placeholder="MAY" value={evMonth} onChange={(e) => setEvMonth(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Day</span>
              <input type="text" placeholder="24" value={evDay} onChange={(e) => setEvDay(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Weekday</span>
              <input type="text" placeholder="SATURDAY" value={evWeekday} onChange={(e) => setEvWeekday(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Start Time</span>
              <input type="text" placeholder="10AM" value={evTime} onChange={(e) => setEvTime(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Venue</span>
              <input type="text" placeholder="Main Auditorium" value={evLocation} onChange={(e) => setEvLocation(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Pass Price</span>
              <input type="text" placeholder="FREE PASS or ₹99" value={evPrice} onChange={(e) => setEvPrice(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Total Seats</span>
              <input type="number" min="10" placeholder="120" value={evSeats} onChange={(e) => setEvSeats(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>External Registration URL (Optional)</span>
              <input type="url" placeholder="https://..." value={evUrl} onChange={(e) => setEvUrl(e.target.value)} />
            </label>
            <div className="admin-form-submit">
              <button type="submit" className="tv-pill tv-pill--peach">+ Publish Event</button>
            </div>
          </form>

          <div className="admin-list">
            {eventsList.length === 0 ? (
              <p className="admin-empty">No upcoming events scheduled. Public visitors will see the “Stay Tuned” card.</p>
            ) : (
              eventsList.map((ev) => (
                <article key={ev.id} className="admin-list-row">
                  <div>
                    <h3 className="admin-row-title">{ev.title}</h3>
                    <p className="admin-row-meta">
                      {ev.date} · {ev.location} · {ev.price} · {ev.seatsLeft}/{ev.seatsTotal} seats left
                    </p>
                  </div>
                  <div className="admin-row-actions">
                    <button type="button" className="admin-mini-btn" onClick={() => handleAdjustSeats(ev.id, -5)}>-5 Seats</button>
                    <button type="button" className="admin-mini-btn" onClick={() => handleAdjustSeats(ev.id, 5)}>+5 Seats</button>
                    <button type="button" className="admin-remove-btn" onClick={() => handleDeleteEvent(ev.id)}>Delete</button>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      )}

      {activeTab === 'projects' && (
        <section className="admin-panel" aria-label="Manage Project Folders">
          <div className="admin-panel-head">
            <div>
              <h2 className="admin-panel-title">Project Drawer Folders</h2>
              <p className="admin-panel-desc">
                Add new student builds to the Projects drawer. Only admins can add or remove custom folders.
              </p>
            </div>
          </div>

          <form className="admin-form-grid" onSubmit={handleAddProject}>
            <label className="admin-field">
              <span>Project Title *</span>
              <input type="text" required placeholder="e.g. MeshRelay Node" value={projTitle} onChange={(e) => setProjTitle(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Builders / Wing</span>
              <input type="text" placeholder="e.g. IoT & Systems Wing" value={projBuilders} onChange={(e) => setProjBuilders(e.target.value)} />
            </label>
            <label className="admin-field admin-field--full">
              <span>One-Line Tagline</span>
              <input type="text" placeholder="What this project solves in one sentence." value={projTagline} onChange={(e) => setProjTagline(e.target.value)} />
            </label>
            <label className="admin-field admin-field--full">
              <span>Tech Stack (comma separated)</span>
              <input type="text" placeholder="React, ESP32, LoRa, Linux" value={projStack} onChange={(e) => setProjStack(e.target.value)} />
            </label>
            <label className="admin-field admin-field--full">
              <span>Project Overview / Description</span>
              <textarea rows="3" placeholder="Brief summary of architecture, hardware, or build goals..." value={projSummary} onChange={(e) => setProjSummary(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Project Link (URL)</span>
              <input type="url" placeholder="https://github.com/..." value={projUrl} onChange={(e) => setProjUrl(e.target.value)} />
            </label>
            <label className="admin-field">
              <span>Project Preview Image</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleProjImageUpload(e.target.files?.[0])}
              />
            </label>
            <div className="admin-form-submit">
              <button type="submit" className="tv-pill tv-pill--peach">+ Save Project Folder</button>
            </div>
          </form>

          <div className="admin-list">
            {allProjectsPreview.map((proj) => (
              <article key={proj.id} className="admin-list-row">
                <div>
                  <h3 className="admin-row-title">{proj.title}</h3>
                  <p className="admin-row-meta">{proj.builders} · {proj.year} · {proj.stack.join(', ')}</p>
                </div>
                <div className="admin-row-actions">
                  {proj.isCustom ? (
                    <button type="button" className="admin-remove-btn" onClick={() => handleDeleteProject(proj.id)}>
                      Delete
                    </button>
                  ) : (
                    <span className="admin-badge-core">Core Archive</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

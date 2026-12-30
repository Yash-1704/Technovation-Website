/**
 * Shared client-side store separating public showcase reads from /admin write actions.
 * Projects & Events use synchronous localStorage; uploaded Legacy photos use IndexedDB
 * with a synchronous presence flag so the public landing route stays non-blocking.
 */

export const PROJECTS_STORAGE_KEY = 'technovation.customProjects.v1';
export const EVENTS_STORAGE_KEY = 'technovation.adminEvents.v1';
export const LEGACY_FLAG_KEY = 'technovation.hasCustomLegacy.v1';
export const STORE_EVENT = 'technovation:store-updated';

const IDB_NAME = 'technovation_admin_db';
const IDB_STORE = 'legacy_photos';
const IDB_VERSION = 1;

export const MAX_IMAGE_FILE_BYTES = 12 * 1024 * 1024;
export const MAX_VIDEO_FILE_BYTES = 45 * 1024 * 1024;

const SAFE_HASH_TARGETS = new Set([
  '#mainSite',
  '#departmentsSection',
  '#projectsSection',
  '#legacySection',
  '#teamSection',
]);

/**
 * Strips potentially unsafe URI schemes (e.g. javascript:, data:text/html) from
 * externally supplied or persisted links before binding them to anchor elements.
 */
export function sanitizeSafeUrl(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.replace(/[\u0000-\u001F\u007F\s]+/g, '').trim();
  if (!cleaned) return '';
  if (SAFE_HASH_TARGETS.has(cleaned)) return cleaned;
  if (cleaned.startsWith('/') && !cleaned.startsWith('//')) {
    return /^\/assets\/[A-Za-z0-9._/-]+$/.test(cleaned) ? cleaned : '';
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * Allows only raster image/video data URLs, safe relative /assets paths, or blob URLs.
 * Explicitly blocks data:image/svg+xml which can embed active script payloads.
 */
export function sanitizeMediaUrl(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^\/assets\/[A-Za-z0-9._/-]+$/.test(trimmed)) return trimmed;
  if (/^blob:(https?:\/\/|null)/i.test(trimmed)) return trimmed;
  if (/^data:image\/(png|jpe?g|webp|gif|avif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  if (/^data:video\/(mp4|webm|ogg);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function clampString(val, maxLen, fallback = '') {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function sanitizeStoredProject(item, idx) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const title = clampString(item.title, 80);
  if (!title) return null;
  const stackRaw = Array.isArray(item.stack)
    ? item.stack.map((s) => clampString(s, 32)).filter(Boolean)
    : clampString(item.stack, 180)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
  return {
    id: clampString(item.id, 64, `custom-${idx}`),
    title,
    shortTitle: clampString(item.shortTitle, 24, title.slice(0, 16).toUpperCase()),
    tagline: clampString(item.tagline, 180, 'Student-built engineering project shipped inside Technovation.'),
    builders: clampString(item.builders, 80, 'Technovation Builders'),
    stack: stackRaw.slice(0, 10),
    summary: clampString(item.summary, 600),
    url: sanitizeSafeUrl(item.url),
    imageDataUrl: sanitizeMediaUrl(item.imageDataUrl),
    impact: clampString(item.impact, 300, 'Published to the live Technovation project showcase.'),
    year: clampString(String(item.year || ''), 8, String(new Date().getFullYear())),
    color: /^#[0-9a-fA-F]{6}$/.test(item.color || '') ? item.color : undefined,
    peekAccent: /^#[0-9a-fA-F]{6}$/.test(item.peekAccent || '') ? item.peekAccent : undefined,
    isCustom: true,
  };
}

function emitStoreChange(scope) {
  if (typeof window === 'undefined') return;
  try {
    window.dispatchEvent(new CustomEvent(STORE_EVENT, { detail: { scope } }));
  } catch {
    // Ignore CustomEvent failure in constrained frames
  }
}

export function loadCustomProjects() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .slice(0, 24)
      .map((item, idx) => sanitizeStoredProject(item, idx))
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function saveCustomProjects(list) {
  if (typeof window === 'undefined') return;
  try {
    const cleanList = Array.isArray(list)
      ? list.slice(0, 24).map((item, idx) => sanitizeStoredProject(item, idx)).filter(Boolean)
      : [];
    window.localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(cleanList));
    emitStoreChange('projects');
  } catch {
    // Ignore quota errors
  }
}

export function loadAdminEvents() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(EVENTS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.slice(0, 32).filter((ev) => ev && typeof ev === 'object' && !Array.isArray(ev));
  } catch {
    return null;
  }
}

export function getEffectiveEvents(defaultEvents) {
  const custom = loadAdminEvents();
  return custom !== null ? custom : defaultEvents;
}

export function saveAdminEvents(list) {
  if (typeof window === 'undefined') return;
  try {
    if (list === null) {
      window.localStorage.removeItem(EVENTS_STORAGE_KEY);
    } else {
      window.localStorage.setItem(EVENTS_STORAGE_KEY, JSON.stringify(list));
    }
    emitStoreChange('events');
  } catch {
    // Ignore quota errors
  }
}

export function hasCustomLegacyPhotos() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(LEGACY_FLAG_KEY) === '1';
  } catch {
    return false;
  }
}

function openLegacyDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed opening IndexedDB'));
  });
}

export async function loadLegacyPhotos() {
  if (typeof window === 'undefined') return [];
  try {
    const db = await openLegacyDb();
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const items = Array.isArray(req.result) ? req.result : [];
        const sanitized = items
          .slice(0, 24)
          .filter((it) => it && typeof it === 'object' && !Array.isArray(it))
          .map((it, idx) => {
            const safeVideoBlob =
              it.videoBlob instanceof Blob &&
              /^video\/(mp4|webm|ogg)$/i.test(it.videoBlob.type || '') &&
              it.videoBlob.size <= MAX_VIDEO_FILE_BYTES
                ? it.videoBlob
                : null;
            return {
              id: clampString(it.id, 64, `leg-${idx}`),
              title: clampString(it.title, 80, `Club Capture ${idx + 1}`),
              series: clampString(it.series, 48, 'Technovation Archive'),
              mood: clampString(it.mood, 48, 'Club Moment'),
              shot: Number.isFinite(Number(it.shot)) ? Number(it.shot) : 2026,
              subtitle: clampString(it.subtitle, 220),
              mediaType: it.mediaType === 'video' ? 'video' : 'image',
              videoBlob: safeVideoBlob,
              videoDataUrl: sanitizeMediaUrl(it.videoDataUrl),
              dataUrl: sanitizeMediaUrl(it.dataUrl),
              aspect: Number.isFinite(it.aspect) ? it.aspect : 1.33,
              order: Number.isFinite(it.order) ? it.order : idx,
            };
          });
        sanitized.sort((a, b) => (a.order || 0) - (b.order || 0));
        resolve(sanitized);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function saveLegacyPhotos(items) {
  if (typeof window === 'undefined') return;
  try {
    const db = await openLegacyDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.clear();
      items.forEach((item, index) => {
        store.put({ ...item, order: index });
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    window.localStorage.setItem(LEGACY_FLAG_KEY, items.length > 0 ? '1' : '0');
    emitStoreChange('legacy');
  } catch {
    // Ignore storage errors
  }
}

export async function downscaleImageFile(file, maxSide = 1280) {
  if (!file || !file.type || !/^image\/(png|jpe?g|webp|gif|avif)$/i.test(file.type)) {
    throw new Error('Unsupported image format');
  }
  if (file.size > MAX_IMAGE_FILE_BYTES) {
    throw new Error('Image exceeds 12 MB limit');
  }
  const objUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = objUrl;
    });
    const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
    const cw = Math.max(2, Math.round(img.width * scale));
    const ch = Math.max(2, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    canvas.getContext('2d').drawImage(img, 0, 0, cw, ch);
    const dataUrl = canvas.toDataURL('image/webp', 0.84);
    return {
      dataUrl,
      aspect: cw / ch,
      width: cw,
      height: ch,
    };
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

export async function extractVideoPosterAndMeta(file, maxSide = 960) {
  if (!file || !file.type || !/^video\/(mp4|webm|ogg)$/i.test(file.type)) {
    throw new Error('Unsupported video format (use MP4, WebM, or OGG)');
  }
  if (file.size > MAX_VIDEO_FILE_BYTES) {
    throw new Error('Video exceeds 45 MB limit');
  }
  const objUrl = URL.createObjectURL(file);
  try {
    const res = await new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.src = objUrl;

      const onError = () => reject(new Error('Failed loading video file'));
      video.addEventListener('error', onError, { once: true });

      video.addEventListener('loadeddata', () => {
        const seekTarget = Math.min(0.35, (video.duration || 1) * 0.25);
        try {
          video.currentTime = Number.isFinite(seekTarget) ? seekTarget : 0;
        } catch {
          // If seeking fails on certain codecs, capture current frame directly
          capture();
        }
      }, { once: true });

      const capture = () => {
        const vw = video.videoWidth || 1280;
        const vh = video.videoHeight || 720;
        const scale = Math.min(1, maxSide / Math.max(vw, vh));
        const cw = Math.max(2, Math.round(vw * scale));
        const ch = Math.max(2, Math.round(vh * scale));
        const canvas = document.createElement('canvas');
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, cw, ch);

        // Clean minimal VIDEO tag on the poster plate
        ctx.fillStyle = 'rgba(14, 13, 17, 0.85)';
        ctx.fillRect(14, 14, 72, 26);
        ctx.strokeStyle = 'rgba(174, 181, 191, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(14, 14, 72, 26);
        ctx.font = '700 11px sans-serif';
        ctx.fillStyle = '#cfd5df';
        ctx.fillText('VIDEO', 28, 31);

        resolve({
          dataUrl: canvas.toDataURL('image/webp', 0.84),
          aspect: cw / ch,
          width: cw,
          height: ch,
          videoBlob: file,
        });
      };

      video.addEventListener('seeked', capture, { once: true });
    });
    return res;
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

import { sanitizeMediaUrl, sanitizeSafeUrl } from '../utils/clubStore';

export const FOLDER_PALETTE = [
  { color: '#565c65', rim: '#b6bbc2', tabSide: 'center-left', peekSide: 'right' },
  { color: '#565c65', rim: '#8791a0', tabSide: 'center', peekSide: 'left' },
  { color: '#565c65', rim: '#aab0b8', tabSide: 'left', peekSide: 'right' },
  { color: '#565c65', rim: '#b6bbc2', tabSide: 'right', peekSide: 'left' },
  { color: '#565c65', rim: '#aeb5bf', tabSide: 'center-left', peekSide: 'left' },
  { color: '#565c65', rim: '#aab0b8', tabSide: 'center', peekSide: 'right' },
];

export function normalizeProject(raw, idx) {
  const num = raw.num || String(idx + 1);
  const preset = FOLDER_PALETTE[idx % FOLDER_PALETTE.length];
  const shortTitle = (raw.shortTitle || raw.title || `Project ${num}`).toUpperCase();
  const year = String(raw.year || new Date().getFullYear());
  const stack = Array.isArray(raw.stack)
    ? raw.stack
    : String(raw.stack || 'React, Hardware')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  return {
    id: raw.id || `project-${num}-${idx}`,
    num,
    shortTitle,
    tabLabel: raw.tabLabel || shortTitle,
    title: raw.title || `Project ${num}`,
    tagline: raw.tagline || 'Built by Technovation club builders.',
    year,
    builders: raw.builders || 'Technovation Wing',
    color: raw.color || preset.color,
    rimColor: raw.rimColor || preset.rim,
    tabSide: raw.tabSide || preset.tabSide,
    peekSide: raw.peekSide || preset.peekSide,
    peekTag: raw.peekTag || `BUILD · ${year}`,
    peekAccent: raw.peekAccent || preset.rim,
    image: sanitizeMediaUrl(raw.imageDataUrl) || sanitizeMediaUrl(raw.image) || '/assets/proj-dsavation.jpg',
    url: sanitizeSafeUrl(raw.url || raw.projectUrl || ''),
    allowIframe: raw.allowIframe !== false,
    summary: raw.summary || raw.tagline || 'Student engineering build from Technovation labs.',
    impact: raw.impact || 'Shipped as part of the Technovation open showcase.',
    stack: stack.length ? stack : ['Technovation'],
    isCustom: Boolean(raw.isCustom),
  };
}

export const PROJECTS = [
  {
    id: 'dsa-vation',
    num: '1',
    shortTitle: 'DSA-VATION',
    tabLabel: 'DSA-VATION',
    title: 'DSA-vation',
    tagline: 'Consistency becomes culture when difficult problems are faced together — turning solitary practice into shared momentum across the club.',
    year: '2026',
    builders: 'Technical Wing · Club Wide Series',
    color: '#565c65',
    rimColor: '#b6bbc2',
    tabSide: 'center-left',
    peekSide: 'left',
    peekTag: 'CLUB DSA SERIES',
    image: '/assets/proj-dsavation.jpg',
    url: 'https://dsavation.vercel.app/',
    summary:
      'Our internal LeetCode 220-question DSA arena built so every Technovation member can train side by side — featuring curated daily Question of the Day tracks, monthly activity heatmaps, private progress tracking, and a live club scoreboard.',
    impact:
      'Sparks healthy competition without isolation: peers push daily streaks, compare approaches across departments, help one another crack tough patterns, and strengthen camaraderie through shared effort.',
    stack: ['React', 'Node.js', 'LeetCode Sync', 'Leaderboard', 'Daily Tracks'],
  },
  {
    id: 'secret-santa',
    num: '2',
    shortTitle: 'SECRET SANTA',
    tabLabel: 'SECRET SANTA',
    title: 'Secret Santa',
    tagline: 'A club-wide Christmas exchange app built to pair members anonymously and share wishlists across every wing.',
    year: '2026',
    builders: 'Technical & Events Wing · Club Tradition',
    color: '#565c65',
    rimColor: '#aeb3bb',
    tabSide: 'center',
    peekSide: 'right',
    peekTag: 'WINTER EDITION',
    image: '/assets/proj-secret-santa.jpg',
    url: 'https://technovation-secretsanta.vercel.app/#home',
    // Remote deployment sends X-Frame-Options: DENY & CSP frame-ancestors 'none'
    allowIframe: false,
    summary:
      'Built for Technovation club members to celebrate Christmas together — featuring private Secret Santa recipient matching, personal and recipient wishlists, department badges, and a shared Memory Wall for holiday gift notes.',
    impact:
      'Connected seniors, core leads, and second-year members across every department with playful mystery pairings, custom winter visuals, and warm year-end camaraderie.',
    stack: ['React', 'Recipient Matching', 'Wishlists', 'Memory Wall'],
  },
  {
    id: 'coderlands',
    num: '3',
    shortTitle: 'CODERLANDS',
    tabLabel: 'CODERLANDS',
    title: 'CoderLands',
    tagline: 'A chess-themed competitive quiz platform built for a flagship Technovation event with 150+ live participants.',
    year: '2026',
    builders: 'Technical & Events Wing · Club Event',
    color: '#454a52',
    rimColor: '#aeb3bb',
    tabSide: 'left',
    peekSide: 'left',
    peekTag: '150+ PARTICIPANTS',
    image: '/assets/proj-coderlands.jpg',
    url: 'https://coder-lands.vercel.app/',
    summary:
      'Built specifically for our club event — featuring four themed quiz stages, sixty curated questions, participant sign-in, structured track selection, and a rules portal framed around an atmospheric dark-crimson chess aesthetic ("Every piece on the board").',
    impact:
      'Hosted 150+ participants smoothly during the live club competition, turning a multi-stage technical quiz into an engaging, high-energy arena experience.',
    stack: ['React', '4 Stages', '60 Questions', '150+ Players', 'Live Event'],
  },
];

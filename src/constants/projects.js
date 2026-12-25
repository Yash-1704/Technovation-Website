import { sanitizeMediaUrl, sanitizeSafeUrl } from '../utils/clubStore';

export const FOLDER_PALETTE = [
  { color: '#9e3b17', rim: '#f28044', tabSide: 'center-left', peekSide: 'right' },
  { color: '#1e3c62', rim: '#68a4f0', tabSide: 'center', peekSide: 'left' },
  { color: '#194a3d', rim: '#5ac4a3', tabSide: 'left', peekSide: 'right' },
  { color: '#8f591c', rim: '#f2aa4c', tabSide: 'right', peekSide: 'left' },
  { color: '#6b2030', rim: '#e86f84', tabSide: 'center-left', peekSide: 'left' },
  { color: '#342c5c', rim: '#9c8df2', tabSide: 'center', peekSide: 'right' },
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
    image: sanitizeMediaUrl(raw.imageDataUrl) || sanitizeMediaUrl(raw.image) || '/assets/proj-portal.jpg',
    url: sanitizeSafeUrl(raw.url || raw.projectUrl || ''),
    summary: raw.summary || raw.tagline || 'Student engineering build from Technovation labs.',
    impact: raw.impact || 'Shipped as part of the Technovation open showcase.',
    stack: stack.length ? stack : ['Technovation'],
    isCustom: Boolean(raw.isCustom),
  };
}

export const PROJECTS = [
  {
    id: 'rover-mk2',
    num: '1',
    shortTitle: 'ROVER MK-II',
    tabLabel: 'ROVER MK-II',
    title: 'Autonomous Rover Mk-II',
    tagline: 'Where code stops being abstract and starts navigating physical space with intent.',
    year: '2026',
    builders: 'Robotics & Embedded Track',
    tabSide: 'center-left',
    peekSide: 'right',
    peekTag: 'ROBOTICS LAB',
    image: '/assets/proj-rover.jpg',
    url: 'https://github.com/technovation-club/rover-mk2',
    summary:
      'Born on late-night hardware benches, Rover Mk-II bridges bare silicon and autonomy — uniting custom power-distribution PCBs, ultrasonic awareness, and 360-degree LIDAR SLAM under ROS2 control.',
    impact:
      'Proves what student teams can command on four wheels: mapping crowded exhibition rooms in real time and streaming live obstacle telemetry over local Wi-Fi.',
    stack: ['ROS2', 'ESP32', 'C++', 'LIDAR', 'WebSockets'],
  },
  {
    id: 'netpulse',
    num: '2',
    shortTitle: 'NETPULSE',
    tabLabel: 'NETPULSE',
    title: 'NetPulse Lab Hub',
    tagline: 'Built from a simple conviction: infrastructure should never fail when a room is ready to build.',
    year: '2026',
    builders: 'Web & Networking Wing',
    tabSide: 'center',
    peekSide: 'left',
    peekTag: 'LOCAL NETWORK',
    image: '/assets/proj-netpulse.jpg',
    url: 'https://github.com/technovation-club/netpulse',
    summary:
      'When venue internet buckles under hundreds of laptops, external tools stop working. Our networking wing engineered an offline-first local control plane so hackathons stay self-reliant.',
    impact:
      'Powers live judge scoring, project queues, and check-ins across 400+ builders simultaneously from a single compact Linux machine on the LAN.',
    stack: ['React', 'Node.js', 'WebSockets', 'Linux', 'Nginx'],
  },
  {
    id: 'vision-eye',
    num: '3',
    shortTitle: 'VISION-EYE',
    tabLabel: 'VISION-EYE',
    title: 'Vision-Eye PCB Inspector',
    tagline: 'Teaching machines the patience to inspect tiny imperfections human eyes miss after midnight.',
    year: '2026',
    builders: 'Applied AI & CV Pod',
    tabSide: 'left',
    peekSide: 'right',
    peekTag: 'COMPUTER VISION',
    image: '/assets/proj-vision.jpg',
    url: 'https://github.com/technovation-club/vision-eye',
    summary:
      'Trained directly on hand-soldered boards and KiCad prototypes from our own lab tables, Vision-Eye spots cold solder joints, bridged pins, and misaligned headers in a single camera frame.',
    impact:
      'Turns hours of frustrating hardware troubleshooting into seconds of clarity during buildathons while driving gesture control for student robotic arms.',
    stack: ['Python', 'PyTorch', 'OpenCV', 'ONNX', 'FastAPI'],
  },
  {
    id: 'techno-archive',
    num: '4',
    shortTitle: 'CLUB PORTAL',
    tabLabel: 'CLUB PORTAL',
    title: 'Technovation Web Portal',
    tagline: 'A living digital archive crafted with the same physical care we bring to our hardware.',
    year: '2026',
    builders: 'Web, Graphics & Content',
    tabSide: 'right',
    peekSide: 'left',
    peekTag: 'WEB & SYSTEMS',
    image: '/assets/proj-portal.jpg',
    url: '#mainSite',
    summary:
      'Designed and engineered in-house across web, graphics, and content wings — replacing static brochure templates with tactile shaders, mechanical storytelling, and curated archives.',
    impact:
      'Stands as Technovation’s open front door, letting visitors step directly through our departments, shipped builds, lived seasons, and the people behind them.',
    stack: ['React 18', 'Three.js', 'GSAP', 'Lenis', 'Web Audio'],
  },
  {
    id: 'dsa-vation',
    num: '5',
    shortTitle: 'DSA-VATION',
    tabLabel: 'DSA-VATION',
    title: 'DSA-vation',
    tagline: 'Consistency becomes culture when difficult problems are faced together — turning solitary practice into shared momentum across the club.',
    year: '2026',
    builders: 'Technical Wing · Club Wide Series',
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
];

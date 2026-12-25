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
    tagline: 'SLAM mapping, ESP32 motor control, and live browser telemetry on four wheels.',
    year: '2026',
    builders: 'Robotics & Embedded Track',
    tabSide: 'center-left',
    peekSide: 'right',
    peekTag: 'ROBOTICS LAB',
    image: '/assets/proj-rover.jpg',
    url: 'https://github.com/technovation-club/rover-mk2',
    summary:
      'Designed and wired by the robotics team, Rover Mk-II combines custom power-distribution PCBs, ultrasonic proximity arrays, and a top-mounted 360° LIDAR scanner running ROS2 navigation nodes.',
    impact:
      'Used as our live demo platform at orientations and technical showcases, streaming real-time obstacle maps over local Wi-Fi straight to any laptop.',
    stack: ['ROS2', 'ESP32', 'C++', 'LIDAR', 'WebSockets'],
  },
  {
    id: 'netpulse',
    num: '2',
    shortTitle: 'NETPULSE',
    tabLabel: 'NETPULSE',
    title: 'NetPulse Lab Hub',
    tagline: 'Zero-latency LAN telemetry, hackathon check-ins, and live club ops dashboard.',
    year: '2026',
    builders: 'Web & Networking Wing',
    tabSide: 'center',
    peekSide: 'left',
    peekTag: 'LOCAL NETWORK',
    image: '/assets/proj-netpulse.jpg',
    url: 'https://github.com/technovation-club/netpulse',
    summary:
      'An offline-first local network monitor and event console built by Technovation developers so hackathons run smoothly even without external cloud access.',
    impact:
      'Handles live judge scoring, project queue status, and QR check-in for 400+ attendees from a single local Linux machine.',
    stack: ['React', 'Node.js', 'WebSockets', 'Linux', 'Nginx'],
  },
  {
    id: 'vision-eye',
    num: '3',
    shortTitle: 'VISION-EYE',
    tabLabel: 'VISION-EYE',
    title: 'Vision-Eye PCB Inspector',
    tagline: 'Edge computer vision built to catch cold solder joints and track hand gestures.',
    year: '2026',
    builders: 'Applied AI & CV Pod',
    tabSide: 'left',
    peekSide: 'right',
    peekTag: 'COMPUTER VISION',
    image: '/assets/proj-vision.jpg',
    url: 'https://github.com/technovation-club/vision-eye',
    summary:
      'Trained on student-soldered perfboards and custom KiCad layouts from our hardware bench, Vision-Eye flags bridged pins, missing headers, and misaligned parts in real time.',
    impact:
      'Cuts hardware debugging time in half during weekend buildathons and powers a secondary hand-gesture controller for workshop robotics arms.',
    stack: ['Python', 'PyTorch', 'OpenCV', 'ONNX', 'FastAPI'],
  },
  {
    id: 'techno-archive',
    num: '4',
    shortTitle: 'CLUB PORTAL',
    tabLabel: 'CLUB PORTAL',
    title: 'Technovation Web Portal',
    tagline: 'Student-built interactive showcase for builds, club wings, and the 3D archive.',
    year: '2026',
    builders: 'Web, Graphics & Content',
    tabSide: 'right',
    peekSide: 'left',
    peekTag: 'WEB & SYSTEMS',
    image: '/assets/proj-portal.jpg',
    url: '#mainSite',
    summary:
      'Built from scratch by our web, graphics, and content wings to capture the hands-on culture of Technovation — uniting interactive hardware props, 3D WebGL archives, and separated admin tools.',
    impact:
      'Serves as the central showcase for Technovation, connecting builders directly to departments, active engineering builds, and the club archive.',
    stack: ['React 18', 'Three.js', 'GSAP', 'Lenis', 'Web Audio'],
  },
];

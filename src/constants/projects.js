export const FOLDER_PALETTE = [
  { color: '#cbb46e', peekAccent: '#df5a12', tabSide: 'center-left', peekSide: 'right' },
  { color: '#8ca6b5', peekAccent: '#3d667d', tabSide: 'center', peekSide: 'left' },
  { color: '#c8a29c', peekAccent: '#b9483b', tabSide: 'left', peekSide: 'right' },
  { color: '#a396af', peekAccent: '#5d4e73', tabSide: 'right', peekSide: 'left' },
  { color: '#c49f77', peekAccent: '#b44306', tabSide: 'center-left', peekSide: 'left' },
  { color: '#91b09e', peekAccent: '#2f6b50', tabSide: 'center', peekSide: 'right' },
];

export function normalizeProject(raw, idx) {
  const num = raw.num || String(idx + 1).padStart(2, '0');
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
    tabLabel: raw.tabLabel || `${num} ${shortTitle}`,
    title: raw.title || `Project ${num}`,
    tagline: raw.tagline || 'Built by Technovation club builders.',
    year,
    builders: raw.builders || 'Technovation Wing',
    color: raw.color || preset.color,
    tabSide: raw.tabSide || preset.tabSide,
    peekSide: raw.peekSide || preset.peekSide,
    peekTag: raw.peekTag || `BUILD · ${year}`,
    peekAccent: raw.peekAccent || preset.peekAccent,
    summary: raw.summary || raw.tagline || 'Student engineering build from Room 402.',
    impact: raw.impact || 'Shipped as part of the Technovation open showcase.',
    stack: stack.length ? stack : ['Technovation'],
    isCustom: Boolean(raw.isCustom),
    cards: raw.cards || {
      left: { label: 'EDITION', value: year, sub: raw.builders || 'Technovation' },
      center: { label: `${year} BUILD`, heading: raw.title || shortTitle, badge: stack[0] || 'PROJECT' },
      right: { label: 'STACK', value: stack.slice(0, 2).join(' · ') || 'Custom', sub: `${stack.length} Technologies` },
    },
  };
}

export const PROJECTS = [
  {
    id: 'rover-mk2',
    num: '01',
    tabLabel: '01 ROVER MK-II',
    title: 'Autonomous Rover Mk-II',
    tagline: 'SLAM mapping, ESP32 motor control, and live browser telemetry on four wheels.',
    year: '2026',
    builders: 'Robotics & Embedded Track',
    color: '#cbb46e',
    tabSide: 'center-left',
    peekSide: 'right',
    peekTag: 'FIELD LOG · MK-II',
    peekAccent: '#df5a12',
    summary:
      'Designed and wired inside Room 402, Rover Mk-II combines custom power-distribution PCBs, ultrasonic proximity arrays, and a top-mounted 360° LIDAR scanner running ROS2 navigation nodes.',
    impact:
      'Used as our live demo platform at freshman orientations and inter-college tech showcases, streaming real-time obstacle maps over local Wi-Fi straight to any laptop.',
    stack: ['ROS2', 'ESP32', 'C++', 'LIDAR', 'WebSockets'],
    cards: {
      left: { label: 'CHASSIS', value: '4WD Custom PCB', sub: '24V Li-Ion Bus' },
      center: { label: '2026 FLAGSHIP', heading: 'Rover Mk-II', badge: 'ROBOTICS' },
      right: { label: 'SENSOR SUITE', value: '360° LIDAR', sub: '12Hz Scan Rate' },
    },
  },
  {
    id: 'netpulse',
    num: '02',
    tabLabel: '02 NETPULSE',
    title: 'NetPulse Lab Hub',
    tagline: 'Zero-latency LAN telemetry, hackathon check-ins, and live club ops dashboard.',
    year: '2026',
    builders: 'Web & Networking Wing',
    color: '#8ca6b5',
    tabSide: 'center',
    peekSide: 'left',
    peekTag: 'LIVE OPS · 2026',
    peekAccent: '#3d667d',
    summary:
      'An offline-first local network monitor and event console built by Technovation web developers so club hackathons run smoothly even when campus Wi-Fi drops.',
    impact:
      'Handles live judge scoring, project queue status, and QR check-in for 400+ attendees from a single local Linux box with zero external cloud dependencies.',
    stack: ['React', 'Node.js', 'WebSockets', 'Linux', 'Nginx'],
    cards: {
      left: { label: 'UPTIME', value: '400+ Nodes', sub: 'Local Mesh Sync' },
      center: { label: 'INFRASTRUCTURE', heading: 'NetPulse', badge: 'SYSTEMS' },
      right: { label: 'LATENCY', value: '< 12 ms', sub: 'LAN WebSocket' },
    },
  },
  {
    id: 'vision-eye',
    num: '03',
    tabLabel: '03 VISION-EYE',
    title: 'Vision-Eye PCB Inspector',
    tagline: 'Edge computer vision built to catch cold solder joints and track hand gestures.',
    year: '2026',
    builders: 'Applied AI & CV Pod',
    color: '#c8a29c',
    tabSide: 'left',
    peekSide: 'right',
    peekTag: 'CV MODEL · ONNX',
    peekAccent: '#b9483b',
    summary:
      'Trained on real student-soldered perfboards and custom KiCad layouts from our lab, Vision-Eye highlights bridged pins, missing headers, and misaligned components in real time.',
    impact:
      'Cuts hardware debugging time in half during weekend buildathons and powers a secondary hand-gesture controller for workshop robotics arms.',
    stack: ['Python', 'PyTorch', 'OpenCV', 'ONNX', 'FastAPI'],
    cards: {
      left: { label: 'PRECISION', value: '96.4% mAP', sub: 'Edge Quantized' },
      center: { label: 'APPLIED AI', heading: 'Vision-Eye', badge: 'VISION' },
      right: { label: 'RUNTIME', value: '45 FPS', sub: 'CPU Inference' },
    },
  },
  {
    id: 'techno-archive',
    num: '04',
    tabLabel: '04 TECHNO ARCHIVE',
    title: 'Technovation Archive Web',
    tagline: 'A tactile WebGL origami intro, unzip stage, comic divisions, and 3D hall.',
    year: '2026',
    builders: 'Web, Graphics & Content',
    color: '#a396af',
    tabSide: 'right',
    peekSide: 'left',
    peekTag: 'EDITION · 2026',
    peekAccent: '#5d4e73',
    summary:
      'Built from scratch to capture the analog warmth of Technovation — pairing mechanical typewriter physics, Three.js paper folding shaders, and a curved 3D member gallery.',
    impact:
      'Serves as the living flagship portal for the Networking Club at ABES Engineering College, unifying every division’s craft into one fast interactive experience.',
    stack: ['React 18', 'Three.js', 'GSAP', 'Lenis', 'Web Audio'],
    cards: {
      left: { label: 'RENDER', value: 'WebGL + 2D', sub: '100 A11y / SEO' },
      center: { label: 'CLUB PORTAL', heading: 'Archive 2026', badge: 'WEB & 3D' },
      right: { label: 'MOTION', value: 'Scrubbed GSAP', sub: 'Zero Templates' },
    },
  },
];

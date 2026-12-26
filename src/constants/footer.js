/**
 * Footer configuration — Technovation — The Networking Club.
 */

export const FOOTER_BRAND = {
  name: 'Technovation',
  club: 'The Networking Club',
  bio: 'Engineers, designers, writers, and organizers building real hardware, live software, and open student showcases.',
  taglines: ['Learn.', 'Build.', 'Innovate.', 'Lead.'],
  shelfHeading: 'Where Curiosity Meets Community',
  shelfCopy:
    'Behind every workshop, buildathon, and packed room is a crew of students learning side by side.',
};

export const FOOTER_SOCIALS = [
  {
    id: 'instagram',
    label: '@abes_technovation',
    name: 'Instagram',
    href: 'https://www.instagram.com/abes_technovation?knvt=cDdqNm9yNzhyMHF0',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    name: 'LinkedIn',
    href: 'https://www.linkedin.com/company/the-networking-club-abesec/',
  },
];

/**
 * Upper tucked Polaroid shelf items (7 photos),
 * with explicit rendered heights and restOffsets so the visible heights
 * above the seam follow a balanced wave.
 */
export const FOOTER_SHELF_ITEMS = [
  {
    id: 'campus-team-tee',
    type: 'photo',
    src: '/assets/footer/team-techno-tee.jpg',
    alt: 'Technovation member wearing Team Techno t-shirt overlooking the LinkedIn 101 stage session',
    caption: 'Team Techno',
    tilt: -2.4,
    widthPx: 186,
    heightPx: 222,
    restOffset: 0,
    z: 6,
    objectPosition: 'center 46%',
  },
  {
    id: 'campus-linkedin-poster',
    type: 'photo',
    src: '/assets/footer/linkedin-101-poster.webp',
    alt: 'LinkedIn 101 workshop poster by Technovation — The Networking Club',
    caption: 'LinkedIn 101',
    tilt: -5.8,
    widthPx: 180,
    heightPx: 214,
    restOffset: 84,
    z: 3,
    objectPosition: 'center top',
  },
  {
    id: 'campus-linkedin-stage',
    type: 'photo',
    src: '/assets/footer/linkedin-stage.jpg',
    alt: 'Phone displaying the Technovation LinkedIn page during an auditorium session',
    caption: 'Live Session',
    tilt: 1.8,
    widthPx: 214,
    heightPx: 196,
    restOffset: 14,
    z: 5,
    objectPosition: 'center 85%',
  },
  {
    id: 'campus-auditorium-qa',
    type: 'photo',
    src: '/assets/footer/auditorium-qa.jpg',
    alt: 'Students raising hands during an interactive Q&A session in the auditorium',
    caption: 'Live Q&A',
    tilt: -4.2,
    widthPx: 196,
    heightPx: 194,
    restOffset: 76,
    z: 4,
    objectPosition: 'center 55%',
  },
  {
    id: 'campus-coderlands-team',
    type: 'photo',
    src: '/assets/footer/coderlands-team.jpg',
    alt: 'Technovation team group photo on stage during Coderlands',
    caption: 'Coderlands',
    tilt: -2.6,
    widthPx: 236,
    heightPx: 204,
    restOffset: 0,
    z: 7,
    objectPosition: 'center 42%',
  },
  {
    id: 'campus-stage-session',
    type: 'photo',
    src: '/assets/footer/stage-session.jpg',
    alt: 'Speaker presenting to students across the darkened auditorium',
    caption: 'Stage Talk',
    tilt: 4.4,
    widthPx: 184,
    heightPx: 196,
    restOffset: 72,
    z: 4,
    objectPosition: 'center 62%',
  },
  {
    id: 'campus-steps',
    type: 'photo',
    src: '/assets/footer/campus-steps.jpg',
    alt: 'Technovation members posing together on the outdoor brick steps at campus',
    caption: 'Campus Crew',
    tilt: -3.2,
    widthPx: 224,
    heightPx: 192,
    restOffset: 10,
    z: 6,
    objectPosition: 'center 52%',
  },
];

export const FOOTER_COLUMNS = [
  {
    id: 'ft-explore',
    title: 'Explore',
    links: [
      { label: 'Home', href: '#mainSite' },
      { label: 'Departments', href: '#departmentsSection' },
      { label: 'Projects', href: '#projectsSection' },
      { label: 'Our Legacy', href: '#legacySection' },
      { label: 'Meet the Team', href: '#teamSection' },
    ],
  },
  {
    id: 'ft-builds',
    title: 'Projects & Series',
    links: [
      { label: 'DSA-vation', href: 'https://dsavation.vercel.app/', external: true },
      { label: 'Autonomous Rover Mk-II', href: '#projectsSection' },
      { label: 'NetPulse Lab Hub', href: '#projectsSection' },
      { label: 'Vision-Eye PCB Inspector', href: '#projectsSection' },
      { label: 'Legacy Archive Reels', href: '#legacySection' },
    ],
  },
  {
    id: 'ft-connect',
    title: 'Connect',
    links: [
      {
        label: 'Instagram',
        href: 'https://www.instagram.com/abes_technovation?knvt=cDdqNm9yNzhyMHF0',
        external: true,
      },
      {
        label: 'LinkedIn',
        href: 'https://www.linkedin.com/company/the-networking-club-abesec/',
        external: true,
      },
      { label: 'Send an Email', href: 'mailto:technovation@abes.ac.in' },
    ],
  },
];

export const FOOTER_CONTACT = {
  campusBaseLabel: 'Base',
  campusBase: '19th KM Stone, NH-09, Ghaziabad (UP), 201009',
  socialsLabel: 'Channels',
  collabLabel: 'Email',
  collabDisplay: 'technovation@abes.ac.in',
  collabHref: 'mailto:technovation@abes.ac.in',
};

export const FOOTER_COPYRIGHT = {
  prefix: 'Technovation',
  statement: 'The Networking Club',
};

/**
 * Footer configuration — TECHNOVATION — The Networking Club (ABESEC).
 *
 * TODO: Replace placeholder '#' URLs below with official club form/page URLs when ready.
 */

export const FOOTER_BRAND = {
  name: 'TECHNOVATION',
  club: 'The Networking Club • ABESEC',
  bio: "TECHNOVATION is ABES Engineering College's networking club—bringing together coders, designers, storytellers, and builders through hands-on sprints, peer reviews, and flagship events.",
  taglines: ['Learn.', 'Build.', 'Innovate.', 'Lead.'],
  shelfHeading: 'Where Curiosity Meets \n Community',
  shelfCopy:
    'A student-run networking and tech community where builders turn late-night ideas into shipped projects, peer mockups, and real connections. Pull up to our workshops, meet the crew, or jump into our socials below.',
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
 * Upper tucked Polaroid shelf items (7 campus photos),
 * with explicit rendered heights and restOffsets so the visible heights
 * above the seam follow the exact dramatic UP / DOWN wave from the video.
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
    restOffset: 0, // ~212px visible (TALL UP)
    z: 6,
    objectPosition: 'center 46%',
  },
  {
    id: 'campus-linkedin-poster',
    type: 'photo',
    src: '/assets/footer/linkedin-101-poster.webp',
    alt: 'LinkedIn 101 workshop poster by Technovation — The Networking Club at ABES Engineering College',
    caption: 'LinkedIn 101',
    tilt: -5.8,
    widthPx: 180,
    heightPx: 214,
    restOffset: 84, // ~120px visible (DEEP DOWN)
    z: 3,
    objectPosition: 'center top',
  },
  {
    id: 'campus-linkedin-stage',
    type: 'photo',
    src: '/assets/footer/linkedin-stage.jpg',
    alt: 'Phone displaying the Technovation ABESEC LinkedIn page during an auditorium session',
    caption: 'Live Session',
    tilt: 1.8,
    widthPx: 214,
    heightPx: 196,
    restOffset: 14, // ~172px visible (MID-HIGH)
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
    restOffset: 76, // ~108px visible (DEEP DOWN)
    z: 4,
    objectPosition: 'center 55%',
  },
  {
    id: 'campus-coderlands-team',
    type: 'photo',
    src: '/assets/footer/coderlands-team.jpg',
    alt: 'Technovation team group photo on stage during Coderlands in ABES auditorium',
    caption: 'Coderlands',
    tilt: -2.6,
    widthPx: 236,
    heightPx: 204,
    restOffset: 0, // ~194px visible (TALL UP)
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
    restOffset: 72, // ~114px visible (DEEP DOWN)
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
    restOffset: 10, // ~172px visible (MID-HIGH)
    z: 6,
    objectPosition: 'center 52%',
  },
];

export const FOOTER_COLUMNS = [
  {
    id: 'ft-explore',
    title: 'EXPLORE',
    links: [
      { label: 'About Technovation', href: '#mainSite' },
      { label: 'Core Team', href: '#teamSection' },
      { label: 'Join the Club', href: '#departmentsSection' },
      { label: 'Past Recaps & Gallery', href: '#legacySection' },
      { label: 'Code of Conduct', href: '#code-of-conduct', isPlaceholder: true }, // TODO: Link club Code of Conduct
    ],
  },
  {
    id: 'ft-events',
    title: 'EVENTS & TRACKS',
    links: [
      { label: 'Flagship Events', href: '#eventsSection' },
      { label: 'Workshops & Bootcamps', href: '#eventsSection' },
      { label: 'Hackathons & Sprints', href: '#eventsSection' },
      { label: 'Project Showcase', href: '#projectsSection' },
      { label: 'Speaker Sessions', href: '#legacySection' },
    ],
  },
  {
    id: 'ft-connect',
    title: 'CONNECT',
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
      { label: 'Collaborate With Us', href: '#collaborate', isPlaceholder: true }, // TODO: Link collab form
      { label: 'Pitch an Idea', href: '#pitch-idea', isPlaceholder: true }, // TODO: Link idea pitch form
      { label: 'Sponsor a Session', href: '#sponsor-session', isPlaceholder: true }, // TODO: Link sponsorship deck/form
    ],
  },
];

export const FOOTER_CONTACT = {
  campusBaseLabel: 'Campus Base',
  campusBase: 'ABES Engineering College, 19th KM Stone, NH-09, Ghaziabad (UP), PIN - 201009',
  socialsLabel: 'Socials',
  collabLabel: 'Contact / Collab',
  collabDisplay: 'technovation@abes.ac.in',
  collabHref: 'mailto:technovation@abes.ac.in', // TODO: Confirm official club collab email
};

export const FOOTER_COPYRIGHT = {
  prefix: 'Copyright',
  statement: 'All Rights Reserved. TECHNOVATION — The Networking Club, ABESEC',
};

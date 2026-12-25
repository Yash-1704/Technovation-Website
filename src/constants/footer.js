/**
 * Footer configuration — ABES Engineering College / Technovation.
 *
 * TODO: Replace placeholder '#' URLs below with verified official PDF, portal,
 * and document URLs from abes.ac.in before production deployment.
 */

export const FOOTER_BRAND = {
  name: 'ABES Engineering College',
  club: 'Technovation — The Networking Club',
  taglines: ['Learn.', 'Build.', 'Innovate.', 'Lead.'],
  shelfHeading: 'Drop by our campus.\nBuild with us.',
  shelfCopy:
    'A shared engineering space where ideas turn into working hardware, resilient networks, and lasting projects. Stop by the labs, meet the builders, or explore official college records below.',
};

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

export const MANDATORY_DISCLOSURES = [
  { label: 'Mandatory Disclosure', href: '#mandatory-disclosure', isPlaceholder: true }, // TODO: Official Mandatory Disclosure PDF URL
  { label: 'AICTE Approval', href: '#aicte-approval', isPlaceholder: true }, // TODO: AICTE Approval PDF URL
  { label: 'University Affiliation Letter', href: '#university-affiliation-letter', isPlaceholder: true }, // TODO: AKTU Affiliation Letter PDF URL
  { label: 'Education Verification', href: '#education-verification', isPlaceholder: true }, // TODO: Education Verification portal URL
  { label: 'Audited Statement', href: '#audited-statement', isPlaceholder: true }, // TODO: Audited Statement PDF URL
  { label: "Student's Request Form (SIS)", href: '#students-request-form-sis', isPlaceholder: true }, // TODO: SIS Student Request Form URL
  { label: 'Academic Calendar', href: '#academic-calendar', isPlaceholder: true }, // TODO: Academic Calendar PDF URL
  { label: 'Barrier Free Environment Certificate', href: '#barrier-free-environment-certificate', isPlaceholder: true }, // TODO: Certificate PDF URL
  { label: 'Hostel Rule Booklet', href: '#hostel-rule-booklet', isPlaceholder: true }, // TODO: Hostel Rule Booklet PDF URL
  { label: 'Refund Policy', href: '#refund-policy', isPlaceholder: true }, // TODO: Refund Policy PDF URL
  { label: 'College Policy', href: '#college-policy', isPlaceholder: true }, // TODO: College Policy PDF URL
  { label: 'Grievance Redressal Portal', href: '#grievance-redressal-portal', isPlaceholder: true }, // TODO: Grievance Redressal Portal URL
  { label: 'All Committees Report', href: '#all-committees-report', isPlaceholder: true }, // TODO: Committees Report PDF URL
  { label: 'ARIIA 2020', href: '#ariia-2020', isPlaceholder: true }, // TODO: ARIIA 2020 PDF URL
  { label: "TEDxABESEC'24 Brochure", href: '#tedxabesec-24-brochure', isPlaceholder: true }, // TODO: TEDxABESEC'24 Brochure PDF URL
  { label: 'Circulars/Notices', href: '#circulars-notices', isPlaceholder: true }, // TODO: Circulars/Notices page URL
  { label: 'UGC Section2(f) certificate', href: '#ugc-section-2f-certificate', isPlaceholder: true }, // TODO: UGC Section 2(f) PDF URL
  { label: 'Newsletters', href: '#newsletters', isPlaceholder: true }, // TODO: Newsletters archive URL
  { label: 'University appointment of Ombudsman', href: '#university-appointment-of-ombudsman', isPlaceholder: true }, // TODO: Ombudsman Appointment PDF URL
];

export const IMPORTANT_LINKS = [
  { label: 'Turnitin', href: '#turnitin', isPlaceholder: true }, // TODO: Turnitin institutional URL
  { label: 'IONCUDOS', href: '#ioncudos', isPlaceholder: true }, // TODO: IONCUDOS portal URL
  { label: 'No-Dues Portal', href: '#no-dues-portal', isPlaceholder: true }, // TODO: No-Dues Portal URL
  { label: 'Disclaimer', href: '#disclaimer', isPlaceholder: true }, // TODO: Disclaimer page URL
  { label: 'UAV', href: '#uav', isPlaceholder: true }, // TODO: UAV page URL
  { label: 'RTI', href: '#rti', isPlaceholder: true }, // TODO: RTI disclosure URL
  { label: 'Academic Results (Under Autonomy)', href: '#academic-results-autonomy', isPlaceholder: true }, // TODO: Autonomous Results portal URL
  { label: 'Admissions', href: '#admissions', isPlaceholder: true }, // TODO: Admissions portal URL
  { label: 'Career', href: '#career', isPlaceholder: true }, // TODO: Careers page URL
  { label: 'CETL (SIS)', href: '#cetl-sis', isPlaceholder: true }, // TODO: CETL (SIS) portal URL
  { label: 'Virtual Tour', href: '#virtual-tour', isPlaceholder: true }, // TODO: Virtual Campus Tour URL
  { label: 'I & E Policies', href: '#i-and-e-policies', isPlaceholder: true }, // TODO: Innovation & Entrepreneurship Policies PDF URL
  { label: 'Library', href: '#library', isPlaceholder: true }, // TODO: Central Library portal URL
  { label: 'Placement Referal Link', href: '#placement-referal-link', isPlaceholder: true }, // TODO: Placement Referral Portal URL
  { label: 'Undertaking', href: '#undertaking', isPlaceholder: true }, // TODO: Student Undertaking PDF URL
  { label: 'Contact Us', href: '#footerContact', isPlaceholder: false }, // Scrolls smoothly to footer contact details; TODO: Replace with dedicated /contact route if added
  { label: 'Search', action: 'search' },
];

export const FOOTER_CONTACT = {
  addressLabel: 'Address',
  address: '19th KM Stone, NH-09, Ghaziabad (UP), PIN - 201009',
  phoneLabel: 'Phone no.',
  phoneDisplay: '01207135112',
  phoneHref: 'tel:01207135112',
  emailLabel: 'Email',
  email: 'info@abes.ac.in',
  emailHref: 'mailto:info@abes.ac.in',
};

export const FOOTER_COPYRIGHT = {
  prefix: 'Copyright',
  statement: 'All Rights Reserved. ABES Engineering College',
};

export const SITE_SECTION_LINKS = [
  { label: 'Home', href: '#mainSite', group: 'Site Sections' },
  { label: 'Departments', href: '#departmentsSection', group: 'Site Sections' },
  { label: 'Projects', href: '#projectsSection', group: 'Site Sections' },
  { label: 'Legacy', href: '#legacySection', group: 'Site Sections' },
  { label: 'Team', href: '#teamSection', group: 'Site Sections' },
];

/**
 * Real photographs used by the seed, stored in scripts/seed/assets/photos/. All are the University of
 * Swat's own: from uswat.edu.pk (campus pages, the homepage slider and the news posts they belong to) or
 * its official Facebook page (the main gate, Main Campus and Women Campus photos). Only sharp, well-lit photos at least 800px wide; posters, notices and text-heavy
 * images are skipped (those posts get a text-free branded gradient instead).
 *
 * The credit is written to the Media Library "caption" as `<credit> | <source page URL>`; the website
 * shows the credit and links it to the source page. Keep assets/photos/CREDITS.md in sync.
 */

export interface SeedPhoto {
  /** File in scripts/seed/assets/photos/. */
  file: string;
  alt: string;
  credit: string;
  /**
   * Where the photo was published: a uswat.edu.pk page or the official Facebook page. Null when the
   * university supplied the photo directly; the credit is then shown without a link.
   */
  source: string | null;
  /** Upload a `cover` at the file's own 16:9 size instead of capping it at 1600×900; higher WebP quality. */
  fullSize?: boolean;
}

const CREDIT = 'Photo: University of Swat';
const SITE = 'https://uswat.edu.pk';
const FACEBOOK = 'https://www.facebook.com/universityofswat/';
/** `source` is a path on uswat.edu.pk or a full URL. */
const photo = (file: string, alt: string, source: string): SeedPhoto => ({
  file,
  alt,
  credit: CREDIT,
  source: source.startsWith('https://') ? source : `${SITE}${source}`,
});
/** Photos the Department of Computer and Software Technology shared itself (not published online): no source link. */
const dcstPhoto = (file: string, alt: string): SeedPhoto => ({ file, alt, credit: 'Photo: DCST, University of Swat', source: null });

export const PHOTOS = {
  campusMountains: photo(
    'hero-campus-mountains.jpg',
    'Academic blocks of the University of Swat below snow-capped mountains',
    '/maincampus/',
  ),
  mainCampus: photo(
    'main-campus.jpg',
    'The University of Swat Main Campus at Charbagh from above after rain: lawns, academic blocks and misty green hills',
    FACEBOOK,
  ),
  mainGate: photo(
    'main-gate.jpg',
    'The white castellated main gate of the University of Swat, with the campus road winding into green hills behind it',
    FACEBOOK,
  ),
  /**
   * A drawn illustration of the main gate (supplied by the team), not a photograph: credited
   * "Illustration", never "Photo", and the alt text says it is an illustration.
   */
  mainGateIllustration: {
    file: 'hero-gate-illustration.jpg',
    alt: 'Illustration of the University of Swat main gate: the white castellated arch with its "University of Swat" lettering and crest, a university bus on the campus road and flower beds below green hills',
    credit: 'Illustration',
    source: null,
  },
  /** The homepage's first hero slide: a second drawn illustration of the gate, in its real grey and white. */
  mainGateGreyIllustration: {
    file: 'hero-gate-grey-illustration.webp',
    alt: 'Illustration of the University of Swat main gate: the grey and white castellated towers and twin arches with the green "University of Swat" lettering and crest, a university bus on the campus road and green hills behind',
    credit: 'Illustration',
    source: null,
    fullSize: true,
  },
  womenCampus: photo(
    'women-campus.webp',
    'The University of Swat Women Campus: white and pink buildings behind a stone wall, below pine-covered hills',
    FACEBOOK,
  ),
  /** The right part of the Women Campus panorama (gate and hills), for tall narrow frames. */
  womenCampusGate: photo(
    'women-campus-gate.webp',
    'The gate and white buildings of the University of Swat Women Campus below green hills',
    FACEBOOK,
  ),
  vcPortrait: photo(
    'vc-husnul-amin.jpg',
    'Prof. Dr. Husnul Amin, Vice Chancellor of the University of Swat',
    '/',
  ),
  postSolarization: photo(
    'post-solarization.jpg',
    'University officials and partners at a meeting on the campus solarization project',
    '/2026/10/university-of-swat-became-the-first-in-the-province-to-launch-a-major-solarization-project/',
  ),
  postNiibs: photo(
    'post-niibs-mou.jpg',
    'University of Swat leadership welcoming the NIIBS delegation from Sri Lanka with flowers',
    '/2026/11/university-of-swat-and-sri-lankan-niibs-sign-landmark-mou-to-strengthen-research-on-gandhara-civilization/',
  ),
  cervicalCancer: photo(
    'post-cervical-cancer-awareness.jpg',
    'Speakers on stage at the cervical cancer prevention awareness session',
    '/2026/11/awareness-drive-on-cervical-cancer-preventions/',
  ),
  climateResilience: photo(
    'post-climate-resilience-bara-gali.jpg',
    'A University of Swat delegate at the national conference on climate resilience at Bara Gali',
    '/2026/11/university-of-swat-participates-in-conference-on-climate-resilience-at-bara-gali/',
  ),
  roadmap: photo(
    'post-roadmap.jpg',
    'Faculty and administrators around the conference table at the institutional roadmap meeting',
    '/2026/11/university-of-swat-unveils-new-roadmap-for-institutional-excellence-focus-on-good-governance-transparency/',
  ),
  vcConference: photo(
    'post-vc-conference.jpg',
    'Vice chancellors and guests at the academic conference',
    '/2026/11/vice-chancellors-conference-on-academic/',
  ),
  oricTraining: photo(
    'post-oric-training.jpg',
    'PhD faculty members at the ORIC awareness and training session',
    '/2026/11/oric-organized-an-awareness-and-training-session-for-phd-faculty-members/',
  ),
  scci: photo(
    'post-scci-collaboration.jpg',
    'University of Swat and Swat Chamber of Commerce and Industry delegations',
    '/2026/10/university-of-swat-and-swat-chamber-of-commerce-and-industry-scci-explore-strategic-collaboration/',
  ),
  swatLectures: photo(
    'post-swat-lectures.jpg',
    'The speaker at the lectern during the inaugural Swat Lectures talk',
    '/2026/10/inaugural-lecture-of-swat-lectures-%d8%ae%d8%b7%d8%a8%d8%a7%d8%aa%d9%90-%d8%b3%d9%88%d8%a7%d8%aa/',
  ),
  kashmirDay: photo(
    'post-kashmir-black-day.jpg',
    'Staff and students holding a banner on campus on Kashmir Black Day',
    '/2026/10/kashmir-black-day-youm-e-siah/',
  ),
  // Right half of a two-photo collage from the post (the left half is the speaker), cropped to the library hall.
  libraryHall: photo(
    'campus-library-hall.webp',
    'Students and staff seated in the Central Library hall at the Main Campus, with bookshelves at the back',
    '/2023/09/chiragh-project/',
  ),
  hunerkada: photo(
    'post-hunerkada-expansion.jpg',
    'University officials on campus during the Hunerkada expansion visit',
    '/2026/10/expansion-of-hunerkada-institute-at-university-of-swat/',
  ),
  psychologySeminar: photo(
    'post-psychology-seminar.jpg',
    'Students in the audience at the seminar on human psychology',
    '/2026/10/the-role-of-human-psychology-in-shaping-manners-and-personality/',
  ),
  geologySeminar: photo(
    'post-geology-mud-logging.jpg',
    'Geology students in the lecture theatre at the mud logging seminar',
    '/2026/10/department-of-geology-conducted-a-seminar-titled-mud-logging-from-drilling-to-geological-interpretation/',
  ),
  olivieriMeeting: photo(
    'post-olivieri-meeting.webp',
    'Prof. Dr. Luca Maria Olivieri in discussion with the Vice Chancellor and university officers in the Vice Chancellor’s Office',
    '/2026/11/prof-dr-luca-maria-olivieri-sitara-i-imtiaz-director-of-the-italian-archaeological-mission-to-pakistan-held-a-meeting-with-vice-chancellor/',
  ),
  oricReport: photo(
    'post-oric-performance-report.webp',
    'University officers at the conference table during ORIC’s performance report meeting',
    '/2026/10/oric-presents-performance-report-to-vice-chancellor/',
  ),
  chemistrySeminar: photo(
    'post-chemistry-environment-seminar.webp',
    'Students and faculty filling the auditorium for the Department of Chemistry seminar on environmental research and policy',
    '/2026/10/one-day-seminar-on-environmental-research-policy-and-sustainable-ecosystems/',
  ),
  characterSeminar: photo(
    'post-character-digital-age.webp',
    'Students in the audience at the seminar on Character in the Digital Age',
    '/2026/09/seminar-on-character-in-the-digital-age/',
  ),
  bookFair: photo(
    'post-swat-book-fair.webp',
    'Faculty and students browsing book stalls at the Swat Book Fair, with mountains behind the campus',
    '/2026/09/book-fair/',
  ),
  climateHealthSymposium: photo(
    'post-climate-health-symposium.webp',
    'Guests presenting a shield on stage at the Digital Climate Health Symposium on Vector-Borne Diseases',
    '/2026/09/digital-climate-health-symposium-on-vector-borne-diseases/',
  ),
  // Faculty cards and faculty page headers: one real activity of the faculty's own departments each.
  facultyGeology: photo(
    'faculty-pncs-geology-field-work.webp',
    'Geology students with field notebooks on a rocky mountain slope during a field excursion in northern Pakistan',
    '/2022/09/5-days-geological-field-excursion-in-north-pakistan/',
  ),
  facultyEnvironment: photo(
    'faculty-bcs-remote-sensing-training.webp',
    'Participants working on laptops at the Department of Environmental Sciences training on remote sensing for climate-resilient agriculture',
    '/2026/07/seven-day-training-program-on-climate-resilient-agriculture/',
  ),
  facultyLaw: photo(
    'faculty-rlhls-law-supreme-court.webp',
    'Law and Shariah students on the steps of the Supreme Court of Pakistan during a study visit',
    '/2025/05/8th-semester-department-of-law-and-sharia-during-their-visit-to-the-supreme-court-of-pakistan-and-federal-shariat-court/',
  ),
  facultyHeritage: photo(
    'faculty-mass-heritage-seminar.webp',
    'Students at a World Heritage Day seminar, with photographs of heritage sites projected on the wall',
    '/2024/04/world-heritage-day/',
  ),
  /**
   * Drawn illustrations supplied by the team for the two faculties with no usable published photo: credited
   * "Illustration" (never "Photo"), no source link, alt text says so. Uploaded at full size (1672×941).
   */
  facultyHealthIllustration: {
    file: 'faculty-ahs-illustration.webp',
    alt: 'Illustration: a stethoscope resting on a green medical textbook on a desk, with a clinician in a white coat behind',
    credit: 'Illustration',
    source: null,
    fullSize: true,
  },
  facultyHunerkadaIllustration: {
    file: 'faculty-hunerkada-illustration.webp',
    alt: 'Illustration: paintbrushes in a carved clay pot, a carved wooden rosette, a palette of oil paints and a painting of snow-capped Swat mountains on an easel',
    credit: 'Illustration',
    source: null,
    fullSize: true,
  },
  /*
   * Department of Computer and Software Technology (data/dcst.ts): photos from the official posts, kept at their
   * own size (the NSCT photo is 720px wide, the largest published; its news cover is a 16:9 cut of it).
   */
  dcstNsct: photo(
    'dcst-nsct-2026.webp',
    'Mr. Inamullah receives a commemorative shield at the University of Swat after his NSCT 2026 result',
    '/2026/06/university-of-swat-celebrates-an-extraordinary-milestone-as-mr-inamullah/',
  ),
  dcstNsctCover: photo(
    'post-dcst-nsct-2026.webp',
    'Mr. Inamullah receives a commemorative shield at the University of Swat after his NSCT 2026 result',
    '/2026/06/university-of-swat-celebrates-an-extraordinary-milestone-as-mr-inamullah/',
  ),
  dcstHecResearchers: photo(
    'dcst-hec-researchers-2026.webp',
    'Certificates presented on stage under the screen “Recognizing Distinguished Pakistani Researchers and Scientists, Higher Education Commission of Pakistan, April 27, 2026”',
    '/2026/04/recognizing-distinguished-pakistani-researchers-and-scientists/',
  ),
  dcstLahoreVisit: photo(
    'post-dcst-lahore-visit.webp',
    'DCST 7th-semester students listen to a session during their industrial visit to Lahore',
    '/2025/01/industrial-visit-to-lahore-of-7th-semester-students-of-dcst/',
  ),
  dcstLahoreVisitTalk: photo(
    'dcst-lahore-visit-talk.webp',
    'An industry professional presents to DCST students during the industrial visit to Lahore',
    '/2025/01/industrial-visit-to-lahore-of-7th-semester-students-of-dcst/',
  ),
  dcstLahoreVisitStudents: photo(
    'dcst-lahore-visit-students.webp',
    'DCST students seated in rows during the industrial visit to Lahore',
    '/2025/01/industrial-visit-to-lahore-of-7th-semester-students-of-dcst/',
  ),
  dcstCiscoRibbon: photo(
    'dcst-cisco-lab-ribbon.webp',
    'Guests cut the ribbon to open the CISCO Lab at the University of Swat',
    '/2023/10/cisco-lab-inauguration/',
  ),
  dcstCiscoPlaque: photo(
    'dcst-cisco-lab-plaque.webp',
    'Prayer beside the unveiled plaque: “Inauguration of CISCO Laboratory by Mr. Arshad Khan”, dated October 27, 2023',
    '/2023/10/cisco-lab-inauguration/',
  ),
  dcstCiscoShield: photo(
    'dcst-cisco-lab-shield.webp',
    'A commemorative shield for the CISCO Lab inauguration is presented in front of the Department of Computer & Software Technology banner',
    '/2023/10/cisco-lab-inauguration/',
  ),
  dcstCiscoGroup: photo(
    'dcst-cisco-lab-group.webp',
    'Guests and faculty outside the academic block after the CISCO Lab inauguration',
    '/2023/10/cisco-lab-inauguration/',
  ),
  // YES Expo 2026: the department's poster (shown in full on the post), and its top photo cut for the card and gallery.
  dcstYesExpoPoster: dcstPhoto(
    'dcst-yes-expo-2026-poster.webp',
    'Poster: University of Swat at YES Expo 2026, Bahria University Islamabad, 20–22 October 2026, with photos from the expo and the team: Subhan Ullah (Team Leader), Jibran Khan and Waqas Ahmad (CS 7th semester)',
  ),
  dcstYesExpoCover: dcstPhoto('post-dcst-yes-expo-2026.webp', 'Four young men in front of the sponsors’ backdrop at YES Expo 2026'),
  dcstYesExpoTeam: dcstPhoto('dcst-yes-expo-2026-team.webp', 'Four young men in front of the sponsors’ backdrop at YES Expo 2026'),
  // Mr. Inamullah's HEC award for 2nd position in Pakistan in NSCT 2026 (no date or place given).
  dcstInamullahAward1: dcstPhoto('dcst-inamullah-hec-award-1.webp', 'Mr. Inamullah, in white, seated in an office with two men'),
  dcstInamullahAward2: dcstPhoto('dcst-inamullah-hec-award-2.webp', 'Mr. Inamullah in front of a sign board listing software companies'),
  dcstInamullahAward3: dcstPhoto('dcst-inamullah-hec-award-3.webp', 'Mr. Inamullah standing beside an inauguration plaque at an entrance'),
  dcstInamullahAward4: dcstPhoto('dcst-inamullah-hec-award-4.webp', 'Mr. Inamullah in front of a company directory board'),
  dcstInamullahAward5: dcstPhoto('dcst-inamullah-hec-award-5.webp', 'Mr. Inamullah, in white, with another man in a university department’s lobby'),
} satisfies Record<string, SeedPhoto>;

export type PhotoKey = keyof typeof PHOTOS;

/** Cover photo per seeded post (by slug). Posts not listed have no cover; the website draws category artwork. */
export const POST_PHOTOS: Record<string, PhotoKey> = {
  'uswat-niibs-mou-gandhara-civilization': 'postNiibs',
  'awareness-drive-cervical-cancer-prevention': 'cervicalCancer',
  'climate-resilience-conference-bara-gali': 'climateResilience',
  'roadmap-institutional-excellence': 'roadmap',
  'vice-chancellors-conference-on-academic': 'vcConference',
  'oric-training-session-phd-faculty': 'oricTraining',
  'uswat-scci-strategic-collaboration': 'scci',
  'inaugural-lecture-swat-lectures': 'swatLectures',
  'kashmir-black-day-2026': 'kashmirDay',
  'expansion-of-hunerkada-institute': 'hunerkada',
  'role-of-human-psychology-manners-personality': 'psychologySeminar',
  'geology-seminar-mud-logging': 'geologySeminar',
  'first-university-solarization-project': 'postSolarization',
  'olivieri-iamp-meeting-vice-chancellor': 'olivieriMeeting',
  'oric-performance-report-vice-chancellor': 'oricReport',
  'chemistry-seminar-environmental-research-policy': 'chemistrySeminar',
  'seminar-character-in-the-digital-age': 'characterSeminar',
  'swat-book-fair-2026': 'bookFair',
  'digital-climate-health-symposium-vector-borne-diseases': 'climateHealthSymposium',
};

/**
 * Faculty photo per faculty slug (card image and faculty page header). Allied Health Sciences and Hunerkada
 * have no usable published photo yet (only posters, other institutions' facilities or meetings), so they use
 * the team's illustrations, credited "Illustration". Replace them when a real photo is published.
 */
export const FACULTY_PHOTOS: Record<string, PhotoKey> = {
  'religious-languages-humanities-legal-studies': 'facultyLaw',
  'physical-numerical-computational-sciences': 'facultyGeology',
  'management-art-social-sciences': 'facultyHeritage',
  'biological-chemical-sciences': 'facultyEnvironment',
  'allied-health-sciences': 'facultyHealthIllustration',
  hunerkada: 'facultyHunerkadaIllustration',
};

/** Campus photo per campus slug. */
export const CAMPUS_PHOTOS: Record<string, PhotoKey> = {
  'main-campus-charbagh': 'mainCampus',
  'women-campus': 'womenCampus',
};

/** The crest from the uswat.edu.pk header (transparent PNG), in scripts/seed/assets/brand/. */
export const LOGO = { file: 'uswat-logo.png', alt: 'University of Swat crest' } as const;
/** Department logos in assets/brand (transparent WebP, background removed), by department slug. */
export const DEPARTMENT_LOGOS: Record<string, { file: string; alt: string }> = {
  'computer-and-software-technology': { file: 'dcst-logo.webp', alt: 'Department of Computer and Software Technology logo' },
};

/** Media Library caption: "Photo: University of Swat | https://uswat.edu.pk/…". */
export function photoCaption(p: SeedPhoto): string {
  return p.source ? `${p.credit} | ${p.source}` : p.credit;
}

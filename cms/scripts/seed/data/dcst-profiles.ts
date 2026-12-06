/**
 * Department of Computer and Software Technology (DCST): profile details for each teacher, from official and
 * self-published sources only (December 2026). Applied by ../dcst-profiles.ts as DRAFTS: nothing here is
 * published until a reviewer approves it in the admin panel (or with `npm run dcst-profiles -- --publish`).
 *
 * Sources, in order of preference:
 * 1. The teacher's CV on uswat.edu.pk (downloaded 5 December 2026). Positions, institutions, dates, awards,
 *    courses and research interests are copied as the CV writes them; only obvious slips are fixed (noted).
 *    Personal details in the CVs (addresses, phone numbers, dates of birth, family, ID numbers) are never used.
 * 2. The teacher's own ORCID record (public API), accepted only when its affiliations match the CV or the
 *    department page (University of Swat plus the PhD university or earlier employers). DBLP was not used:
 *    dblp.org answered every request with a bot challenge. Google Scholar is never scraped; a Scholar link is
 *    used only where the teacher's own CV gives it as their profile.
 * 3. University of Swat news (Prof. Dr. Sanaullah's HEC recognition, 27 April 2026).
 *
 * Bios are 2-3 factual sentences written only from the facts in this file. The Urdu bios are translations
 * that still need a native speaker's review; every other Urdu field falls back to the English text.
 */
import { blocks, type Block } from '../lib/blocks';

const UPLOADS = 'https://uswat.edu.pk/wp-content/uploads/';
const orcid = (id: string): string => `https://orcid.org/${id}`;

/** CVs on uswat.edu.pk. Linked from the department page unless noted. */
export const CV = {
  niamat: `${UPLOADS}2025/09/Dr.-Niamat-Ullah-CV.pdf`,
  kifayat: `${UPLOADS}2024/04/kifayat-CV.pdf`,
  kiramat: `${UPLOADS}2024/04/Kiramat_Rahman-CV.pdf`,
  muzammil: `${UPLOADS}2024/03/Muzammil_CV-PhD-Updated-October-2023.pdf`,
  usman: `${UPLOADS}2024/04/Usman-CV2.pdf`,
  umar: `${UPLOADS}2024/04/Umar-ali-Curriculum-ViteaFinal.pdf`,
  naeem: `${UPLOADS}2024/04/Naeem-CV-1.pdf`,
  abdulHaq: `${UPLOADS}2025/09/Abdul-Haq-CV.pdf`,
  /** In the uswat.edu.pk media library, not linked from the department page (dated March 2024). */
  amjad: `${UPLOADS}2024/03/amjad-Dr.pdf`,
  /** In the uswat.edu.pk media library, not linked from the department page (written about 2021). */
  fazal: `${UPLOADS}2019/09/fazal-cv.pdf`,
} as const;

/** ORCID iDs accepted as the same person (see the reason next to each). */
export const ORCID = {
  /** Employments: Govt. PG Jahanzeb College, University of Buner, University of Swat; PhD Inha University. Same as his CV. */
  niamat: '0000-0002-7033-1804',
  /** Employments: Hazara University 2006-2015, University of Swat 2015-; PhD AIT. Same as his CV. */
  kifayat: '0000-0003-2850-3366',
  /** Employment: University of Swat, Computer and Software Technology; PhD Gyeongsang National University. Same as his CV. */
  amjad: '0000-0001-9117-3692',
  /** Given in his own CV. */
  muzammil: '0000-0003-4656-1041',
  /** Given in his own CV. */
  fazal: '0000-0002-4388-9650',
  /** Employment: Lecturer, DCST, University of Swat, 2019-; three works match the DOIs in his CV. */
  usman: '0000-0003-1983-2563',
} as const;

export const HEC_RECOGNITION_NEWS = 'https://uswat.edu.pk/2026/04/recognizing-distinguished-pakistani-researchers-and-scientists/';

export interface ProfileExperience {
  position: string;
  institution?: string;
  startYear?: number;
  endYear?: number;
  isCurrent?: boolean;
  /** The dates exactly as the source writes them. */
  period?: string;
}

export interface ProfileAward {
  title: string;
  awardedBy?: string;
  year?: number;
  sourceUrl?: string;
}

export interface DcstProfile {
  /** Faculty member slug. */
  member: string;
  /** Written only when the member has none yet (the department's own text is never replaced). */
  qualification?: string;
  researchInterests?: string[];
  experience?: ProfileExperience[];
  awards?: ProfileAward[];
  coursesTaught?: string[];
  links?: { googleScholarUrl?: string; orcidUrl?: string; researchGateUrl?: string; dblpUrl?: string; linkedinUrl?: string; cvUrl?: string };
  bio?: { en: Block[]; ur: Block[] };
  /** Editors only (never public): where everything came from and what still needs checking. */
  sources: string[];
  needsCheck: string[];
}

const REVIEW = 'Generated from CV/official sources – please review.';

/** The private review note saved on each profile draft. */
export const reviewNote = (p: DcstProfile): string =>
  [
    REVIEW,
    p.bio ? 'Biography: English drafted from the sources below; Urdu translation needs native review.' : null,
    `Sources: ${p.sources.join(' ; ')}`,
    p.needsCheck.length ? `Please check: ${p.needsCheck.join(' ; ')}` : null,
  ]
    .filter(Boolean)
    .join('\n');

export const DCST_PROFILES: DcstProfile[] = [
  {
    member: 'niamat-ullah',
    qualification:
      'PhD (Computer Science), Inha University, South Korea (2012); M.Sc (Computer Science), Quaid-e-Azam University Islamabad, Pakistan; B.Sc, Peshawar University, Pakistan',
    researchInterests: [
      'Wireless Communications',
      'Medium Access Control protocols for wireless ad hoc networks',
      'Wireless sensor networks',
      'MAC protocols using directional & smart antennas',
      'Wireless Local Area Networks (IEEE 802.11)',
      'Wireless Personal Area Networks (IEEE 802.15.4)',
      'Wireless Body Area Networks (IEEE 802.15.6)',
    ],
    experience: [
      { position: 'Professor (BPS-21)', institution: 'Department of Computer & Software Technology, University of Swat', startYear: 2025, isCurrent: true, period: 'September 17, 2025 – to date' },
      { position: 'Professor (BPS-21)', institution: 'Department of Computer Science, University of Buner', startYear: 2023, endYear: 2025, period: 'November 01, 2023 – September 16, 2025' },
      { position: 'Pro-Vice Chancellor', institution: 'University of Buner', startYear: 2021, endYear: 2023, period: '24 March 2021 – 23 March 2023' },
      { position: 'Associate Professor (BPS-20)', institution: 'Department of Computer Science, University of Buner', startYear: 2017, endYear: 2023, period: 'July 01, 2017 – October 31, 2023' },
      { position: 'Associate Professor (BPS-20)', institution: 'Department of Computer Science, Abdul Wali Khan University (Buner Campus)', startYear: 2016, endYear: 2017, period: 'December 30, 2016 – June 31, 2017' },
      { position: 'Assistant Professor of Computer Science', institution: 'Govt. Postgraduate Jahanzeb College, Saidu Sharif, Swat', startYear: 2012, endYear: 2016, period: 'December 21, 2012 – December 30, 2016' },
      { position: 'Research Scholar', institution: 'Graduate School of Information Technology & Telecommunication, Inha University, Incheon, South Korea', startYear: 2008, endYear: 2012, period: 'September 01, 2008 – December 20, 2012' },
      { position: 'Lecturer in Computer Science', institution: 'Govt. Postgraduate Jahanzeb College, Saidu Sharif, Swat', startYear: 2007, endYear: 2008, period: 'March 01, 2007 – August 31, 2008' },
      { position: 'Lecturer in Computer Science', institution: 'Govt. Postgraduate College No. 1, Abbottabad', startYear: 2002, endYear: 2007, period: 'August 26, 2002 – February 28, 2007' },
      { position: 'Lecturer in Computer Science', institution: 'Swat Public School & College, Mingora, Swat', startYear: 1998, endYear: 2002, period: 'September 08, 1998 – 25 August, 2002' },
    ],
    awards: [
      { title: "Dean's Award: Best Student for Academic and Research Excellence in Ph.D. program", awardedBy: 'Inha University', sourceUrl: CV.niamat },
      { title: 'Jungseok International Scholarship (full tuition fee in PhD courses)', awardedBy: 'Inha University', sourceUrl: CV.niamat },
      { title: '3rd Position in B.Sc', awardedBy: 'Peshawar University', sourceUrl: CV.niamat },
    ],
    links: { orcidUrl: orcid(ORCID.niamat), cvUrl: CV.niamat },
    bio: {
      en: blocks(
        'Dr. Niamat Ullah has been a Professor (BPS-21) in the Department of Computer and Software Technology, University of Swat, since September 2025. He received his PhD in Computer Science from Inha University, South Korea, with research on energy-efficient medium access control (MAC) protocols for wireless sensor networks, and the university’s Dean’s Award for academic and research excellence in the PhD program. Before joining the department he served at the University of Buner as Professor, Registrar, Dean and Pro-Vice Chancellor (2021–2023).',
      ),
      ur: blocks(
        'ڈاکٹر نعمت اللہ ستمبر 2025 سے جامعہ سوات کے شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی میں پروفیسر (بی پی ایس-21) ہیں۔ انہوں نے انہا یونیورسٹی، جنوبی کوریا سے کمپیوٹر سائنس میں پی ایچ ڈی کی، جس میں ان کی تحقیق وائرلیس سینسر نیٹ ورکس کے لیے کم توانائی والے میڈیم ایکسیس کنٹرول (MAC) پروٹوکولز پر تھی، اور پی ایچ ڈی پروگرام میں تعلیمی و تحقیقی کارکردگی پر یونیورسٹی کا ڈینز ایوارڈ حاصل کیا۔ شعبے سے وابستگی سے پہلے وہ یونیورسٹی آف بونیر میں پروفیسر، رجسٹرار، ڈین اور پرو وائس چانسلر (2021–2023) رہے۔',
      ),
    },
    sources: [`CV ${CV.niamat}`, `ORCID ${orcid(ORCID.niamat)}`],
    needsCheck: [
      'CV writes "IEEE 8020.11"; shown as IEEE 802.11',
      'CV gives "June 31, 2017" as an end date (kept as written)',
      'PhD year: the CV gives Sep 2008 – December 2012, ORCID 2008 – 2013; 2012 used',
    ],
  },
  {
    member: 'sana-ullah',
    awards: [
      {
        title: 'Honoured at HEC’s “Recognizing Distinguished Pakistani Researchers and Scientists”',
        awardedBy: 'Higher Education Commission (HEC), Pakistan',
        year: 2026,
        sourceUrl: HEC_RECOGNITION_NEWS,
      },
    ],
    bio: {
      en: blocks(
        'Dr. Sana Ullah is a Professor and the Chairman of the Department of Computer and Software Technology, University of Swat. He holds a PhD in Wireless Networks from Inha University, South Korea (2011), and did postdoctoral research at ISEP/INESC-TEC, Porto, Portugal (2015) and at Gyeongsang National University, South Korea (2019). On 27 April 2026 he was honoured at the Higher Education Commission’s ceremony “Recognizing Distinguished Pakistani Researchers and Scientists” at KMU Peshawar.',
      ),
      ur: blocks(
        'ڈاکٹر ثناء اللہ جامعہ سوات کے شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی میں پروفیسر اور چیئرمین ہیں۔ انہوں نے انہا یونیورسٹی، جنوبی کوریا سے وائرلیس نیٹ ورکس میں پی ایچ ڈی (2011) کی، اور آئی ایس ای پی/آئی این ای ایس سی ٹیک، پورٹو، پرتگال (2015) اور گیونگ سانگ نیشنل یونیورسٹی، جنوبی کوریا (2019) میں پوسٹ ڈاکٹورل تحقیق کی۔ 27 اپریل 2026 کو کے ایم یو پشاور میں ہائر ایجوکیشن کمیشن کی تقریب ”ممتاز پاکستانی محققین و سائنس دانوں کا اعتراف“ میں انہیں اعزاز دیا گیا۔',
      ),
    },
    sources: ['Department page (qualifications)', `University news ${HEC_RECOGNITION_NEWS}`, `Two 2015 papers co-authored with Dr. Niamat Ullah and Prof. Kyung Sup Kwak (Dr. Niamat Ullah's CV and ORCID)`],
    needsCheck: [
      'No CV on uswat.edu.pk: experience, research interests and courses are empty',
      'ORCID 0000-0002-2200-2897 ("Sana Ullah", no affiliation, 4 works 2009-2010 incl. "MAC-Bridging for Multi-PHYs Communication in BAN") is probably his; not linked because it names no affiliation',
      'DBLP not checked (dblp.org blocked automated requests)',
    ],
  },
  {
    member: 'amjad-ali',
    qualification:
      'PhD in Engineering (Computer Science), Gyeongsang National University, South Korea (2016); MS in Computer Science, University of Peshawar, Pakistan (2007)',
    researchInterests: ['Real-Time Systems'],
    experience: [
      { position: 'Associate Professor', institution: 'Department of Computer & Software Technology, University of Swat', isCurrent: true },
      { position: 'Incharge', institution: 'Department of Computer & Software Technologies, University of Swat', startYear: 2017, period: 'February 9, 2017 till date (CV of March 2024)' },
      { position: 'Assistant Professor', institution: 'Department of Computer & Software Technologies, University of Swat', startYear: 2012, period: 'January 19, 2012 till date (CV of March 2024)' },
      { position: 'Chairman', institution: 'Department of Computer Science, Shaheed Benazir Bhutto University Dir', startYear: 2011, endYear: 2012, period: 'October 4, 2011 to January 18, 2012' },
      { position: 'Assistant Professor', institution: 'Department of Computer Science, Shaheed Benazir Bhutto University Dir', startYear: 2011, endYear: 2012, period: 'September 5, 2011 to January 18, 2012' },
      { position: 'Coordinator', institution: 'Department of Computer Science, University of Peshawar', startYear: 2003, endYear: 2011, period: 'Dec 15, 2003 to September 4, 2011' },
      { position: 'Lecturer', institution: 'Department of Computer Science, University of Peshawar', startYear: 2001, endYear: 2011, period: 'March 27, 2001 to September 4, 2011' },
    ],
    links: { orcidUrl: orcid(ORCID.amjad) },
    bio: {
      en: blocks(
        'Dr. Amjad Ali is an Associate Professor in the Department of Computer and Software Technology, University of Swat, where he has taught since January 2012. He holds a PhD in Engineering (Computer Science) from Gyeongsang National University, South Korea, and an MS in Computer Science from the University of Peshawar. His research area is real-time systems; his recent papers address mixed-criticality scheduling on multicore platforms.',
      ),
      ur: blocks(
        'ڈاکٹر امجد علی جامعہ سوات کے شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی میں ایسوسی ایٹ پروفیسر ہیں اور جنوری 2012 سے یہاں تدریس کر رہے ہیں۔ انہوں نے گیونگ سانگ نیشنل یونیورسٹی، جنوبی کوریا سے انجینئرنگ (کمپیوٹر سائنس) میں پی ایچ ڈی اور پشاور یونیورسٹی سے کمپیوٹر سائنس میں ایم ایس کیا ہے۔ ان کی تحقیق کا شعبہ ریئل ٹائم سسٹمز ہے؛ ان کے حالیہ مقالات ملٹی کور پلیٹ فارمز پر مکسڈ کریٹیکلٹی شیڈولنگ سے متعلق ہیں۔',
      ),
    },
    sources: [`CV ${CV.amjad} (media library, March 2024)`, `ORCID ${orcid(ORCID.amjad)}`, 'Department page (current designation)'],
    needsCheck: [
      'His CV (March 2024) and ORCID still say Assistant Professor; the department lists him as Associate Professor: add the promotion date to the first experience item',
      'Is he still Incharge of the department? The CV says "February 9, 2017 till date"',
      'A newer CV exists in the media library (2025/01/Dr.Amjad-Ali-CV-letex.pdf) but could not be read: uswat.edu.pk refused connections on 6 December 2026',
    ],
  },
  {
    member: 'kifayat-ullah',
    qualification:
      'PhD (Computer Science), Asian Institute of Technology, Thailand (2013); MS (Computer Science), Asian Institute of Technology, Thailand; M.Sc (Computer Science), Hazara University, Mansehra',
    experience: [
      { position: 'Assistant Professor in Computer Science', institution: 'Dept. of Computer & Software Technology, University of Swat', startYear: 2015, isCurrent: true, period: 'January 23, 2015 – to Date' },
      { position: 'Lecturer in IT Dept.', institution: 'Hazara University, Mansehra', startYear: 2006, endYear: 2015, period: 'October 10, 2006 – January 23, 2015' },
    ],
    awards: [
      { title: 'HEC foreign scholarship for Master leading to PhD studies in Computer Science at Asian Institute of Technology (AIT), Bangkok, Thailand', awardedBy: 'Higher Education Commission (HEC)', sourceUrl: CV.kifayat },
      { title: 'Gold medalist in M.Sc (Computer Science)', awardedBy: 'Hazara University', sourceUrl: CV.kifayat },
    ],
    coursesTaught: [
      'Computer Programming (Java, C/C++)',
      'Data Structure and Algorithms',
      'Operations Research',
      'Advanced Analysis of Algorithm',
      'Machine Learning',
      'Data Mining',
      'Discrete Mathematics',
    ],
    links: { orcidUrl: orcid(ORCID.kifayat), cvUrl: CV.kifayat },
    bio: {
      en: blocks(
        'Dr. Kifayat Ullah has been an Assistant Professor in the Department of Computer and Software Technology, University of Swat, since January 2015, and is the department’s MS Coordinator. He holds a PhD in Computer Science from the Asian Institute of Technology, Thailand (2013), which he pursued on an HEC foreign scholarship, and an M.Sc in Computer Science from Hazara University, where he was a gold medallist. Before joining the university he was a Lecturer in the Department of IT at Hazara University (2006–2015).',
      ),
      ur: blocks(
        'ڈاکٹر کفایت اللہ جنوری 2015 سے جامعہ سوات کے شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی میں اسسٹنٹ پروفیسر اور شعبے کے ایم ایس کوآرڈینیٹر ہیں۔ انہوں نے ایچ ای سی کے غیر ملکی وظیفے پر ایشین انسٹی ٹیوٹ آف ٹیکنالوجی، تھائی لینڈ سے کمپیوٹر سائنس میں پی ایچ ڈی (2013) کی، اور ہزارہ یونیورسٹی سے کمپیوٹر سائنس میں ایم ایس سی کی جہاں انہیں طلائی تمغہ ملا۔ جامعہ سوات سے پہلے وہ ہزارہ یونیورسٹی کے شعبۂ آئی ٹی میں لیکچرر (2006–2015) رہے۔',
      ),
    },
    sources: [`CV ${CV.kifayat}`, `ORCID ${orcid(ORCID.kifayat)} (no works listed)`, 'Department page (MS Coordinator)'],
    needsCheck: [
      'His CV states no research interests',
      'Journal name spelling fixed for the 2016 Apriori paper (CV: "Internationl Journal of Advaned Research…")', 'Two papers from his CV have no year and stay drafts ("Visual Features Comparison…", "Evalauating Interactive Visualization…")'],
  },
  {
    member: 'fazal-qudus-khan',
    qualification:
      'PhD (Information Technology), University of Kuala Lumpur, Malaysia (2019); MSc (Computer & Network Engineering), Sheffield Hallam University, United Kingdom (2006); BIT, NWFP Agricultural University, Peshawar, Pakistan (2004)',
    experience: [
      { position: 'Assistant Professor', institution: 'Computer and Software Technology, University of Swat', startYear: 2025, isCurrent: true },
      { position: 'Associate Professor', institution: 'Computer Science, University of Shangla', startYear: 2022, endYear: 2024 },
      { position: 'Associate Prof. of Information Technology and Head of Department / Incharge', institution: 'Department of Computer and Software Technologies, University of Swat, Shangla Sub-Campus', startYear: 2021, endYear: 2022, period: 'from 05th May 2021' },
      { position: 'Assistant Prof. & Consultant for Quality Assurance', institution: 'Faculty of Computing and IT (FCIT), King Abdulaziz University (KAU), Jeddah, Saudi Arabia', startYear: 2019, endYear: 2021, period: '26 Sept 2019 – 04th May 2021' },
      { position: 'Lecturer & Program Coordinator-IT Dept. (Quality assurance & Academic accreditation)', institution: 'Faculty of Computing and IT (FCIT), King Abdulaziz University (KAU), Jeddah, Saudi Arabia', startYear: 2009, endYear: 2019, period: '26 Sept 2009 – 26 Sept 2019' },
      { position: 'Lecturer-Computer Sciences (BPS-17)', institution: 'Government Post Graduate Jehanzeb College, Swat', startYear: 2007, endYear: 2009, period: '16 Nov 2007 – 1 Oct 2009' },
      { position: 'ITO – Information Technology Officer', institution: 'CABI South Asia, Mingora, Swat', startYear: 2006, endYear: 2007, period: '1 Nov 2006 – 13 Nov 2007' },
    ],
    awards: [
      { title: 'Excellence in Research award', awardedBy: 'University of Swat', year: 2021, sourceUrl: orcid(ORCID.fazal) },
      { title: 'Best paper award in international conference', year: 2021, sourceUrl: orcid(ORCID.fazal) },
      { title: 'Best Faculty Member Award (2011, 2012, 2013, 2014, 2015, 2016 and 2018)', awardedBy: 'FCIT, King Abdulaziz University, Jeddah, Saudi Arabia', sourceUrl: CV.fazal },
      { title: 'Appreciation award for organizing the ITeeC-2013 conference', awardedBy: 'FCIT, King Abdulaziz University', year: 2013, sourceUrl: CV.fazal },
      { title: 'Certificate for Excellent Academic Record (scholarship of 2500 Pounds)', awardedBy: 'Sheffield Hallam University, UK', year: 2005, sourceUrl: CV.fazal },
    ],
    coursesTaught: [
      'Introduction to Computing (CPIT 201) · King Abdulaziz University',
      'Introduction to Information Technology (CPIT 220) · King Abdulaziz University',
      'Human Computer Interaction (CPIT 280) · King Abdulaziz University',
      'Computer Networks (CPIT 370) · King Abdulaziz University',
      'Operating Systems (CPIT 260) · King Abdulaziz University',
      'System Analysis and Design (CPIT 250) · King Abdulaziz University',
      'Software Engineering-1 (CPIT 251) · King Abdulaziz University',
      'Advanced Software Engineering (CPIT 603) · King Abdulaziz University',
      'Software Project management (CPIT 330) · King Abdulaziz University',
      'Agile Software Engineering (CPIT 490) · King Abdulaziz University',
      'Senior Project-1 and Senior Project-2 (CPIT 498, CPIT 499) · King Abdulaziz University',
      'Operating Systems · Govt. PG Jehanzeb College, Swat',
      'Networking · Govt. PG Jehanzeb College, Swat',
    ],
    links: {
      orcidUrl: orcid(ORCID.fazal),
      googleScholarUrl: 'https://scholar.google.com/citations?user=HVX9CSIAAAAJ',
      researchGateUrl: 'https://www.researchgate.net/profile/Fazal_Khan12',
    },
    bio: {
      en: blocks(
        'Dr. Fazal Qudus Khan is an Assistant Professor in the Department of Computer and Software Technology, University of Swat. He holds a PhD in Information Technology from the University of Kuala Lumpur, Malaysia (2019), and an MSc in Computer & Network Engineering from Sheffield Hallam University, United Kingdom. He taught at King Abdulaziz University, Jeddah, from 2009 to 2021, where he received the Best Faculty Member Award in seven academic years, and received the University of Swat’s Excellence in Research award in 2021.',
      ),
      ur: blocks(
        'ڈاکٹر فضل قدوس خان جامعہ سوات کے شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی میں اسسٹنٹ پروفیسر ہیں۔ انہوں نے یونیورسٹی آف کوالالمپور، ملائیشیا سے انفارمیشن ٹیکنالوجی میں پی ایچ ڈی (2019) اور شیفیلڈ ہالم یونیورسٹی، برطانیہ سے کمپیوٹر اینڈ نیٹ ورک انجینئرنگ میں ایم ایس سی کی ہے۔ وہ 2009 سے 2021 تک کنگ عبدالعزیز یونیورسٹی، جدہ میں تدریس سے وابستہ رہے جہاں انہیں سات تعلیمی برسوں میں بہترین فیکلٹی ممبر ایوارڈ ملا، اور 2021 میں جامعہ سوات کا ایکسی لینس اِن ریسرچ ایوارڈ حاصل کیا۔',
      ),
    },
    sources: [`CV ${CV.fazal} (media library, about 2021)`, `ORCID ${orcid(ORCID.fazal)} (employments after 2021, awards, works)`],
    needsCheck: [
      'His CV is from about 2021 and not linked from the department page: no "Download CV" link is shown',
      'Course names are reordered as "name (code) · university" from the CV\'s "CPIT 201 (Introduction to Computing)"',
      'The ORCID biography also mentions two provisionally published US patents and roles at the University of Shangla (Additional Registrar, Provost, Director Administration); not added',
    ],
  },
  {
    member: 'kiramat-rahman',
    qualification:
      'Master of Science in Software Engineering, International Islamic University Islamabad, Pakistan (2012); BS (Hons) in Information Technology, University of Malakand, Pakistan (2007)',
    researchInterests: ['Requirements Engineering (RE)', 'Machine Learning (ML)', 'Natural Language Processing (NLP)'],
    experience: [
      { position: 'Assistant Professor', institution: 'University of Swat, Pakistan', startYear: 2018, endYear: 2019, period: 'Oct 2018 – Sep 2019' },
      { position: 'Lecturer in Software Engineering', institution: 'University of Swat, Pakistan', startYear: 2012, endYear: 2018, period: 'Oct 2012 – Oct 2018' },
      { position: 'Project Coordinator', institution: 'Kamaore Development Welfare Organization, Pakistan', startYear: 2012, endYear: 2012, period: 'Jan 2012 – Oct 2012' },
      { position: 'ICT Assistant', institution: 'United Nations World Food Program, Pakistan', startYear: 2010, endYear: 2011, period: 'Sep 2010 – Dec 2011' },
      { position: 'IT officer', institution: 'Kamaore Development Welfare Organization, Pakistan', startYear: 2007, endYear: 2010, period: 'Jul 2007 – Sep 2010' },
    ],
    awards: [{ title: 'HEC scholarship award for Ph.D. studies (2019 – 2023)', awardedBy: 'Higher Education Commission (HEC)', year: 2019, sourceUrl: CV.kiramat }],
    coursesTaught: [
      'Advanced Software Requirements Engineering',
      'Advanced Software Quality Engineering',
      'Software Construction',
      'Software Project Management',
      'Introduction to software development',
      'Software Engineering-I',
      'Software Engineering-II',
      'Software Verification and Validation',
    ],
    links: { cvUrl: CV.kiramat },
    bio: {
      en: blocks(
        'Mr. Kiramat Rahman is an Assistant Professor in the Department of Computer and Software Technology, University of Swat, where he has taught since October 2012. He holds an MS in Software Engineering from International Islamic University, Islamabad, where he also pursued PhD studies in Software Engineering (2019–2024) on an HEC scholarship, on classifying non-functional software requirements with transfer learning. His research interests are requirements engineering, machine learning and natural language processing.',
      ),
      ur: blocks(
        'کرامت رحمان جامعہ سوات کے شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی میں اسسٹنٹ پروفیسر ہیں اور اکتوبر 2012 سے یہاں تدریس کر رہے ہیں۔ انہوں نے انٹرنیشنل اسلامک یونیورسٹی، اسلام آباد سے سافٹ ویئر انجینئرنگ میں ایم ایس کیا، اور وہیں ایچ ای سی کے وظیفے پر سافٹ ویئر انجینئرنگ میں پی ایچ ڈی کی تعلیم (2019–2024) حاصل کی جس کا موضوع ٹرانسفر لرننگ کے ذریعے غیر فعلی سافٹ ویئر ضروریات کی درجہ بندی ہے۔ ان کی تحقیقی دلچسپیاں ریکوائرمنٹس انجینئرنگ، مشین لرننگ اور نیچرل لینگویج پروسیسنگ ہیں۔',
      ),
    },
    sources: [`CV ${CV.kiramat}`],
    needsCheck: [
      'PhD status: the CV dates it Sep 2019 – 2024 but also says "Coursework completed and topic of research has been approved"; the department lists him as "Mr.": confirm whether the PhD is awarded before adding it to the qualification line',
      'His CV ends the Assistant Professor post in Sep 2019 (PhD study); the department lists him as Assistant Professor now',
      'Two ORCID records are his (0000-0001-6017-6647 and 0000-0002-9171-7802, both University of Swat, no works); not linked until he says which one he uses',
    ],
  },
  {
    member: 'muzammil-khan',
    researchInterests: ['Information Science', 'Digital Archives / Libraries', 'Machine Learning', 'Image Processing', 'HCI (Usability)'],
    experience: [
      { position: 'Assistant Professor (TTS)', institution: 'Department of Computer & Software Technology, University of Swat', startYear: 2021, isCurrent: true, period: 'Jan 2021 till to Date' },
      { position: 'Director', institution: 'Directorate of Information Technology, University of Swat', startYear: 2021, endYear: 2022, period: 'Oct 2021 – Oct 2022' },
      { position: 'Assistant Professor (CU-BPS 19)', institution: 'Department of Computer Science, City University of Science & Information Technology', startYear: 2020, endYear: 2021, period: 'Aug 2020 to Jan 2021' },
      { position: 'Assistant Professor (IPFP)', institution: 'Department of Computer & Software Technology, University of Swat', startYear: 2019, endYear: 2020, period: 'Jan 2019 to Jan 2020' },
      { position: 'Assistant Professor (CU-BPS 19)', institution: 'Department of Computer Science, City University of Science & Information Technology', startYear: 2018, endYear: 2019, period: 'May 2018 to Jan 2019' },
      { position: 'Lecturer (BPS-18)', institution: 'Department of Computer & Software Technology, University of Swat', startYear: 2013, endYear: 2018, period: 'Oct 2013 to May 2018' },
      { position: 'Lecturer (BPS-17)', institution: 'Department of Computer Science, Govt. AKL P.G College Matta, Swat', startYear: 2010, endYear: 2013, period: 'Nov 2010 to Oct 2013' },
    ],
    awards: [
      { title: 'Gold Medalist, BS Computer Science (Hons)', awardedBy: 'University of Malakand', year: 2010, sourceUrl: orcid(ORCID.muzammil) },
      { title: 'HEC Travel Grant for oral presentation at ICADL-2015, Seoul, South Korea', awardedBy: 'Higher Education Commission (HEC)', year: 2015, sourceUrl: CV.muzammil },
      { title: 'HEC Travel Grant for oral presentation at IRCDL-2018, Udine, Italy', awardedBy: 'Higher Education Commission (HEC)', year: 2018, sourceUrl: CV.muzammil },
      { title: 'HEC Travel Grant for oral presentation at SETIT 2018, Hammamet, Tunisia', awardedBy: 'Higher Education Commission (HEC)', year: 2018, sourceUrl: CV.muzammil },
    ],
    links: {
      orcidUrl: orcid(ORCID.muzammil),
      googleScholarUrl: 'https://scholar.google.com/citations?user=kGyKJDwAAAAJ',
      researchGateUrl: 'https://www.researchgate.net/profile/Muzammil-Khan-3',
      cvUrl: CV.muzammil,
    },
    bio: {
      en: blocks(
        'Dr. Muzammil Khan is an Assistant Professor in the Department of Computer and Software Technology, University of Swat, and an HEC Approved PhD Supervisor. He holds a PhD in Computer Science from Preston University, Islamabad (2018), with a thesis on text processing techniques for linking news stories for digital preservation, an MPhil from Quaid-i-Azam University and a BS (Hons) from the University of Malakand, where he was a gold medallist. He served as Director of the university’s Directorate of Information Technology (2021–2022).',
      ),
      ur: blocks(
        'ڈاکٹر مزمل خان جامعہ سوات کے شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی میں اسسٹنٹ پروفیسر اور ایچ ای سی سے منظور شدہ پی ایچ ڈی سپروائزر ہیں۔ انہوں نے پریسٹن یونیورسٹی، اسلام آباد سے کمپیوٹر سائنس میں پی ایچ ڈی (2018) کی جس کا مقالہ ڈیجیٹل تحفظ کے لیے خبروں کو باہم مربوط کرنے کی ٹیکسٹ پروسیسنگ تکنیکوں پر تھا، قائداعظم یونیورسٹی سے ایم فل اور یونیورسٹی آف ملاکنڈ سے بی ایس (آنرز) کیا جہاں انہیں طلائی تمغہ ملا۔ وہ جامعہ کے ڈائریکٹوریٹ آف انفارمیشن ٹیکنالوجی کے ڈائریکٹر (2021–2022) رہے۔',
      ),
    },
    sources: [`CV ${CV.muzammil}`, `ORCID ${orcid(ORCID.muzammil)} (keywords, gold medal year, works)`],
    needsCheck: [
      'Research interests are his ORCID keywords (the CV has no interests section)',
      'His CV (Oct 2023) says MS Computer Science Coordinator since Feb 2021; the department page now lists Dr. Kifayat Ullah as MS Coordinator, so it is left out',
    ],
  },
  {
    member: 'usman-ali',
    qualification:
      'PhD Cyber Security, University of Malaya, Malaysia (2024); MS Computer Engineering, NUST, Islamabad, Pakistan (2015); BS Computer Engineering, Ghulam Ishaq Khan Institute, Topi, Pakistan (2011)',
    experience: [
      { position: 'Lecturer', institution: 'Department of Computer and Software Technology (DCST), University of Swat', startYear: 2019, isCurrent: true },
      { position: 'Subject Specialist (SS) IT', institution: 'Elementary and Secondary Education Department, Khyber Pakhtunkhwa', startYear: 2017, endYear: 2020, period: 'Jan 2017 – Feb 2020' },
      { position: 'Lab Engineer', institution: 'GIK Institute of Engineering Sciences and Technology, Pakistan', startYear: 2011, endYear: 2016, period: 'Aug 2011 – Dec 2016' },
    ],
    awards: [
      { title: 'HEC Scholarship for PhD', awardedBy: 'Higher Education Commission (HEC)', sourceUrl: CV.usman },
      { title: 'Prime Minister NICT Scholarship for B.S', sourceUrl: CV.usman },
      { title: 'Secured first position in matriculation', sourceUrl: CV.usman },
    ],
    coursesTaught: [
      'Introduction to Programming Lab using C/C++ · GIK Institute',
      'Object Oriented Programming Lab using Java · GIK Institute',
      'Introduction to Databases Lab using SQL/MySQL and PHP · GIK Institute',
    ],
    links: { orcidUrl: orcid(ORCID.usman), cvUrl: CV.usman },
    bio: {
      en: blocks(
        'Dr. Usman Ali is a Lecturer in the Department of Computer and Software Technology, University of Swat. He holds a PhD in Cyber Security from the University of Malaya, Malaysia (2024), with a thesis on lightweight security schemes for Internet of Things resource-constrained devices, an MS in Computer Engineering from NUST and a BS in Computer Engineering from the Ghulam Ishaq Khan Institute. He previously worked as a Lab Engineer at the GIK Institute (2011–2016) and as Subject Specialist (IT) in the Elementary and Secondary Education Department, Khyber Pakhtunkhwa (2017–2020).',
      ),
      ur: blocks(
        'ڈاکٹر عثمان علی جامعہ سوات کے شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی میں لیکچرر ہیں۔ انہوں نے یونیورسٹی آف ملایا، ملائیشیا سے سائبر سکیورٹی میں پی ایچ ڈی (2024) کی جس کا مقالہ انٹرنیٹ آف تھنگز کے محدود وسائل والے آلات کے لیے ہلکے سکیورٹی طریقوں پر تھا، اور نسٹ سے کمپیوٹر انجینئرنگ میں ایم ایس اور غلام اسحاق خان انسٹی ٹیوٹ سے کمپیوٹر انجینئرنگ میں بی ایس کیا ہے۔ اس سے پہلے وہ جی آئی کے انسٹی ٹیوٹ میں لیب انجینئر (2011–2016) اور محکمۂ ابتدائی و ثانوی تعلیم خیبر پختونخوا میں سبجیکٹ اسپیشلسٹ (آئی ٹی) (2017–2020) رہے۔',
      ),
    },
    sources: [`CV ${CV.usman}`, `ORCID ${orcid(ORCID.usman)} (University of Swat since 2019; one more paper)`],
    needsCheck: [
      'His CV does not list the University of Swat post; ORCID dates it from 2019 while the CV has him at the Education Department until Feb 2020: confirm the joining year',
      'Degree years come from the CV\'s year column (2020–2024, 2012–2015, 2007–2011)',
      'Courses taught at school level (grades 11 and 12) are left out',
      'Course names: the CV writes "C\\C++" and "SQL\\MYSQL"; shown as C/C++ and SQL/MySQL',
    ],
  },
  {
    member: 'umar-ali',
    experience: [
      { position: 'Lecturer', institution: 'University of Swat', startYear: 2010, isCurrent: true, period: 'from 2010 till to date' },
      { position: 'Lecturer', institution: 'University of Malakand, Chakdara, Lower Dir', period: 'One and Half Year' },
      { position: 'Lecturer', institution: 'CECOS University of IT and Emerging Sciences, Peshawar', period: '3 Months' },
    ],
    links: { cvUrl: CV.umar },
    bio: {
      en: blocks(
        'Mr. Umar Ali is a Lecturer in the Department of Computer and Software Technology, University of Swat, where he has taught since 2010. He holds an MS in Computer Science from the Asian Institute of Technology, Thailand (2014–2016), and is a certified CCNA instructor (Cisco Local Academy, University of Peshawar). He previously taught at the University of Malakand and at CECOS University of IT and Emerging Sciences, Peshawar.',
      ),
      ur: blocks(
        'عمر علی جامعہ سوات کے شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی میں لیکچرر ہیں اور 2010 سے یہاں تدریس کر رہے ہیں۔ انہوں نے ایشین انسٹی ٹیوٹ آف ٹیکنالوجی، تھائی لینڈ سے کمپیوٹر سائنس میں ایم ایس (2014–2016) کیا ہے اور سی سی این اے کے سند یافتہ انسٹرکٹر (سسکو لوکل اکیڈمی، پشاور یونیورسٹی) ہیں۔ اس سے پہلے وہ یونیورسٹی آف ملاکنڈ اور سیکوس یونیورسٹی، پشاور میں تدریس کر چکے ہیں۔',
      ),
    },
    sources: [`CV ${CV.umar}`],
    needsCheck: [
      'His CV leaves "Research Interest" empty',
      'The CV table names the AIT degree "M. Phil (18 years)"; the department page says MS Computer Science (kept)',
      'No ORCID record found under his name with the University of Swat',
    ],
  },
  {
    member: 'naeem-ullah',
    qualification: 'Masters of Sciences in Software Engineering, Mälardalen University, Västerås, Sweden; BS in Computer Science (4-year Honors Program), University of Malakand, Pakistan',
    experience: [
      { position: 'Lecturer', institution: 'Department of Computer and Software Technology, University of Swat', isCurrent: true },
      { position: 'Lecturer', institution: 'Department of Computer Science and Software Engineering, CECOS University, Peshawar' },
      { position: 'Systems Developer', institution: 'Nettech Ltd, UK / Islamabad' },
    ],
    links: { cvUrl: CV.naeem },
    bio: {
      en: blocks(
        'Mr. Naeem Ullah is a Lecturer in the Department of Computer and Software Technology, University of Swat. He holds a Master of Science in Software Engineering from Mälardalen University, Västerås, Sweden, and a four-year BS in Computer Science from the University of Malakand. Before teaching he worked as a Systems Developer at Nettech Ltd, and he worked on the University of Swat’s web portal and its examination and admission software.',
      ),
      ur: blocks(
        'نعیم اللہ جامعہ سوات کے شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی میں لیکچرر ہیں۔ انہوں نے مالاردالن یونیورسٹی، واستروس، سویڈن سے سافٹ ویئر انجینئرنگ میں ماسٹر آف سائنس اور یونیورسٹی آف ملاکنڈ سے کمپیوٹر سائنس میں چار سالہ بی ایس کیا ہے۔ تدریس سے پہلے وہ نیٹ ٹیک لمیٹڈ میں سسٹمز ڈیولپر رہے، اور انہوں نے جامعہ سوات کے ویب پورٹل اور امتحانات و داخلہ سافٹ ویئر پر کام کیا۔',
      ),
    },
    sources: [`CV ${CV.naeem}`],
    needsCheck: [
      'His CV gives no dates for any position or degree, so no years of experience are shown',
      'His only listed paper (2016) is a conference paper; nothing added to Publications',
      'No ORCID record found (the "Naeem Ullah" at the University of Swat on ORCID is a Biotechnology student)',
    ],
  },
  {
    member: 'abdul-haq',
    qualification:
      'PhD Computer Science (in progress), University of Swat, Pakistan; MS Information Security, COMSATS University Islamabad, Pakistan (2017); BS Computer Science, University of Malakand, Pakistan (2014)',
    experience: [
      { position: 'Lecturer', institution: 'Department of Computer & Software Technology, University of Swat', startYear: 2025, isCurrent: true, period: 'Sept 2025 – Till Date' },
      { position: 'Biometric Focal Person', institution: 'University of Swat', startYear: 2024, endYear: 2024, period: 'Jan 2024 – Oct 2024' },
      { position: 'In-Charge Dr. Hassan Sher Lab', institution: 'Dr. Hassan Sher Blended Lab, University of Swat', startYear: 2024, endYear: 2024, period: 'Jan 2024 – Oct 2024' },
      { position: 'Semester Coordinator', institution: 'Department of Computer & Software Technology, University of Swat', startYear: 2023, endYear: 2024, period: 'Dec 2023 – Oct 2024' },
      { position: 'Lecturer / Semester Coordinator (contract)', institution: 'University of Swat Shangla Campus', startYear: 2019, endYear: 2023, period: 'Nov 2019 – Dec 2023' },
      { position: 'Visiting Lecturer', institution: 'University of Swat', startYear: 2017, endYear: 2019, period: 'Oct 2017 – Nov 2019' },
      { position: 'Programmer', institution: 'Trillium Information Security Systems, Islamabad', startYear: 2016, endYear: 2017, period: 'Feb 2016 – Mar 2017' },
    ],
    links: { cvUrl: CV.abdulHaq },
    bio: {
      en: blocks(
        'Mr. Abdul Haq has been a Lecturer in the Department of Computer and Software Technology, University of Swat, since September 2025, and is pursuing a PhD in Computer Science at the university. He holds an MS in Information Security from COMSATS University Islamabad (2017) and a BS in Computer Science from the University of Malakand (2014). He previously taught at the University of Swat as a Visiting Lecturer (2017–2019) and as Lecturer and Semester Coordinator at its Shangla Campus (2019–2023).',
      ),
      ur: blocks(
        'عبدالحق ستمبر 2025 سے جامعہ سوات کے شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی میں لیکچرر ہیں اور جامعہ ہی سے کمپیوٹر سائنس میں پی ایچ ڈی کر رہے ہیں۔ انہوں نے کامسیٹس یونیورسٹی اسلام آباد سے انفارمیشن سکیورٹی میں ایم ایس (2017) اور یونیورسٹی آف ملاکنڈ سے کمپیوٹر سائنس میں بی ایس (2014) کیا ہے۔ اس سے پہلے وہ جامعہ سوات میں وزیٹنگ لیکچرر (2017–2019) اور اس کے شانگلہ کیمپس میں لیکچرر اور سمسٹر کوآرڈینیٹر (2019–2023) رہے۔',
      ),
    },
    sources: [`CV ${CV.abdulHaq} (two-column layout read in the PDF's own text order)`],
    needsCheck: ['The two existing publications from his CV have no authors or year and stay drafts', 'No ORCID record found'],
  },
  {
    member: 'fida-hussain',
    sources: ['Department page only'],
    needsCheck: [
      'No CV (the 2017 CV link on the department page is broken) and no matching ORCID record (the "Fida Hussain" at the University of Swat on ORCID is an MPhil scholar in plant science): nothing added, no biography written',
    ],
  },
];

/* ---------- Publications added with the profiles (all drafts until reviewed) ---------- */

export interface DcstProfilePublication {
  /** Faculty member slug. */
  member: string;
  /** Where the entry comes from: the teacher's CV or ORCID record (or a co-author's, for a cross-link). */
  source: string;
  authors: string;
  title: string;
  venue: string;
  year: number;
  details?: string;
  doi?: string;
}

type OrcidEntry = [member: string, orcidId: string, authors: string, title: string, venue: string, year: number, doi: string];

/**
 * Journal articles from 2015 on in each teacher's ORCID record that are not on their profile yet (matched by DOI,
 * then by title, ignoring case, punctuation and small wording differences). Authors, title and journal as ORCID gives them.
 */
const FROM_ORCID: OrcidEntry[] = [
  ["niamat-ullah", "0000-0002-7033-1804", "Niamat Ullah, Kifayat Ullah, S. M. Riazul Islam, Pervaiz Khan, Sana Ullah, Kyung Sup Kwak", "Modeling MAC Protocol Based on Frame Slotted Aloha for Low Energy Critical Infrastructure Sensor Networks", "International Journal of Distributed Sensor Networks", 2015, "10.1155/2015/701418"],
  ["niamat-ullah", "0000-0002-7033-1804", "Pervez Khan, Niamat Ullah, Md. Nasre Alam, Kyung Sup Kwak", "Performance Analysis of WBAN MAC Protocol under Different Access Periods", "International Journal of Distributed Sensor Networks", 2015, "10.1155/2015/102052"],
  ["amjad-ali", "0000-0001-9117-3692", "Fayyaz Ali, Saud Wasly, Amjad Ali, Shahid Iqbal, Asad Masood Khattak, Bashir Hayat, Shah Khalid", "Energy-Efficient Mixed-Criticality Multicore Systems", "IEEE Access", 2026, "10.1109/access.2026.3704317"],
  ["amjad-ali", "0000-0001-9117-3692", "Maryam Azam, Shah Khalid, Sulaiman Almutairi, Hasan Ali Khattak, Abdallah Namoun, Amjad Ali, Hafiz Syed Muhammad Bilal", "Current Trends and Advances in Extractive Text Summarization: A Comprehensive Review", "IEEE Access", 2025, "10.1109/access.2025.3538886"],
  ["amjad-ali", "0000-0001-9117-3692", "Amjad Ali, Saud Wasly, Asad Masood Khattak, Ihsan Ali, Shahid Iqbal, Bashir Hayat", "Performance-Based Scheduling in Distributed Mixed Criticality Systems", "IEEE Access", 2025, "10.1109/access.2025.3571737"],
  ["amjad-ali", "0000-0001-9117-3692", "Amjad Ali, Imran Taj, Shahid Iqbal, Muhammad Fayaz, Asad Masood Khattak, Bashir Hayat", "Mixed Criticality Multicore Compositional Framework", "IEEE Access", 2024, "10.1109/access.2024.3441724"],
  ["amjad-ali", "0000-0001-9117-3692", "Amjad Ali, Shah Zeb, Madallah Alruwaili, Asad Masood Khattak, Bashir Hayat, Ki-Il Kim", "Mixed Criticality Reward-Based Systems Using Resource Reservation", "IEEE Access", 2024, "10.1109/access.2024.3384232"],
  ["amjad-ali", "0000-0001-9117-3692", "Tao Jiang, Jian Ping Li, Amin Ul Haq, Abdus Saboor, Amjad Ali", "A Novel Stacking Approach for Accurate Detection of Fake News", "IEEE Access", 2021, "10.1109/access.2021.3056079"],
  ["amjad-ali", "0000-0001-9117-3692", "Mordecai F. Raji, JianPing Li, Amin Ul Haq, Victor Ejianya, Jalaluddin Khan, Asif Khan, Mudassir Khalil, Amjad Ali, Ghufran A. khan, Mohammad Shahid, Bilal Ahamad, Amit Yadav, Imran Memon", "A New Approach for Enhancing the Services of the 5G Mobile Network and IOT-Related Communication Devices Using Wavelet-OFDM and Its Applications in Healthcare", "Scientific Programming", 2020, "10.1155/2020/3204695"],
  ["amjad-ali", "0000-0001-9117-3692", "Amin Ul Haq, Jian Ping Li, Jalaluddin Khan, Muhammad Hammad Memon, Shah Nazir, Sultan Ahmad, Ghufran Ahmad Khan, Amjad Ali", "Intelligent Machine Learning Approach for Effective Recognition of Diabetes in E-Healthcare Using Clinical Data", "Sensors", 2020, "10.3390/s20092649"],
  ["muzammil-khan", "0000-0003-4656-1041", "Khan, M.; Rani, H.; Ullah, S.; Rahman, A.U.", "A Comprehensive Metadata Framework for Preservation and Accessibility of Digital News and Educational Resource Management", "SN Computer Science", 2025, "10.1007/s42979-025-04000-6"],
  ["muzammil-khan", "0000-0003-4656-1041", "Khan, O.; Ullah, S.; Khan, M.; Chao, H.-C.", "RL-BMAC: An RL-Based MAC Protocol for Performance Optimization in Wireless Sensor Networks", "Information Switzerland", 2025, "10.3390/info16050369"],
  ["muzammil-khan", "0000-0003-4656-1041", "Rahman, N.; Khan, M.; Khan, I.; Khan, J.; Lee, Y.", "Robust ensemble classifier for advanced synthetic aperture radar target classification in diverse operational conditions", "Scientific Reports", 2025, "10.1038/s41598-025-93536-x"],
  ["muzammil-khan", "0000-0003-4656-1041", "Rahman, N.; Khan, M.; Ullah, I.; Kim, D.-H.", "A Novel Lightweight CNN for Constrained IoT Devices: Achieving High Accuracy with Parameter Efficiency on the MSTAR Dataset", "IEEE Access", 2024, "10.1109/access.2024.3487313"],
  ["muzammil-khan", "0000-0003-4656-1041", "Ali, M.; Khan, M.; Alharbi, Y.", "A conditional random field based approach for high-accuracy part-of-speech tagging using language-independent features", "Peerj Computer Science", 2024, "10.7717/peerj-cs.2577"],
  ["muzammil-khan", "0000-0003-4656-1041", "Khan, M.; Zaman, A.; Khan, S.S.; Arshad, M.", "A hybrid approach for automatic segmentation and classification to detect tuberculosis", "Digital Health", 2024, "10.1177/20552076241271869"],
  ["muzammil-khan", "0000-0003-4656-1041", "Khan, M.; Gulan, F.; Arshad, M.; Zaman, A.; Riaz, A.", "Early and late blight disease identification in tomato plants using a neural network-based model to augmenting agricultural productivity", "Science Progress", 2024, "10.1177/00368504241275371"],
  ["muzammil-khan", "0000-0003-4656-1041", "Danyal, M.M.; Khan, S.S.; Khan, M.; Ullah, S.; Mehmood, F.; Ali, I.", "Proposing sentiment analysis model based on BERT and XLNet for movie reviews", "Multimedia Tools and Applications", 2024, "10.1007/s11042-024-18156-5"],
  ["muzammil-khan", "0000-0003-4656-1041", "Danyal, M.M.; Khan, S.S.; Khan, M.; Ullah, S.; Ghaffar, M.B.; Khan, W.", "Sentiment analysis of movie reviews based on NB approaches using TF–IDF and count vectorizer", "Social Network Analysis and Mining", 2024, "10.1007/s13278-024-01250-9"],
  ["fazal-qudus-khan", "0000-0002-4388-9650", "Fazal Qudus Khan, Ibrar Ahmad, Md Aminur Rahman, Suleman Shah, Georgios Tsaramirsis, Shoaib Akhtar", "Navigating Career Pathways, Recent Trends and Geographical Impact on Jobs for Students Studying Artificial Intelligence", "Journal of Information & Knowledge Management", 2026, "10.1142/s0219649226500498"],
  ["fazal-qudus-khan", "0000-0002-4388-9650", "Faris Kateb, Owais Khan, Fazal Qudus Khan", "From Classical to Deep Learning: A Hybrid CNN–Ensemble Framework for Intrusion Detection in Internet of Medical Things", "Computers", 2026, "10.3390/computers15080512"],
  ["fazal-qudus-khan", "0000-0002-4388-9650", "Mushtaq Ali, Muzammil Khan, Huda Alsobhi, Rayed Alakhtar, Fazal Qudus Khan", "A Semi-Automatic Approach to Developing a Large-Scale POS Tagged News Corpus for Urdu, a Low-Resource Language", "Sage Open", 2026, "10.1177/21582440261468849"],
  ["fazal-qudus-khan", "0000-0002-4388-9650", "Yasir Abbas Khan, Faris Kateb, Ateeq Ur Rehman, Atif Sardar Khan, Fazal Qudus Khan, Sadeeq Jan, Ali Naser Alkhathlan", "Enhancing Smart Home Efficiency with Heuristic-Based Energy Optimization", "Computers", 2025, "10.3390/computers14040149"],
  ["fazal-qudus-khan", "0000-0002-4388-9650", "Abdul Latif, Megat F. Zuhairi, Fazal Qudus Khan, Princy Randhawa, Akshet Patel, Rabeh Abbassi", "A Critical Evaluation of Procedural Content Generation Approaches for Digital Twins", "Journal of Sensors", 2022, "10.1155/2022/5629645"],
  ["fazal-qudus-khan", "0000-0002-4388-9650", "Fazal Qudus Khan, Shahrulniza Musa, Georgios Tsaramirsis, Sheikh Tahir Bakhsh", "A study: selection of model metamodel and SPL tools for the verification of software product lines", "International Journal of Information Technology", 2017, "10.1007/s41870-017-0055-2"],
  ["usman-ali", "0000-0003-1983-2563", "Shagari, Nura Modi; Bin Salleh, Rosli; Ahmedy, Ismail; Idris, Mohd Yamani Idna; Murtaza, Ghulam; Ali, Usman; Modi, Salisu", "A two-step clustering to minimize redundant transmission in wireless sensor network using sleep-awake mechanism", "Wireless Networks", 2022, "10.1007/s11276-021-02885-8"],
];

const MODELING_MAC = FROM_ORCID.find(([member, , , title]) => member === 'niamat-ullah' && title.startsWith('Modeling MAC Protocol'));
const URDU_POS_CORPUS = FROM_ORCID.find(([member, , , title]) => member === 'fazal-qudus-khan' && title.startsWith('A Semi-Automatic Approach'));

export const DCST_PROFILE_PUBLICATIONS: DcstProfilePublication[] = [
  ...FROM_ORCID.map(([member, orcidId, authors, title, venue, year, doi]) => ({ member, source: orcid(orcidId), authors, title, venue, year, doi })),

  // 2015-2017 journal articles from the CVs (the first import took 2018 on), as written.
  ...(
    [
      ['S.M. Riazul Islam, Sana Ullah, Jaime Loriet, Niamat Ullah and Kyung Sup Kwak', 'SIR Performance Evaluation of MB-OFDM UWB System with Residual Timing Offset', 'Electronics Letters', 2015],
      ['Niamat Ullah, Prof. Bong Dae Choi and Prof. Kyung Sup Kwak', 'Throughput and delay Analysis of Frame Slotted Aloha based MAC for Low Energy Critical Infrastructure Monitoring Networks', 'Electronics Letters', 2015],
      ['Khan, P., Ullah, N., Ali, F., Ullah, S., Hong, Y.-S., Lee, K.-Y., & Kim, H.', 'Performance Analysis of Different Backoff Algorithms for WBAN-Based Emerging Sensor Networks', 'Sensors', 2017],
      ['Pervez Khan, Niamat Ullah and Hoon Kim', 'WBAN MAC Protocols-- Non-Saturation Modeling and Performance Analysis', 'KSII Transactions on Internet and Information Systems', 2017],
      ['F Ali, SMR Islam, P Khan, D Kwak, N Ullah, SJ Yoo, and KS Kwak', 'Type-2 Fuzzy Ontology-aided Recommendation Systems for IoT-based Healthcare', 'Computer Communications', 2017],
    ] as const
  ).map(([authors, title, venue, year]) => ({ member: 'niamat-ullah', source: CV.niamat, authors, title, venue, year })),
  {
    member: 'kifayat-ullah',
    source: CV.kifayat,
    authors: 'Ibrar Afzal, Arif Iqbal Umar, Kifayat Ullah, Imran Jehangiri',
    title: 'Analyzing Apriori and FP-Growth Algorithm on an Arabic Corpus',
    venue: 'International Journal of Advanced Research in Computer Science and Software Engineering',
    year: 2016,
    details: 'Volume 6 (2016), ISSN: 2277 128X',
  },
  { member: 'amjad-ali', source: CV.amjad, authors: 'Amjad Ali and Kyong Hoon Kim', title: 'Cluster-based multicore real-time mixed-criticality scheduling', venue: 'Journal of Systems Architecture', year: 2017 },

  // Co-authors in the department: the same paper on their profile too.
  {
    member: 'kifayat-ullah',
    source: CV.kifayat,
    authors: 'Niamat Ullah, Kifayat Ullah, S. M. Riazul Islam, Pervaiz Khan, Sana Ullah, and Kyung Sup Kwak',
    title: 'Modeling MAC Protocol Based on Frame Slotted Aloha for Low Energy Critical Infrastructure Sensor Networks',
    venue: 'International Journal of Distributed Sensor Networks',
    year: 2015,
    details: 'Volume 2015 (2015), Article ID 701418',
    doi: '10.1155/2015/701418',
  },
  ...(MODELING_MAC
    ? [{ member: 'sana-ullah', source: orcid(MODELING_MAC[1]), authors: MODELING_MAC[2], title: MODELING_MAC[3], venue: MODELING_MAC[4], year: MODELING_MAC[5], doi: MODELING_MAC[6] }]
    : []),
  {
    member: 'sana-ullah',
    source: CV.niamat,
    authors: 'S.M. Riazul Islam, Sana Ullah, Jaime Loriet, Niamat Ullah and Kyung Sup Kwak',
    title: 'SIR Performance Evaluation of MB-OFDM UWB System with Residual Timing Offset',
    venue: 'Electronics Letters',
    year: 2015,
  },
  ...(URDU_POS_CORPUS
    ? [{ member: 'muzammil-khan', source: orcid(URDU_POS_CORPUS[1]), authors: URDU_POS_CORPUS[2], title: URDU_POS_CORPUS[3], venue: URDU_POS_CORPUS[4], year: URDU_POS_CORPUS[5], doi: URDU_POS_CORPUS[6] }]
    : []),
];

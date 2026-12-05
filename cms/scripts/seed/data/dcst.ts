/**
 * Department of Computer and Software Technology (DCST): achievements, news, labs and publications from official
 * University of Swat sources (December 2026). Applied by ../dcst-content.ts, both by the seed and on its own with
 * `npm run dcst-content`.
 *
 * - Every item links to its source; photos are the university's own, credited "Photo: University of Swat"
 *   (data/photos.ts). Photos the department shared itself (YES Expo 2026, Mr. Inamullah's HEC award) are credited
 *   "Photo: DCST, University of Swat"; the head of the department allowed the students' names to be shown.
 * - Mr. Inamullah's programme and semester, and that the CISCO Lab belongs to DCST, were confirmed by the head of
 *   the department (the posts don't state them). The CISCO plaque in the official photos dates the opening.
 * - Publications are copied from each teacher's CV on uswat.edu.pk as written: authors, title, journal, year and
 *   DOI (impact factors and HEC categories left out). Only line-break hyphens are rejoined; spacing around commas
 *   is tidied when written to Strapi. Journal articles from 2018 on; conference papers, books, theses and papers
 *   under review are not listed. Entries whose CV gives no year are drafts with an empty year, for the
 *   department editor to complete. No CV is published for Dr. Sana Ullah, and Mr. Fida Hussain's (2017) link is
 *   broken; Mr. Naeem Ullah's CV lists nothing from 2018 on.
 * - The Urdu text was written for this release and still needs a native speaker's review.
 */
import { blocks, type Block } from '../lib/blocks';
import type { PhotoKey } from './photos';

export const DCST_SLUG = 'computer-and-software-technology';

const SITE = 'https://uswat.edu.pk';
const UPLOADS = `${SITE}/wp-content/uploads/`;

/* ---------- Achievements ---------- */

export interface DcstAchievement {
  title: string;
  category: 'award' | 'grant' | 'ranking' | 'competition' | 'accreditation' | 'other';
  /** The date of the result or ceremony; the posting date when the post gives no other. */
  date: string;
  summary: string;
  photo?: PhotoKey;
  /** More photos, shown as thumbnails on the achievement and added to the department gallery. */
  photos?: { keys: PhotoKey[]; caption: string; ur: string };
  /**
   * A sentence added after the first release: appended to the summary, also on an entry already in Strapi (once;
   * an entry whose summary already contains it is left alone).
   */
  addition?: { en: string; ur: string };
  source: string;
  ur: { title: string; summary: string };
}

export const DCST_ACHIEVEMENTS: DcstAchievement[] = [
  {
    // Posted 23 June 2026; the post gives no other date for the result.
    title: 'Mr. Inamullah: 1st in Khyber Pakhtunkhwa and joint 2nd in Pakistan in HEC’s NSCT 2026',
    category: 'competition',
    date: '2026-06-23',
    summary:
      'Mr. Inamullah, BS Software Engineering (7th semester at the time), DCST, secured 1st position in Khyber Pakhtunkhwa and joint 2nd position in Pakistan in the Higher Education Commission’s National Skill Competency Test (NSCT) 2026, among 40,784 students from across Pakistan.',
    photo: 'dcstNsct',
    // From the department (December 2026), with its photos; no date or place given, so none is stated.
    addition: {
      en: 'He received an award from HEC for securing 2nd position in Pakistan in the National Skill Competency Test (NSCT) 2026.',
      ur: 'نیشنل اسکل کمپیٹنسی ٹیسٹ (این ایس سی ٹی) 2026 میں پاکستان بھر میں دوسری پوزیشن حاصل کرنے پر انہیں ایچ ای سی کی جانب سے ایوارڈ دیا گیا۔',
    },
    photos: {
      keys: ['dcstInamullahAward1', 'dcstInamullahAward2', 'dcstInamullahAward3', 'dcstInamullahAward4', 'dcstInamullahAward5'],
      caption: 'Mr. Inamullah: HEC award for 2nd position in Pakistan in NSCT 2026',
      ur: 'جناب انعام اللہ: این ایس سی ٹی 2026 میں پاکستان بھر میں دوسری پوزیشن پر ایچ ای سی کا ایوارڈ',
    },
    source: `${SITE}/2026/06/university-of-swat-celebrates-an-extraordinary-milestone-as-mr-inamullah/`,
    ur: {
      title: 'جناب انعام اللہ: ایچ ای سی کے این ایس سی ٹی 2026 میں خیبر پختونخوا میں پہلی اور پاکستان میں مشترکہ دوسری پوزیشن',
      summary:
        'ڈی سی ایس ٹی کے طالب علم جناب انعام اللہ (بی ایس سافٹ ویئر انجینئرنگ، اُس وقت ساتواں سمسٹر) نے ہائر ایجوکیشن کمیشن کے نیشنل اسکل کمپیٹنسی ٹیسٹ (این ایس سی ٹی) 2026 میں پاکستان بھر کے 40,784 طلبہ میں سے خیبر پختونخوا میں پہلی اور پاکستان میں مشترکہ دوسری پوزیشن حاصل کی۔',
    },
  },
  {
    title: 'Prof. Dr. Sanaullah honoured at HEC’s “Recognizing Distinguished Pakistani Researchers and Scientists”',
    category: 'award',
    date: '2026-04-27',
    summary:
      'Prof. Dr. Sanaullah, Chairman of the department, was honoured at the Higher Education Commission’s ceremony “Recognizing Distinguished Pakistani Researchers and Scientists” at KMU Peshawar on 27 April 2026, in recognition of his outstanding research contributions and academic excellence.',
    photo: 'dcstHecResearchers',
    source: `${SITE}/2026/04/recognizing-distinguished-pakistani-researchers-and-scientists/`,
    ur: {
      title: 'پروفیسر ڈاکٹر ثناء اللہ کو ایچ ای سی کی تقریب ”ممتاز پاکستانی محققین و سائنس دانوں کا اعتراف“ میں اعزاز',
      summary:
        'شعبے کے چیئرمین پروفیسر ڈاکٹر ثناء اللہ کو 27 اپریل 2026 کو کے ایم یو پشاور میں ہائر ایجوکیشن کمیشن کی تقریب ”ممتاز پاکستانی محققین و سائنس دانوں کا اعتراف“ میں ان کی نمایاں تحقیقی خدمات اور علمی فضیلت کے اعتراف میں اعزاز سے نوازا گیا۔',
    },
  },
];

/* ---------- News ---------- */

export interface DcstPost {
  slug: string;
  title: string;
  category: 'news' | 'announcement' | 'event';
  date: string;
  excerpt: string;
  content: Block[];
  /** The official post; none for news the department sent itself. */
  source?: string;
  cover?: PhotoKey;
  /** More photos from the same post, after the cover. */
  gallery?: PhotoKey[];
  /** Images shown in full on the post (e.g. a poster). */
  attachments?: PhotoKey[];
  /** The photo added to the department gallery (its own shape); default: the cover. */
  galleryPhoto?: PhotoKey;
  /** Events: days at midnight Pakistan time (the day is known, not the time). */
  event?: { start: string; end?: string; location: string; locationUr: string };
  ur: { title: string; excerpt: string };
}

export const DCST_POSTS: DcstPost[] = [
  {
    slug: 'inamullah-nsct-2026-first-in-khyber-pakhtunkhwa',
    title: 'DCST’s Inamullah 1st in Khyber Pakhtunkhwa, joint 2nd in Pakistan in HEC’s NSCT 2026',
    category: 'news',
    date: '2026-06-23',
    excerpt:
      'Mr. Inamullah, a BS Software Engineering student of the Department of Computer and Software Technology, topped Khyber Pakhtunkhwa and placed joint 2nd in Pakistan among 40,784 candidates in HEC’s National Skill Competency Test 2026.',
    content: blocks(
      'Mr. Inamullah, BS Software Engineering (7th semester at the time), Department of Computer and Software Technology (DCST), secured 1st position in Khyber Pakhtunkhwa and joint 2nd position in Pakistan in the Higher Education Commission (HEC) National Skill Competency Test (NSCT) 2026. 40,784 students from across Pakistan took part in the test.',
      'The University called the result a reflection of his hard work, determination and commitment to learning, and of the teaching and mentorship at the University of Swat.',
      'On behalf of the Vice Chancellor, Prof. Dr. Muhammad Qasim, the faculty, administrative staff and students congratulated Mr. Inamullah and wished him continued success.',
    ),
    source: `${SITE}/2026/06/university-of-swat-celebrates-an-extraordinary-milestone-as-mr-inamullah/`,
    cover: 'dcstNsctCover',
    ur: {
      title: 'ڈی سی ایس ٹی کے انعام اللہ ایچ ای سی کے این ایس سی ٹی 2026 میں خیبر پختونخوا میں اوّل، پاکستان میں مشترکہ دوم',
      excerpt:
        'شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی کے بی ایس سافٹ ویئر انجینئرنگ کے طالب علم جناب انعام اللہ نے ایچ ای سی کے نیشنل اسکل کمپیٹنسی ٹیسٹ 2026 میں 40,784 امیدواروں میں خیبر پختونخوا میں پہلی اور پاکستان میں مشترکہ دوسری پوزیشن حاصل کی۔',
    },
  },
  {
    // The post gives no dates for the visit and names no companies, so neither is added.
    slug: 'dcst-7th-semester-industrial-visit-lahore',
    title: 'Industrial visit to Lahore of 7th-semester students of DCST',
    category: 'news',
    date: '2025-01-20',
    excerpt:
      'The department took its 7th-semester students on an industrial visit to Lahore, where they met industry professionals and learned about current technologies and trends in computing.',
    content: blocks(
      'The Department of Computer and Software Technology organized an industrial visit to Lahore for its 7th-semester students, giving them a first-hand look at how computer science is applied in industry.',
      'During the visit the students talked with industry professionals, learned about current technologies and trends, and gained a better understanding of the computing sector.',
      'Students and faculty thanked the then Vice Chancellor, Prof. Dr. Hassan Sher, for supporting the visit.',
    ),
    source: `${SITE}/2025/01/industrial-visit-to-lahore-of-7th-semester-students-of-dcst/`,
    cover: 'dcstLahoreVisit',
    gallery: ['dcstLahoreVisitTalk', 'dcstLahoreVisitStudents'],
    ur: {
      title: 'ڈی سی ایس ٹی کے ساتویں سمسٹر کے طلبہ کا لاہور کا صنعتی دورہ',
      excerpt:
        'شعبے نے ساتویں سمسٹر کے طلبہ کے لیے لاہور کا صنعتی دورہ منعقد کیا، جہاں انہوں نے صنعت کے ماہرین سے ملاقات کی اور کمپیوٹنگ کی موجودہ ٹیکنالوجیز اور رجحانات کے بارے میں جانا۔',
    },
  },
  {
    // From the department's poster (December 2026). Only the three team members it names are named; no award is
    // claimed. The poster's photos also show people who are not named, so the alt text names nobody.
    slug: 'dcst-students-yes-expo-2026',
    title: 'DCST students represent the University of Swat at YES Expo 2026',
    category: 'event',
    date: '2026-10-20',
    event: {
      start: '2026-10-20T00:00:00+05:00',
      end: '2026-10-22T00:00:00+05:00',
      location: 'Bahria University, Islamabad',
      locationUr: 'بحریہ یونیورسٹی، اسلام آباد',
    },
    excerpt:
      'A team of students from the Department of Computer and Software Technology represented the University of Swat at the Young CEOs, Entrepreneurs & Innovators Summit, Expo & Awards 2026 (YES Expo 2026), held on 20–22 October 2026 at Bahria University Islamabad.',
    content: blocks(
      'Students of the Department of Computer and Software Technology (DCST) represented the University of Swat at the Young CEOs, Entrepreneurs & Innovators Summit, Expo & Awards 2026 (YES Expo 2026), held from 20 to 22 October 2026 at Bahria University Islamabad.',
      'The team: Subhan Ullah (Team Leader), Jibran Khan (BS Computer Science, 7th semester) and Waqas Ahmad (BS Computer Science, 7th semester).',
      'The department’s poster, with photos from the expo, is shown below.',
    ),
    cover: 'dcstYesExpoCover',
    galleryPhoto: 'dcstYesExpoTeam',
    attachments: ['dcstYesExpoPoster'],
    ur: {
      title: 'ڈی سی ایس ٹی کے طلبہ نے یس ایکسپو 2026 میں جامعہ سوات کی نمائندگی کی',
      excerpt:
        'شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی کے طلبہ کی ٹیم نے 20 تا 22 اکتوبر 2026 کو بحریہ یونیورسٹی اسلام آباد میں منعقدہ ینگ سی ای اوز، انٹرپرینیورز اینڈ انوویٹرز سمٹ، ایکسپو اینڈ ایوارڈز 2026 (یس ایکسپو 2026) میں جامعہ سوات کی نمائندگی کی۔',
    },
  },
];

/* ---------- Labs ---------- */

export interface DcstLab {
  name: string;
  state: 'operational' | 'under_establishment' | 'planned';
  summary: string;
  description: Block[];
  inauguratedOn?: string;
  /** The first is the card image; all are shown in the lab's gallery. */
  photos: PhotoKey[];
  source: string;
  status: 'published' | 'draft';
  ur: { name: string; summary: string; description: Block[] };
}

export const DCST_LABS: DcstLab[] = [
  {
    name: 'CISCO Lab',
    state: 'operational',
    // The post (30 October 2023) says "recently"; the plaque in its photos is dated 27 October 2023.
    inauguratedOn: '2023-10-27',
    summary:
      'The department’s CISCO Lab on the Main Campus, inaugurated on 27 October 2023 by the Chief Guest, Mr. Arshad Khan, Secretary of the Higher Education Department, Khyber Pakhtunkhwa. It was set up to give students access to up-to-date technology and learning resources.',
    description: blocks(
      'The CISCO Lab was inaugurated on the Main Campus with Mr. Arshad Khan, Secretary of the Higher Education Department, Khyber Pakhtunkhwa, as Chief Guest, accompanied by the then Vice Chancellor, Prof. Dr. Hassan Sher. The inauguration plaque is dated 27 October 2023.',
      'The University introduced the lab to give its students access to top-tier educational resources and to improve how they learn. At the opening, the Secretary stressed the importance of digital connectivity in education and of teaching Artificial Intelligence.',
    ),
    photos: ['dcstCiscoRibbon', 'dcstCiscoPlaque', 'dcstCiscoShield', 'dcstCiscoGroup'],
    source: `${SITE}/2023/10/cisco-lab-inauguration/`,
    status: 'published',
    ur: {
      name: 'سسکو لیب',
      summary:
        'مین کیمپس میں شعبے کی سسکو لیب، جس کا افتتاح 27 اکتوبر 2023 کو مہمانِ خصوصی جناب ارشد خان، سیکرٹری محکمۂ اعلیٰ تعلیم خیبر پختونخوا نے کیا۔ اسے طلبہ کو جدید ٹیکنالوجی اور تعلیمی وسائل تک رسائی دینے کے لیے قائم کیا گیا۔',
      description: blocks(
        'سسکو لیب کا افتتاح مین کیمپس میں ہوا۔ مہمانِ خصوصی جناب ارشد خان، سیکرٹری محکمۂ اعلیٰ تعلیم خیبر پختونخوا تھے، اور اُس وقت کے وائس چانسلر پروفیسر ڈاکٹر حسن شیر ان کے ہمراہ تھے۔ افتتاحی تختی پر 27 اکتوبر 2023 کی تاریخ درج ہے۔',
        'جامعہ نے یہ لیب اس لیے قائم کی کہ طلبہ کو اعلیٰ معیار کے تعلیمی وسائل میسر ہوں اور ان کے سیکھنے کا عمل بہتر ہو۔ افتتاح کے موقع پر سیکرٹری صاحب نے تعلیم میں ڈیجیٹل رابطے اور مصنوعی ذہانت کی تدریس کی اہمیت پر زور دیا۔',
      ),
    },
  },
  {
    // Draft until the head of department confirms it. Only fact: the April 2020 tender (its PDFs are offline).
    name: 'DCST Computer Lab',
    state: 'under_establishment',
    summary:
      'A computer lab at the Department of Computer and Software Technology, for which the University invited tenders for IT equipment in April 2020.',
    description: blocks(
      'EDITOR NOTE (remove before publishing): confirm the lab’s current status with the head of department. The only official source is the tender notice of 29 April 2020, whose documents are no longer online. Add capacity, equipment or a photo only from an official source.',
    ),
    photos: [],
    source: `${SITE}/2020/04/tender-notice/`,
    status: 'draft',
    ur: {
      name: 'ڈی سی ایس ٹی کمپیوٹر لیب',
      summary: 'شعبۂ کمپیوٹر اینڈ سافٹ ویئر ٹیکنالوجی کی کمپیوٹر لیب، جس کے آئی ٹی آلات کے لیے جامعہ نے اپریل 2020 میں ٹینڈر طلب کیے۔',
      description: blocks('ایڈیٹر کے لیے نوٹ (شائع کرنے سے پہلے ہٹا دیں): لیب کی موجودہ حیثیت کی تصدیق صدرِ شعبہ سے کریں۔'),
    },
  },
];

/* ---------- Publications ---------- */

export interface DcstPublication {
  /** Faculty member slug. */
  member: string;
  /** The CV the entry is copied from. */
  cv: string;
  authors: string;
  title: string;
  venue?: string;
  year?: number;
  details?: string;
  doi?: string;
  /** Drafts: no year in the CV, or (web crawling paper) the two CVs name different journals. */
  status: 'published' | 'draft';
}

type Entry = [authors: string, title: string, venue: string | undefined, year: number | undefined, details?: string, doi?: string];

const from =
  (member: string, cv: string, status: 'published' | 'draft' = 'published') =>
  (entries: Entry[]): DcstPublication[] =>
    entries.map(([authors, title, venue, year, details, doi]) => ({ member, cv, authors, title, venue, year, details, doi, status }));

const CV_NIAMAT = `${UPLOADS}2025/09/Dr.-Niamat-Ullah-CV.pdf`;
const CV_KIFAYAT = `${UPLOADS}2024/04/kifayat-CV.pdf`;
const CV_KIRAMAT = `${UPLOADS}2024/04/Kiramat_Rahman-CV.pdf`;
const CV_MUZAMMIL = `${UPLOADS}2024/03/Muzammil_CV-PhD-Updated-October-2023.pdf`;
const CV_USMAN = `${UPLOADS}2024/04/Usman-CV2.pdf`;
/** Not linked from the department page; in the uswat.edu.pk media library, with his DCST e-mail. */
const CV_AMJAD = `${UPLOADS}2024/03/amjad-Dr.pdf`;
/** Not linked from the department page; in the uswat.edu.pk media library (written about 2021). */
const CV_FAZAL = `${UPLOADS}2019/09/fazal-cv.pdf`;
const CV_UMAR = `${UPLOADS}2024/04/Umar-ali-Curriculum-ViteaFinal.pdf`;
const CV_ABDUL_HAQ = `${UPLOADS}2025/09/Abdul-Haq-CV.pdf`;
const CMC = 'CMC-Computers, Materials & Continua';
const NO_AUTHORS = '[Authors not listed in the CV]';

/** The "Smart algorithmic based web crawling…" paper: each CV names a different journal. Drafts to check. */
export const DCST_WEB_CRAWLING_TITLE = 'Smart algorithmic based web crawling';

export const DCST_PUBLICATIONS: DcstPublication[] = [
  // Dr. Niamat Ullah (CV items 17–36)
  ...from('niamat-ullah', CV_NIAMAT)([
    ['Khan, Ahmad & ur Rehman, Zia & Arfan Jaffar, Muhammad & Ullah, Javid & Din, Ahmad & Ali, Akbar & Ullah, Niamat', 'Color image segmentation using genetic algorithm with aggregation-based clustering validity index (CVI)', 'Signal, Image and Video Processing', 2019],
    ['S. Ali, N. Ullah, M. F. Abrar, M. F. Majeed, M. A. Umar and J. Huang', 'Barriers to Software Outsourcing Partnership Formation: An Exploratory Analysis', 'IEEE Access', 2019],
    ['S. Ali, N. Ullah, M. F. Abrar, Z. Yang and J. Huang', 'Fuzzy multi-criteria decision-making approach for measuring the possibility of Cloud adoption for software testing', 'Journal of Scientific Programming', 2020],
    ['S. Rahman, F. Masood, W. U. Khan, N. Ullah, F. Q. Khan, S. Jan and M.. Ashraf', 'A Novel Approach of Image Stegnography for secure communication based on LSB substitution technique', 'Journal of Computers , Material and Continua', 2020],
    ['M. F. Abrar, M. Sohail, S. Ali, N. Rashid and N. Ullah', 'De-Motivators for the Adoption of Agile Methodologies for Large Scale Software Development Teams: An SLR From Management Perspective', 'Journal of Software: Evolution and Process', 2020],
    ['S. Khusro, I. Khan, N. Ullah and S. Khan', 'AutoLog: Towards the Design of a Vehicular Lifelogging Framework for Capturing, Storing, and Visualizing LifeBits', 'IEEE Access', 2020],
    ['S. Jan, O. B. Tauqeer, F. Q. Khan, G. Tsaramirsis, A. Ahmad, I. Ahmad, I. Maqsood, and N. Ullah', 'A Framework for Systematic Classification of Assets for Security Testing', 'Journal of Computers , Material and Continua', 2020],
    ['I. Ali, N. Ullah, R. K. Lohano, W. He and Y. Chen', 'An Efficient and Provably Secure Conditional Privacy-Preserving Authentication for Vehicle-To-Vehicle Communication in VANETs', 'IEEE Transactions on Vehicular Technology', 2021],
    ['M. Awan, N. Ullah, S. Ali, I. A. Abbasi, M. S. Hassan, H. Khattak, J. Huang', 'An Empirical Investigation of the Challenges of Cloud-Based ERP Adoption in Pakistani SMEs', 'Scientific Programming', 2021, 'vol.2021, Article ID 5547237, 8 pages', '10.1155/2021/5547237'],
    ['I. Ali, N. Ullah, M. Afzal, W. He and Y. Chen', 'Bilinear Pairing-Based Hybrid Signcryption for Secure Heterogeneous Vehicular Communications', 'IEEE Transactions on Vehicular Technology', 2021],
    ['M. Umair, I. Alam, A. Khan, I. Khan, N. Ullah, and M. Y. Momand', 'N-GPETS: Neural Attention Graph-Based Pre-Trained Statistical Model for Extractive Text Summarization', 'Hindawi, Computational Intelligence and Neuroscience', 2022, 'Volume 2022', '10.1155/2022/6241373'],
    ['R. Zarin, N. Ullah, A. Khan, and U. W. Humphries', 'A numerical study of a new non-linear fractal fractional mathematical model of malicious code propagation in wireless sensor networks', 'Computers and Security', 2023, 'volume 135, September 2023'],
  ]),
  ...from('niamat-ullah', CV_NIAMAT, 'draft')([
    ['F. Q. Khan, N. Ullah, G. Tsaramirsis, A. Ahmad and S. Jan', 'Smart algorithmic based web crawling and scrapping with template auto update capabilities', 'Springer Journal of Multimedia Technologies', 2020],
    ['T. Rahman, , F. Khan, I. Khan, N. Ullah, M. M. Althobaiti and F. Alasseri', 'NOMA and OMA based Massive MIMO and Clustering Algorithms for Beyond 5G IoT Networks', 'Wireless Communication and Mobile Computing', undefined],
    ['A. Ali, N. Ayub, M. Shiraz, N. Ullah, A. Ghani, A. Qureshi', 'Traffic Efficiency Models for Urban Traffic Management using Mobile Crowd Sensing: A Survey', 'Sustainability MDPI', undefined],
    ['M. D. A. Awan, S. Ali, A. Samad, N. Iqbal, M. M. S. Missen and N. Ullah', 'Sentence Classification Using N-Grams in Urdu Language Text', 'Scientific Programming', undefined],
    ['M. Shabir, N. Islam, N. Ullah, A. Rahman, H. Hussain and K. Ullah', 'Pashto Character Recognition for Low Recourse Devices in Unconstraint Environment', 'International Journal of Computational Intelligence in Control', undefined],
    ['I. Ullah, H. Hussain, S. Rahman, A. Rahman, M. Shabir, N. Ullah and K. Ullah', 'Using K-Means, LOF, and CBLOF as Prediction Tools', 'International Journal of Computational Intelligence in Control', undefined],
    ['Najib Ullah, M. I. Mohmand, K. Ullah, M. S. M. Gismalla, S. U. Khan and N. Ullah', 'Diabetic Retinopathy Detection Using Genetic Algorithm-Based CNN Features and Error Correction Output Code SVM Framework Classification Model', 'Wireless Communications and Mobile Computing', undefined],
    ['I. Ali, Y. Chen, J. Li, A. Wakeel, C. Pan and N. Ullah', 'Efficient Offline/Online Heterogeneous-Aggregated Signcryption Protocol for Edge Computing-Based Internet of Vehicles', 'IEEE Transactions on Intelligent Transportation Systems', undefined, undefined, '10.1109/TITS.2023.3296974'],
  ]),

  // Dr. Kifayat Ullah
  ...from('kifayat-ullah', CV_KIFAYAT)([
    ['Muzammil Khan , Kifayat Ullah, Yasser Alharbi, Ali Alferaidi, Talal Saad Alharbi, Kusum Yadav, Naif Alsharabi and Aakash Ahmad', 'Understanding the Research Challenges in Low-Resource Language and Linking Bilingual News Articles in Multilingual News Archive', 'Appl. Sci.', 2023, '13, 8566', '10.3390/app13158566'],
    ['Kifayat Ullah , Anwar Rashad , Muzammil Khan ,Yazeed Ghadi , Hanan Aljuaid , and Zubair Nawaz', 'A Deep Neural Network-Based Approach for Sentiment Analysis of Movie Reviews', 'Complexity', 2022, 'Volume 2022, Article ID 5217491, 9 pages', '10.1155/2022/5217491'],
    ['Zeng Chen ,Sangeen Khan, Muhammad Abbas, Shah Nazir , and Kifayat Ullah', 'Enhancing Healthcare through Detection and Prevention of COVID-19 Using Internet of Things and Mobile Application', 'Mobile Information Systems', 2021, 'Volume 2021, Article ID 5291685, 11 pages', '10.1155/2021/5291685'],
    ['Sarwar Shah Khan, Muzammil Khan ,Yasser Alharbi ,Usman Haider,Kifayat Ullah, and Shahab Haider', 'Hybrid Sharpening Transformation Approach for Multifocus Image Fusion Using Medical and Nonmedical Images', 'Journal of Healthcare Engineering', 2021, 'Volume 2021', '10.1155/2021/7000991'],
    ['Irfan Ullah, Hameed Hussain, Shahid Rahman, Afzal Rahman, Muhammad Shabir, Niamat Ullah, Kifayat Ullah', 'Using K-Means, LOF, and CBLOF as Prediction Tools', 'International Journal of Computational Intelligence in Control', 2021, 'Vol. 13, June 2021'],
    ['A. Oluwasanmi, E. Frimpong, M. U. Aftab, E. Y. Baagyere, Z. Qin and K. Ullah', 'Fully Convolutional CaptionNet: Siamese Difference Captioning Attention Model', 'IEEE Access', 2019, 'vol. 7, pp. 175929-175939', '10.1109/ACCESS.2019.2957513'],
  ]),
  ...from('kifayat-ullah', CV_KIFAYAT, 'draft')([
    ['Najib Ullah, Muhammad Ismail Mohmand, Kifayat Ullah, M.S.M Gismalla, Liaqat Ali, Shafqat Ullah Khan, and Niamat Ullah', 'Diabetic Retinopathy Detection using Genetic Algorithm-based CNN Features and Error Correction Output Code SVM Framework Classification Model', 'Wireless Communications and Mobile Computing', undefined],
    ['Asif Hussain, Muzammil Khan, Kifayat Ullah', "Student's performance prediction model and affecting factors using classification techniques", 'Education and Information Technologies', undefined, undefined, '10.1007/s10639-022-10988-8'],
    ['Sarwar Shah Khan, Muzammil Khan, Yasser Alharbi and Kifayat Ullah', 'Visual Features Comparison of Smartphone and Tablet in Visual Mobile Data Minig Framework', 'International Journal of Computer Science and Network Security', undefined],
    ['Muzammil Khan , Sarwar Shah Khan , Kifayat Ullah and Ghufran Ullah', 'Evalauating Interactive Visualization Techniques on Small Touch Screen Devices', 'International Journal of Grid and Distributed Computing', undefined],
    ['Tayyba Bibi,Faisal Bahadur, Arif Iqbal Umar, Mohammad Abrar Khan, Miraj Gul, and Kifayat Ullah', 'Tuning Frequency Based Thread Pool System for High I/O Intensity Requests', 'International Journal of Computer Science and Information Security', undefined],
  ]),

  // Mr. Kiramat Rahman (author lists exactly as in his CV)
  ...from('kiramat-rahman', CV_KIRAMAT)([
    ['Kiramat Rahman / Ghani, Anwar / Misra, Sanjay / Rahman, Arif', 'A deep learning framework for non-functional requirement classification', 'Scientific Reports', 2024, 'Vol. 14, No. 1, Springer Science and Business Media LLC'],
    ['Kiramat Rahman Ghani, Anwar Alzahrani, Abdulrahman Tariq, Muhammad Usman Rahman, Arif Ur.', 'Pre-Trained Model-Based NFR Classification: Overcoming Limited Data Challenges', 'IEEE Access', 2023, '11. 81787-81802', '10.1109/ACCESS.2023.3301725'],
  ]),

  // Dr. Muzammil Khan (his CV abbreviates long author lists with "...")
  ...from('muzammil-khan', CV_MUZAMMIL)([
    ['M Khan, K Ullah, Y Alharbi, A Alferaidi, TS Alharbi, K Yadav, N Alsharabi, ...', 'Understanding Research Challenges in Low-Resource Language and Linking Bilingual News Articles in Multilingual News Archive', 'Applied Sciences', 2023, '13 (15), 8566'],
    ['SS Khan, M Khan, Y Alharbi', 'Fast Local Laplacian Filter Based on Modified Laplacian through Bilateral Filter for Coronary Angiography Medical Imaging Enhancement', 'Algorithms', 2023, '16 (12), 531'],
    ['MM Daniyal, SS Khan, M Khan, BG Muhammad, B Khan, M Arshad', 'Sentiment Analysis Based on Performance of Linear Support Vector Machine and Multinomial Naïve Bayes Using Movie Reviews with Baseline Techniques', 'Journal on Big Data', 2023, '5 (1), 1–18'],
    ['S Hussain, S Haider, S Maqsood, R Damasevicius, M Khan, R Maskelinas, ...', 'ETISTP: an enhanced model for brain tumor identification and survival time prediction', 'Diagnostics', 2023, '13 (8), MDPI'],
    ['M Khan, SS Khan, Y Alharbi, A Alferaidi, TS Alharbi, K Yadav', 'Metadata for Efficient Management of Digital News Articles in Multilingual News Archives', 'Sage Open', 2023, '13 (3)'],
    ['M Khan, SS Khan, Y Alharbi, A Alferaidi, TS Alharbi, K Yadav', 'The Role of Transliterated Words in Linking Bilingual News Articles in an Archive', 'Applied Sciences', 2023, '13 (7), 4435'],
    ['M Khan, SS Khan, A Ahmad, AU Rahman', 'The role of news title for linking during preservation process in digital archives', 'Library Hi Tech', 2022, '40 (5), 1359-1383'],
    ['A Hussain, M Khan, K Ullah', "Student's performance prediction model and affecting factors using classification techniques", 'Education and Information Technologies', 2022, '27 (6), 8841-8858'],
    ['SS Khan, M Khan, S Haider, R Damasevicius', 'Hyperspectral image classification using NRS with different distance measurement techniques', 'Multimedia Tools and Applications', 2022, '81 (17), 24869-24885'],
    ['K Ullah, A Rashad, M Khan, Y Ghadi, H Aljuaid, Z Nawaz', 'A Deep Neural Network-Based Approach for Sentiment Analysis of Movie Reviews', 'Complexity', 2022],
    ['M Khan, A Ali, Y Alharbi', 'Predicting and preventing crime: A crime prediction model using san francisco crime data by classification techniques', 'Complexity', 2022],
    ['M Khan, AU Rahman, A Ahmad, SS Khan', 'A content-based technique for linking dual language news articles in an archive', 'Journal of Information Science', 2022, '48 (1), 57-70'],
    ['SS Khan, M Khan, Y Alharbi, U Haider, K Ullah, S Haider', 'Hybrid Sharpening Transformation Approach for Multifocus Image Fusion Using Medical and Nonmedical Images', 'Journal of Healthcare Engineering', 2021],
    ['MF Abrar, S Ali, MF Majeed, S Khan, M Khan, H Ullah, MA Khan, ...', 'A framework for modeling structural association among De-Motivators of scaling agile', 'Journal of Software: Evolution and Process', 2021, '33 (8), e2366'],
    ['M Khan, MS Khan, Y Alharbi', 'Text mining challenges and applications--a comprehensive review', 'IJCSNS', 2020, '20 (12), 138'],
    ['H Gul, G Ullah, M Khan, Y Khan', 'EERBCR: Energy-efficient regional based cooperative routing protocol for underwater sensor networks with sink mobility', 'Journal of Ambient Intelligence and Humanized Computing', 2020, '1-13'],
    ['SS Khan, Q Ran, M Khan', 'Image pan-sharpening using enhancement based approaches in remote sensing', 'Multimedia Tools and Applications', 2020, '79, 32791-32805'],
    ['A Ahmad, A Ullah, C Feng, M Khan, S Ashraf, M Adnan, S Nazir, HU Khan', 'Towards an improved energy efficient and end-to-end secure protocol for iot healthcare applications', 'Security and Communication Networks', 2020, '2020, 1-10'],
    ['B Khan, R Naseem, M Binsawad, M Khan, A Ahmad', 'Software Cost Estimation Using Flower Pollination Algorithm', 'Journal of Internet Technology', 2020, '21 (5), 1243-1251'],
    ['A Ahmad, C Feng, M Khan, A Khan, A Ullah, S Nazir, A Tahir', 'A systematic literature review on using machine learning algorithms for software requirements identification on stack overflow', 'Security and Communication Networks', 2020, '2020, 1-19'],
    ['SS Khan, Q Ran, M Khan, M Zhang', 'Hyperspectral image classification using nearest regularized subspace with Manhattan distance', 'Journal of Applied Remote Sensing', 2020, '14 (3), 032604-032604'],
    ['SS Khan, M Khan, Y Alharbi, K Ullah', 'Visual Features Comparison of Smartphone and Tablet in Visual Mobile Data Mining Framework', 'IJCSNS', 2020, '20 (5), 44'],
    ['C Feng, M Khan, AU Rahman, A Ahmad', 'News recommendation systems-accomplishments, challenges & future directions', 'IEEE Access', 2020, '8, 16702-16725'],
    ['SS Khan, M Khan, Y Alharbi', 'Multi Focus Image Fusion using Image Enhancement Techniques with Wavelet Transformation', 'International Journal of Advanced Computer Science and Applications (IJACSA ...', 2020],
    ['M Khan, SS Khan, K Ullah, G Ullah', 'Evaluating Interactive Visualization Techniques on Small Touch Screen Devices', 'International Journal of Grid and Distributed Computing', 2019, '12 (02), 31-48'],
    ['H Ali, MNM Salleh, K Hussain, A Ahmad, A Ullah, A Muhammad, ...', 'A review on data preprocessing methods for class imbalance problem', 'International Journal of Engineering & Technology', 2019, '8 (3), 390-397'],
    ['R Afridi, Z Iqbal, M Khan, A Ahmad, R Naseem', 'Fetal Heart Rate Classification and Comparative Analysis Using Cardiotocography Data and Known Classifiers', 'International Journal of Grid and Distributed Computing', 2019, '12 (01), 31-42'],
    ['M Khan, AU Rahman', 'A Systematic Approach towards Web Preservation', 'Information Technology and Libraries', 2019, '38 (1), 71-90'],
    ['SS Khan, M Khan, Q Ran, and, R Naseem', 'Challenges in Opinion Mining, Comprehensive Review', 'A Science and Technology Journal (Ciencia e Tecnica Vitivinicola)', 2018, '33 (11 ...'],
  ]),

  // Dr. Usman Ali ("184" in the first title is in his CV)
  ...from('usman-ali', CV_USMAN)([
    ['Usman Ali, Mohd Yamani Idna Idris, Jaroslav Frnda, Mohamad Nizam Bin Ayub, Muhammad Asghar Khan, Nauman Khan, T. Rehannara Beegum, and Ahmed Abdulhadi Jasim', 'Enhanced Lightweight and Secure Certificateless Authentication 184 Scheme (ELWSCAS) for Internet of Things Environment', 'Internet of Things', 2023, 'Vol. 24 pp. 100923', '10.1016/j.iot.2023.100923'],
    ['Usman Ali, Mohd Yamani Idna Idris, Jaroslav Frnda, Mohamad Nizam Bin Ayub, Roobaea Alroobaea, Fahad Almansour, Nura Modi Shagari, Insaf Ullah, and Ihsan Ali', 'Hyper elliptic curve based certificateless signcryption scheme for secure IIoT communications', 'CMC-Computers Materials & Continua', 2022, '71, no. 2 (2022): 2515-2532', '10.32604/cmc.2022.019800'],
    ['Usman Ali, Mohd Yamani Idna Bin Idris, Mohamad Nizam Bin Ayub, Insaf Ullah, Ihsan Ali, Tarak Nandy, Muktar Yahuza, and Nauman Khan', 'RFID authentication scheme based on hyperelliptic curve signcryption', 'IEEE Access', 2021, 'vol. 9 pp. 49942-49959', '10.1109/ACCESS.2021.3069429'],
  ]),

  // Dr. Amjad Ali ("Selected Research Publications")
  ...from('amjad-ali', CV_AMJAD)([
    ['Amjad Ali et al.', 'Toward energy-efficient data management design for sustainable cities and societies', 'Transactions on Emerging Telecommunications Technologies', 2019],
    ['Amjad Ali et al.', 'Creating sentiment lexicon for sentiment analysis in Urdu: The case of a resource-poor language', 'Expert Syst. J. Knowl. Eng.', 2019],
    ['Amjad Ali et al.', 'Secured Internet of Things by Fixed-Priority Compositional Real-Time Mixed-Criticality Scheduling', 'International Journal of Grid and Distributed Computing', 2020],
    ['Amjad Ali et al.', 'Overhead Based Cluster Scheduling of Mixed-Criticality Systems on Multicore Platform', 'IEEE Access', 2023],
  ]),

  // Dr. Fazal Qudus Khan (HEC recognized journals 1–25, then item 31 of "other referred journals")
  ...from('fazal-qudus-khan', CV_FAZAL)([
    ['Syeda Warda Asher, Sadeeq Jan, George Tsaramirsis, Fazal Qudus Khan, Abdullah Khalil and Muhammad Obaidullah', 'Reverse Engineering of Mobile Banking Applications', 'Computer Systems Science and Engineering', 2021, 'VOL 38 (03), PAGES 265-278'],
    ['Omar bin tauqeer, sadeeq jan, alaa omar khadidos, adil omar khadidos, fazal Qudus khan and sana khattak', 'Analysis of security testing techniques', 'IASC', 2021, 'VOL 29 (01), PAGES 291-306'],
    ['Izzat Al-Darraji, Morched Derbali, Houssem Jerbi, Fazal Qudus Khan, Sadeeq Jan, Dimitris Piromalis and Georgios Tsaramirsis', 'A Technical Framework for Selection of Autonomous UAV Navigation Technologies and Sensors', CMC, 2021, 'VOL 68 (02), PAGES 2772-2790'],
    ['Akhtar Kamal, Morched Derbali, Sadeeq Jan, Javed Iqbal Bangash, Fazal Qudus Khan, Houssem Jerbi, Rabeh Abbassi, Gulzar Ahmad', 'A User-friendly Model for Ransomware Analysis Using Sandboxing', CMC, 2021, 'VOL 67 (03), PAGES 3833-3846'],
    ['Mujadud Ul Haq, Majid Ashraf, Sana Ul Haq and Fazal Qudus Khan', 'Managing Internet of Things based traffic using Software Defined Networking', 'Journal of Information Communication Technologies And Robotic Applications', 2021, 'Vol 11 (2)'],
    ['Izzat Al-Darraji, Dimitrios Piromalis, Ayad A. Kakei, Fazal Qudus Khan, Milos Stojemnovic, Georgios Tsaramirsis, Panagiotis G. Papageorgas', 'Adaptive Robust Controller Design-Based RBF Neural Network for Aerial Robot Arm Model', 'Electronics, MDPI', 2021, '10, 83'],
    ['Sadeeq Jan, Omer Bin Tauqeer, Fazal Qudus Khan, George Tsaramirsis, Awais Ahmad, Iftikhar Ahmad, Imran Maqsood and Niamat Ullah', 'A Framework for Systematic Classification of Assets for Security Testing', CMC, 2021, 'VOL 66 (1), PAGES 631-645'],
    ['Iftikhar Ahmad, Syed Zulfiqar Ali Shah, Ambreen Shahnaz, Sadeeq Jan, Salma Noor, Wajeeha Khalil, Fazal Qudus Khan and Muhammad Iftikhar Khan', 'Fault Tolerant Suffix Trees', CMC, 2021, 'VOL 66 (1), PAGES 157-164'],
    ['Fazal Qudus Khan, Saim Rasheed and Majid Ashraf', 'Investigating the Use of 3D Mobile Games for Teaching Ethics & Basics to Children', 'Journal Of Information Communication Technologies And Robotic Applications', 2020, 'Vol 11 (1)'],
    ['Awais Ahmad, Alaa O. Khadidos, Adel O. Khalidos,Fazal Qudus Khan and Georgios Tsaramirsis', 'Bayer Image Demosaicking and Denoising based on Specialized Networks using Deep Learning', 'MMSJ- Multimedia Systems-Springer Journal', 2020, 'pages (1-13)'],
    ['Fazal Qudus Khan; Saim Rasheed; Maged Alsheshtawi; Tarig Mohamed Ahmed; and Sadeeq Jan', 'A Comparative Analysis of RAD and Agile Technique for Management of Computing Graduation Projects', CMC, 2020, 'VOL 64 (2), PAGES 777-796'],
    ['Sana Khattak, Sadeeq Jan, Iftikhar Ahmad, Zahid Wadud and Fazal Qudus Khan', 'An effective security assessment approach for Internet banking services via deep analysis of multimedia data', 'MMSJ- Multimedia Systems-Springer Journal', 2020, 'pages (1-19)'],
    ['Wafaa Alsaggaf, George Tsaramirsis, Norah Al-Malki, Fazal Qudus Khan, Miadah Almasry, Mohamad Abdulhalim Serafi and Alaa Almarzuqi', 'Association of game events with facial animations of virtual characters based on human reaction modeling', 'Applied Sciences', 2020, 'pages (1-18)'],
    ['Imran Khalil, Iftikhar Ahmad, Syed Adeel Ali Shah, Sadeeq Jan and Fazal Qudus Khan', 'Energy Cost Minimization for Sustainable Cloud Computing in Smart Grids using Option Pricing', 'Sustainable cities and societies', 2020, 'pages (1-10)'],
    ['Mohammed Almshari; Georgios Tsaramirsis; Adil Khadidos; Seyed Mohammed Buhari; Fazal Qudus Khan; Alaa Omar Khadidos', 'Detection of Potentially Compromised Computer Nodes and Clusters Connected on a Smart Grid, Using Power Consumption Data', 'Sensors', 2020, '20, 5075'],
    ['Shahid Rahman; Fahad Masood; Wajid Ullah Khan; Niamat Ullah; Fazal Qudus Khan; Georgios Tsaramirsis; Sadeeq Jan; and Majid Ashraf', 'A Novel Approach of Image Steganography for Secure Communication Based on LSB Substitution Technique', CMC, 2020, 'VOL 64 (1), PAGES 31-61'],
    ['Tsaramirsis, K.; Tsaramirsis, G.; Khan, F.Q.; Ahmad, A.; Khadidos, A.O.; Khadidos, A.', 'More Agility to Semantic Similarities Algorithm Implementations', 'International Journal of Environmental research and public health', 2020, '17, 267'],
    ['Tsaramirsis, G.; Papoutsidakis, M.; Derbali, M.; Khan, F.Q.; Michailidis, F.', 'Towards Smart Gaming Olfactory Displays', 'Sensors', 2020, '20, 1002'],
    ['S.jan, a. Rauf, R.Saeed, N. M. Fancy, F. Q. Khan, G. Ahmad, K. Azam', 'Monitoring and Controlling Access to Privacy Sensitive Resources of Android System', 'Sindh University Research Journal-SURJ (Science Series)', 2020, '52(1), 49-56'],
    ['Fazal Qudus Khan, Shahrulniza Musa, George Tsaramirsis and Seyed Mohammed Buhari', 'SPL Features Quantification and Selection Based on Multiple Multi-Level Objectives', 'Applied Sciences', 2019, '9.11, 2212'],
    ['Sadeeq Jan, Imran Maqsood, Iftikhar Ahmad, Majid Ashraf, Fazal Qudus Khan, and Muhammad Imran Khan Khalil', 'A Systematic Feasibility Analysis of User Interfaces for Illiterate Users', 'Proceeding of Pakistan academy of sciences', 2019, '56(4); 75-91'],
    ['Abid Israr, Majid Ashraf, Sadeeq Jan, Fazal Qudus Khan', 'Detection and Minimization of Jamming Attacks to Enhance String Stability in VANETs', 'Journal Of Information Communication Technologies And Robotic Applications', 2019, '10(2).9-17'],
    ['S. Ahmad, M. Zafar, M. Ashraf, I. Khan & F.Q. Khan', 'Energy-Efficient TDMA based Clustering scheme for WSN', 'Proceeding of Pakistan academy of sciences', 2018, '55(3); 39-51'],
    ['Khan, F., Buhari, S., Tsaramirsis, G., Basheri, M., Ashraf, M., & Jan, S.', 'Multilingual Interface for C++', 'Sindh University Research Journal-SURJ (Science Series)', 2018, '50(4), 613-620'],
    ['F. Q. Khan, S. Musa, G. Tsaramirsis, and S. Khan', 'A Novel Requirements Analysis Approach in SPL based on Collateral, KAOS and Feature Model', 'International Journal of Engineering and Technology (UAE)', 2018, 'vol. 7, no. 4.29, pp. 104–108, Nov. 2018'],
  ]),
  ...from('fazal-qudus-khan', CV_FAZAL, 'draft')([
    ['Fazal Qudus Khan, Naimat ullah, George Tsaramirsis, Awais Ahmad, Mohammad Saleem and Sadeeq Jan', 'Smart algorithmic based web crawling and scrapping with template auto-update capabilities', 'CCPE-Concurrency and Computation: Practice and Experience, Wiley', 2020, 'Pages 1-10'],
  ]),

  // Mr. Umar Ali: "(eLEOT 2018)" names the conference issue, not clearly the year of the journal paper.
  ...from('umar-ali', CV_UMAR, 'draft')([
    ['Umar Ali, Dr. Amjad Mehmood, Muhammad Faran Majeed', "Innovative Citizen's Services through Public Cloud in Pakistan: User's Privacy Concerns and Impacts on Adoption", 'Mobile Networks and Applications', undefined, 'Key Problems in Long-Distance Learning and Training (eLEOT 2018)'],
  ]),

  // Mr. Abdul Haq: his CV gives neither authors nor years.
  ...from('abdul-haq', CV_ABDUL_HAQ, 'draft')([
    [NO_AUTHORS, 'Task Scheduling in Parallel Processing', 'Journal of Biometrics & Biostatistics', undefined, 'ISSN: 2155-6180', '10.4172/2155-6180.1000257'],
    [NO_AUTHORS, 'A peer-to-peer communication based content distribution protocol for incentive-aware delay tolerant networks', 'Wireless Networks', undefined, '26(1), pp.583-601'],
  ]),
];

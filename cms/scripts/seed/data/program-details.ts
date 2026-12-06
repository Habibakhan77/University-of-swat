/**
 * Program facts from official University of Swat documents only. Every item carries its source.
 *
 * FEES: "Fee Structure 2025" (one page, BS programs only), mirrored in photos/Fee-Structure-2025.pdf and in
 * Downloads. Figures are the "Total Amount (Rs)" per semester, checked against both text layers of the PDF.
 * The PDF names programs in groups; the group of each program below is as printed. Two names needed a
 * match: "Education" → B.Ed (Hons) (4-year, 8 semesters) and "CH&TM" → BS Tourism and Hospitality
 * (listed in the report as "needs check"). The "BS Self-Finance Fee Structure Fall 2025" table does not say
 * which programs it covers, so it is not attached to any program. MS, MPhil and PhD fees are not in it.
 *
 * ELIGIBILITY: the "Undergraduate Programs — Program / Eligibility" table on Undergraduate Admissions Fall
 * 2026 (the same transcription as the Admissions page, data/site.ts).
 *
 * SCHEMES OF STUDIES: data/program-schemes.ts (from the department Curriculum PDFs).
 */
import { EXTERNAL_LINKS } from './external';

export const FEE_SOURCE = {
  title: 'Fee Structure 2025',
  url: 'https://uswat.edu.pk/wp-content/uploads/2025/09/Fee-Structure-2025.pdf',
};

export const ELIGIBILITY_SOURCE = EXTERNAL_LINKS.fall2026Admissions;

export interface FeeGroup {
  /** As printed above the table in the PDF. */
  printedAs: string;
  /** Program length the PDF gives for the group (heading), in years. */
  years: number;
  /** Total amount (Rs) for semester 1, 2, ... */
  fees: number[];
  programs: string[];
  /** Program slugs whose match to the printed name is not word for word. */
  needsCheck?: string[];
}

export const FEE_GROUPS: FeeGroup[] = [
  {
    printedAs:
      'Fee Structure (BS Program (4-Years)): Development Studies, Economics, Education, Archaeology, Psychology, Urdu, Pashto, Criminology, Peace & Conflict Studies, CH&TM, Culinary Art, Home Economics, Mathematics, Statistics, Mathematical Data Science, English, Sociology, Media & Communication Studies, Islamic Studies, Pakistan Studies',
    years: 4,
    fees: [31465, 18985, 19865, 18985, 19865, 18985, 19865, 18985],
    programs: [
      'bs-development-studies', 'bs-economics', 'b-ed-hons', 'bs-archaeology', 'bs-psychology', 'bs-urdu', 'bs-pashto',
      'bs-criminology', 'bs-tourism-and-hospitality', 'bs-culinary-arts', 'bs-mathematics', 'bs-statistics', 'bs-english',
      'bs-sociology', 'bs-media-and-communication-studies', 'bs-islamic-studies', 'bs-pakistan-studies',
    ],
    needsCheck: ['b-ed-hons', 'bs-tourism-and-hospitality'],
  },
  {
    printedAs:
      'BBA (Hons), BS Islamic Banking & Finance, Digital Marketing, Accounting & Finance, Business Analytics, Computer Science, Software Engineering, Information Technology. Artificial Intelligence, Data Science',
    years: 4,
    fees: [35295, 22815, 23695, 22815, 23695, 22815, 23695, 22815],
    programs: [
      'bba-hons', 'bs-islamic-banking-and-finance', 'bs-digital-marketing', 'bs-accounting-and-finance', 'bs-business-analytics',
      'bs-computer-science', 'bs-software-engineering', 'bs-information-technology', 'bs-artificial-intelligence', 'bs-data-science',
    ],
  },
  {
    printedAs: 'BA LL.B (Hons) Law & Shariah (5-Years)',
    years: 5,
    fees: [36565, 24085, 24965, 24085, 24965, 24085, 24965, 24085, 24965, 24085],
    programs: ['ba-ll-b-law-and-shariah'],
  },
  {
    printedAs:
      'Botany, Microbiology, Biotechnology, Genetics, Physics, Chemistry, Fresh Water Biology, Zoology, Envi-Sciences, Forensic Sciences, Disaster Preparedness & Climate Change, Fisheries & Aquaculture',
    years: 4,
    fees: [40945, 27255, 29345, 27255, 29345, 27255, 29345, 27255],
    programs: [
      'bs-botany', 'bs-microbiology', 'bs-biotechnology', 'bs-genetics', 'bs-physics', 'bs-chemistry', 'bs-zoology',
      'bs-environmental-sciences', 'bs-forensic-sciences', 'bs-disaster-preparedness-and-climate-change', 'bs-fisheries-and-aquaculture',
    ],
  },
  {
    printedAs: 'BS (4-Years) Agriculture & Forestry',
    years: 4,
    fees: [48945, 27255, 37345, 27255, 37345, 27255, 37345, 27255],
    programs: ['bs-forestry'],
  },
  {
    printedAs: 'BS (4-Years) Geology',
    years: 4,
    fees: [40945, 35255, 29345, 35255, 29345, 35255, 29345, 35255],
    programs: ['bs-geology'],
  },
  {
    printedAs: 'Medical Laboratory Technology, Dental Technology, Anesthesia Technology, Surgical Technology, Public Health, Radiography & Imaging Technology',
    years: 4,
    fees: [76655, 67355, 67355, 67355, 69355, 69355, 69355, 69355],
    programs: ['bs-medical-laboratory-technology-mlt', 'bs-dental-technology', 'bs-radiography-and-imaging-technology'],
  },
  {
    printedAs: 'Doctor of Physical Therapy, Pharm-D (5 Year)',
    years: 5,
    fees: [142255, 122255, 122455, 122455, 122455, 122455, 122455, 122455, 122455, 122455],
    programs: ['doctor-of-physical-therapy-dpt'],
  },
];

interface Requirement {
  en: string;
  ur: string;
  programs: string[];
}

/** Undergraduate Admissions Fall 2026, "Program / Eligibility" (wording as advertised; Urdu needs native review). */
export const BS_ELIGIBILITY: Requirement[] = [
  {
    en: 'F.Sc (Pre-Medical) or equivalent with at least 45% marks.',
    ur: 'ایف ایس سی (پری میڈیکل) یا مساوی، کم از کم ۴۵ فیصد نمبر۔',
    programs: ['bs-botany', 'bs-fisheries-and-aquaculture', 'bs-zoology', 'bs-medical-laboratory-technology-mlt', 'bs-dental-technology', 'bs-radiography-and-imaging-technology'],
  },
  {
    en: 'F.Sc (Pre Med / Pre Eng) or ICS or FA with Maths or equivalent with at least 50% marks.',
    ur: 'ایف ایس سی (پری میڈیکل / پری انجینئرنگ) یا آئی سی ایس یا ریاضی کے ساتھ ایف اے یا مساوی، کم از کم ۵۰ فیصد نمبر۔',
    programs: ['bs-artificial-intelligence', 'bs-computer-science', 'bs-data-science', 'bs-information-technology', 'bs-software-engineering'],
  },
  {
    en: 'F.A/F.Sc or equivalent with at least 50% marks.',
    ur: 'ایف اے / ایف ایس سی یا مساوی، کم از کم ۵۰ فیصد نمبر۔',
    programs: ['bba-hons', 'bs-accounting-and-finance', 'bs-business-analytics', 'bs-digital-marketing', 'bs-islamic-banking-and-finance'],
  },
  {
    en: 'F.A/F.Sc or equivalent with at least 45% marks.',
    ur: 'ایف اے / ایف ایس سی یا مساوی، کم از کم ۴۵ فیصد نمبر۔',
    programs: [
      'b-ed-hons', 'bs-tourism-and-hospitality', 'bs-culinary-arts', 'bs-archaeology', 'bs-development-studies', 'bs-economics', 'bs-english',
      'bs-islamic-studies', 'bs-media-and-communication-studies', 'bs-pakistan-studies', 'bs-pashto', 'bs-psychology', 'bs-sociology',
      'bs-criminology', 'bs-urdu', 'ba-ll-b-law-and-shariah',
    ],
  },
  {
    en: 'F.Sc or equivalent with at least 45% marks in the subject of Chemistry.',
    ur: 'ایف ایس سی یا مساوی، کیمسٹری کے مضمون میں کم از کم ۴۵ فیصد نمبر۔',
    programs: ['bs-chemistry'],
  },
  {
    en: 'F.Sc (Pre Med / Pre Eng) or FA with Maths or equivalent with at least 45% marks.',
    ur: 'ایف ایس سی (پری میڈیکل / پری انجینئرنگ) یا ریاضی کے ساتھ ایف اے یا مساوی، کم از کم ۴۵ فیصد نمبر۔',
    programs: ['bs-mathematics', 'bs-statistics'],
  },
  {
    en: 'F.Sc or equivalent with at least 45% marks.',
    ur: 'ایف ایس سی یا مساوی، کم از کم ۴۵ فیصد نمبر۔',
    programs: [
      'bs-biotechnology', 'bs-forestry', 'bs-forensic-sciences', 'bs-genetics', 'bs-geology', 'bs-microbiology', 'bs-environmental-sciences',
      'bs-disaster-preparedness-and-climate-change',
    ],
  },
  {
    en: 'F.Sc or equivalent with at least 45% marks in the subject of Physics.',
    ur: 'ایف ایس سی یا مساوی، فزکس کے مضمون میں کم از کم ۴۵ فیصد نمبر۔',
    programs: ['bs-physics'],
  },
  {
    en: '16 year education with 45% marks or 2.00 CGPA.',
    ur: '۱۶ سالہ تعلیم، ۴۵ فیصد نمبر یا ۲.۰۰ سی جی پی اے۔',
    programs: ['b-ed-1-5-year'],
  },
  {
    en: 'F.Sc (Pre-Medical) or equivalent with at least 60% marks.',
    ur: 'ایف ایس سی (پری میڈیکل) یا مساوی، کم از کم ۶۰ فیصد نمبر۔',
    programs: ['doctor-of-physical-therapy-dpt'],
  },
];

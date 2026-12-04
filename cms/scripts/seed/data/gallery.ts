/**
 * Albums for the Media Gallery page: only the University of Swat's own published photos already in data/photos.ts
 * (never the drawn illustrations). Captions and credits come from there. Each photo is in one album.
 */
import type { PhotoKey } from './photos';

export interface AlbumSeed {
  slug: string;
  title: string;
  titleUr: string;
  description: string;
  descriptionUr: string;
  photos: PhotoKey[];
}

export const GALLERY_ALBUMS: AlbumSeed[] = [
  {
    slug: 'our-campuses',
    title: 'Our campuses',
    titleUr: 'ہمارے کیمپس',
    description: 'The Main Campus at Charbagh, the Women Campus and the mountains around them.',
    descriptionUr: 'چارباغ کا مین کیمپس، ویمن کیمپس اور ان کے اردگرد کے پہاڑ۔',
    photos: ['mainGate', 'mainCampus', 'campusMountains', 'womenCampus', 'libraryHall'],
  },
  {
    slug: 'campus-life',
    title: 'Life on campus',
    titleUr: 'کیمپس کی زندگی',
    description: 'The book fair, awareness days and visits on campus.',
    descriptionUr: 'کتاب میلہ، آگاہی کے دن اور کیمپس کے دورے۔',
    photos: ['bookFair', 'kashmirDay', 'hunerkada', 'cervicalCancer'],
  },
  {
    slug: 'field-work-study-visits',
    title: 'Field work and study visits',
    titleUr: 'فیلڈ ورک اور مطالعاتی دورے',
    description: 'Students learning outside the classroom and in practical training.',
    descriptionUr: 'کمرہ جماعت سے باہر اور عملی تربیت میں سیکھتے طلبہ۔',
    photos: ['facultyGeology', 'facultyLaw', 'facultyEnvironment'],
  },
  {
    slug: 'seminars-lectures',
    title: 'Seminars and lectures',
    titleUr: 'سیمینار اور لیکچر',
    description: 'Talks, seminars and training sessions at the university.',
    descriptionUr: 'یونیورسٹی میں لیکچر، سیمینار اور تربیتی نشستیں۔',
    photos: ['chemistrySeminar', 'swatLectures', 'psychologySeminar', 'geologySeminar', 'characterSeminar', 'facultyHeritage', 'oricTraining'],
  },
  {
    slug: 'conferences-partnerships',
    title: 'Conferences and partnerships',
    titleUr: 'کانفرنسیں اور شراکتیں',
    description: 'Conferences, visiting delegations and meetings.',
    descriptionUr: 'کانفرنسیں، مہمان وفود اور ملاقاتیں۔',
    photos: ['postNiibs', 'climateHealthSymposium', 'vcConference', 'climateResilience', 'scci', 'olivieriMeeting', 'postSolarization', 'oricReport', 'roadmap'],
  },
];

/**
 * Extra Downloads centre section for existing files whose title clearly says so (matched by the exact English
 * title). Forms and rules are already filed under Forms and Regulations by their category, so a file can be
 * in both. Editors set this in Strapi (Download → Section).
 */
export const DOWNLOAD_SECTIONS: Record<'hec' | 'admissions' | 'academics', string[]> = {
  hec: [
    'Application Form: HEC Need Based Scholarship',
    'Adaptation of HEC Policies',
    'Adoption of HEC Write Off Book Losses Rules',
    'Adoption of HEC Pakistan Sports Board Constitution and Rules 2024',
  ],
  admissions: ['Admission Cancellation Form', 'Credit Transfer Form', 'Fee Structure 2025', 'General Fee Slip 2024'],
  academics: [
    'MPhil/PhD Regulations',
    'Semester Regulations',
    'UG Policy Fall 2023',
    'ODL Policy',
    'Draft Policy for Online Classes',
    'University of Swat Semester Regulations for Undergraduate',
    'Remunerations of Supervisors of MPhil Scholars',
    'Remuneration of the Departmental Semester Coordinators',
  ],
};

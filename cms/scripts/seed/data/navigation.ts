/**
 * Main navigation (Site Settings → Main navigation). Two levels only: a menu item and its links.
 * Each link has a one-line description and an icon name (see frontend/src/lib/icons.ts for the
 * list editors can use). Internal URLs follow the frontend routes; external ones are HTTPS.
 */
import { EXTERNAL_LINKS } from './external';

interface NavLink {
  label: string;
  url: string;
  description: string;
  icon: string;
  isExternal: boolean;
}

interface NavItem {
  label: string;
  url: string;
  description: string;
  children: NavLink[];
}

const l = (label: string, url: string, description: string, icon: string, isExternal = false): NavLink => ({
  label,
  url,
  description,
  icon,
  isExternal,
});

export const NAV_EN: NavItem[] = [
  { label: 'Home', url: '/', description: '', children: [] },
  {
    label: 'About',
    url: '/about',
    description: 'History, leadership and campuses',
    children: [
      l('About the University', '/about', 'History, vision and mission', 'info'),
      l('Vice Chancellor’s Message', '/about/vice-chancellor', 'A welcome from the VC', 'message'),
      l('Principal Officers', '/about#leadership', 'Vice Chancellor, Registrar, Treasurer and more', 'users'),
      l('Campuses', '/about#campuses', 'Main Campus Charbagh and Women Campus', 'map-pin'),
      l('Administration & Offices', '/administration', 'Offices, directorates and contacts', 'building'),
      l('Contact & Phone Directory', '/contact', 'Phone numbers, emails, map and message form', 'phone'),
    ],
  },
  {
    label: 'Academics',
    url: '/academics',
    description: 'Faculties, departments and programs',
    children: [
      l('Faculties & Departments', '/academics', 'Five faculties and the Hunerkada centre', 'layers'),
      l('All Programs', '/academics/programs', 'BS, MS, MPhil and PhD programs', 'graduation-cap'),
      l('Faculty Directory', '/faculty-directory', 'Find teachers by department', 'user-search'),
      l('Regulations & Forms', '/downloads', 'Semester regulations, policies and forms', 'download'),
      l('Central Library', '/campus-life/library', 'Books, journals and the digital library', 'library'),
    ],
  },
  {
    label: 'Admissions',
    url: '/admissions',
    description: 'Apply, eligibility, fees and merit lists',
    children: [
      l('Admissions Hub', '/admissions', 'Everything for new students', 'compass'),
      l('How to Apply', '/admissions#how-to-apply', 'Step-by-step online application', 'clipboard-list'),
      l('Fee Structure', '/admissions#fees', 'Fees, refunds and online payment', 'wallet'),
      l('Merit Lists', '/admissions#merit-lists', 'Provisional and final lists on the CMS portal', 'list-checks'),
      l('Scholarships & Financial Aid', '/admissions#scholarships', 'Need-based and merit awards', 'award'),
      l('FAQs', '/admissions#faqs', 'Answers to common questions', 'circle-help'),
    ],
  },
  {
    label: 'Research',
    url: '/research',
    description: 'ORIC, QEC, journal and projects',
    children: [
      l('Research at UoS', '/research', 'Offices, projects and conferences', 'flask'),
      l('ORIC', '/administration/oric', 'Research grants and innovation', 'lightbulb'),
      l('Quality Enhancement Cell', '/administration/qec', 'Program reviews and quality assurance', 'badge-check'),
      l('SUJRIS Journal', EXTERNAL_LINKS.sujris, 'Journal of Religious & Islamic Studies', 'book', true),
      l('Research Projects', '/research#projects', 'Projects approved by HEC and others', 'folder-kanban'),
    ],
  },
  {
    label: 'News & Events',
    url: '/news',
    description: 'News, announcements and events',
    children: [
      l('All News', '/news', 'Stories from both campuses', 'newspaper'),
      l('Announcements', '/news?category=announcement', 'Official notices and circulars', 'megaphone'),
      l('Events', '/news?category=event', 'Seminars, conferences and sports', 'calendar'),
      l('Tenders', '/tenders', 'Procurement notices and documents', 'gavel'),
      l('Jobs', '/jobs', 'Current vacancies at the University', 'briefcase'),
    ],
  },
  {
    // The students' hub: everything a student needs, one icon and one line each.
    label: 'Students & Campus Life',
    url: '/campus-life',
    description: 'Everything students need in one place',
    children: [
      l('Online Services', '/campus-life#online-services', 'CMS portal, exam portal, Office 365 and more', 'monitor'),
      l('Admissions', '/admissions', 'Apply, eligibility, fees and merit lists', 'graduation-cap'),
      l('Hostels', '/campus-life/hostels', 'Girls’ and boys’ hostels and forms', 'bed'),
      l('Societies & YDC', '/campus-life/societies', 'Clubs and youth development', 'users'),
      l('Library', '/campus-life/library', 'Opening hours and the digital library', 'library'),
      l('Sports', '/campus-life/sports', 'Teams and the Sports Festival', 'trophy'),
      l('Alumni', '/administration/alumni-association', 'Stay connected with the University', 'hand-heart'),
      l('Forms', '/downloads?category=forms', 'ID card, registration, clearance and other forms', 'file-text'),
    ],
  },
];

export const NAV_UR: NavItem[] = [
  { label: 'ہوم', url: '/', description: '', children: [] },
  {
    label: 'تعارف',
    url: '/about',
    description: 'تاریخ، قیادت اور کیمپس',
    children: [
      l('جامعہ کا تعارف', '/about', 'تاریخ، وژن اور مشن', 'info'),
      l('وائس چانسلر کا پیغام', '/about/vice-chancellor', 'وائس چانسلر کی جانب سے خوش آمدید', 'message'),
      l('اعلیٰ عہدیدار', '/about#leadership', 'وائس چانسلر، رجسٹرار، خزانچی اور دیگر', 'users'),
      l('کیمپس', '/about#campuses', 'مرکزی کیمپس چارباغ اور خواتین کیمپس', 'map-pin'),
      l('انتظامیہ و دفاتر', '/administration', 'دفاتر، ڈائریکٹوریٹس اور رابطے', 'building'),
      l('رابطہ و فون ڈائریکٹری', '/contact', 'فون نمبر، ای میل، نقشہ اور پیغام فارم', 'phone'),
    ],
  },
  {
    label: 'تعلیم',
    url: '/academics',
    description: 'فیکلٹیز، شعبہ جات اور پروگرام',
    children: [
      l('فیکلٹیز و شعبہ جات', '/academics', 'پانچ فیکلٹیز اور ہنرکدہ', 'layers'),
      l('تمام پروگرام', '/academics/programs', 'بی ایس، ایم ایس، ایم فل اور پی ایچ ڈی', 'graduation-cap'),
      l('اساتذہ کی فہرست', '/faculty-directory', 'شعبے کے لحاظ سے اساتذہ تلاش کریں', 'user-search'),
      l('قواعد و فارم', '/downloads', 'سمسٹر کے قواعد، پالیسیاں اور فارم', 'download'),
      l('مرکزی لائبریری', '/campus-life/library', 'کتب، جرائد اور ڈیجیٹل لائبریری', 'library'),
    ],
  },
  {
    label: 'داخلے',
    url: '/admissions',
    description: 'درخواست، اہلیت، فیس اور میرٹ لسٹیں',
    children: [
      l('داخلہ مرکز', '/admissions', 'نئے طلبہ کے لیے سب کچھ', 'compass'),
      l('درخواست کا طریقہ', '/admissions#how-to-apply', 'آن لائن درخواست مرحلہ وار', 'clipboard-list'),
      l('فیس اسٹرکچر', '/admissions#fees', 'فیس، واپسی اور آن لائن ادائیگی', 'wallet'),
      l('میرٹ لسٹیں', '/admissions#merit-lists', 'سی ایم ایس پورٹل پر عارضی اور حتمی فہرستیں', 'list-checks'),
      l('وظائف و مالی معاونت', '/admissions#scholarships', 'ضرورت اور میرٹ کی بنیاد پر وظائف', 'award'),
      l('عمومی سوالات', '/admissions#faqs', 'عام سوالات کے جوابات', 'circle-help'),
    ],
  },
  {
    label: 'تحقیق',
    url: '/research',
    description: 'اورک، کیو ای سی، جریدہ اور منصوبے',
    children: [
      l('جامعہ میں تحقیق', '/research', 'دفاتر، منصوبے اور کانفرنسیں', 'flask'),
      l('اورک', '/administration/oric', 'تحقیقی گرانٹس اور اختراع', 'lightbulb'),
      l('کوالٹی انہانسمنٹ سیل', '/administration/qec', 'پروگراموں کا جائزہ اور معیار', 'badge-check'),
      l('سُجرس جریدہ', EXTERNAL_LINKS.sujris, 'دینی و اسلامی علوم کا تحقیقی جریدہ', 'book', true),
      l('تحقیقی منصوبے', '/research#projects', 'ایچ ای سی اور دیگر اداروں کے منظور شدہ منصوبے', 'folder-kanban'),
    ],
  },
  {
    label: 'خبریں و تقریبات',
    url: '/news',
    description: 'خبریں، اعلانات اور تقریبات',
    children: [
      l('تمام خبریں', '/news', 'دونوں کیمپسوں کی خبریں', 'newspaper'),
      l('اعلانات', '/news?category=announcement', 'سرکاری نوٹس اور مراسلے', 'megaphone'),
      l('تقریبات', '/news?category=event', 'سیمینار، کانفرنسیں اور کھیل', 'calendar'),
      l('ٹینڈرز', '/tenders', 'خریداری کے نوٹس اور دستاویزات', 'gavel'),
      l('ملازمتیں', '/jobs', 'جامعہ میں موجودہ آسامیاں', 'briefcase'),
    ],
  },
  {
    label: 'طلبہ و کیمپس لائف',
    url: '/campus-life',
    description: 'طلبہ کی ضرورت کی ہر چیز ایک جگہ',
    children: [
      l('آن لائن خدمات', '/campus-life#online-services', 'سی ایم ایس پورٹل، امتحانی پورٹل، آفس ۳۶۵ اور مزید', 'monitor'),
      l('داخلے', '/admissions', 'درخواست، اہلیت، فیس اور میرٹ لسٹیں', 'graduation-cap'),
      l('ہاسٹل', '/campus-life/hostels', 'طالبات و طلبہ کے ہاسٹل اور فارم', 'bed'),
      l('سوسائٹیز و وائی ڈی سی', '/campus-life/societies', 'کلب اور یوتھ ڈویلپمنٹ', 'users'),
      l('لائبریری', '/campus-life/library', 'اوقات کار اور ڈیجیٹل لائبریری', 'library'),
      l('کھیل', '/campus-life/sports', 'ٹیمیں اور اسپورٹس فیسٹیول', 'trophy'),
      l('سابق طلبہ', '/administration/alumni-association', 'جامعہ سے رابطے میں رہیں', 'hand-heart'),
      l('فارم', '/downloads?category=forms', 'شناختی کارڈ، رجسٹریشن، کلیئرنس اور دیگر فارم', 'file-text'),
    ],
  },
];

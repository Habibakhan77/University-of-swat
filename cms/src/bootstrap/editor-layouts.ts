import type { Core } from '@strapi/strapi';

/**
 * Friendly, WordPress-style edit forms for the content editors use most: plain-English labels, a short
 * help text under each field, and the fields in the order people fill them in.
 *
 * This only changes the Content Manager's form layout (Strapi's "Configure the view" settings), never
 * content or permissions. It is applied once per LAYOUTS_VERSION; bump the version to apply a change.
 * Between versions a Super Admin can still adjust a form in "Configure the view" and it is kept.
 *
 * Which fields show is decided elsewhere: the event fields on a Post appear only when Category is
 * "event" (`conditions.visible` in the post schema).
 */
const LAYOUTS_VERSION = 4;

interface Field {
  name: string;
  label: string;
  description?: string;
  placeholder?: string;
  /** Columns out of 12. Rich text, blocks and components must be 12. */
  size: 4 | 6 | 8 | 12;
}

/** Rows of the form, top to bottom; the sizes in a row add up to at most 12. */
type Form = Field[][];

const POST: Form = [
  [
    { name: 'title', label: 'Title', description: 'The headline, as readers will see it.', size: 8 },
    { name: 'category', label: 'Category', description: 'News, notice (announcement) or event.', size: 4 },
  ],
  [{ name: 'slug', label: 'Web address', description: 'Filled in from the title. Change it only if you must.', size: 12 }],
  [{ name: 'excerpt', label: 'Short summary (shown on cards)', description: 'One or two sentences for the news cards and search results.', size: 12 }],
  [{ name: 'content', label: 'Content', description: 'The full story. Use headings, lists and links as needed.', size: 12 }],
  [
    { name: 'coverImage', label: 'Main photo', description: 'Shown on the card and at the top of the page. Landscape works best.', size: 6 },
    { name: 'date', label: 'Publish date', description: 'The date shown on the post; newest posts come first.', size: 6 },
  ],
  [
    {
      name: 'department',
      label: 'Department (leave empty for university-wide)',
      description: 'Choose a department to show this on its page too.',
      size: 12,
    },
  ],
  // Visible only when Category is "event" (post schema conditions).
  [
    { name: 'eventStart', label: 'Event starts', description: 'Only for events: date and start time.', size: 6 },
    { name: 'eventEnd', label: 'Event ends', description: 'Only for events: leave empty for a one-day event.', size: 6 },
  ],
  [{ name: 'eventLocation', label: 'Event venue', description: 'Only for events, e.g. "Main Auditorium, Main Campus".', size: 12 }],
  [
    { name: 'attachments', label: 'Attach PDF / files', description: 'Notifications, forms or schedules readers can download.', size: 6 },
    { name: 'gallery', label: 'More photos', description: 'Extra photos shown below the story.', size: 6 },
  ],
  [
    { name: 'isFeatured', label: 'Show as featured on homepage', description: 'Makes this the lead story on the homepage and the News & Events page.', size: 6 },
    {
      name: 'alertCategory',
      label: 'Send as alert to subscribers?',
      description: 'Pick a topic to email its subscribers when you publish. "none" sends nothing.',
      size: 6,
    },
  ],
  [{ name: 'sourceUrl', label: 'Original link (optional)', description: 'Where this first appeared, e.g. the old website or a Facebook post.', placeholder: 'https://', size: 12 }],
  [{ name: 'seo', label: 'Search engine settings (optional)', description: 'Leave empty: the title, summary and main photo are used.', size: 12 }],
];

const GALLERY_ALBUM: Form = [
  [
    { name: 'title', label: 'Album title', description: 'e.g. "Convocation 2026".', size: 8 },
    { name: 'date', label: 'Date', description: 'When the photos were taken.', size: 4 },
  ],
  [{ name: 'slug', label: 'Web address', description: 'Filled in from the title.', size: 12 }],
  [{ name: 'description', label: 'Short description', description: 'One or two sentences about the album.', size: 12 }],
  [
    {
      name: 'photos',
      label: 'Photos',
      description: "Upload or pick photos. Each photo's alternative text is used as its caption.",
      size: 12,
    },
  ],
  [{ name: 'order', label: 'Position', description: 'Optional: lower numbers are listed first.', size: 4 }],
];

const DOWNLOAD: Form = [
  [
    { name: 'title', label: 'Title', description: 'As it should appear in the downloads list.', size: 8 },
    { name: 'category', label: 'Type of document', description: 'Used for the filters on the Downloads page.', size: 4 },
  ],
  [{ name: 'slug', label: 'Web address', description: 'Filled in from the title.', size: 12 }],
  [
    { name: 'file', label: 'File (PDF)', description: 'Upload the document. PDF is best for printing.', size: 6 },
    { name: 'publishDate', label: 'Publish date', description: 'The date shown next to the file.', size: 6 },
  ],
  [{ name: 'description', label: 'Short description (optional)', description: 'What the document is for.', size: 12 }],
  [
    { name: 'department', label: 'Department (leave empty for university-wide)', size: 6 },
    { name: 'program', label: 'Program (optional)', description: 'For merit lists and program documents.', size: 6 },
  ],
  [
    { name: 'office', label: 'Office (optional)', description: 'e.g. Registrar or Controller of Examinations.', size: 6 },
    { name: 'academicYear', label: 'Academic year (optional)', placeholder: '2026-27', size: 6 },
  ],
  [{ name: 'section', label: 'Section (optional)', description: 'Groups the file on the Downloads page.', size: 6 }],
  [{ name: 'sourceUrl', label: 'Original link (optional)', description: 'Where the file was first published.', placeholder: 'https://', size: 12 }],
];

const FACULTY_MEMBER: Form = [
  [
    { name: 'name', label: 'Full name', description: 'With title if used, e.g. "Dr."', size: 8 },
    { name: 'designation', label: 'Designation', size: 4 },
  ],
  [{ name: 'slug', label: 'Web address', description: 'Filled in from the name.', size: 12 }],
  [
    { name: 'department', label: 'Department', size: 6 },
    { name: 'photo', label: 'Photo', description: 'A clear head-and-shoulders photo, portrait orientation.', size: 6 },
  ],
  [
    { name: 'designationTitle', label: 'Designation as written (optional)', description: 'Only if different from the list, e.g. "Tenured Associate Professor".', size: 6 },
    { name: 'additionalRole', label: 'Additional role (optional)', description: 'e.g. "Chairman" or "Director ORIC".', size: 6 },
  ],
  [
    { name: 'isHead', label: 'Head of department', description: 'Shows the "Head" badge on the profile and the department page.', size: 6 },
    { name: 'order', label: 'Position in the list', description: 'Optional: lower numbers are listed first.', size: 6 },
  ],
  [
    { name: 'qualification', label: 'Highest qualification', description: 'e.g. "PhD Physics, University of Peshawar".', size: 6 },
    { name: 'specialization', label: 'Specialization (optional)', description: 'As the department lists it, e.g. "Data Science and Text Processing".', size: 6 },
  ],
  [{ name: 'bio', label: 'Short biography', description: 'Two or three factual sentences: position, degrees, research areas, notable honours.', size: 12 }],
  [{ name: 'researchInterests', label: 'Research interests', description: 'One area per item; shown as tags under the name.', size: 12 }],
  [{ name: 'experience', label: 'Experience', description: 'One position per item. Years order the timeline; "period" keeps the dates as the CV writes them.', size: 12 }],
  [{ name: 'awards', label: 'Awards & honours', description: 'Awards, honours and scholarships, with year and a source link if there is one.', size: 12 }],
  [{ name: 'coursesTaught', label: 'Courses taught', description: 'One course per item.', size: 12 }],
  [
    { name: 'email', label: 'Email', description: 'Official university email, shown on the profile.', size: 6 },
    { name: 'phone', label: 'Phone (optional)', description: 'Office extension or number.', size: 6 },
  ],
  [
    { name: 'googleScholarUrl', label: 'Google Scholar link (optional)', placeholder: 'https://scholar.google.com/…', size: 6 },
    { name: 'orcidUrl', label: 'ORCID link (optional)', placeholder: 'https://orcid.org/…', size: 6 },
  ],
  [
    { name: 'researchGateUrl', label: 'ResearchGate link (optional)', placeholder: 'https://www.researchgate.net/profile/…', size: 6 },
    { name: 'dblpUrl', label: 'DBLP link (optional)', placeholder: 'https://dblp.org/pid/…', size: 6 },
  ],
  [
    { name: 'linkedinUrl', label: 'LinkedIn link (optional)', placeholder: 'https://www.linkedin.com/in/…', size: 6 },
    { name: 'cvUrl', label: 'CV link (optional)', description: 'The official CV on the university website; shown as "Download CV".', size: 6 },
  ],
  [
    { name: 'office', label: 'Office / room (optional)', description: 'e.g. "Room 12, DCST Block, Main Campus".', size: 8 },
    { name: 'phdStudents', label: 'PhD students (optional)', description: 'Current PhD students supervised; shown as a figure on the profile.', size: 4 },
  ],
  [{ name: 'reviewNote', label: 'Review note (editors only, never shown on the website)', description: 'Where the profile text came from and what still needs checking. Clear it once reviewed.', size: 12 }],
  [{ name: 'publications', label: 'Publications', description: 'Added from Publications; listed here for reference.', size: 12 }],
  [
    {
      name: 'isPlaceholder',
      label: 'Placeholder profile',
      description: 'On while the details are not real yet; the website labels the profile as a placeholder.',
      size: 6,
    },
    {
      name: 'accountEmail',
      label: 'Login email (Super Admin only)',
      description: 'The admin account that may edit this profile.',
      size: 6,
    },
  ],
];

const LAB: Form = [
  [
    { name: 'name', label: 'Name', description: 'e.g. "Computer Lab 2" or "Herbarium".', size: 8 },
    { name: 'state', label: 'Status', description: 'Operational, being set up, or planned.', size: 4 },
  ],
  [{ name: 'summary', label: 'Short summary (shown on cards)', description: 'One or two sentences.', size: 12 }],
  [{ name: 'description', label: 'Description', description: 'Equipment, capacity, who can use it.', size: 12 }],
  [
    { name: 'image', label: 'Main photo', size: 6 },
    { name: 'gallery', label: 'More photos', size: 6 },
  ],
  [
    { name: 'department', label: 'Department (leave empty for university-wide)', size: 6 },
    { name: 'inauguratedOn', label: 'Opened on (optional)', size: 6 },
  ],
  [
    { name: 'order', label: 'Position', description: 'Optional: lower numbers are listed first.', size: 6 },
    { name: 'sourceUrl', label: 'Original link (optional)', placeholder: 'https://', size: 6 },
  ],
];

const HTTPS = 'https://uswat.edu.pk/…';

const PROGRAM: Form = [
  [
    { name: 'name', label: 'Program name', description: 'As advertised, e.g. "BS Computer Science".', size: 8 },
    { name: 'level', label: 'Level', size: 4 },
  ],
  [{ name: 'slug', label: 'Web address (slug)', size: 6 }],
  [{ name: 'summary', label: 'Short summary (shown on cards)', description: 'One or two sentences.', size: 12 }],
  [{ name: 'overview', label: 'Overview', size: 12 }],
  [
    { name: 'department', label: 'Department', size: 6 },
    { name: 'campus', label: 'Campus', size: 6 },
  ],
  [
    { name: 'durationYears', label: 'Duration (years)', size: 4 },
    { name: 'semesters', label: 'Semesters', size: 4 },
    { name: 'creditHours', label: 'Total credit hours', description: 'From the official scheme of studies.', size: 4 },
  ],
  [
    { name: 'studyMode', label: 'Study mode', description: 'Only when the official documents state it.', size: 4 },
    { name: 'shift', label: 'Shift', size: 4 },
    { name: 'seats', label: 'Seats', size: 4 },
  ],
  [{ name: 'eligibility', label: 'Eligibility', description: 'Copy from the official admission advertisement only.', size: 12 }],
  [{ name: 'eligibilitySourceUrl', label: 'Eligibility source (link)', description: 'The advertisement or page the eligibility was taken from.', placeholder: HTTPS, size: 12 }],
  [{ name: 'feeBreakdown', label: 'Fee per semester (regular)', description: 'One row per semester: "1st semester" and the total amount in rupees.', size: 12 }],
  [{ name: 'selfFinanceFees', label: 'Fee per semester (self-finance seats)', description: 'Same rows, for self-finance seats; leave empty when not offered.', size: 12 }],
  [
    { name: 'feeSourceTitle', label: 'Fee source (title)', placeholder: 'Fee Structure 2025', size: 6 },
    { name: 'feeSourceUrl', label: 'Fee source (link)', placeholder: HTTPS, size: 6 },
  ],
  [
    { name: 'feePerSemester', label: 'Fee per semester (old single figure, optional)', size: 6 },
    { name: 'admissionFee', label: 'Admission fee (optional)', size: 6 },
  ],
  [{ name: 'scheme', label: 'Scheme of studies', description: 'Semester by semester: code, title and credit hours exactly as in the official scheme.', size: 12 }],
  [
    { name: 'schemeSourceTitle', label: 'Scheme source (title)', placeholder: 'Board of Studies 2025', size: 6 },
    { name: 'schemeSourceUrl', label: 'Scheme source (link)', placeholder: HTTPS, size: 6 },
  ],
  [{ name: 'keyCourses', label: 'Key courses (for "Compare programs")', description: 'A few courses from the official scheme that define the program.', size: 12 }],
  [
    { name: 'isAdmissionOpen', label: 'Admissions open', size: 4 },
    { name: 'applyUrl', label: 'Apply link (optional)', placeholder: 'https://', size: 8 },
  ],
  [{ name: 'downloads', label: 'Downloads (scheme, prospectus, fee structure)', size: 12 }],
  [{ name: 'seo', label: 'Search engine settings', size: 12 }],
];

export const EDITOR_FORMS: Record<string, Form> = {
  'api::program.program': PROGRAM,
  'api::post.post': POST,
  'api::gallery-album.gallery-album': GALLERY_ALBUM,
  'api::download.download': DOWNLOAD,
  'api::faculty-member.faculty-member': FACULTY_MEMBER,
  'api::lab.lab': LAB,
};

interface Metadata {
  edit?: Record<string, unknown>;
  list?: Record<string, unknown>;
}

interface Configuration {
  settings: Record<string, unknown>;
  metadatas: Record<string, Metadata>;
  layouts: { list: string[]; edit: Array<Array<{ name: string; size: number }>> };
}

interface ContentTypesService {
  findConfiguration(type: unknown): Promise<Configuration>;
  updateConfiguration(type: unknown, config: Configuration): Promise<unknown>;
}

/**
 * The new edit layout and labels for one type. Any field the form above does not mention (a field added
 * later) keeps its place in a row of its own at the end, so nothing disappears from the form.
 */
export function arrange(config: Configuration, form: Form, attributes: string[]): Configuration {
  const placed = new Set(form.flat().map((f) => f.name));
  const existing = new Set(attributes);
  const rows = form
    .map((row) => row.filter((f) => existing.has(f.name)).map(({ name, size }) => ({ name, size })))
    .filter((row) => row.length > 0);
  const leftovers = config.layouts.edit
    .flat()
    .filter((f) => !placed.has(f.name) && existing.has(f.name))
    .map((f) => [f]);

  const metadatas = { ...config.metadatas };
  for (const field of form.flat()) {
    const current = metadatas[field.name];
    if (!current || !existing.has(field.name)) continue;
    metadatas[field.name] = {
      ...current,
      edit: {
        ...current.edit,
        label: field.label,
        description: field.description ?? '',
        placeholder: field.placeholder ?? '',
      },
    };
  }
  return { ...config, metadatas, layouts: { ...config.layouts, edit: [...rows, ...leftovers] } };
}

export async function applyEditorLayouts(strapi: Core.Strapi): Promise<void> {
  const store = strapi.store({ type: 'plugin', name: 'uswat' });
  const applied = Number((await store.get({ key: 'editor-layouts-version' })) ?? 0);
  if (applied >= LAYOUTS_VERSION) return;

  const service = strapi.plugin('content-manager').service('content-types') as unknown as ContentTypesService;
  for (const [uid, form] of Object.entries(EDITOR_FORMS)) {
    const type = strapi.contentType(uid as Parameters<typeof strapi.contentType>[0]);
    if (!type) continue;
    const config = await service.findConfiguration(type);
    await service.updateConfiguration(type, arrange(config, form, Object.keys(type.attributes)));
  }
  await store.set({ key: 'editor-layouts-version', value: LAYOUTS_VERSION });
  strapi.log.info(`[uswat] Friendly edit forms applied (version ${LAYOUTS_VERSION})`);
}

/**
 * Schemes of studies, semester by semester, copied exactly from the official curriculum documents on
 * uswat.edu.pk (the department "Curriculum" tab). Only programs whose official scheme is available are listed;
 * the website hides the section for the others.
 *
 * DCST (BS CS, SE, IT, AI, DS): "Board of Studies of entire programs - 2025" (Full-and-final-BOS.xlsx, one sheet
 * per program). Codes, titles, categories and credit hours (theory-lab, e.g. "3-1") as printed; only obvious
 * spelling slips are corrected (Etnrepreneurship, Engagment, Domatin, unclosed brackets). Every semester total
 * and the 134-credit program total were checked against the sheet's own totals: a course counts theory + lab,
 * and NC (non-credit) courses do not count. Not covered: MS and PhD Computer Science (the 2025 file has BS only).
 */
export interface SchemeCourse {
  code?: string;
  title: string;
  /** As printed, e.g. "3" or "3(2-1)". */
  creditHours?: string;
  /** Category as printed (GER, Core, Domain Core, Domain Elective, Maths, SS, NC = non-credit). */
  category?: string;
}

export interface ProgramScheme {
  program: string;
  source: { title: string; url: string };
  semesters: { number: number; courses: SchemeCourse[] }[];
  /** Total credit hours, as the scheme states it. */
  creditHours?: number;
  /** Discipline courses from the scheme, for "Compare programs". */
  keyCourses?: string[];
}

const BOS_2025 = 'https://uswat.edu.pk/wp-content/uploads/2025/11/Full-and-final-BOS.xlsx';

export const PROGRAM_SCHEMES: ProgramScheme[] = [
  {
    program: 'bs-computer-science',
    source: {
      title: 'Scheme of Study (BSCS), Board of Studies 2025',
      url: BOS_2025,
    },
    creditHours: 134,
    keyCourses: [
      'Theory of Automata',
      'Computer Architecture',
      'HCI & Computer Graphics',
      'Compiler Construction',
      'Parallel & Distributed Computing',
      'Advanced Database Management Systems',
    ],
    semesters: [
      {
        number: 1,
        courses: [
          {
            code: 'SEN-102 / ETB-103',
            title: 'Serat Un Nabi (PBUH)/ Ethical Behaviour (for non Muslim Students)',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'ECO-109',
            title: 'Introduction to Economics',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'GE-104',
            title: 'Natural Science (Applied Physics)',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'ENG-111',
            title: 'Functional English',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'CS-101',
            title: 'Programming Fundamentals',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'MH-101',
            title: 'Mathematics I',
            creditHours: '3-0',
            category: 'NC',
          },
          {
            code: 'CS-102',
            title: 'Applications of Information and Communication Technologies',
            creditHours: '2-1',
            category: 'GER',
          },
          {
            code: 'THQ-101',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 2,
        courses: [
          {
            code: 'GE-151',
            title: 'QR 1 (Calculus and Analytic Geometry)',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'FEQ-155 / ETH-156',
            title: 'Fehm-e-Quran-1 (for Muslim Students)/ Ethics-I for non Muslim Students',
            creditHours: '1-0',
            category: 'GER',
          },
          {
            code: 'CS151',
            title: 'Object Oriented Programming',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'ENG-152',
            title: 'Expository Writing',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'MH-151',
            title: 'Mathematics II',
            creditHours: '3-0',
            category: 'NC',
          },
          {
            code: 'THQ-151',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'MAT-153',
            title: 'Basic Mathematics',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'STA-154',
            title: 'Basic Statistics',
            creditHours: '3-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 3,
        courses: [
          {
            code: 'CS201',
            title: 'Data Structures',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'CS202',
            title: 'Computer Networks',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS203',
            title: 'Digital Logic Design',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS252',
            title: 'Operating Systems',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'IST-202 / ETH-203',
            title: 'Islamic Studies/ Ethics (for non Muslim students)',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'THQ-201',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'ICP-205',
            title: 'Ideology and Constitution of Pakistan',
            creditHours: '2-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 4,
        courses: [
          {
            code: 'CS254',
            title: 'Computer Organization & Assembly Language',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS253',
            title: 'Analysis of Algorithms',
            creditHours: '3-0',
            category: 'Core',
          },
          {
            code: 'CS251',
            title: 'Database Systems',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'CCE-253',
            title: 'Civics and Community Engagement',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'FEQ-255 / ETH-256',
            title: 'Fehm-e-Quran-II (for Muslim Students)/ Ethics-II for non Muslim Students',
            creditHours: '1-0',
            category: 'GER',
          },
          {
            code: 'ENT-252',
            title: 'Entrepreneurship',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'THQ-251',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'PST-255',
            title: 'Pakistan Studies',
            creditHours: '2-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 5,
        courses: [
          {
            code: 'MT301',
            title: 'Probability & Statistics',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'CS301',
            title: 'Artificial Intelligence',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS302',
            title: 'Software Engineering',
            creditHours: '3-0',
            category: 'Core',
          },
          {
            code: 'CS304',
            title: 'Domain Core 1 (Theory of Automata)',
            creditHours: '3-0',
            category: 'Domain Core',
          },
          {
            code: 'CS305',
            title: 'Domain Core 2 (Computer Architecture)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'SS351',
            title: 'Elective Supporting Course (Introduction to Marketing)',
            creditHours: '3-0',
            category: 'SS',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 6,
        courses: [
          {
            code: 'MT351',
            title: 'Linear Algebra',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'MT352',
            title: 'Multivariable Calculus',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'CS351',
            title: 'Domain Core 3 (HCI & Computer Graphics)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'CS352',
            title: 'Domain Core 4 (Compiler Construction)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'CS353',
            title: 'Domain Elective 1 (Web Technologies)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'CS354',
            title: 'Domain Elective 2 (Numerical Analysis)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 7,
        courses: [
          {
            code: 'CS401',
            title: 'Final Year Project – I',
            creditHours: '0-2',
            category: 'Core',
          },
          {
            code: 'CS402',
            title: 'Domain Elective 3 (Web Engineering)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'CS303',
            title: 'Information Security',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS404',
            title: 'Domain Elective 4 (Advanced Programming)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'CS405',
            title: 'Domain Core 5 (Parallel & Distributed Computing)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 8,
        courses: [
          {
            code: 'CS451',
            title: 'Final Year Project – II',
            creditHours: '0-4',
            category: 'Core',
          },
          {
            code: 'CS403',
            title: 'Domain Elective 5 (Cyber Security)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'CS452',
            title: 'Domain Core 6 (Advanced Database Management Systems)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'CS453',
            title: 'Domain Elective 6 (Mobile Application Development)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'CS454',
            title: 'Domain Elective 7 (Software Testing & Quality Assurance)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
    ],
  },
  {
    program: 'bs-software-engineering',
    source: {
      title: 'Scheme of Study (BSSE), Board of Studies 2025',
      url: BOS_2025,
    },
    creditHours: 134,
    keyCourses: [
      'Software Design & Architecture',
      'Software Construction & Development',
      'Software Quality Engineering',
      'Software Requirement Engineering',
      'Parallel & Distributed Computing',
      'Software Project Management',
    ],
    semesters: [
      {
        number: 1,
        courses: [
          {
            code: 'SEN-102 / ETB-103',
            title: 'Serat Un Nabi (PBUH)/ Ethical Behaviour (for non Muslim Students)',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'ECO-109',
            title: 'Introduction to Economics',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'GE-104',
            title: 'Natural Science (Applied Physics)',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'ENG-111',
            title: 'Functional English',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'CS-101',
            title: 'Programming Fundamentals',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'MH-101',
            title: 'Mathematics I',
            creditHours: '3-0',
            category: 'NC',
          },
          {
            code: 'CS-102',
            title: 'Applications of Information and Communication Technologies',
            creditHours: '2-1',
            category: 'GRR',
          },
          {
            code: 'THQ-101',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 2,
        courses: [
          {
            code: 'GE-151',
            title: 'QR 1 (Calculus and Analytic Geometry)',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'FEQ-155 / ETH-156',
            title: 'Fehm-e-Quran-1 (for Muslim Students)/ Ethics-I for non Muslim Students',
            creditHours: '1-0',
            category: 'GER',
          },
          {
            code: 'CS151',
            title: 'Object Oriented Programming',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'ENG-152',
            title: 'Expository Writing',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'MH-151',
            title: 'Mathematics II',
            creditHours: '3-0',
            category: 'NC',
          },
          {
            code: 'THQ-151',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'MAT-153',
            title: 'Basic Mathematics',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'STA-154',
            title: 'Basic Statistics',
            creditHours: '3-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 3,
        courses: [
          {
            code: 'CS201',
            title: 'Data Structures',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'CS202',
            title: 'Computer Networks',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS203',
            title: 'Digital Logic Design',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS252',
            title: 'Operating Systems',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'IST-202 / ETH-203',
            title: 'Islamic Studies/ Ethics (for non Muslim students)',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'THQ-201',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'ICP-205',
            title: 'Ideology and Constitution of Pakistan',
            creditHours: '2-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 4,
        courses: [
          {
            code: 'CS254',
            title: 'Computer Organization & Assembly Language',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS253',
            title: 'Analysis of Algorithms',
            creditHours: '3-0',
            category: 'Core',
          },
          {
            code: 'CS251',
            title: 'Database Systems',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'CCE-253',
            title: 'Civics and Community Engagement',
            creditHours: '2-0',
          },
          {
            code: 'FEQ-255 / ETH-256',
            title: 'Fehm-e-Quran-II (for Muslim Students)/ Ethics-II for non Muslim Students',
            creditHours: '1-0',
            category: 'GER',
          },
          {
            code: 'ENT-252',
            title: 'Entrepreneurship',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'THQ-251',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'PST-255',
            title: 'Pakistan Studies',
            creditHours: '2-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 5,
        courses: [
          {
            code: 'MT301',
            title: 'Probability & Statistics',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'CS301',
            title: 'Artificial Intelligence',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS302',
            title: 'Software Engineering',
            creditHours: '3-0',
            category: 'Core',
          },
          {
            code: 'SE301',
            title: 'Domain Core 1 (Software Design & Architecture)',
            creditHours: '3-0',
            category: 'Domain Core',
          },
          {
            code: 'SS351',
            title: 'Elective Supporting Course (Introduction to Marketing)',
            creditHours: '3-0',
            category: 'SS',
          },
          {
            code: 'SE302',
            title: 'Domain Core 2 (Software Construction & Development)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 6,
        courses: [
          {
            code: 'MT352',
            title: 'Multivariable Calculus',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'MT351',
            title: 'Linear Algebra',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'SE351',
            title: 'Domain Core 3 (Software Quality Engineering)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'SE352',
            title: 'Domain Core 4 (Software Requirement Engineering)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'SE353',
            title: 'Domain Elective 1 (Software Verification and Validation)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'SE354',
            title: 'Domain Elective 2 (Object Oriented Analysis and Design)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 7,
        courses: [
          {
            code: 'CS401',
            title: 'Final Year Project – I',
            creditHours: '0-2',
            category: 'Core',
          },
          {
            code: 'CS353',
            title: 'Domain Elective 3 (Web Technologies)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'CS304',
            title: 'Domain Elective 4 (Theory of Automata)',
            creditHours: '3-0',
            category: 'Domain Elective',
          },
          {
            code: 'CS303',
            title: 'Information Security',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS405',
            title: 'Domain Core 5 (Parallel & Distributed Computing)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 8,
        courses: [
          {
            code: 'CS451',
            title: 'Final Year Project – II',
            creditHours: '0-4',
            category: 'Core',
          },
          {
            code: 'CS351',
            title: 'Domain Elective 5 (HCI and Computer Graphics)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'CS402',
            title: 'Domain Elective 6 (Web Engineering)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'CS452',
            title: 'Domain Elective 7 (Advanced Database Management System)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'SE401',
            title: 'Domain Core 6 (Software Project Management)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
    ],
  },
  {
    program: 'bs-information-technology',
    source: {
      title: 'Scheme of Study (BSIT), Board of Studies 2025',
      url: BOS_2025,
    },
    creditHours: 134,
    keyCourses: [
      'Web Technologies',
      'DB Administration and Management',
      'System & Network Administration',
      'Information Technology Infrastructure',
      'Parallel & Distributed Computing',
      'Cyber Security',
    ],
    semesters: [
      {
        number: 1,
        courses: [
          {
            code: 'SEN-102 / ETB-103',
            title: 'Serat Un Nabi (PBUH)/ Ethical Behaviour (for non Muslim Students)',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'ECO-109',
            title: 'Introduction to Economics',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'GE-104',
            title: 'Natural Science (Applied Physics)',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'ENG-111',
            title: 'Functional English',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'CS-101',
            title: 'Programming Fundamentals',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'MH-101',
            title: 'Mathematics I',
            creditHours: '3-0',
            category: 'NC',
          },
          {
            code: 'CS-102',
            title: 'Applications of Information and Communication Technologies',
            creditHours: '2-1',
            category: 'GRR',
          },
          {
            code: 'THQ-101',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 2,
        courses: [
          {
            code: 'GE-151',
            title: 'QR 1 (Calculus and Analytic Geometry)',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'FEQ-155 / ETH-156',
            title: 'Fehm-e-Quran-1 (for Muslim Students)/ Ethics-I for non Muslim Students',
            creditHours: '1-0',
            category: 'GER',
          },
          {
            code: 'CS151',
            title: 'Object Oriented Programming',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'ENG-152',
            title: 'Expository Writing',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'MH-151',
            title: 'Mathematics II',
            creditHours: '3-0',
            category: 'NC',
          },
          {
            code: 'THQ-151',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'MAT-153',
            title: 'Basic Mathematics',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'STA-154',
            title: 'Basic Statistics',
            creditHours: '3-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 3,
        courses: [
          {
            code: 'CS201',
            title: 'Data Structures',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'CS202',
            title: 'Computer Networks',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS203',
            title: 'Digital Logic Design',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS252',
            title: 'Operating Systems',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'IST-202 / ETH-203',
            title: 'Islamic Studies/ Ethics (for non Muslim students)',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'THQ-201',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'ICP-205',
            title: 'Ideology and Constitution of Pakistan',
            creditHours: '2-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 4,
        courses: [
          {
            code: 'CS254',
            title: 'Computer Organization & Assembly Language',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS253',
            title: 'Analysis of Algorithms',
            creditHours: '3-0',
            category: 'Core',
          },
          {
            code: 'CS251',
            title: 'Database Systems',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'CCE-253',
            title: 'Civics and Community Engagement',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'FEQ-255 / ETH-256',
            title: 'Fehm-e-Quran-II (for Muslim Students)/ Ethics-II for non Muslim Students',
            creditHours: '1-0',
            category: 'GER',
          },
          {
            code: 'ENT-252',
            title: 'Entrepreneurship',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'THQ-251',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'PST-255',
            title: 'Pakistan Studies',
            creditHours: '2-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 5,
        courses: [
          {
            code: 'MT301',
            title: 'Probability & Statistics',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'CS301',
            title: 'Artificial Intelligence',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS302',
            title: 'Software Engineering',
            creditHours: '3-0',
            category: 'Core',
          },
          {
            code: 'CS353',
            title: 'Domain Core 1 (Web Technologies)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'CS303',
            title: 'Information Security',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'SS351',
            title: 'Elective Supporting Course (Introduction to Marketing)',
            creditHours: '3-0',
            category: 'SS',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 6,
        courses: [
          {
            code: 'MT151',
            title: 'Linear Algebra',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'MT352',
            title: 'Multivariable Calculus',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'IT351',
            title: 'Domain Core 2 (DB Administration and Management)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'IT352',
            title: 'Domain Core 3 (System & Network Administration)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'IT353',
            title: 'Domain Elective 1 (Virtual System and Services)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'CS305',
            title: 'Domain Elective 2 (Computer Architecture)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 7,
        courses: [
          {
            code: 'CS401',
            title: 'Final Year Project – I',
            creditHours: '0-2',
            category: 'Core',
          },
          {
            code: 'IT402',
            title: 'Domain Elective 3 (Network Security)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'IT403',
            title: 'Domain Elective 4 (Enterprise System)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'CS402',
            title: 'Domain Elective 5 (Web Engineering)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'IT401',
            title: 'Domain Core 4 (Information Technology Infrastructure)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 8,
        courses: [
          {
            code: 'CS451',
            title: 'Final Year Project – II',
            creditHours: '0-4',
            category: 'Core',
          },
          {
            code: 'CS405',
            title: 'Domain Core 5 (Parallel & Distributed Computing)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'CS304',
            title: 'Domain Elective 6 (Theory of Automata)',
            creditHours: '3-0',
            category: 'Domain Elective',
          },
          {
            code: 'CS351',
            title: 'Domain Elective 7 (HCI and Computer Graphics)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'CS403',
            title: 'Domain Core 4 (Cyber Security)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
        ],
      },
    ],
  },
  {
    program: 'bs-artificial-intelligence',
    source: {
      title: 'Scheme of Study (BSAI), Board of Studies 2025',
      url: BOS_2025,
    },
    creditHours: 134,
    keyCourses: [
      'Programming for AI',
      'Artificial Neural Networks & Deep Learning',
      'Machine Learning',
      'Knowledge Representation & Reasoning',
      'Parallel & Distributed Computing',
      'Computer Vision',
    ],
    semesters: [
      {
        number: 1,
        courses: [
          {
            code: 'SEN-102 / ETB-103',
            title: 'Serat Un Nabi (PBUH)/ Ethical Behaviour (for non Muslim Students)',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'ECO-109',
            title: 'Introduction to Economics',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'GE-104',
            title: 'Natural Science (Applied Physics)',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'ENG-111',
            title: 'Functional English',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'CS-101',
            title: 'Programming Fundamentals',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'MH-101',
            title: 'Mathematics I',
            creditHours: '3-0',
            category: 'NC',
          },
          {
            code: 'CS-102',
            title: 'Applications of Information and Communication Technologies',
            creditHours: '2-1',
            category: 'GER',
          },
          {
            code: 'THQ-101',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 2,
        courses: [
          {
            code: 'GE-151',
            title: 'QR 1 (Calculus and Analytic Geometry)',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'FEQ-155 / ETH-156',
            title: 'Fehm-e-Quran-1 (for Muslim Students)/ Ethics-I for non Muslim Students',
            creditHours: '1-0',
            category: 'GER',
          },
          {
            code: 'CS151',
            title: 'Object Oriented Programming',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'ENG-152',
            title: 'Expository Writing',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'MH-151',
            title: 'Mathematics II',
            creditHours: '3-0',
            category: 'NC',
          },
          {
            code: 'THQ-151',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'MAT-153',
            title: 'Basic Mathematics',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'STA-154',
            title: 'Basic Statistics',
            creditHours: '3-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 3,
        courses: [
          {
            code: 'CS201',
            title: 'Data Structures',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'CS202',
            title: 'Computer Networks',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS203',
            title: 'Digital Logic Design',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS252',
            title: 'Operating Systems',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'IST-202 / ETH-203',
            title: 'Islamic Studies/ Ethics (for non Muslim students)',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'THQ-201',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'ICP-205',
            title: 'Ideology and Constitution of Pakistan',
            creditHours: '2-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 4,
        courses: [
          {
            code: 'CS254',
            title: 'Computer Organization & Assembly Language',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS253',
            title: 'Analysis of Algorithms',
            creditHours: '3-0',
            category: 'Core',
          },
          {
            code: 'CS251',
            title: 'Database Systems',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'CCE-253',
            title: 'Civics and Community Engagement',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'FEQ-255 / ETH-256',
            title: 'Fehm-e-Quran-II (for Muslim Students)/ Ethics-II for non Muslim Students',
            creditHours: '1-0',
            category: 'GER',
          },
          {
            code: 'ENT-252',
            title: 'Entrepreneurship',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'THQ-251',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'PST-255',
            title: 'Pakistan Studies',
            creditHours: '2-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 5,
        courses: [
          {
            code: 'MT301',
            title: 'Probability & Statistics',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'CS301',
            title: 'Artificial Intelligence',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS302',
            title: 'Software Engineering',
            creditHours: '3-0',
            category: 'Core',
          },
          {
            code: 'MT352',
            title: 'Multivariable Calculus',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'MT351',
            title: 'Linear Algebra',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'SS351',
            title: 'Elective Supporting Course (Introduction to Marketing)',
            creditHours: '3-0',
            category: 'SS',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 6,
        courses: [
          {
            code: 'AI 301',
            title: 'Domain Core 1 (Programming for AI)',
            creditHours: '3-0',
            category: 'Domain Core',
          },
          {
            code: 'AI 351',
            title: 'Domain Core 2 (Artificial Neural Networks & Deep Learning)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'AI 302',
            title: 'Domain Core 3 (Machine Learning)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'AI 352',
            title: 'Domain Core 4 (Knowledge Representation & Reasoning)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'CS351',
            title: 'Domain Elective 1 (HCI & Computer Graphics)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'AI 353',
            title: 'Domain Elective 2 (Natural Language Processing)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 7,
        courses: [
          {
            code: 'CS401',
            title: 'Final Year Project – I',
            creditHours: '0-2',
            category: 'Core',
          },
          {
            code: 'AI 401',
            title: 'Domain Elective 3 (Data Mining)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'AI 403',
            title: 'Domain Elective 4 (Advanced Statistics)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'CS304',
            title: 'Domain Elective 5 (Theory of Automata)',
            creditHours: '3-0',
            category: 'Domain Elective',
          },
          {
            code: 'CS 405',
            title: 'Domain Core 5 (Parallel & Distributed Computing)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 8,
        courses: [
          {
            code: 'CS451',
            title: 'Final Year Project – II',
            creditHours: '0-4',
            category: 'Core',
          },
          {
            code: 'CS303',
            title: 'Information Security',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'AI 451',
            title: 'Domain Core 6 (Computer Vision)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'AI 402',
            title: 'Domain Elective 6 (Speech Processing)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'AI 452',
            title: 'Domain Elective 7 (Reinforcement Learning)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-1',
            category: 'NC',
          },
        ],
      },
    ],
  },
  {
    program: 'bs-data-science',
    source: {
      title: 'Scheme of Study (BSDS), Board of Studies 2025',
      url: BOS_2025,
    },
    creditHours: 134,
    keyCourses: [
      'Introduction to Data Science',
      'Advanced Statistics',
      'Data Mining',
      'Data Visualization',
      'Parallel & Distributed Computing',
      'Data Warehousing & Business Intelligence',
    ],
    semesters: [
      {
        number: 1,
        courses: [
          {
            code: 'SEN-102 / ETB-103',
            title: 'Serat Un Nabi (PBUH)/ Ethical Behaviour (for non Muslim Students)',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'ECO-109',
            title: 'Introduction to Economics',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'GE-104',
            title: 'Natural Science (Applied Physics)',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'ENG-111',
            title: 'Functional English',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'CS-101',
            title: 'Programming Fundamentals',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'MH-101',
            title: 'Mathematics I',
            creditHours: '3-0',
            category: 'NC',
          },
          {
            code: 'CS-102',
            title: 'Applications of Information and Communication Technologies',
            creditHours: '2-1',
            category: 'GER',
          },
          {
            code: 'THQ-101',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 2,
        courses: [
          {
            code: 'GE-151',
            title: 'QR 1 (Calculus and Analytic Geometry)',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'FEQ-155 / ETH-156',
            title: 'Fehm-e-Quran-1 (for Muslim Students)/ Ethics-I for non Muslim Students',
            creditHours: '1-0',
            category: 'GER',
          },
          {
            code: 'CS151',
            title: 'Object Oriented Programming',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'ENG-152',
            title: 'Expository Writing',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'MH-151',
            title: 'Mathematics II',
            creditHours: '3-0',
            category: 'NC',
          },
          {
            code: 'THQ-151',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'MAT-153',
            title: 'Basic Mathematics',
            creditHours: '3-0',
            category: 'GER',
          },
          {
            code: 'STA-154',
            title: 'Basic Statistics',
            creditHours: '3-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 3,
        courses: [
          {
            code: 'CS201',
            title: 'Data Structures',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'CS202',
            title: 'Computer Networks',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS203',
            title: 'Digital Logic Design',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS252',
            title: 'Operating Systems',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'IST-202 / ETH-203',
            title: 'Islamic Studies/ Ethics (for non Muslim students)',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'THQ-201',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'ICP-205',
            title: 'Ideology and Constitution of Pakistan',
            creditHours: '2-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 4,
        courses: [
          {
            code: 'CS254',
            title: 'Computer Organization & Assembly Language',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS253',
            title: 'Analysis of Algorithms',
            creditHours: '3-0',
            category: 'Core',
          },
          {
            code: 'CS251',
            title: 'Database Systems',
            creditHours: '3-1',
            category: 'Core',
          },
          {
            code: 'CCE-253',
            title: 'Civics and Community Engagement',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'FEQ-255 / ETH-256',
            title: 'Fehm-e-Quran-II (for Muslim Students)/ Ethics-II for non Muslim Students',
            creditHours: '1-0',
            category: 'GER',
          },
          {
            code: 'ENT-252',
            title: 'Entrepreneurship',
            creditHours: '2-0',
            category: 'GER',
          },
          {
            code: 'THQ-251',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
          {
            code: 'PST-255',
            title: 'Pakistan Studies',
            creditHours: '2-0',
            category: 'GER',
          },
        ],
      },
      {
        number: 5,
        courses: [
          {
            code: 'MT301',
            title: 'Probability & Statistics',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'CS301',
            title: 'Artificial Intelligence',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'CS302',
            title: 'Software Engineering',
            creditHours: '3-0',
            category: 'Core',
          },
          {
            code: 'CS304',
            title: 'Domain Elective 1 (Theory of Automata)',
            creditHours: '3-0',
            category: 'Domain Elective',
          },
          {
            code: 'DS 301',
            title: 'Domain Core 1 (Introduction to Data Science)',
            creditHours: '3-0',
            category: 'Domain Core',
          },
          {
            code: 'SS351',
            title: 'Elective Supporting Course (Introduction to Marketing)',
            creditHours: '3-0',
            category: 'SS',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 6,
        courses: [
          {
            code: 'MT351',
            title: 'Linear Algebra',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'MT352',
            title: 'Multivariable Calculus',
            creditHours: '3-0',
            category: 'Maths',
          },
          {
            code: 'DS 351',
            title: 'Domain Core 2 (Advanced Statistics)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'DS 352',
            title: 'Domain Core 3 (Data Mining)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'CS351',
            title: 'Domain Elective 2 (HCI & Computer Graphics)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'DS 353',
            title: 'Domain Elective 3 (Advanced Database Management Systems)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 7,
        courses: [
          {
            code: 'CS401',
            title: 'Final Year Project – I',
            creditHours: '0-2',
            category: 'Core',
          },
          {
            code: 'DS 401',
            title: 'Domain Elective 4 (Big Data Analytics)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'DS 402',
            title: 'Domain Elective 5 (Machine Learning)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'DS 404',
            title: 'Domain Core 4 (Data Visualization)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'CS 405',
            title: 'Domain Core 5 (Parallel & Distributed Computing)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
      {
        number: 8,
        courses: [
          {
            code: 'CS451',
            title: 'Final Year Project – II',
            creditHours: '0-4',
            category: 'Core',
          },
          {
            code: 'DS 451',
            title: 'Domain Core 6 (Data Warehousing & Business Intelligence)',
            creditHours: '2-1',
            category: 'Domain Core',
          },
          {
            code: 'CS303',
            title: 'Information Security',
            creditHours: '2-1',
            category: 'Core',
          },
          {
            code: 'DS 452',
            title: 'Domain Elective 7 (Business Process Analysis)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'DS 403',
            title: 'Domain Elective 6 (Artificial Neural Networks & Deep Learning)',
            creditHours: '2-1',
            category: 'Domain Elective',
          },
          {
            code: 'ISL 118',
            title: 'Teaching of the Holy Quran with Translation, Tafseer & Tajweed',
            creditHours: '2-0',
            category: 'NC',
          },
        ],
      },
    ],
  },
];

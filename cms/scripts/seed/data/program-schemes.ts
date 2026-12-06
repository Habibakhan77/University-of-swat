/**
 * Schemes of studies, semester by semester, copied exactly from the official curriculum documents on
 * uswat.edu.pk (the department "Curriculum" tab). Only programs whose official scheme is available are listed;
 * the website hides the section for the others.
 */
export interface SchemeCourse {
  code?: string;
  title: string;
  /** As printed, e.g. "3" or "3(2-1)". */
  creditHours?: string;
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

export const PROGRAM_SCHEMES: ProgramScheme[] = [];

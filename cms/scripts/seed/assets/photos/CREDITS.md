# Photo credits

All photos here are the University of Swat's own, from its website [uswat.edu.pk](https://uswat.edu.pk) or its
official [Facebook page](https://www.facebook.com/universityofswat/), and are credited on the site as
**"Photo: University of Swat"**, linked to where each was published (see `../../data/photos.ts`). Copies are
at most 1920px wide without metadata (the Facebook photos are 1600px: WebP at quality 90, or the JPEG original for the main gate and Main Campus); the seed converts every
photo to WebP for upload.

Picked for sharpness and light, at least 800px wide. Posters, notices and text-heavy images were skipped: the
Allama Iqbal Day notification, the KPEF scholarship poster and the One Planet One Health conference poster.
Those posts, and HEC DLSEI 3.0 Cohort 4 (only a flow-chart graphic), get a text-free branded gradient.

| File | Used for | Source page |
| --- | --- | --- |
| `main-campus.jpg` | Hero (research slide), Main Campus card | Facebook page |
| `main-gate.jpg` | Hero (second slide), homepage stats | Facebook page |
| `hero-gate-grey-illustration.webp` | Hero (first slide). A drawn illustration supplied by the team (1756×895, full size), credited **"Illustration"** (never "Photo") with no link | Supplied by the team |
| `hero-gate-illustration.jpg` | Homepage Admissions banner. A drawn illustration supplied by the team, credited **"Illustration"** (never "Photo") with no link | Supplied by the team |
| `women-campus.webp` | Women Campus card, About page hero (panorama, uploaded at its own size) | Facebook page |
| `women-campus-gate.webp` | Homepage "I am a…" visitor card (the right part of `women-campus.webp`) | Facebook page |
| `faculty-pncs-geology-field-work.webp` | Physical, Numerical and Computational Sciences card and header | `/2022/09/5-days-geological-field-excursion-in-north-pakistan/` |
| `faculty-bcs-remote-sensing-training.webp` | Biological and Chemical Sciences card and header | `/2026/07/seven-day-training-program-on-climate-resilient-agriculture/` |
| `faculty-rlhls-law-supreme-court.webp` | Religious, Languages, Humanities and Legal Studies card and header | `/2025/05/8th-semester-department-of-law-and-sharia-…/` |
| `faculty-mass-heritage-seminar.webp` | Management, Art and Social Sciences card and header | `/2024/04/world-heritage-day/` |
| `faculty-ahs-illustration.webp` | Allied Health Sciences card and header. A drawn illustration supplied by the team (1672×941, WebP quality 90, uploaded full size), credited **"Illustration"** (never "Photo") with no link | Supplied by the team |
| `faculty-hunerkada-illustration.webp` | Hunerkada card and header. A drawn illustration supplied by the team (1672×941, WebP quality 90, uploaded full size), credited **"Illustration"** with no link | Supplied by the team |
| `hero-campus-mountains.jpg` | Hero (admissions slide), Admissions page hero, Open Graph image | `/maincampus/` |
| `vc-husnul-amin.jpg` | Vice Chancellor (homepage VC message, About leadership) | Homepage VC message |
| `campus-library-hall.webp` | Central Library card and page (Campus Life). Right half of a two-photo collage, cropped to the library hall (714×496, below the usual 800px minimum: no larger library photo is published) | `/2023/09/chiragh-project/` |
| `post-*.jpg`, `post-*.webp` | Cover of the matching news, announcement or event (event and meeting photos are never used in the hero) | That post |
| `dcst-nsct-2026.webp`, `post-dcst-nsct-2026.webp` | DCST achievement card (720×1280, the largest published) and its news cover (a 16:9 cut of it) | `/2026/06/university-of-swat-celebrates-an-extraordinary-milestone-as-mr-inamullah/` |
| `dcst-hec-researchers-2026.webp` | DCST achievement card (HEC ceremony) | `/2026/04/recognizing-distinguished-pakistani-researchers-and-scientists/` |
| `post-dcst-lahore-visit.webp`, `dcst-lahore-visit-*.webp` | Cover and gallery of the DCST industrial visit post | `/2025/01/industrial-visit-to-lahore-of-7th-semester-students-of-dcst/` |
| `dcst-cisco-lab-*.webp` | DCST CISCO Lab card and gallery | `/2023/10/cisco-lab-inauguration/` |
| `dcst-yes-expo-2026-poster.webp`, `post-dcst-yes-expo-2026.webp`, `dcst-yes-expo-2026-team.webp` | YES Expo 2026 post: the department's poster in full, a 16:9 cut of its top photo for the card, and that photo for the gallery. Credit "Photo: DCST, University of Swat" | Shared by the department (not online) |
| `dcst-inamullah-hec-award-1…5.webp` | Mr. Inamullah's achievement (thumbnails) and the DCST gallery. Credit "Photo: DCST, University of Swat" | Shared by the department (not online) |

The main gate and Main Campus photos from the Facebook page replaced the older uswat.edu.pk copies
(1280×563 and 1145×685, soft and over-compressed); the new ones are 1600×900 and much sharper.

Faculty photos: one real activity of each faculty's own departments (field work, a study visit, a training, a seminar), from its news posts on uswat.edu.pk; the department pages only carry staff portraits. Allied Health Sciences and Hunerkada have no usable photo yet (posters, another university's facilities, or meetings), so the website draws their pattern card. Add one to `FACULTY_PHOTOS` when published.

The crest in `../brand/uswat-logo.png` is from the uswat.edu.pk header. `../brand/dcst-logo.webp` is the DCST logo approved by
the head of the department, cut out of its white background along its gold rim (transparent, 640 px).

Posters, notices and advertisements are not stored here: the seed copies them, with tender, job and download
documents, from uswat.edu.pk at seed time (cached in `cms/.seed-cache/`, see `lib/media.ts` → `remote()`) and shows
them in full on the post, tender or job page.

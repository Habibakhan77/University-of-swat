# Old-URL redirects

Built 2026-12-10 by `node tools/wp-migrate/src/redirects.ts` and saved in Strapi as **Old Website Redirect**
entries (source: import). The website answers each old address with a permanent redirect (301): see
`frontend/src/lib/legacy-redirects.ts` and `frontend/src/proxy.ts`.

## What is mapped: 3,809 old addresses

| Old address | Goes to | Count |
|---|---|---|
| News posts `/yyyy/mm/slug/` + `/?p=ID` | `/news/<slug>` | 1486 |
| Jobs `/yyyy/mm/slug/` + `/?p=ID` | `/jobs/<slug>` | 404 |
| Tenders `/yyyy/mm/slug/` + `/?p=ID` | `/tenders/<slug>` | 446 |
| Hidden entries (personal data: 34 posts, 19 jobs) | `/news` | 106 |
| Pages `/slug/` + `/?page_id=ID` with a counterpart | department, program, office, About, Admissions… | 362 |
| Pages with no counterpart yet (list below) | `/moved?from=…` (302) | 72 |
| Categories `/category/slug/` + `/?cat=ID` | `/news?category=…`, `/tenders`, `/jobs` | 10 |
| Files `/wp-content/uploads/…` copied into Strapi | the same file in the Media Library | 923 (891 PDFs, 32 images) |

All 1,221 old posts and 219 old pages are covered. (Four pages have the same address on both sites, such as
`/downloads` and `/gallery`, so they need no redirect.) Old addresses are compared in lower case, with or without
the trailing slash and percent-encoding, and `/index.php?p=ID` works like `/?p=ID`.

A post, job or tender that is not published on the new site goes to the News page. That includes the 53 entries
hidden for personal data (`PERSONAL_DATA.md`), and the script checks this again each time it runs.

**Not in the map, on purpose:** PDFs the import did not copy (not linked from any post, or missing on the old
site) and WordPress archives, tags, feeds and author pages. Those, and any other address only WordPress had, go
to the **This page has moved** page (`/moved`, 302 so it can be replaced later). The page shows the old address,
up to five pages that match its words (the same search as Ctrl+K), a search box filled in with those words, and
links to the main sections, in English and Urdu. Search engines don't index it. Any other unknown address shows the
normal 404.

**Hidden entries' new-site addresses:** the map also holds 53 entries such as `/news/provisional-status` → `/news`
(3,862 entries in all). The website uses them only while no published post, tender or job has that slug: the proxy
(`frontend/src/lib/entry-guard.ts`) then answers **307** to News (`/ur/news` on Urdu pages). An unknown slug gets
a real **404**. If the University publishes one of these entries again, its page shows at once.

**Editors** can add or correct redirects in Strapi (*Content Manager → Old Website Redirect*). The script never
changes their entries (source: manual), and the website picks up changes within 5 minutes.

## Pages with no counterpart yet (36)

They redirect to `/moved`. To give one a real address, edit its entry in Strapi (search by old path).

- `/e-office` (e-Office)
- `/malakand-division-universities` (Malakand Division Universities)
- `/department-of-home-economics` (Department of Home Economics)
- `/digital-learning-skills-enrichment-initiative` (Digital Learning & Skills Enrichment Initiative)
- `/higher-education-system-strengthening-activity-hessa` (HIGHER EDUCATION SYSTEM STRENGTHENING ACTIVITY (HESSA))
- `/blended-learning-corner` (Blended Learning Corner)
- `/campus-management-system-uswat` (Campus Management System – USWAT)
- `/open-day` (Open Day)
- `/office-365` (Office 365)
- `/accommodation-for-conference` (Accommodation for conference)
- `/red-crescent-building` (Red Crescent Building)
- `/37th-meeting-of-the-syndicate` (37th Meeting of the Syndicate)
- `/international-womens-day` (International Women’s day)
- `/the-australian-high-commissioner-to-pakistan-dr-geoffrey-shaw-visited-university-of-swat-along-with-other-distinguished-delegates-from-australian-high-commission-and-undp` (The Australian High Commissioner to Pakistan Dr. Geoffrey Shaw visited University of Swat along with other distinguished delegates from Australian High Commission and UNDP)
- `/mou-was-signed-between-university-of-swat-and-pakistan-alliance-for-maths-and-sciencespams` ((MoU) was signed between University of Swat and Pakistan Alliance for Maths and Sciences(PAMS).)
- `/ونیورسٹی-آف-سوات-نے-ڈاکٹر-فضل-معبود-کی-ش` (Dr Fazal Mabood joined University of Swat as Professor of Chemistry)
- `/inauguration-of-three-computer-labs` (Inauguration of three Computer Labs)
- `/mou-signed-between-university-of-swat-undp` (MOU signed between University of Swat & UNDP)
- `/learning-management-system-lms` (Learning Management System (LMS))
- `/university-of-swat-36th-meeting-of-the-syndicate` (University of Swat 36th Meeting of the Syndicate)
- `/associate-degree-training-for-affiliated-colleges` (Associate Degree Training for affiliated colleges)
- `/university-of-swat-signed-mou-with-kpitb-pitb-for-the-establishment-of-national-incubation-centre-nic-at-university-of-swat` (University of Swat signed MoU with KPITB/PITB for the establishment of National Incubation Centre (NIC) at University of Swat)
- `/university-of-swat-signed-a-memorandum-of-understanding-mou-with-mugla-sitki-kocman-university-turkey-for-academic-research-collaboration` (University of Swat Signed a Memorandum of Understanding (MoU) with Muğla Sıtkı Koçman University Turkey for Academic & Research Collaboration)
- `/third-academic-council` (Third Academic Council)
- `/prof-dr-muhammad-qasim-as-dean-faculty-of-chemical-sciences` (Prof. Dr. Muhammad Qasim as Dean Faculty of Chemical Sciences)
- `/political-map-of-pakistan` (Political Map of Pakistan)
- `/university-of-swat-slams-france-over-campaign-of-islamophobia` (University of Swat slams France over campaign of Islamophobia)
- `/university-of-swat-denied-the-allegations-leveled-by-a-female-teacher-against-some-of-the-administrative-officers` (University of Swat denied the allegations leveled by a female teacher against some of the administrative officers)
- `/dr-imran-phd-thesis-defense` (Dr. Imran PhD Thesis defense)
- `/election-administrative-officers-and-faculty-members` (Election (Administrative Officers and Faculty Members))
- `/online-classes` (Online Classes)
- `/online-classes-and-courses-material` (Online Classes and Courses Material)
- `/convocation-2022` (2nd Convocation)
- `/private-sector-affiliated-colleges` (Private Sector Affiliated Colleges)
- `/public-sector-affiliated-colleges` (Public Sector Affiliated Colleges)
- `/college-of-home-sciences` (College of Home Sciences)

## Test (2026-12-10, local dev server)

36 old addresses requested with `curl`. *First answer* is the website's own response; *Ends at* is
where a browser lands after following every redirect.

| Old address | Kind | First answer | Ends at | Final status |
|---|---|---|---|---|
| `/2019/09/date-sheet-for-ma-msc-annual-exam-2019-final-year` | post | 301 | `/news/date-sheet-for-ma-msc-annual-exam-2019-final-year` | 200 |
| `/2019/09/rally-regarding-solidarity-with-kashmir` | post | 301 | `/news/rally-regarding-solidarity-with-kashmir` | 200 |
| `/?p=117` | ?p= post ID | 301 | `/news/date-sheet-for-ma-msc-annual-exam-2019-final-year` | 200 |
| `/2019/09/walk-in-interview-for-the-post-of-assistant-programmerbps1…` | post | 301 | `/jobs/walk-in-interview-for-the-post-of-assistant-programmerbps16-h…` | 200 |
| `/?p=124` | ?p= post ID | 301 | `/jobs/walk-in-interview-for-the-post-of-assistant-programmerbps16-h…` | 200 |
| `/2019/09/tender-of-chemical-lab-equipment-under-hec-funded-project-…` | post | 301 | `/tenders/tender-of-chemical-lab-equipment-under-hec-funded-project-…` | 200 |
| `/?p=111` | ?p= post ID | 301 | `/tenders/tender-of-chemical-lab-equipment-under-hec-funded-project-…` | 200 |
| `/2019/09/provisional-status` | hidden post (personal data) | 301 | `/news` | 200 |
| `/2019/09/revised-merit-list-for-remaining-laptops` | hidden post (personal data) | 301 | `/news` | 200 |
| `/?p=83` | ?p= post ID | 301 | `/news` | 200 |
| `/department-for-food-and-nutrition-sciences` | page | 301 | `/academics/allied-health-sciences/food-and-nutrition-sciences` | 200 |
| `/department-of-nursing-and-public-health` | page | 301 | `/academics/allied-health-sciences/nursing-and-public-health` | 200 |
| `/department-for-pharmaceutical-and-rehabilitation-sciences` | page | 301 | `/academics/allied-health-sciences/pharmaceutical-and-rehabilitation…` | 200 |
| `/department-for-medical-technologies` | page | 301 | `/academics/allied-health-sciences/medical-technologies` | 200 |
| `/?page_id=35492` | ?page_id= page ID | 301 | `/academics/hunerkada` | 200 |
| `/e-office` | page | 302 | `/moved?from=/e-office` | 200 |
| `/?page_id=32920` | ?page_id= page ID | 302 | `/moved?from=/e-office` | 200 |
| `/category/announcements` | category | 301 | `/news?category=announcement` | 200 |
| `/?cat=4` | ?cat= category ID | 301 | `/news?category=announcement` | 200 |
| `/wp-content/uploads/2026/12/employment-form.pdf` | PDF | 301 | `/uploads/Employment_Form_33cb722f76.pdf` | 200 |
| `/wp-content/uploads/2026/12/nbp-bank-slip.pdf` | PDF | 301 | `/uploads/NBP_Bank_Slip_e27a44b549.pdf` | 200 |
| `/wp-content/uploads/2024/12/images.jpg` | image | 301 | `/uploads/images_422a8c5343.jpg` | 200 |
| `/2019/09/Provisional-Status` | post, typed in capitals | 301 | `/news` | 200 |
| `/about-university` | page | 301 | `/about` | 200 |
| `/index.php?p=83` | index.php?p= | 301 | `/news` | 200 |
| `/2018/01/this-post-never-existed/` | unknown old address | 308 | `/moved?from=/2018/01/this-post-never-existed` | 200 |
| `/wp-content/uploads/2020/04/Tender-Notice-2.pdf` | unknown old address | 302 | `/moved?from=/wp-content/uploads/2020/04/tender-notice-2.pdf` | 200 |
| `/?p=99999999` | unknown post ID | 302 | `/moved?from=/?p=99999999` | 200 |
| `/category/does-not-exist/` | unknown old address | 308 | `/moved?from=/category/does-not-exist` | 200 |
| `/feed/` | unknown old address | 308 | `/moved?from=/feed` | 200 |
| `/this-is-just-a-typo` | not an old address | 404 | `/this-is-just-a-typo` | 404 |
| `/news` | new page (untouched) | 200 | `/news` | 200 |
| `/2019/09/provisional-status/` | hidden post (personal data) | 308 | `/news` | 200 |
| `/about-university/` | page | 308 | `/about` | 200 |
| `/ونیورسٹی-آف-سوات-نے-ڈاکٹر-فضل-معبود-کی-ش/` | page, Urdu slug | 308 | `/moved?from=/ونیورسٹی-آف-سوات-نے-ڈاکٹر-فضل-معبود-کی-ش` | 200 |
| `/ur/about-university` | not an old address | 404 | `/ur/about-university` | 404 |

All final pages answer 200 (the typo and `/ur/...` show the normal 404, as intended). Old addresses ending in `/`
(the usual WordPress form) first get Next.js's own trailing-slash redirect (308), then the 301: two hops, which
search engines follow and credit normally.

The "moved" page was also checked in a browser: `/2018/01/fee-structure-2018/` suggests *Fee Structure*
(Admissions) and the fee PDFs; `/wp-content/uploads/2020/04/Tender-Notice-2.pdf` suggests five tenders;
`/convocation-2022/` suggests the 2nd Convocation news (also in Urdu, `/ur/moved`).

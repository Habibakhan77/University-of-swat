# Migration dry run: uswat.edu.pk → Strapi

Run on 2026-12-08 15:50 UTC. **Nothing was written to Strapi.**
Requests to the old site in this run: 0 (others came from the local cache), at least 4 s apart.

## Old site

| Posts | 1221 |
| Pages | 219 |
| Categories | 5 |
| Custom post types | My Templates (login required, not public) |
| PDFs in the media library | 2165 |

Posts per year: 2019: 63 · 2020: 142 · 2021: 165 · 2022: 227 · 2023: 142 · 2024: 186 · 2025: 149 · 2026: 147

## Proposed mapping of WP categories (please check)

| WP category | Posts | Becomes |
|---|---|---|
| Latest News | 601 | news |
| Announcements | 275 | announcement |
| Tender | 223 | tender |
| Jobs | 221 | job |
| Events | 191 | event |

Posts by target (a post in several categories takes the first of tender > job > event > announcement > news):

| news | 374 |
| tender | 223 |
| job | 221 |
| announcement | 212 |
| event | 191 |

## Departments

| Title names a department clearly (will be linked) | 28 |
| Department only mentioned in the text (will NOT be linked) | 67 |

## Media (your choice: only PDFs + featured images are downloaded)

| Posts with a featured image | 886 of 1221 |
| Featured images | 52 of 54 referenced (0.0 MB) |
| PDFs linked from posts | 930 (333.7 MB known; 313 without a size) |
| Other linked files (kept as links to the old site) | 2697 |

## Already in our Strapi (published, by source URL or title + date)

| Old posts we already have | 48 |
| To import | 1173 |
| Strapi posts now | 29 |
| Strapi tenders now | 10 |
| Strapi jobs now | 10 |
| Strapi downloads now | 68 |

## Old pages (for the redirect map in part 2)

219 pages. Slugs: `%d9%88%d9%86%db%8c%d9%88%d8%b1%d8%b3%d9%b9%db%8c-%d8%a2%d9%81-%d8%b3%d9%88%d8%a7%d8%aa-%d9%86%db%92-%da%88%d8%a7%da%a9%d9%b9%d8%b1-%d9%81%d8%b6%d9%84-%d9%85%d8%b9%d8%a8%d9%88%d8%af-%da%a9%db%8c-%d8%b4`, `2nd-shift-provisional-merit-list-fall-2021`, `37th-meeting-of-the-syndicate`, `about-university`, `academic-calendar`, `accommodation-for-conference`, `activities`, `administration`, `admission-rules`, `advanced-studies-and-research-board`, `affiliation-rules`, `alumni`, `announcements`, `approved-uniform-format-for-synopses`, `asrb-meeting`, `associate-degree-training-for-affiliated-colleges`, `b-ed-hons`, `ba-llb-law-and-shariah`, `bachelor-of-design`, `bachelor-of-fine-arts`, `bba-hons-2`, `blended-learning-corner`, `bs-archaeology`, `bs-biotechnology-3`, `bs-botany-2`, `bs-botany-wc`, `bs-chemistry-2`, `bs-computer-science-2`, `bs-development-studies-2`, `bs-economics-2`, `bs-english-2`, `bs-environmental-sciences`, `bs-forestry`, `bs-genetics-3`, `bs-geology-2`, `bs-home-economics`, `bs-islamic-studies-2`, `bs-it-2`, `bs-journalism-and-mass-communication-2`, `bs-mathematics-2`, `bs-microbiology-3`, `bs-pakistan-studies-2`, `bs-physics-2`, `bs-psychology-2`, `bs-psychology-3`, `bs-sociology`, `bs-software-engineering`, `bs-tourism-and-hospitality-2`, `bs-zoology-2`, `bs-zoology-wc`, `bushra-kiran-deds-uos`, `campus-management-system-uswat`, `campus-news`, `central-library-office`, `college-of-home-sciences`, `contact-list`, `controller-of-examination-office`, `convocation-2022`, `course-teacher-evaluations-surveys`, `curriculum-2`, `curriculum`, `dean-management-and-social-sciences`, `dean-office-2`, `dean-office-3`, `dean-office-4`, `dean-office`, `department-for-food-and-nutrition-sciences`, `department-for-medical-technologies`, `department-for-pharmaceutical-and-rehabilitation-sciences`, `department-of-agricultural-sciences-and-forestry`, `department-of-archaeology`, `department-of-biotechnology-genetics-forensic-and-microbiology`, `department-of-botany-2`, `department-of-botany`, `department-of-chemistry`, `department-of-climate-change-and-disaster-management`, `department-of-computer-and-software-technology`, `department-of-economics-and-development-studies`, `department-of-english-and-foreign-languages`, `department-of-environmental-sciences`, `department-of-home-economics`, `department-of-islamic-and-arabic-studies`, `department-of-law-sharia`, `department-of-management-commerce`, `department-of-mathematics-and-statistics`, `department-of-media-and-communication-studies`, `department-of-nursing-and-public-health`, `department-of-pashto-and-local-languages`, `department-of-pashto`, `department-of-pharmaceutical-sciences`, `department-of-political-and-international-studies`, `department-of-psychological-studies-wc`, `department-of-psychological-studies`, `department-of-social-and-gender-studies`, `department-of-tourism-and-hospitality`, `department-of-urdu`, `department-of-zoology-2`, `department-of-zoology`, `department_of_education_and_staff_training`, `department_of_geology`, `department_of_pakistan_studies`, `department_of_physics`, `developmental-projects`, `digital-learning-skills-enrichment-initiative`, `digital-library`, `directorate-of-administration`, `directorate-of-admissions`, `directorate-of-advance-studies-and-research`, `directorate-of-it`, `directorate-of-planning-and-development`, `directorate-of-research-and-technological-development`, `directorate-of-sports`, `directorate-of-works`, `downloads`, `dr-fazal-rabbi-deds`, `dr-imran-phd-thesis-defense`, `dr-tariq-shah-deds-uos`, `dr-umar-hayaat-deds-uos`, `e-office`, `election-administrative-officers-and-faculty-members`, `etea-test`, `examination`, `facilities`, `faculty-of-life-sciences`, `faculty`, `fee-structure`, `gallery`, `higher-education-system-strengthening-activity-hessa`, `home`, `hunerkada-center-for-excellence`, `inauguration-of-three-computer-labs`, `institute-of-cultural-heritage-tourism-and-hospitality-management`, `institute-of-peace-conflict-and-strategic-studies`, `international-womens-day`, `jawad-mohammad-is-lecturer-in-economics-at-the-department-of-economics-and-development-studies-deds`, `job-opportunities`, `kamyab-jawan-markaz`, `khurshid-alam-assistant-registrar-meetings-academics`, `lalarukh-lecturer-centre-for-management-and-commerce`, `latest-news`, `learning-management-system-lms`, `maincampus`, `malakand-division-universities`, `merit-list-bs-fall-2020`, `merit-list`, `minutes-of-asrb`, `mou-signed-between-university-of-swat-undp`, `mou-was-signed-between-university-of-swat-and-pakistan-alliance-for-maths-and-sciencespams`, `mr-imad-khan-deds`, `office-365`, `office-of-the-deans`, `office-of-the-pro-vice-chancellor-pro-vc`, `online-admissions`, `online-classes-and-courses-material`, `online-classes`, `online-psychology-clinic`, `open-day`, `oric-2`, `political-map-of-pakistan`, `pqr`, `press-release`, `private-sector-affiliated-colleges`, `pro-2`, `proctorial-board`, `prof-dr-muhammad-qasim-as-a-chairman-department-of-environment-and-conservation-sciences`, `prof-dr-muhammad-qasim-as-dean-faculty-of-chemical-sciences`, `provisional-merit-list-main-and-women-campus`, `provisional-merit-list-of-botany-for-the-session-2019-23`, `provisional-merit-list-of-chemistry-for-the-session-2019-23`, `provisional-merit-list-of-env_sciences-for-the-session-2019-23`, `provisional-merit-list-of-islamiyat-for-the-session-2019-23`, `provisional-merit-list-of-journalism-for-the-session-2019-23`, `provisional-merit-list-of-mathematics-for-the-session-2019-23`, `provisional-merit-list-of-mcom-for-the-session-2019-23`, `provisional-merit-list-of-microbiology-for-the-session-2019-23`, `provisional-merit-list-of-pak-study-for-the-session-2019-23`, `provisional-merit-list-of-psychology-for-the-session-2019-23`, `provisional-merit-list-of-quota_disabled-for-the-session-2019-21`, `provisional-merit-list-of-quota_fata-for-the-session-2019-21`, `provisional-merit-list-of-quota_foreigner_and_afghan-for-the-session-2019-21`, `provisional-merit-list-of-quota_minority-for-the-session-2019-21`, `provisional-merit-list-of-quota_provinces_ajk-for-the-session-2019-21`, `provisional-merit-list-of-quota_sports-for-the-session-2019-21`, `provisional-merit-list-of-quota_university_employee_children-for-the-session-2019-21`, `provisional-merit-list-of-zoology-for-the-session-2019-23`, `provisional-merit-list-shangla`, `provost-office`, `public-sector-affiliated-colleges`, `qec`, `quality-enhancement-cell`, `red-crescent-building`, `registeror-office`, `research-group`, `rules`, `sangota-campus`, `shahid-ali-gold-medalist-deds-uos`, `shangla-centre-for-management-commerce`, `shangla-department-of-english-and-foreign-languages-2`, `shangla-department-of-zoology`, `shangle-department-of-computer-and-software-technology`, `situation-vacant`, `societies`, `statutes-2016`, `tests`, `the-australian-high-commissioner-to-pakistan-dr-geoffrey-shaw-visited-university-of-swat-along-with-other-distinguished-delegates-from-australian-high-commission-and-undp`, `third-academic-council`, `treasurer-office`, `university-advancement-financial-aid-office`, `university-model-act`, `university-of-swat-36th-meeting-of-the-syndicate`, `university-of-swat-denied-the-allegations-leveled-by-a-female-teacher-against-some-of-the-administrative-officers`, `university-of-swat-signed-a-memorandum-of-understanding-mou-with-mugla-sitki-kocman-university-turkey-for-academic-research-collaboration`, `university-of-swat-signed-mou-with-kpitb-pitb-for-the-establishment-of-national-incubation-centre-nic-at-university-of-swat`, `university-of-swat-slams-france-over-campaign-of-islamophobia`, `upcoming-events`, `vc-office`, `vice-chancellors-message-2`, `vice-chancellors-message`, `women-campus`

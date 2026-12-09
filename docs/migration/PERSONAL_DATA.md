# Personal data in the imported posts: the University should decide before going live

Generated 2026-12-09 by `node tools/wp-migrate/src/personal-data.ts` (read only).

The old website published lists of named people: students' merit lists, exam and GAT results, scholarship and
laptop lists, and lists of job applicants. Many include roll numbers, marks, father's names or CNIC numbers.
The import copied these posts as they were, and they are **published** on the new site.

**Decision needed before going live:** keep them public, unpublish them (Strapi keeps them as drafts; nothing is
deleted), or keep only the recent ones. To unpublish one, open its admin link below and press **Unpublish**.
The links use the local address (http://localhost:1337); on the server, use the same path on the site's address
(for example `https://uswat.edu.pk/admin/...`).

How an entry was found:
- **Confirmed:** the names are in the post's text (a table with a column such as "Roll No", or under a list
  title), or in an attached PDF, read from the copy phase B downloaded. Every PDF attached to a post is read,
  whatever its title. A PDF counts when it has at least 3 CNIC numbers, or two different person columns (such as "Roll
  No" and "Father Name") and at least 10 numbered rows. Blank application forms are not counted.
- **Probable:** the title says it is a list of people, and the list is shown as images or as a scanned PDF
  without text. These were not read.
- Posts that only announce a result without names are not listed (193 checked).
  Tender results list companies, not people, so they are not listed.
- 16 PDF links could not be read (not downloaded, e.g. missing on the old site).

## Students (30)

30 entries (27 confirmed, 3 probable).

| Date | Title (opens in the admin panel) | Evidence | Old page |
|---|---|---|---|
| 2019-09-14 | [Provisional Status](http://localhost:1337/admin/content-manager/collection-types/api::post.post/iv9t8b4dlcm9g6fpa2cdukod?plugins%5Bi18n%5D%5Blocale%5D=en) | List in the text (39 rows, column "Roll Number") | [link](https://uswat.edu.pk/2019/09/provisional-status/) |
| 2019-09-14 | [Revised Merit List for Remaining Laptops](http://localhost:1337/admin/content-manager/collection-types/api::post.post/xvdgi44hh01ktip17dqqrj3y?plugins%5Bi18n%5D%5Blocale%5D=en) | List in the text (17 rows) | [link](https://uswat.edu.pk/2019/09/revised-merit-list-for-remaining-laptops/) |
| 2019-10-10 | [PM Laptop Scheme 3rd Merit List](http://localhost:1337/admin/content-manager/collection-types/api::post.post/f36bqqizor8pvpt8wrewisdd?plugins%5Bi18n%5D%5Blocale%5D=en) | List in the text (31 rows) | [link](https://uswat.edu.pk/2019/10/pm-laptop-scheme-3rd-merit-list/) |
| 2019-11-14 | [HEC Need Based Scholarship: List of Selected Students 2018-19](http://localhost:1337/admin/content-manager/collection-types/api::post.post/hz7rbkl854wdv51yl17liq0e?plugins%5Bi18n%5D%5Blocale%5D=en) | List in the text (23 rows, column "Candidate Name") | [link](https://uswat.edu.pk/2019/11/hec-need-based-scholarship-list-of-selected-students-2018-19/) |
| 2019-11-14 | [HEC Need Based Scholarship: List of Selected Students 2017-18](http://localhost:1337/admin/content-manager/collection-types/api::post.post/fl9cvrm9ba0worq5zppq3ary?plugins%5Bi18n%5D%5Blocale%5D=en) | List in the text (23 rows, column "Candidate Name") | [link](https://uswat.edu.pk/2019/11/hec-need-based-scholarship-list-of-selected-students-2017-18/) |
| 2020-02-12 | [Results of MS/M.Phil GAT General Reults 2020](http://localhost:1337/admin/content-manager/collection-types/api::post.post/nr8bywlhx0s5rm1btrrfnayq?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (52 CNIC numbers) | [link](https://uswat.edu.pk/2020/02/results-of-ms-m-phil-gat-general-reults-2020/) |
| 2020-06-15 | [Ehsaas Scholarship Pakistan](http://localhost:1337/admin/content-manager/collection-types/api::post.post/f8heoik47gffnclpabfiuqeg?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 438 numbered rows) | [link](https://uswat.edu.pk/2020/06/ehsaas-scholarship-pakistan/) |
| 2020-06-19 | [HEC Need Based Scholarship Program (3rd Batch)](http://localhost:1337/admin/content-manager/collection-types/api::post.post/jsf5vswchlsxcx05s0512dof?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 43 numbered rows) | [link](https://uswat.edu.pk/2020/06/hec-need-based-scholarship-program-3rd-batch/) |
| 2020-07-07 | [HEC NBSP & Meritorious Scholarship Cheques](http://localhost:1337/admin/content-manager/collection-types/api::post.post/adrwnglhrhjl0sbgg85oeuvc?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns father's name, roll no; 42 numbered rows) | [link](https://uswat.edu.pk/2020/07/hec-nbsp-meritorious-scholarship-cheques/) |
| 2021-03-05 | [PRIME MINISTER’S LAPTOP SCHEME (Laptops list of physically challenged students)](http://localhost:1337/admin/content-manager/collection-types/api::post.post/fwb5f34yw9kdruxweryvkxvf?plugins%5Bi18n%5D%5Blocale%5D=en) | List in the text (16 rows, column "Student Name") | [link](https://uswat.edu.pk/2021/03/prime-ministers-laptop-scheme-laptops-list-of-physically-challenged-students/) |
| 2021-03-13 | [MS/MPhil and PhD Admissions](http://localhost:1337/admin/content-manager/collection-types/api::post.post/lzx8d6217naedffvw8v9oidi?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name, marks; 27 numbered rows) | [link](https://uswat.edu.pk/2021/03/ms-mphil-and-phd-admissions-status/) |
| 2021-03-16 | [Interviews schedule for Ehsaas Undergraduate Scholarship Program](http://localhost:1337/admin/content-manager/collection-types/api::post.post/dmzn4it7u8z9crz4noybcqjm?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 247 numbered rows) | [link](https://uswat.edu.pk/2021/03/interviews-schedule-for-ehsaas-undergraduate-scholarship-program/) |
| 2021-09-27 | [HEC Need Based Scholarships – 2019-20](http://localhost:1337/admin/content-manager/collection-types/api::post.post/iv0mhmrarwtuob2xabtqx3v2?plugins%5Bi18n%5D%5Blocale%5D=en) | List in the text (31 rows, column "Father Name") | [link](https://uswat.edu.pk/2021/09/hec-need-based-scholarships-2019-20/) |
| 2021-10-16 | [Hafiz e Quran Test at Main, Women and Shangla Campus for Admission Fall 2021](http://localhost:1337/admin/content-manager/collection-types/api::post.post/l004s7s9k1nh7ge9r6sbdufk?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (118 CNIC numbers) | [link](https://uswat.edu.pk/2021/10/hafiz-e-quran-test-at-main-women-and-shangla-campus/) |
| 2021-10-20 | [Provisional Merit Lists for Admission in BS Fall 2021](http://localhost:1337/admin/content-manager/collection-types/api::post.post/ufhjzgp26xuwtvqwnjlx7h9u?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (312 CNIC numbers) | [link](https://uswat.edu.pk/2021/10/provisional-merit-lists-for-admission-in-bs-fall-2021/) |
| 2021-10-25 | [Provisional Merit Lists for Admission in Fall 2021 NEW](http://localhost:1337/admin/content-manager/collection-types/api::post.post/nheqgez0y90vb78jgnm9qsp5?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (9310 CNIC numbers) | [link](https://uswat.edu.pk/2021/10/provisional-merit-lists/) |
| 2021-10-26 | [Updated Provisional Merit List (After Queries and Corrections) dated 26.10.2021](http://localhost:1337/admin/content-manager/collection-types/api::post.post/t1rapynba265gg6g5m1q99gv?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (513 CNIC numbers) | [link](https://uswat.edu.pk/2021/10/updated-provisional-merit-list-after-quarries-and-corrections-dated-26-10-2021/) |
| 2022-01-07 | [Master Admissions Spring 2022](http://localhost:1337/admin/content-manager/collection-types/api::post.post/gzgx7pbvqojo2afl1bslgzdk?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (48 CNIC numbers) | [link](https://uswat.edu.pk/2022/01/master-admissions-spring-2022/) |
| 2022-01-17 | [List of candidates for Improvement of Grades](http://localhost:1337/admin/content-manager/collection-types/api::post.post/pxx8vw93c0vst97bk5r7or0t?plugins%5Bi18n%5D%5Blocale%5D=en) | **Probable:** Scanned PDF (no text to read); the title says it is a list | [link](https://uswat.edu.pk/2022/01/list-of-candidates-for-improvement-of-grades/) |
| 2022-02-08 | [Provisional Merit Lists (Master Spring 2022)](http://localhost:1337/admin/content-manager/collection-types/api::post.post/eblut6zhvlov9bwp4zl0i9ni?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (50 CNIC numbers) | [link](https://uswat.edu.pk/2022/02/provisional-merit-list-master-spring-2022/) |
| 2022-10-19 | [List of Hafiz Quran (BS Admission Fall 2022)](http://localhost:1337/admin/content-manager/collection-types/api::post.post/ze9x45n2l9zcf6ch96i00bc2?plugins%5Bi18n%5D%5Blocale%5D=en) | **Probable:** List published as 4 images (on the old site; not read) | [link](https://uswat.edu.pk/2022/10/list-of-hafiz-quran-bs-admission-fall-2022/) |
| 2022-10-28 | [Merit List of Quota Seats BS Admissions Fall 2022](http://localhost:1337/admin/content-manager/collection-types/api::post.post/crkdjg7cldxok8a76hxt4eow?plugins%5Bi18n%5D%5Blocale%5D=en) | **Probable:** List published as 9 images (on the old site; not read) | [link](https://uswat.edu.pk/2022/10/merit-list-of-quota-seats-bs-admissions-fall-2022/) |
| 2023-01-10 | [MS/MPhil/PhD and BS 5th Semester Admissions](http://localhost:1337/admin/content-manager/collection-types/api::post.post/r5a5ytg0b30ag59yhh98g4to?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (136 CNIC numbers) | [link](https://uswat.edu.pk/2023/01/ms-mphil-phd-and-5th-semester-admissions/) |
| 2023-01-18 | [Dues List of BA/BSc Supplementary Examinations 2022](http://localhost:1337/admin/content-manager/collection-types/api::post.post/nc9p1cn6cjs4cgiuvyvgdxj4?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 35 numbered rows) | [link](https://uswat.edu.pk/2023/01/dues-list-of-ba-bsc-supplementary-examinations-2022/) |
| 2023-05-31 | [Prime Minister Laptop Scheme 2023](http://localhost:1337/admin/content-manager/collection-types/api::post.post/ztcdhdwah636plw6fhmkst60?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (58 CNIC numbers) | [link](https://uswat.edu.pk/2023/05/prime-minister-laptop-scheme-phase-iii/) |
| 2023-12-05 | [Pakistan Bait ul Mal Scholarship for the Semester Fall 2023](http://localhost:1337/admin/content-manager/collection-types/api::post.post/ykvt9jyc1zu39rp3051erjfk?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name, registration no, CNIC; 14 numbered rows) | [link](https://uswat.edu.pk/2023/12/pakistan-bait-ul-mal-scholarship-for-the-semester-fall-2023/) |
| 2024-04-26 | [Result MA/MSc Supplementary 2023](http://localhost:1337/admin/content-manager/collection-types/api::post.post/rp78a7n3jj4o3m9wc9lwa11r?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns father's name, roll no; 37 numbered rows) | [link](https://uswat.edu.pk/2024/04/result-ma-msc-supplementary-2023/) |
| 2024-08-22 | [Admission Fall 2024](http://localhost:1337/admin/content-manager/collection-types/api::post.post/sl8r0s05fa3bydmgpy8zyq2k?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (162 CNIC numbers) | [link](https://uswat.edu.pk/2024/08/admission-fall-2024/) |
| 2025-04-27 | [Prime Minister’s Youth Laptop Scheme Phase-IV](http://localhost:1337/admin/content-manager/collection-types/api::post.post/ssvbl5t7di6ojiip8lzr7z8r?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (39 CNIC numbers) | [link](https://uswat.edu.pk/2025/04/prime-minister-laptop-scheme-phase-iv/) |
| 2025-07-24 | [4th Convocation 2025](http://localhost:1337/admin/content-manager/collection-types/api::post.post/tld099mj9xxpdz9v0yyaddul?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name, roll no; 116 numbered rows) | [link](https://uswat.edu.pk/2025/07/4th-convocation-2025/) |

## Job applicants (23)

23 entries (18 confirmed, 5 probable).

| Date | Title (opens in the admin panel) | Evidence | Old page |
|---|---|---|---|
| 2019-12-14 | [University Swat, Result of Junior Clerks BPS-11 (Main Campus) Adv. No 08-2018](http://localhost:1337/admin/content-manager/collection-types/api::post.post/i7sy0j16usq3pzlcztm96lhx?plugins%5Bi18n%5D%5Blocale%5D=en) | **Probable:** List published as 3 images (on the old site; not read) | [link](https://uswat.edu.pk/2019/12/university-swat-result-of-junior-clerks-bps-11-main-campus-adv-no-08-2018/) |
| 2020-01-15 | [Result of Laboratory Assistant (BPS-07)](http://localhost:1337/admin/content-manager/collection-types/api::post.post/x47wmrmb3hrms6y275yy37jf?plugins%5Bi18n%5D%5Blocale%5D=en) | **Probable:** List published as 3 images (on the old site; not read) | [link](https://uswat.edu.pk/2020/01/result-of-laboratory-assistant-bps-07/) |
| 2020-01-15 | [Result of Laboratory BPS-07](http://localhost:1337/admin/content-manager/collection-types/api::post.post/kwnwtphawdejrsgjg92n7i89?plugins%5Bi18n%5D%5Blocale%5D=en) | **Probable:** List published as 4 images (on the old site; not read) | [link](https://uswat.edu.pk/2020/01/result-of-laboratory-bps-07/) |
| 2020-02-03 | [PROVISIONAL STATUS OF APPLICANTS FOR VARIOUS POSTS](http://localhost:1337/admin/content-manager/collection-types/api::job.job/a6wkfy0je3qldm75xlj9fx55?plugins%5Bi18n%5D%5Blocale%5D=en) | **Probable:** List published as 1 image (on the old site; not read) | [link](https://uswat.edu.pk/2020/02/provisional-status-of-applicants-for-various-posts/) |
| 2020-02-21 | [PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF LECTURER IN MANAGEMENT SCIENCE (FINANCE)(BPS-18)](http://localhost:1337/admin/content-manager/collection-types/api::post.post/xm4k1wgfgn9kyi33ae4ykyvq?plugins%5Bi18n%5D%5Blocale%5D=en) | List in the text (55 rows) | [link](https://uswat.edu.pk/2020/02/provisional-status-of-applicants-for-the-position-of-lecturer-in-management-science-financebps-18/) |
| 2022-03-29 | [Quantification Evaluation of AP Sociology](http://localhost:1337/admin/content-manager/collection-types/api::job.job/lo9e2dcb5qbogt6tyg8um4dc?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 11 numbered rows) | [link](https://uswat.edu.pk/2022/03/quantification-evaluation-of-ap-sociology/) |
| 2023-09-20 | [Quantification sheets of various disciplines](http://localhost:1337/admin/content-manager/collection-types/api::job.job/fvwchsuspifd85il83nfxg41?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 23 numbered rows) | [link](https://uswat.edu.pk/2023/09/quantification-sheets-of-various-disciplines/) |
| 2023-09-28 | [Quantification sheets for the positions of Associate Professor of Education (BPS/TTS) and Assistant Professor of Education](http://localhost:1337/admin/content-manager/collection-types/api::job.job/jjsbpc5v5q41cys1353idhws?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 18 numbered rows) | [link](https://uswat.edu.pk/2023/09/quantification-sheets-for-the-positions-of-associate-professor-of-education-bps-tts-and-assistant-professor-of-education/) |
| 2023-10-03 | [Quantification sheets for the positions of Assistant Professor of Management Sciences (TTS) (Finance) and (HRM)](http://localhost:1337/admin/content-manager/collection-types/api::job.job/bsp32pb13l06xrew9we9vyru?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 16 numbered rows) | [link](https://uswat.edu.pk/2023/10/quantification-sheets-for-the-positions-of-assistant-professor-of-management-sciences-tts-finance-and-hrm/) |
| 2023-10-05 | [Quantification sheets for the position of Assistant Professor of Environmental Sciences (BPS/TTS)](http://localhost:1337/admin/content-manager/collection-types/api::job.job/v2h4gv3rl4vplolfe2p8styy?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 24 numbered rows) | [link](https://uswat.edu.pk/2023/10/quantification-sheets-for-the-position-of-assistant-professor-of-environmental-sciences-bps-tts/) |
| 2023-11-13 | [Quantification sheets for the position of Assistant Professor of Chemistry (Organic, Inorganic & Physical Chemistry) (TTS) Adv. No. 04-2021](http://localhost:1337/admin/content-manager/collection-types/api::job.job/o9q8mis15rzt0dciwzi2h4x0?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 12 numbered rows) | [link](https://uswat.edu.pk/2023/11/quantification-sheets-for-the-position-of-assistant-professor-of-chemistry-organic-inorganic-physical-chemistry-tts-adv-no-04-2021/) |
| 2023-12-08 | [University of Swat Screening Test(s) Results for administrative and support staff positions](http://localhost:1337/admin/content-manager/collection-types/api::job.job/ykgz4fqivv31dhjgczo1qmch?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (18 CNIC numbers) | [link](https://uswat.edu.pk/2023/12/university-of-swat-screening-tests-results-for-administrative-and-support-staff-positions/) |
| 2024-01-24 | [Quantification Sheets for the Positions of AP Islamic Studies (Adv. No. 06-2022)](http://localhost:1337/admin/content-manager/collection-types/api::job.job/g3m53nelpo99av3s8m2gg3we?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 14 numbered rows) | [link](https://uswat.edu.pk/2024/01/quantification-sheets-for-the-positions-of-ap-islamic-studies-adv-no-06-2022/) |
| 2024-04-22 | [Quantification Sheets for the Positions of AP Physics (Adv. No. 05-2021)](http://localhost:1337/admin/content-manager/collection-types/api::job.job/w8r2ruyj33dk4o1yazh5iunk?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 10 numbered rows) | [link](https://uswat.edu.pk/2024/04/quantification-sheets-for-the-positions-of-ap-physics-adv-no-05-2021/) |
| 2024-04-26 | [Screening Test Results of various positions](http://localhost:1337/admin/content-manager/collection-types/api::job.job/wziwszl45bpj6odi134ab1ji?plugins%5Bi18n%5D%5Blocale%5D=en) | **Probable:** Scanned PDFs (no text to read); the title says it is a list | [link](https://uswat.edu.pk/2024/04/screening-test-results-of-various-positions/) |
| 2024-10-10 | [Quantification Sheets of Administrative Positions](http://localhost:1337/admin/content-manager/collection-types/api::job.job/luv0n1hc2h8lwudzvjqde2eg?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name, marks; 12 numbered rows) | [link](https://uswat.edu.pk/2024/10/quantification-sheets-of-administrative-positions/) |
| 2024-10-14 | [Quantification Sheets](http://localhost:1337/admin/content-manager/collection-types/api::job.job/s892l8r95ij3544izjwwrlox?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 14 numbered rows) | [link](https://uswat.edu.pk/2024/10/quantification-sheets/) |
| 2024-10-17 | [Quantification Sheets (Junior Clerks & Naib Qasid)](http://localhost:1337/admin/content-manager/collection-types/api::job.job/qy5lkhdlw8a9j6s15tea3u66?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 37 numbered rows) | [link](https://uswat.edu.pk/2024/10/quantification-sheets-2/) |
| 2024-12-11 | [Quantification Sheets of Assistant Professor of Forestry (Adv. No. 01-2024)](http://localhost:1337/admin/content-manager/collection-types/api::job.job/kj7fyitw58edifrou0j9poi4?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 10 numbered rows) | [link](https://uswat.edu.pk/2024/12/quantification-sheets-of-assistant-professor-of-forestry-adv-no-01-2024/) |
| 2024-12-30 | [Quantification Sheet of Assistant Professor of Botany (Adv. No. 01-2024)](http://localhost:1337/admin/content-manager/collection-types/api::job.job/eqzes2u5it7ge50jhg1e5lb0?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 19 numbered rows) | [link](https://uswat.edu.pk/2024/12/quantification-sheet-of-assistant-professor-of-botany-adv-no-01-2024/) |
| 2025-02-12 | [Quantification Sheet of E. Sheet AP Zoology (Adv. No. 01-2024)](http://localhost:1337/admin/content-manager/collection-types/api::job.job/hvii3i1n1a6fz4cf7h3tte2u?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 29 numbered rows) | [link](https://uswat.edu.pk/2025/02/quantification-sheet-of-e-sheet-ap-zoology-adv-no-01-2024/) |
| 2025-04-25 | [Quantification Sheet of Assistant Professor of Economics (TTS) (Adv. No. 15-2020 Addendum)](http://localhost:1337/admin/content-manager/collection-types/api::job.job/tsvn1j5slcmephrssvx111kd?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 12 numbered rows) | [link](https://uswat.edu.pk/2025/04/quantification-sheet-of-assistant-professor-of-economics-tts-adv-no-15-2020-addendum/) |
| 2025-08-08 | [Quantification Sheet of Assistant Professor Computer Science (BPS-19) (Adv. No. 01-2025)](http://localhost:1337/admin/content-manager/collection-types/api::job.job/qzf4f0pkm6e7q8wzxdvhgrwx?plugins%5Bi18n%5D%5Blocale%5D=en) | PDF lists people (columns name, father's name; 12 numbered rows) | [link](https://uswat.edu.pk/2025/08/quantification-sheet-of-assistant-professor-computer-science-bps-19-adv-no-01-2025/) |

<details><summary>Checked and not listed: 193 posts with a list-like title but no names found</summary>

- 2019-09-14 Walk-in-Interview for the post of Assistant Programmer(BPS16) has been rescheduled to 04th September 2019
- 2019-10-10 WALK IN INTERVIEW : Centre for Biotechnology and Microbiology,
- 2019-10-17 WALK IN INTERVIEW :Department of Environmental & Conservation Sciences:
- 2019-10-18 Walk in Interview/ Demonstration : Institute of Chemical Sciences
- 2019-10-22 WALK IN INTERVIEW
- 2019-10-24 Roll Numbers for Re; typing Test for the position of Junior Clerks (Main Campus)
- 2019-10-30 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF ASSISTANT REGISTRAR (BPS-17)
- 2019-11-04 50,000 scholarships to be offered every year under new Ehsaas program
- 2019-11-14 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF DATA ANALYST (BPS-16)
- 2019-11-21 Provisional Status of Applicants Applied for A.D Exams.
- 2019-11-21 Provisional Status of Applicants Applied for Library Assistant (Project Positions of Shangla Sub-Campus)
- 2019-12-09 Date Extended to Apply for Ehsaas Scholarships Program
- 2019-12-09 Merit Scholarship Distribution Ceremony scheduled on Thursday December 12, 2019 at 10.30 AM in the PTCL Campus.
- 2019-12-09 Provisional Merit list for PBM Scholarship- Dec 08, 2019
- 2019-12-16 REVISED SCHEDULE FOR INTERVIEWS OF PAKISTAN BAIT-UL-MAL SCHOLARSHIP
- 2020-01-07 Walk-in Interview The Institute of Cultural, Heritage, Tourism and Hospitality Management, and Archeology
- 2020-01-10 Result of MA (Islamiyat & Urdu) Previous & Final have been announced
- 2020-01-13 WALK IN INTERVIEW/DEMOS Department of Environmental & Conservation Sciences:
- 2020-01-16 Walk in Interview (Department of Psychological Studies)
- 2020-01-30 Walk in Interview for visiting faculty at Department of Economics and Development Studies
- 2020-01-30 Walk-in Interview, Department of Computer and Software Technology
- 2020-01-30 Walk-in Interview, Institute of Cultural, Heritage, Tourism and Hospitality Management, and Archaeology
- 2020-01-31 WALK IN INTERVIEW, DEPARTMENT OF MATHEMATICS AND STATISTICS
- 2020-01-31 Walk in Interview for visiting faculty at Department of Applied Physical & Material Sciences
- 2020-02-04 WALK IN INTERVIEW, Centre for Education and Staff Training
- 2020-02-04 Walk-in Interview, Department of Media & Communication Studies.
- 2020-02-07 Laptop Distribution (Phase 4 and 5)
- 2020-02-07 Walk-In Interviews (Department of Social and Gender Studies)
- 2020-02-07 Walk-in Interview (Institute of Chemical Sciences)
- 2020-02-11 Walk-In Interviews (Shangla Campus)
- 2020-02-28 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF LECTURER IN MANAGEMENT SCIENCE (HRM)(BPS-18)
- 2020-02-28 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF LECTURER IN TOURISM & HOSPITALITY MANAGEMENT (BPS-18)
- 2020-03-03 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF LECTURER IN SOCIOLOGY (BPS-18) (Adv. No. 08-2018)
- 2020-04-12 RESULT BA/BSc Supplementary 2019
- 2020-06-30 WALK IN INTERVIEW (Research Assistant/ MS or M. Phil Student)
- 2020-07-21 WALK IN INTERVIEWS (ADVERTISEMENT)
- 2020-07-25 Re-WALK IN INTERVIEWS (ADVERTISEMENT)
- 2020-08-05 Walk in Interview (Department of Computer and Software Technology)
- 2020-08-19 Phase-2 of Ehsaas Scholarships to be Launched Soon
- 2020-08-24 Baba Guru Nanak Scholarship Program
- 2020-09-06 Online applications are opened for Ehsaas Undergraduate Scholarship Project (Phase II)
- 2020-09-07 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF ASSISTANT REGISTRAR LITIGATION (CONTRACT)
- 2020-09-07 Provisional Status of applicants applied for Faculty (Fixed Pay) and Support Staff (Fixed Pay) positions of Women Campus
- 2020-09-10 Provisional Status of Applicants for the Position of Lecturer in FORESTRY (BPS-18)
- 2020-09-26 Ehsaas Undergraduate Scholarships (FAQs)
- 2020-10-01 Walk in Interview
- 2020-10-27 Allama Muhammad Iqbal Scholarships for Afghan Nationals
- 2020-10-30 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF SUB ENGINEER CIVIL
- 2020-11-03 HEC Needs Based Scholarship Program 2020-21
- 2020-11-20 Dr. Sana Ullah and Dr. Muhammad Ali get featured in Stanford’s list of World’s Top Scientists
- 2020-12-09 Provisional Status of applicants applied for the Project Positions of Project Director, Executive Engineer (Civil) and Sub Divisional Officer
- 2020-12-19 Walk in Interview
- 2020-12-28 Provisional Status of candidates applied for the Project Position of Lecturer in English (Shangla)
- 2021-03-03 ETEA Test Roll Numbers for MPhil/MS and PhD
- 2021-04-16 Overseas Scholarships (FOR FEMALE ONLY)
- 2021-05-17 Provisional Status of applicants applied for the post of Assistant Professor of Law & Sharia (BPS or TTS)
- 2021-06-14 Ceremony of Ehsaas Scholarships Program Phase-I
- 2021-06-21 Ehsaas Undergraduate Scholarship Program Phase-II (Recommended & Waiting List Students)
- 2021-06-22 HEC Need Based Scholarship Program Committee meeting
- 2021-07-15 List / Provisional Status of Candidates applied for the positions of PD (Fixed Pay) Main Campus & Campus Director (Fixed Pay)
- 2021-08-12 Successful defense of five MPhil Scholars of CPS&B
- 2021-08-18 RE-Walk in Interview, Institute of Chemical Sciences
- 2021-09-06 HEC Need based scholarships
- 2021-09-06 RE-Walk in Interview (Department of Mathematics & Statistics)
- 2021-10-16 University of Swat Ph.D. scholar Mr. Fazal Amin successfully defended his dissertation
- 2021-12-27 Zia ud Din Lecturer Department of Islamic Studies successfully completed PhD defense
- 2022-02-07 Walk in Interview (Visiting Faculty)
- 2022-02-08 Walk in Interview (Department of Computer and Software Technology)
- 2022-02-08 Walk in Interview (Women Campus)
- 2022-02-11 WALK-IN INTERVIEW at Department of Media & Communication Studies
- 2022-02-11 Walk in Interview for Visiting Faculty at Department of Applied Physical & Material Sciences
- 2022-02-13 Walk in Interview (Shangla Campus)
- 2022-02-14 WALK-IN INTERVIEW (Department of English and Foreign Languages)
- 2022-02-15 Walk in Interview (Centre for Earth and Space Sciences)
- 2022-02-15 Walk in Interview (Institute of Cultural Heritage, Tourism and Hospitality Management)
- 2022-02-18 RE-Walk in Interview (Department of Applied Physical & Material Sciences)
- 2022-02-19 Walk in Interview (Centre for Animal Sciences & Fisheries)
- 2022-02-21 Walk in Interview (Center for Plant Sciences & Biodiversity)
- 2022-02-21 Walk in Interview (Centre for Caucasian, Asian, Chinese & Pakistan Studies)
- 2022-02-22 Re-Walk in Interview (Institute of Cultural Heritage, Tourism and Hospitality Management)
- 2022-02-22 Re-Walk in Interview (Women Campus)
- 2022-02-24 Walk in Interview (Institute of Chemical Sciences)
- 2022-02-25 HEC Need based Scholarships Program
- 2022-02-28 RE-Walk in Interview (Women Campus)
- 2022-02-28 Re-Walk in Interview (Department of Pakistan Studies)
- 2022-03-07 Re-Walk in Interview (Institute of Chemical Sciences)
- 2022-03-15 Provisional Status of Applicants for the Position of Assistant Controller of Examinations (BPS-17)
- 2022-03-15 Provisional Status of Applicants for the Position of Assistant Professor of Botany (TTS)
- 2022-03-18 Interview list for Ehsaas Scholarship Program
- 2022-04-01 Provisional Status of Applicants, Applied for the Position of Cleaner (BPS-02)
- 2022-04-01 Provisional Status of Applicants, Applied for the Position of Junior Clerk (BPS-11)
- 2022-04-01 Provisional Status of Applicants, Applied for the Position of Network Assistant (BPS-11)
- 2022-04-01 Provisional Status of Applicants, Applied for the Position of Sweeper (BPS-02)
- 2022-04-01 Walk in Interview – Adv. No. 02-2022 (Fixed Pay)
- 2022-04-12 Provisional Status of Applicants, Applied for the Position of Electrician (BPS-05)
- 2022-04-12 Provisional Status of Applicants, Applied for the Position of Sanitary & Gas Fitter (BPS-05)
- 2022-04-12 Walk in Interview (Centre for Caucasian, Asian, Chinese and Pakistan Studies)
- 2022-04-13 Provisional Status of Applicants, Applied for the Position of Driver (Fixed Pay) Women Campus
- 2022-04-14 Walk in Interview Department of Economics and Development Studies (DEDS)
- 2022-04-18 Walk in Interview (Department of Mathematics & Statistics)
- 2022-04-19 Walk in Interview (Centre for Earth and Space Sciences)
- 2022-04-20 Provisional Status of Applicants, Applied for the Position of Lab. Attendant (BPS-05)
- 2022-04-20 Provisional Status of Applicants, Applied for the Position of Mali (BPS-02)
- 2022-04-24 Walk in Interview (Department of English and Foreign Languages)
- 2022-04-27 Provisional Status of Applicants, Applied for the Position of Naib Qasid (BPS-02)
- 2022-04-27 RE-Walk in Interview (Centre for Caucasian, Asian, Chinese and Pakistan Studies)
- 2022-04-29 Provisional Status of Applicants, Applied for the Position of Lab. Assistant (BPS-07)
- 2022-05-10 RE-Walk in Interview (Department of Mathematics & Statistics)
- 2022-06-01 HEC-NEED BASED SCHOLARSHIP
- 2022-06-02 Walk in Interview (June 02, 2022)
- 2022-07-18 Walk in Interview (July 18, 2022)
- 2022-07-23 Walk in Interview (July 22, 2022)
- 2022-08-02 Walk in Interviews (August 02, 2022)
- 2022-08-06 CPS & B University of Swat PhD Scholar awarded scholarship under IRSIP
- 2022-08-20 Walk in Interviews (August 19, 2022)
- 2022-08-22 PROVISIONAL STATUS OF APPLICANTS FOR Various Positions
- 2022-08-26 List/Provisional Status of Applicants Applied for the Position of Assistant Professor of Biotechnology (BPS-19 or TTS)
- 2022-09-26 Provisional Status of Applicants, Applied for the Position of Junior Auditor (BPS-11)
- 2022-09-26 Provisional Status of Applicants, Applied for the Position of Senior Auditor (BPS-16)
- 2022-10-10 Walk in interview for Research Assistants
- 2022-10-15 Dr. Sana Ullah in Stanford University-Elsevier released list of Top 2% Scientists
- 2022-10-21 HEC Need Based Scholarship ISAC meeting for BS-2020-24
- 2022-10-21 Recruitment test for Assistant Controller of Examinations BPS-17 and Network Assistant BPS-11
- 2022-10-31 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF ELECTRICIAN (FIXED PAY) Project Position of Women Sub-Campus
- 2022-10-31 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF LECTURER IN ENGLISH (FIXED PAY) Project Position of Women Sub-Campus
- 2022-10-31 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF NAIB QASID (FIXED PAY) Project Position of Women Sub-Campus
- 2022-10-31 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF PLUMBER (FIXED PAY) Project Position of Women Sub-Campus
- 2022-11-03 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF ASSISTANT PROFESSOR OF MATHEMATICS (BPS-19)
- 2023-03-06 HEC Need Based Scholarship Program session 2021-25
- 2023-06-08 HEC Need Based scholarship interviews 2021-25
- 2023-07-06 Walk in Interview (Women Campus)
- 2023-07-12 Benazir Undergraduate Scholarship
- 2023-07-25 Provisional Status/Lists of the Candidates applied for the positions of Assistant Professor of Economics (BPS/TTS) and Assistant Professor of Islamic Studies (BPS/TTS)
- 2023-07-26 Provisional Status/Lists of the Candidates applied for the faculty positions of Development Studies and Chemistry
- 2023-08-13 Roshan Need-Based Scholarships
- 2023-08-16 Lists/Provisional Status of Applicants Applied for Various Faculty Positions of Women Campus (Adv. No. 01-2023)
- 2023-08-31 Lists/Provisional Status of Applicants, Applied for the Positions of PRO (BPS-17), LAN Technician (BPS-11) and LAN Assistant (BPS-07)
- 2023-09-21 Walk in Interview (Fall 2023)
- 2023-09-28 Lists/Provisional Status of Candidates ( Adv. No. UoS/M:06-2022 and Adv. No. UoS/M:01-2023)
- 2023-10-09 Chevening Scholarships
- 2023-11-08 Lists/Provisional Status of Candidates Applied for Various Faculty Positions of Shangla Sub-Campus (Adv. No. 03-2023)
- 2023-11-28 Lists/Provisional Status of Applicants Applied for the Positions of AP Physics (TTS) Lecturer in English and Lecturer in Tourism & Hospitality Management)
- 2023-11-30 Successful conclusion of the fall semester BS admissions for the year 2023
- 2023-12-21 Scholars Hafiz Arshad Ali, Sana Ullah, Farhat Iqbal, Husna Iqbal, and Sidra Saeed have successfully defended their MPhil thesis
- 2024-02-19 Test Roll No. Slip
- 2024-02-21 M.Phil Botany scholars, successfully defended their M.Phil. Theses
- 2024-02-26 WALK IN INTERVIEWS – Shangla Campus (Advertisement No. UoS/Acad/2024-01, dated: 26-02-2024)
- 2024-02-27 Lists/Provisional Status of Candidates Applied for Faculty Positions of Women Sub-Campus advertised vide No. UoS/M04-2023 followed by Corrigendum dated 16-11-2023
- 2024-03-11 Screening Test Results for different posts
- 2024-04-16 Walk in interview for the position of Research Associate /PSF Fellow
- 2024-04-22 Scholarship Opportunity
- 2024-05-08 Walk in interview for Research Assistant
- 2024-05-15 HEC UG Need based Scholarship
- 2024-07-30 List/Provisional Status of Candidates, Applied for the Post of Assistant Professor of Economics (BPS-19) Adv. No. UoS/M:01-2024
- 2024-08-05 Interviews
- 2024-08-22 Walk in Interview
- 2024-08-23 Walk in Interviews (Main Campus)
- 2024-09-09 List/Provisional Status of Candidates, Assistant Professor of Journalism (BPS-19) Adv. No. UoS/M:01-2024
- 2024-09-09 Lists/Provisional Status of Candidates,Sub-Engineer (BPS-11) and Driver (BPS-05)
- 2024-09-30 List/Provisional Status of candidates applied for the post of Driver (Fixed Pay) Advertised vide No. UoS/M:02-2024
- 2024-11-12 Lists/Provisional Status of the Candidates for (Adv. No. UoS/M:01-2024)
- 2024-11-13 Lists/Provisional Status of candidates of Advertised vide No. UoS/M:01-2024
- 2024-12-09 University of Swat Hosts Successful Four-Week Training Program for faculty
- 2025-01-15 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF ASSISTANT PROFESSOR OF SOCIOLOGY (BPS-19)
- 2025-02-07 Khyber Pakhtunkhwa Education Foundation (KPEF) Scholarships
- 2025-02-13 List/Provisional Status of Candidates, Applied for the Positions of Lecturer in Urdu and Lecturer in Pashto (BPS-18) (Adv. No. 01-2024)
- 2025-02-17 List/Provisional Status of Candidates, Applied for the Position of Driver (Fixed Pay) Women Campus (Adv. No. 03-2024)
- 2025-05-07 Educational Scholarship for the Mustahiqeen-e-Zakat Students
- 2025-08-04 List/Provisional Status of Candidates, Applied for the Position of Assistant Professor of Computer Science (BPS-19) (Adv. No. 01-2025)
- 2025-08-13 List/Provisional Status of Candidates, Applied for the Position of Assistant Librarian (BPS-17) (Adv. No. 01-2025)
- 2025-08-26 List/Provisional Status of Candidates, Applied for the Position of Computer Programmer (BPS-17) (Adv. No. M:01-2025
- 2025-08-26 Lists/Provisional Status of Candidates, Applied for the Positions of Assistant Registrar (BPS-17), Assistant Treasurer (BPS-17)(Adv. No. M:01-2025)
- 2025-09-02 List/Provisional Status of Candidates, Applied for the Position of Assistant Director Works (Civil/Electrical) (BPS-17) (Adv. No. M:01-2025)
- 2025-09-08 List/Provisional Status of Candidates, Applied for the Position of Junior Clerk (BPS-11) (Adv. No. M:01-2025
- 2025-10-09 Merit Scholarships
- 2025-10-13 List/Provisional Status of Candidates Applied for the Position of Assistant Professor of Physical Chemistry (BPS-19)
- 2025-10-14 List/Provisional Status of Candidates Applied for the Position of Lecturer in English (BPS-18) Adv. No. 01-2025
- 2025-10-30 Lists/Provisional Status of Candidates Applied for the Positions of Assistant Professor of Nursing (BPS-19) and Lecturer in Nursing (BPS-18) Adv. No. 01-2025
- 2025-10-30 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF ASSISTANT PROFESSOR IN PUBLIC HEALTH (BPS-19)
- 2025-10-30 PROVISIONAL STATUS OF APPLICANTS FOR THE POSITION OF LECTURER IN PUBLIC HEALTH (BPS-18)
- 2025-10-31 Lists/Provisional Status of Candidates Applied for the Position of Assistant Professor of Medical Lab Technology (BPS-19) Adv. No. 01-2025
- 2025-11-06 KP Students Scholarship
- 2025-11-13 Educational Scholarship (General) For Mustahiqeen-E- Zakat Students
- 2025-11-13 Walk-in interview for the position of Research Assistant
- 2025-11-18 Lists/Provisional Status of Candidates Applied for the Position of Assistant Professor of Dental Technology (BPS-19) and Lecturer in Dental Technology (BPS-18)Adv. No. 01-2025
- 2025-11-18 Lists/Provisional Status of Candidates Applied for the Position of Assistant Professor of Physical Therapy (BPS-19) & Lecturer in Physical Therapy (BPS-18)Adv. No. 01-2025
- 2025-12-01 HEC Need Base Scholarship for the Sessions 2024-28 & 2025-29
- 2025-12-31 Prime Minister’s Laptop Distribution Ceremony
- 2026-01-15 Result(s) of ETEA
- 2026-04-26 Scotland Pakistan Scholarship Award
- 2026-08-08 Walk in Interview (Fall 2026)
- 2026-08-21 HEC Need-Based Scholarship Award Distribution Ceremony
- 2026-11-06 KPEF “MERIT–CUM-INAFFORDABILITY” SCHOLARSHIP SCHEME 2025-26

</details>

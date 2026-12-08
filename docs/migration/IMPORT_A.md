# Migration import, phase A (text only)

Run on 2026-12-08 16:24 UTC from the dry run's cache: **no requests to uswat.edu.pk**.
No files were downloaded: photos and PDFs in the text still link to the old site (phase B uploads the PDFs).

| | Count |
|---|---|
| Created: posts (news/announcements/events) | 745 (news 367, announcements 198, events 180) |
| Created: tenders | 212 |
| Created: jobs | 211 |
| Linked to a department (title names it) | 25 |
| Skipped: already in Strapi (source URL or title + date) | 48 |
| Skipped: imported by an earlier run | 3 |
| Skipped: no mapped category | 0 |
| Failed (fixed and imported by a follow-up run, see below) | 2 |

Tender and job status:

| | Count |
|---|---|
| Closed, from a closing date in the text | 5 |
| Open, from a future closing date in the text | 0 |
| **Status inferred: closed** (over 90 days old, no closing date) | 416 |
| **Status inferred: open** (under 90 days old, no closing date) | 2 |
| Job type not stated (default "faculty", noted) | 67 |

Each imported entry has an editor-only **importNote** (never shown on the website) with the WordPress ID, the
original link and how its status was decided.


## Follow-up runs (same day)

1. **Before the main run:** a 3-entry trial (2 posts, 1 tender). It's counted under "imported by an earlier run" above.
2. **The 2 failures:** both old posts contained pasted browser-only image/link addresses (`blob:https://uswat.edu.pk/…`)
   that never worked on the old site either. Strapi refused them as invalid links. The converter now keeps
   only http(s), mailto and tel links, and a second run imported both posts (2 announcements).
3. **Duplicate check:** a third run created **0** entries and skipped all 1,221 posts as already imported.

## Totals after all runs

| | Count |
|---|---|
| Posts (news 368, announcements 201, events 180; incl. 2 in the trial, 2 in the follow-up) | 749 |
| Tenders | 213 (212 + 1 in the trial) |
| Jobs | 211 |
| Already in Strapi before the import (not touched) | 48 |
| Tenders/jobs "Status inferred: closed" | 417 (416 + the trial tender) |
| **All old posts accounted for** | **1,221** (= 749 + 213 + 211 + 48) |

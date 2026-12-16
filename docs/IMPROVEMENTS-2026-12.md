# DENTRACK — workflow & UX improvements (December 2026)

Branch `improve/workflow-ux`, based on `main` @ 276facd. Nothing deployed. All data used for testing is the fictional demo laboratory.

## 1. Findings (before changes)

| # | Priority | Finding | Status |
|---|---|---|---|
| 1 | **Critical** | `npm run dev` stopped right after starting: Next.js 16.4.1 has published security advisories (cache disclosure, cookie exposure on Edge routes, SVG bypass). | Fixed: Next.js 16.5.0, `npm audit` 0 vulnerabilities. |
| 2 | **High** | Technicians had no list of their own work. Their dashboard was the lab-wide administrator view; on a phone the whole first screen was a welcome banner. | Fixed: *My work* (see §2). |
| 3 | **High** | Updating a case's stage from the dashboard took 3 page loads plus a search (Dashboard → Cases → find → open → *Move to*). | Fixed: one tap from *My work*. |
| 4 | **High** | No way for dentists to send work or follow progress; no case-linked communication with dentists; internal and shareable notes were the same thing. | Added: optional dentist portal, requests inbox, *Dentist messages* separate from *Internal notes* (§3). |
| 5 | **High** | Colour contrast below WCAG AA on every page: primary button text 3.95:1, muted text 4.25:1, status badges 3.3–4.2:1 (axe: 36 failing elements on the technician dashboard alone). | Fixed at token level, hue unchanged; axe 0 violations on the checked pages. |
| 6 | Medium | New-case form showed 19 fields at once (16 for technicians); only 3 are required. | Fixed: 6 essentials first, rest folded (§2). |
| 7 | Medium | Case instructions were at the bottom of the case overview, after details and production data. | Fixed: *Instructions* card first, with the latest note. |
| 8 | Medium | No warning when registering a second open case for the same patient, clinic and type of work. | Added. |
| 9 | Medium | Removing a dentist from a clinic happened on one click with no confirmation. | Confirmation dialog added. |
| 10 | Low | Three database tests used fixed 2026 dates and started failing once those dates passed (the app logic was right). | Tests made date-independent. |
| 11 | Low | Form hints and errors are not linked to their inputs with `aria-describedby`. | **Not changed** (recommendation). |

Verified as working before changes (no action needed): 22/22 browser tests, 36/36 unit tests, 80+ database assertions incl. RLS isolation between laboratories, technician restrictions, tray double-assignment race, completion ≠ tray release, financial calculations (billed vs recognised vs paid, gross/operating profit, credit notes, idempotent payments); production build; translations complete; no console errors, failed requests or horizontal overflow on any page (desktop and iPhone 13 size).

## 2. Technician and case-creation changes

- **My work** (technicians; administrators who also have assigned cases see it under their hero): own cases grouped *Overdue / Due today / Due soon / Later / Finished, waiting for delivery*; each row shows the engraved tray number (or "No tray"), type of work, clinic, current stage, deadline with icon + text, the instructions, and a button for the next valid stage. *Mark delivered* asks for confirmation. Tray/case/patient lookup at the top. Lab-wide overview stays below.
- **New case**: clinic, patient reference, type of work, due date, tray, instructions. One-tap due dates (+3/+5/+7/+10/+14 days with weekday), the first free trays as chips, recently used categories, duplicate warning, double-submit guard. Dentist, patient name, service, units, shade, teeth, technician, priority, date received and reference under *More details*; selling price, discount and estimated cost under *Price* (administrators). A validation error inside a folded section opens it.

## 3. Optional dentist portal (migration 0009)

- **Additive only**: 5 new tables, new functions, one extra trigger on `auth.users`. No existing table, column, row, policy or function is changed. Safe to re-run (verified).
- Dentists are **not** laboratory members, so every existing RLS policy keeps denying them. They reach data only through `SECURITY DEFINER` functions that check the case belongs to their own dentist record. They see patient reference, type of work, dates, a simplified status and shared messages — never prices, technicians, trays, internal notes, costs, other dentists' cases or other laboratories.
- Laboratory: invite/remove from *Clinics & patients → clinic → Dentists*; *Requests from dentists* inbox (Accept → pre-filled normal case form, lab chooses tray/technician/price; Decline with a reason the dentist sees); *Dentist messages* tab with "question that needs an answer" flag until answered; unread counts.
- Laboratories that don't use it lose nothing; without the migration the features are hidden.

## 4. Before → after

| Measure | Before | After |
|---|---|---|
| Technician: update own case's stage from the dashboard | 3 page loads + search + 1 click | 1 tap |
| Technician: see which tray holds their case | open the case or tray board | shown on the dashboard row (0 clicks) |
| New case: fields visible at first (administrator / technician) | 19 / 16 | 6 / 6 (+ shortcuts) |
| New case: required fields | 3 (+2 pre-filled dates) | unchanged |
| Contrast failures (axe, technician dashboard) | 36 elements | 0 |
| Database assertions | 83 | 126 (+43 for portal security) |
| Browser end-to-end tests | 22 | 29 |
| Page load times | not changed; no performance work was done in this round | — |

## 5. Verification run on this branch

`npm run typecheck` ✓ · `npm run lint` ✓ (2 pre-existing warnings about react-hook-form) · `npm test` 36/36 · `npm run test:db` 126 assertions + race test ✓ · `npm run test:e2e` 29/29 on a freshly reset demo database · `npm run build` ✓ · production server (`next start`) walked as owner, technician and dentist on desktop and phone sizes: every page 200, no console errors, no horizontal overflow · `npm run check:i18n` 0 missing (Albanian added for all new text, including database messages).

## 6. Not done / recommended next

- Email or push notifications to dentists (they see updates when they open the portal).
- Sharing selected case files with dentists.
- Link form hints/errors to inputs (`aria-describedby`); run axe on the remaining pages (only dashboard, new case, requests and portal were scanned).
- Dark-mode contrast was not re-checked.
- Financial and analytics accuracy relied on the existing database tests (all pass); no separate audit of reports/exports.
- Performance profiling (dashboard runs ~6 queries; fine on demo data, not measured on large data).
- Explicit tests for session expiry and network errors during submission.

# G338 handoff

FINAL=V2134_G338_STITCH_FULL_VISUAL_PARITY

BRANCH=V13
BASE_SHA=a293f945374460acaa01f490d1a1b83977df1303
SOURCE_CHANGED=NO
COMMIT=NO
PUSH=NO
HOSTED_MODIFIED=NO
MAIN_UNCHANGED=YES

PRIMARY_STITCH_PROJECT=17813606734422395399
PRIMARY_SCREENS_FOUND=263
RELATED_PROJECT_SCREENS_FOUND=307
TOTAL_UNIQUE_SCREENS=570

DESKTOP_DESIGNS=343
MOBILE_DESIGNS=227
TABLET_DESIGNS=0
DUPLICATE_SCREENS=6
DESIGN_ONLY_SCREENS=27

SCREENS_MAPPED_TO_CODE=547
SCREENS_VISUALLY_COMPARED=5
SCREENS_NOT_MEASURED=565
SCREENS_FULLY_IMPLEMENTED=0
SCREENS_PARTIALLY_IMPLEMENTED=431
SCREENS_NOT_IMPLEMENTED=3

AVERAGE_DESKTOP_SIMILARITY=70
AVERAGE_MOBILE_SIMILARITY=58
AVERAGE_TABLET_RESPONSIVENESS=NOT_MEASURED
SCORING_METHOD=REVIEWER_ASSESSED_WEIGHTED_V1 on pairs where both images were viewed. Layout 30, typography 15, color 15, components 20, content 10, responsive 10. Not a pixel-identity percentage. Unmeasured rows are NOT_MEASURED, not 0.

P0_GAPS=0
P1_GAPS=1
P2_GAPS=53
P3_GAPS=390
PRODUCT_DECISIONS_REQUIRED=27
DEFERRED=99

EXCEL_REPORT=docs/activeclinic/stitch/V2134_G338_DESKTOP_MOBILE_PARITY.xlsx
CSV_REPORT=docs/activeclinic/stitch/V2134_G338_COMPLETE_SCREEN_INVENTORY.csv and docs/activeclinic/stitch/V2134_G338_DESKTOP_MOBILE_PARITY.csv
HTML_GALLERY=docs/activeclinic/stitch/evidence/g338/gallery.html
SCREENSHOT_EVIDENCE=docs/activeclinic/stitch/evidence/g338/app and docs/activeclinic/stitch/evidence/g338/stitch

The workbook has the ten requested sheets, frozen headers, filters, and conditional color on similarity cells. Gray is NOT_MEASURED.

## Counts that reconcile

`list_screens`: public 256, internal 199, authentication 108. `get_screen` confirmed 7 public ids that the list omitted. 256 + 7 + 199 + 108 = 570 table rows. Unique ids in the CSV: 570.

Desktop 343 + mobile 227 = 570. Tablet device type: 0.

Status totals: FUNCTIONAL_WITH_DIFFERENT_DESIGN 367, PARTIAL_IMPLEMENTATION 42, SHARED_COMPONENT_MATCH 22, POLICY_DISABLED 99, DESIGN_ONLY 27, DUPLICATE_DESIGN 6, EXACT_ROUTE_MATCH 4, NOT_IMPLEMENTED 3. Those sum to 570.

Partially implemented in the summary above is 367 + 42 + 22 = 431. Fully implemented is 0 because no frame was confirmed as a visual match. The four exact route matches are staff login frames, and they were not pixel-scored. Not implemented is the print-center pair plus its access state, which stay unimplemented on purpose.

Public project `updateTime` is 2026-11-28T19:47:04Z. Internal remains 2026-08-11. Authentication remains 2026-08-26. Per-screen modification times were not in the payload.

## Top 20 gaps

1. Phone home information architecture, score 58. P1.
2. Desktop home nav and calls to action, score 70.
3. Directory cards without photo or open state, score 67. Do not add Book.
4. Clinic home versus the Juflona composition, score 65. Fixture name is not the defect.
5. Patient login staff-login link, score 76. Guest lookup already exists below the button.
6. AC-V2134-33 chart-first refusal, both devices. Present in code, not rendered. Do not add create-patient.
7. Email OTP, both devices, plus desktop recovery `96db6fd7`. Do not send mail.
8. Password reset completion.
9. Activation, identity review, and activation success, including the two get_screen-only companions.
10. Laboratory worklist, entry, verification, and verified detail, both devices.
11. Laboratory reference rules, both devices.
12. Radiology worklist, editor, and verified report, both devices.
13. Vitals edit and audit, both devices, including second mobile frame `dc2f01d9`.
14. Website section editors and draft comparison, including mobile text editor `0e2ec429`.
15. Staff permissions and facility assignment, both devices.
16. Clinical timeline.
17. Follow-up tracker.
18. Reception member lookup, with community posting left off.
19. Referral attribution, which must not become a posted discount.
20. Print center. Do not build it. Print stays inside the clinical views.

## Recommended waves

Wave 1 is the public marketing gap: phone home, desktop home, directory cards. No booking control.

Wave 2 is an authenticated capture of the AC-V2134 clinical, laboratory, radiology, vitals, and CMS routes. Score only the pairs that then have both images. This audit did not open those sessions.

Wave 3 is a refusal. Booking, SMS, live OTP delivery, community financial posting, and a new print center stay off.

## Limitations

- 565 of 570 screens have no similarity score. Route existence was not converted into a percentage.
- Authenticated screens were not rendered, because a session would write database rows. Counts of sessions, OTP challenges, and enabled booking were unchanged across the public render.
- External images were blocked in the browser, so a missing photo in a screenshot is not by itself a product defect.
- Stitch mobile art is 780px wide. Phone shots are 390px. A 780px capture of the same routes was stored and is not a separate Stitch tablet.
- The closed booking page was not scored against the booking wizard.
- Difference images were not produced.
- Seven older mobile frames were previously found to contain booking-filters chrome. That HTML was not downloaded again in this pass.
- The public project’s list and the seven `get_screen` ids can drift again. This file records the retrieval on 2026-11-28.

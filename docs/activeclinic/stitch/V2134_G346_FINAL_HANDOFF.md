# G346 handoff

FINAL=V2134_G346_CLINICAL_STITCH_VISUAL_PARITY

BASE_SHA=dde9f5d42d96c4477a5daf101682ce2654620c34
LOCAL_SERVER_HEALTH=GET /healthz 200 on 127.0.0.1:4195
ISOLATED_DATABASE_VERIFIED=YES getpro_v13_e2e_g78d2301 at 127.0.0.1:55432
FIXTURES_CREATED=YES patient, appointment, encounter, vitals, laboratory, radiology, and a clinical note
FIXTURE_REUSE_SAFE=YES the gitignored script reuses the G346 patient and orders
AUTHENTICATED_SCREENS_RENDERED=YES

TOTAL_STITCH_SCREENS=570
PREVIOUSLY_COMPARED=4
NEW_VISUAL_COMPARISONS=8
TOTAL_VISUALLY_COMPARED=12
DESKTOP_COMPARISONS=11
MOBILE_COMPARISONS=1
TABLET_USABILITY_CHECKS=0 newly reviewed; tablet screenshots were saved and no Stitch tablet frame exists
NOT_MEASURED=558

AVERAGE_DESKTOP_SIMILARITY=56
AVERAGE_MOBILE_SIMILARITY=51
DESKTOP_ABOVE_90=0
DESKTOP_75_TO_89=1
DESKTOP_50_TO_74=7
DESKTOP_BELOW_50=3
MOBILE_ABOVE_90=0
MOBILE_75_TO_89=0
MOBILE_50_TO_74=1
MOBILE_BELOW_50=0

TOP_20_VISUAL_GAPS=Homepage headline and navigation. Staff login composition. Reception queue versus member lookup. Laboratory JSON result entry. Missing consultation route. Vitals one-at-a-time form. Triage stacked form. Radiology queue without the throughput panel. Website controls wrap at 390px. Patient login header wraps at 390px.
MISSING_IMPLEMENTATIONS_VERIFIED=The dedicated consultation path returns not found. The encounter page holds the note.
POLICY_DISABLED=Public booking was not opened. GET /book was not changed.
DESIGN_ONLY=Print center and the other design-only inventory rows were not re-scored.
CONTRACT_TESTS=NOT_RUN
HTTP_TESTS=NOT_RUN
AC_BROWSER_TESTS=NOT_RUN
OTP_SECURITY_TESTS=NOT_RUN

EXCEL_WORKBOOK=docs/activeclinic/stitch/V2134_G346_MEASURED_VISUAL_PARITY.xlsx
HTML_GALLERY=docs/activeclinic/stitch/evidence/g346/index.html
EVIDENCE_DIRECTORY=docs/activeclinic/stitch/evidence/g346/

APPLICATION_SOURCE_CHANGED=NO
HOSTED_MODIFIED=NO
HOSTED_DB_WRITES=NO
COMMIT=NO
PUSH=NO
MAIN_UNCHANGED=YES

BLOCKERS=Mobile Stitch frames for the new clinical screens were not opened, so those mobile scores stay blank. OTP and activation were not submitted.
NEXT_RECOMMENDED_ACTION=Open the mobile Stitch frames for the eight new journeys, then replace the laboratory JSON result field only if that visual change is requested.

The historical G344 homepage score of 61 is unchanged in the G344 files. The corrected desktop score is 63.

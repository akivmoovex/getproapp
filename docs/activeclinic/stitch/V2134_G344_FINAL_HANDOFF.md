# G344 handoff

FINAL=V2134_G344_ACTUAL_STITCH_VISUAL_PARITY

TOTAL_STITCH_SCREENS=570
DESIGN_IMAGES_RETRIEVED=8
APPLICATION_SCREENS_RENDERED=4
VISUALLY_COMPARED=4
DESKTOP_COMPARISONS=3
MOBILE_COMPARISONS=1
TABLET_USABILITY_CHECKS=0
NOT_MEASURED=566

AVERAGE_DESKTOP_SIMILARITY=66
AVERAGE_MOBILE_SIMILARITY=51
SCORING_METHOD=Reviewer-assessed weighted score on opened image pairs. Layout 30, typography 15, colors 15, components 20, content 10, responsive 10. Not a pixel difference. Unopened screens are NOT_MEASURED, not zero.

SCREENS_ABOVE_90_PERCENT=0
SCREENS_75_TO_89_PERCENT=1
SCREENS_50_TO_74_PERCENT=3
SCREENS_BELOW_50_PERCENT=0

MISSING_IMPLEMENTATIONS=0
CRITICAL_VISUAL_GAPS=2
CRITICAL_RESPONSIVE_GAPS=0
FUNCTIONAL_GAPS=0

EXCEL_WORKBOOK=docs/activeclinic/stitch/V2134_G344_MEASURED_VISUAL_PARITY.xlsx
HTML_GALLERY=docs/activeclinic/stitch/evidence/g344/index.html
EVIDENCE_DIRECTORY=docs/activeclinic/stitch/evidence/g344/

TOP_20_RECOMMENDED_FIXES=Only two of the twenty targets were actually compared. Fix the missing public and clinic hero images before any broader restyle. Do not add booking. The other eighteen targets still need a render: staff login against its Stitch frame, patient activation, OTP without sending mail, patient dashboard, clinical record, reception, appointments, triage, vitals, consultation, laboratory worklist, laboratory result entry, radiology worklist, radiology report, website text editor, website image editor, and draft versus published.

HOSTED_DB_WRITES=NO
HOSTED_MODIFIED=NO
SOURCE_CHANGED=NO
COMMIT=NO
PUSH=NO
MAIN_UNCHANGED=YES

BLOCKERS=The local server on 127.0.0.1:4194 accepted the isolated database guard for getpro_v13_e2e_g78d2301, printed that it was listening, then exited with “relation public.tenants does not exist”. Authenticated routes were not captured. Eight Stitch PNGs were already on disk. Four of them were paired with existing application screenshots and scored. Pixel overlays were not generated.

NEXT_RECOMMENDED_ACTION=Restore a local boot that does not require public.tenants, then capture the remaining eighteen targets at 1440, 768, and 390 before scoring them.

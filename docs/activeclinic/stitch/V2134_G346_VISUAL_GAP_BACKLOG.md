# G346 visual gap backlog

Scores are reviewer-assessed from opened images. Synthetic names are not counted as defects. Tablet frames do not exist, so tablet fidelity is not scored.

## Scored this pass

| Screen | Desktop | Status | Difference |
| --- | --- | --- | --- |
| Public home | 63, was 61 | Functional but visually different | The photograph renders after it loads. The headline is still “Healthcare Precision, Human Warmth.” Stitch says “Connected Healthcare for Zambia.” Navigation and lower cards differ. |
| Staff login | 53 | Functional but visually different | The app uses a split teal panel and email/phone. Stitch uses a centered phone card. |
| Reception | 42 | Functional but visually different | Stitch is member lookup. The app is a queue with waiting, called, and in-service counters. |
| Laboratory worklist | 58 | Partially matched | Both list received specimens. The app has no stat cards or urgency filters. |
| Laboratory result entry | 47 | Functional but visually different | Stitch has hemoglobin, white cells, red cells, and platelets. The app has a summary and a JSON component box. |
| Vitals | 54 | Partially matched | Both capture blood pressure. The app records one observation at a time and shows the correction log. |
| Triage | 51 | Partially matched | Both capture complaint and pain. The app uses a stacked form rather than five category cards. |
| Consultation | 49 | Functional but visually different | The note is on the encounter page. `/consultation` returns not found. |
| Radiology queue | 58 | Partially matched | Both filter an imaging queue. The app has no throughput panel. |

Preserved without a new image pair: clinic home desktop 63, patient login desktop 75, public home mobile 51.

## Rechecked findings

- Homepage headline still does not match Stitch.
- Public navigation still adds For Clinics, For Patients, and Register Your Clinic.
- Website section controls still wrap at 390px. Settings and Hide do not stay on one line.
- Patient login still wraps the header “Sign in” at 390px and shows the testing phone notice.
- The hero file is present. A capture taken before the image finished loading showed a pale area. After the image loaded, the reception photograph was visible and `naturalWidth` was 512.

## Not claimed as missing

OTP, activation, website image editing, and a verified-report layout were not given an opened Stitch pair in this pass. They stay not measured. The verified laboratory and radiology forms refuse another entry, which is the closed-state behavior, not a missing page.

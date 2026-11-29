# G338 visual parity summary

Branch `V13` at `a293f945374460acaa01f490d1a1b83977df1303`. `main` is still `44eafec486a18aeef2777bbcc9683e43f68ebe0d`. This audit did not edit application source, did not commit, and did not push. Uncommitted G332–G337 files were left as they were.

## Live inventory

`list_screens` returned one payload per project and no page token. Seven public screens were absent from that list and were then confirmed with `get_screen`. No screen payload included a per-screen modification time. The public project `updateTime` is `2026-11-28T19:47:04Z`.

| Project | ID | list_screens | get_screen-only | Unique |
| --- | --- | ---: | ---: | ---: |
| Public ecosystem and booking | `17813606734422395399` | 256 | 7 | 263 |
| Internal clinical operations | `12272131183982732110` | 199 | 0 | 199 |
| Authentication and CMS | `10611909237747031838` | 108 | 0 | 108 |
| Total |  | 563 | 7 | 570 |

The parity table has 570 rows, one per unique screen id. Desktop frames: 343. Mobile frames: 227. Tablet frames: 0. Four title-and-device groups contain more than one frame.

The public list grew by 24 screens after the completeness audit earlier on 2026-11-28, which had 232 public screens. Those 24 are mostly mobile companions for AC-V2134 concepts, plus laboratory reference rules on both devices. The seven `get_screen` frames are desktop OTP recovery, desktop activation success, mobile identity match, mobile text-section editor, both chart-first refusal frames (AC-V2134-33), and a second mobile vitals editor.

Stitch desktop frames are 2560px wide, with a few internal exceptions. Stitch mobile frames are 780px wide, except one navigation drawer at 1420px. A 780px frame is not a finished 390px phone design. Phone captures were taken at 390px, with an additional 780px capture for the same routes.

## What was rendered

The isolated database `getpro_v13_e2e_g78d2301` on `127.0.0.1:55432` was used. Public booking was off (0 organizations). Twenty-eight unauthenticated GET routes were opened in Playwright at 1440×900, 768×1024, 390×844, and 780×844. Full-page and above-the-fold screenshots are under `docs/activeclinic/stitch/evidence/g338/app/`.

Session count stayed 9017, OTP challenge count stayed 119, and `public_booking_enabled` stayed 0. No OTP email was sent. `/clinics/v13-d19-clinic-a/book` returned HTTP 403, “Booking not available”, at every viewport. `/app` redirected to `/login`.

Protected clinical, CMS, and patient-dashboard screens were not opened. Creating a staff or patient session would write database rows, so those screens stay `NOT_MEASURED`.

## Scores

A 0–100 score exists only where a Stitch PNG and a rendered PNG were both viewed. The method is `REVIEWER_ASSESSED_WEIGHTED_V1`: layout 30, typography 15, color 15, components 20, content 10, responsive 10. It is not a pixel-identity percentage and it is not a functional-correctness score. Fixture names and template-example copy were not treated as layout defects.

| Screen | Desktop | Mobile |
| --- | ---: | ---: |
| Public home `22391e15` / `6dadae69` | 70 | 58 |
| Clinic directory `2c612094` | 67 | NOT_MEASURED |
| Juflona clinic home `85d2b873`, compared with synthetic clinic A | 65 | NOT_MEASURED |
| Patient login `4bc683c0` | 76 | NOT_MEASURED |

AVERAGE_DESKTOP_SIMILARITY=70, from those four desktop scores. AVERAGE_MOBILE_SIMILARITY=58, from the one mobile score. AVERAGE_TABLET_RESPONSIVENESS=NOT_MEASURED. At 768px the public home keeps a two-column hero and wraps the nav onto two lines. There is no Stitch tablet frame to score against.

SCREENS_VISUALLY_COMPARED=5. SCREENS_NOT_MEASURED=565. The other 565 rows are not 0%.

## Implementation, separate from pixels

No primary screen is an exact visual match. Four internal login frames are `EXACT_ROUTE_MATCH` to `GET /login` because the rendered staff sign-in is that route; they were not pixel-scored. 367 frames are `FUNCTIONAL_WITH_DIFFERENT_DESIGN`, 42 are `PARTIAL_IMPLEMENTATION`, and 22 are `SHARED_COMPONENT_MATCH`. Three frames are `NOT_IMPLEMENTED` as pages: the print center and its failure state. They stay that way on purpose. 99 frames are `POLICY_DISABLED` (public booking, SMS, community posting). 27 are design-only. 6 are duplicate frames.

## Boundaries that stay in force

Public booking stays disabled. SMS stays disabled. Community Benefits financial posting stays disabled. Do not preview an unauthorized chart. Do not add a standalone clinical print center. Chart-first activation stays in force, including the new AC-V2134-33 refusal frames, which must not grow a create-patient control.

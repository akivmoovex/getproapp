# G338 screen to code map

The full row-level map is `V2134_G338_DESKTOP_MOBILE_PARITY.csv`. This note explains how a route was accepted. 570 screen ids are in that file. 547 of them name a route or an explicit “do not build” target. The other 23 are design-only frames with no route.

A match is a user journey, not a filename. Public routes were checked by opening them. Authenticated routes were checked by reading `src/activeclinic/http` and the view named in the row. Those authenticated rows stay `CODE_PRESENT_NOT_RENDERED`.

## Status meanings

| Status | Meaning |
| --- | --- |
| EXACT_ROUTE_MATCH | The rendered page is that route. Used for the staff sign-in frames only. Not a pixel match. |
| FUNCTIONAL_WITH_DIFFERENT_DESIGN | The journey exists. The viewed pages differ from Stitch, or the page was not opened. |
| PARTIAL_IMPLEMENTATION | The journey exists as a state inside another screen, not as the frame’s own confirmed page. |
| SHARED_COMPONENT_MATCH | Empty, error, loading, or validation frame for a route that was opened or that exists. |
| POLICY_DISABLED | Booking, SMS, or community posting. The route may exist and must keep refusing the disabled action. |
| NOT_IMPLEMENTED | No standalone page, and the product rule is not to add one. Print center only. |
| DESIGN_ONLY | Shell, pattern, state library, or placeholder that must not become a route. |
| DUPLICATE_DESIGN | Same project, same normalized title, same device as another frame. |

`UNVERIFIED` was not needed after the route pass. That does not mean every frame was seen in the browser.

## Journey anchors

| Journey | Route opened or read | Code |
| --- | --- | --- |
| Public home, about, solutions, contact, directory, register | Opened, HTTP 200 | `activeClinicPublicRoutes.js` |
| Clinic site for `v13-d19-clinic-a` | Opened, HTTP 200 | `activeClinicPublicRoutes.js`, `views/activeclinic/tenant/` |
| Missing clinic | Opened, HTTP 404 | `views/activeclinic/tenant/clinic-not-found.ejs` |
| Public booking | Opened, HTTP 403 | `activeClinicPublicBookingRoutes.js` |
| My booking lookup | Opened, HTTP 200 | `activeClinicPublicBookingRoutes.js` |
| Patient login, register, forgot password | Opened, HTTP 200 | `activeClinicPatientPortalRoutes.js` |
| Staff sign-in | Opened, HTTP 200. `/app` redirected here | `activeClinicAuthRoutes.js`, `views/activeclinic/auth/login.ejs` |
| Staff home | Not opened | `GET /app` in `activeClinicAppRoutes.js` |
| Laboratory, including reference rules | Not opened | `activeClinicDiagnosticsRoutes.js` |
| Radiology | Not opened | `activeClinicDiagnosticsRoutes.js` |
| Vitals, encounter, follow-up, referrals | Not opened | `activeClinicClinicalRoutes.js` |
| Reception and patients | Not opened | `activeClinicReceptionRoutes.js`, `activeClinicPatientRoutes.js` |
| Website CMS | Not opened | `activeClinicWebsiteCmsRoutes.js` |
| Staff and facilities | Not opened | `activeClinicStaffRoutes.js`, `activeClinicAccessRoutes.js`, `activeClinicFacilityRoutes.js` |
| Billing and cashier | Not opened | `activeClinicBillingRoutes.js`, `activeClinicCashierRoutes.js` |
| Pharmacy | Not opened | `activeClinicPharmacyRoutes.js` |
| Community pass and enroll | Not opened. Flag stays off | `communityBenefits/routes.js` |
| Chart-first refusal | Not opened. Route text exists | `no_patient_match` in `activeClinicPatientPortalRoutes.js` |

Styles for the opened public pages come from `/activeclinic/ac-tokens.css`, `/activeclinic/ac-public.css`, `/activeclinic/ac-stitch-public.css`, and `/activeclinic/acw-platform.css`.

## Screens absent from list_screens

These seven public ids answered `get_screen` and are rows in the CSV. They were not in the 256-item `list_screens` payload.

| ID | Title | Size |
| --- | --- | --- |
| `96db6fd7b2484925b7b7ee8cdb67d365` | AC-V2134-02 OTP recovery, desktop | 2560×2798 |
| `266d71bdb7cb41feb26e602549c7448b` | AC-V2134-06 activation success, desktop | 2560×2412 |
| `5371d2bd11b74a1e9141a6985466b277` | AC-V2134-05 identity match, mobile | 780×2452 |
| `0e2ec429eb5b4ac6a505181898935220` | AC-V2134-16 text-section editor, mobile | 780×3114 |
| `b88c5a67069d41248904df37fba52601` | AC-V2134-33 chart-first refusal, desktop | 2560×3132 |
| `bdc8edfc211847a981582fe9b5bd0391` | AC-V2134-33 chart-first refusal, mobile | 780×2974 |
| `dc2f01d95af342b097553b4105168517` | AC-V2134-19 edit vitals, mobile, second frame | 780×4062 |

Several Stitch frames share one route. The laboratory worklist, result form, and verified detail are states of the diagnostics area. The CSV lists every frame and points it at that area. Reuse is not counted as a missing page.

## Compared frames

Stitch PNGs for the five scored ids are in `evidence/g338/stitch/`. Rendered captures are in `evidence/g338/app/`. `evidence/g338/gallery.html` places those five pairs side by side. Difference images were not generated. A pixel subtraction of a 2560px artboard against a 1440px page would count width and fixture text as errors.

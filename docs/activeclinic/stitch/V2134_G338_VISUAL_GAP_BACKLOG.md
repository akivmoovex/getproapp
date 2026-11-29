# G338 visual gap backlog

Priorities cover product gaps that this audit could see. An unmeasured authenticated screen is not listed as missing. Disabled workflows are not recommended for implementation.

## P0

None. `/app` redirected to sign-in. Public booking returned HTTP 403. The isolated session, OTP, and booking-flag counts did not change.

## P1

1. Public home on a phone (`6dadae69`, score 58). The 780px Stitch frame has a search control, a 2×2 shortcut grid, a featured clinic, a data-saver note, and a bottom bar of Home, Find Clinic, and Profile. The 390px render stacks the desktop hero, shows Login in the header, and uses a bottom bar of Home, Find, For clinics, and Register. This is the only measured mobile score.

## P2

Measured marketing differences:

2. Public home desktop (`22391e15`, score 70). Same hero, card, and footer regions. Nav and calls to action differ: Stitch uses Solutions and Request Demo; the app uses For Clinics, For Patients, and Register Your Clinic.
3. Clinic directory desktop (`2c612094`, score 67). Search and a three-column grid are present. Cards are text panels. Stitch cards have a photo, an open or closed badge, key services, and a book action. Leaving the book action off is correct while booking is closed.
4. Clinic home desktop (`85d2b873`, score 65), compared with synthetic clinic A. Nav, hero, phone action, info cards, and footer match the template. The Juflona frame also has a facility photo, a registration badge, and an insurance strip. The synthetic name is not a layout defect.

Unmeasured AC-V2134 frames whose routes exist and still need an authenticated capture before any visual edit:

5. Email OTP, both devices (`3ce05c3c`, `0f9d790e`), plus desktop recovery (`96db6fd7`) which was missing from `list_screens`. Do not send live mail.
6. Password reset completion (`734553f8`).
7. Existing-patient activation, both devices, identity review, and activation success, including the get_screen-only desktop success and mobile identity frames.
8. Chart-first refusal, both devices (`b88c5a67`, `bdc8edfc`). The portal already refuses an unmatched chart. Do not add a create-patient control.
9. Laboratory worklist, result entry, verification, and verified detail, now on both devices, plus reference rules (`1f0fc4f1`, `dfca3f71`).
10. Radiology worklist, report editor, and verified report, both devices.
11. Vitals edit and correction audit, both devices, including the second mobile vitals frame `dc2f01d9`.
12. Website text, image, and draft-versus-published editors, including the get_screen-only mobile text editor `0e2ec429`.
13. Staff permissions and facility assignment, both devices.
14. Clinical timeline and follow-up tracker, both devices.
15. Reception member lookup and referral attribution. Keep community posting off.

## P3

Patient login desktop (`4bc683c0`, score 76) is the closest measured page. Guest lookup is in `views/activeclinic/patient/login.ejs` below the button. The Stitch card also has a staff-login link that the template does not. The phone field is split into a country code and a national number.

The other 389 P3 rows are shared states, duplicate companions, or authenticated pages that were mapped and not opened. They are polish or an unmeasured visual pass, not a build list.

At 768px the public home wraps its nav onto two lines and keeps the desktop hero. There is no tablet Stitch frame.

## DESIGN_DECISION

Under-construction frames, the shared state library, shell and pattern frames, and NHIMA or write-off placeholders. Do not turn them into routes.

The print center (`1e756032`) and the printing-failure mobile frame (`62840d1b`) have no standalone page. Print stays inside the encounter, vitals, laboratory, and radiology views. Do not add a print center.

## DEFERRED

99 frames. Public booking wizards, My Booking state collages, SMS recovery, phone-verification sends, and community contribution, consent, QR, and settlement previews. The booking entry was rendered and left unscored because the closed state is the approved behavior, not a failed wizard.

Seven mobile frames from the earlier HTML read still carry a booking-filters shell. This audit did not download that HTML again. The 24 newer mobile frames have varied heights, so they are not the old 1768px shell, and their chrome was not re-read.

## Waves

Wave 1, public marketing only. Adjust the phone home toward the Stitch mobile structure, then the desktop home nav and the directory cards. Do not add Book. Do not enable booking.

Wave 2, authenticated visual pass. Open the AC-V2134 clinical, laboratory, radiology, vitals, and CMS routes on the isolated database under a session plan that is allowed to write session rows. Score only after both images exist. This audit did not start that session.

Wave 3, no build. Booking, SMS, live OTP delivery, community posting, and a print center stay off regardless of the Stitch frames.

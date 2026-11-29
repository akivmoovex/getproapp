# G348 visual fixes

| Screen | Before | After | Desktop before | Desktop after | Mobile before | Mobile after | Test |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Public home | `evidence/g346/app/public-home-loaded__desktop-1440.png` | `evidence/g348/app/public-home__desktop-1440.png` | 63 | 75 | 51 | not rescored | ACW public site and G348 contract, twice |
| Laboratory result | `evidence/g346/app/lab-result-open__desktop-1440.png` | `evidence/g348/app/lab-result__desktop-1440.png` | 47 | 66 | 46 | 62 | G348 contract, twice. Submit still posts `components` as JSON. |
| Website sections | `evidence/g346/app/website-editor__mobile-390.png` | `evidence/g348/app/website-editor__mobile-390.png` | not scored | not scored | not scored | not scored | CSS contract, twice. No new Stitch pair. |
| Patient login | `evidence/g346/app/patient-login__mobile-390.png` | `evidence/g348/app/patient-login__mobile-390.png` | 75 | not rescored | not scored | not scored | Rendered at 390, 768, and 1440 with no overflow. |

Stitch references already on disk: public home `22391e15`, laboratory result `616cdeae` and mobile `b7c2bda1`.

Public booking, SMS, financial posting, and the print center were not implemented. Chart-first registration still refuses an unmatched person.

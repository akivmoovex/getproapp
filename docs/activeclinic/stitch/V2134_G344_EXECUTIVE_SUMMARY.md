# G344 measured visual parity

Four Stitch frames were compared with application screenshots that were opened and read. The other 566 screens in the 570-row inventory stay NOT_MEASURED.

The images are in `docs/activeclinic/stitch/evidence/g344/`. They came from the earlier local capture on port 4187 and the Stitch files already stored for those screen IDs. A new server was started on port 4194 against `getpro_v13_e2e_g78d2301`. It listened, then exited because `public.tenants` does not exist. No authenticated laboratory, radiology, vitals, or website-editor page was opened in this pass.

## Scores

Weights: layout 30, typography 15, colors 15, components 20, content 10, responsive 10. Each dimension is 0–100. The result is reviewer-assessed. It is not a pixel-identity percentage. Fixture names were not treated as layout defects. The missing Book Appointment control on the clinic site was not scored as a defect, because public booking stays off.

| Screen | Device | Score |
| --- | --- | --- |
| Public home `22391e15f8c34fc5b23927b4e7644120` | Desktop 1440 | 61 |
| Public home `6dadae69ad0d4e4e9441e1a68b3f6282` | Mobile 390 | 51 |
| Clinic home `85d2b873d38f4196a9b17eb35e2bc4da` | Desktop 1440 | 63 |
| Patient login `4bc683c012fc465681d21655ac3d1d01` | Desktop 1440 | 75 |

Desktop average of the three desktop scores: 66. Mobile average of the one mobile score: 51. Tablet was not scored.

The shared visible defect is the hero photograph. On the public home and the clinic home, the application shows the image description instead of the picture.

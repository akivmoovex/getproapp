# G346 synthetic fixtures

Database: `getpro_v13_e2e_g78d2301` on `127.0.0.1:55432`. Identity was checked before every write.

Clinic: `g325-web-1795898717640`.

The administrator already on that clinic received the receptionist, nurse, clinician, laboratory, and radiology roles through `assignStaffRole`. A second staff member, G346 Reviewer, verified the laboratory result and the radiology report. No email or SMS was sent. Public booking was not enabled.

Records were created with the patient, appointment, encounter, vitals, diagnostics, and document services. Exact ids are in the gitignored file `.v13-isolated-pg/g346-fixtures.json`.

| Record | Result |
| --- | --- |
| Patient | G346 Synthetic, chart AC-2026-000001 |
| Appointment and check-in | created |
| Encounter | open outpatient encounter |
| Triage | completed, pain level 2, non-urgent |
| Vitals | 118/76 then a correction to 120/78 |
| Consultation note | saved on the encounter |
| Laboratory worklist | blood specimen collected and received |
| Laboratory result | hemoglobin 13.4 g/dL, then verified by the reviewer |
| Radiology queue | one study left pending |
| Radiology report | one study reported and verified |
| Clinical document | G346 synthetic note |

Re-running the gitignored script reuses the patient, encounter, and orders. The verified result form returns “status change is not allowed”; the still-open worklist request opens the result form.

# G349 browser coverage

| Suite | Run 1 | Run 2 |
| --- | --- | --- |
| ActiveClinic platform, after the laboratory disclosure fix | 36 passed | 36 passed |
| BlessBoard platform | 23 passed | 23 passed |
| ActiveClinic staff, patient, and recovery OTP browsers | NOT_RUN | NOT_RUN |
| BlessBoard member and recovery OTP browsers | NOT_RUN | NOT_RUN |
| Dedicated CMS responsive file | NOT_RUN | NOT_RUN |

The first ActiveClinic run, before the fix, was 35 passed and 1 failed. G224 could not fill `#components` because the G348 form keeps that textarea inside a closed disclosure. The test now opens “Components as JSON” and still submits the same hemoglobin and white-cell JSON. The focused rerun passed, and the two full ActiveClinic runs after that passed.

AC-PUB-01 passed in both full ActiveClinic runs. Public booking stayed unavailable. AC-FU-WEB-02, AC-FU-PORTAL-01, AC-REC-03, G168, G224, and G229 passed inside those runs. That covers the local browser paths for the website, portal, vitals, consultation, laboratory, radiology, and print-region scenarios. It is not a hosted retest.

G348 overflow was observed in the earlier captures. This browser run did not add a viewport assertion for horizontal overflow.

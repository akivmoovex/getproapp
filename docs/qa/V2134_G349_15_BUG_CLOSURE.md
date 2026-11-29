# G349 fifteen-bug closure

Local evidence is not hosted acceptance. SMS and public booking stay closed by policy. Unmatched registration stays refused. Those three are not defects to activate.

| Bug | Scenario | This session | Hosted | Next check |
| --- | --- | --- | --- | --- |
| BUG-01 | RT-07 email OTP | Provider tests pass. No mailbox | NOT_RUN | An approved recipient and a received message |
| BUG-02 | RT-08 SMS | POLICY_DISABLED | NOT_RUN | The page must not say an SMS was sent |
| BUG-03 | RT-03 public booking | POLICY_DISABLED | NOT_RUN | GET and POST stay denied |
| BUG-04 | RT-30 existing patient login | AC-FU-PORTAL-01 passed in both full browser runs | NOT_RUN | Hosted sign-in after activation |
| BUG-05 | RT-31 unmatched registration | PRODUCT_DECISION. PAT-01 denied the wrong clinic | NOT_RUN | The no-match message and no new chart |
| BUG-06 | RT-32 and RT-33 activation | AC-FU-PORTAL-01 passed in both full browser runs | NOT_RUN | One chart, then the profile |
| BUG-07 | RT-28 text section | AC-FU-WEB-02 passed in both full browser runs | NOT_RUN | Add, edit, publish, reload on the host |
| BUG-08 | RT-29 image section | AC-FU-WEB-02 passed in both full browser runs | NOT_RUN | Draft stays private, then publish on the host |
| BUG-09 | RT-44 vitals correction | AC-REC-03 passed in both full browser runs | NOT_RUN | The original row remains on the host |
| BUG-10 | RT-56 laboratory result | G224 passed twice after the disclosure was opened. The form still posts JSON | NOT_RUN | Enter and verify one hosted result |
| BUG-11 | RT-57 laboratory filter | G224 passed in both full browser runs | NOT_RUN | Received work stays visible on the host |
| BUG-12 | RT-58 laboratory counters | G224 passed in both full browser runs | NOT_RUN | Counts match stored rows on the host |
| BUG-13 | RT-59 diagnostics counters | G224 and G229 passed in both full browser runs | NOT_RUN | Both queues match the dashboard on the host |
| BUG-14 | RT-60 radiology queue | G229 passed in both full browser runs | NOT_RUN | Walk the three filters on the host |
| BUG-15 | RT-64 printing | Print regions inside the passing clinical browser tests. No print center | NOT_RUN | Print from the existing pages on the host |

BUGS_FIXED locally in earlier gates: BUG-04 through BUG-15, except the policy and product rows.
BUGS_OPEN as code defects: none newly found.
BUGS_NEED_HOSTED_RETEST: BUG-01 and BUG-04 through BUG-15.
POLICY rows: BUG-02 and BUG-03.
PRODUCT decision: BUG-05.
PROVIDER blocked: BUG-01.

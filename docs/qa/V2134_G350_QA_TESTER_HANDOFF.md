# G350 QA tester handoff

The testing sites are on `b8777e72fda0`. That is a visual and test release. It is not a hosted acceptance of the 64 scenarios, and it is not an email OTP activation.

Check these without creating clinical data:

1. ActiveClinic home shows “Connected Healthcare for Zambia.”
2. Open a published clinic and request booking. Expect the unavailable page. Do not turn booking on.
3. Staff sign-in still asks for a password and does not ask for an email code.
4. Forgot password does not say an SMS was sent.
5. Laboratory result entry shows hemoglobin, white cells, red cells, and platelets. The JSON field is behind “Components as JSON.”

Do not mark RT-07 passed. No mailbox message was received. Do not enter a testing code as proof of delivery.

Hold RT-04 through RT-64 until you repeat them on this SHA. The local browser runs are not that repeat.

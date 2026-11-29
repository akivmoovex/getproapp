# G345 visual gaps

Scored rows stay the four G344 comparisons. New screenshots are functional evidence. They are not new similarity scores, because the matching Stitch images were not opened in this pass.

## Preserved scores

- Public home desktop 61, mobile 51
- Clinic home desktop 63
- Patient login desktop 75
- Averages of those four only: desktop 66, mobile 51
- None of these scores apply to the other 566 screens

## Hero photograph

On the repaired server the homepage `<img class="acp-hero__image">` points at the testing media JPEG. That URL returns HTTP 200 and the browser reports `naturalWidth` 512. The desktop screenshot shows the clinic reception photograph, not the alt sentence.

The G344 fold that showed the alt text was a failed image paint in that capture. It was not a missing local fixture and not a broken `src` on this boot. The remaining homepage gap is the copy and navigation: the app says “Healthcare Precision, Human Warmth.” with Find a Clinic, For Clinics, For Patients, About, and Contact. The Stitch frame uses a different headline and calls to action.

## Observed in this pass

1. Website editor at 390px wraps the section row so Settings and Hide do not sit on one line with the section name.
2. Patient portal sign-in at 390px wraps the header action “Sign in” and shows the orange testing phone notice inside the card.
3. Staff login at 390px drops the teal feature panel and keeps Email, Phone, password, and Log in. Tablet 768 still shows the split panel, with feature descriptions wrapping. No Stitch tablet frame exists.
4. Reception at 390px stacks the third counter under the first two and keeps a bottom nav. The queue is empty because the synthetic clinic has no checked-in patient.
5. Laboratory worklist renders an empty state. That is an empty fixture, not a missing worklist.

## Not opened

Triage, vitals correction, consultation, laboratory result entry, and radiology reporting need a record. This clinic has none. They stay not measured.

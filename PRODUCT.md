# Product

<!-- impeccable:product-schema 1 -->

Facts below come from the README, the code and the bundled data. Lines marked
*(inferred)* were not stated by the owner and should be confirmed.

## Platform

web

## Users

A family member, or the patient, in an Indian hospital at the moment of an
admission. They have a phone, a policy document they have never read, and an
insurance desk asking them to decide something. It is often late, they are
frightened, and the decision (which room, which hospital, what to sign) has a
price they cannot see. *(inferred: the person holding the phone is more often a
relative than the patient)*

Secondary: judges of the GE HealthCare Precision Care Challenge 2026, who need
to understand what is different about it within a minute.

## Product Purpose

Hospitality reads a health insurance document, answers the questions that come
up at admission in plain language, and shows the exact line of the document each
answer came from. It then ranks hospitals and rooms by what they would cost
under that policy, and stays with the person through admission, investigation,
procedure and recovery.

Success is a person who picks a room, a hospital and a claim route knowing what
each will cost, and who can point at the clause when the desk disagrees.

## Positioning

Two things a neighbouring product could not truthfully copy:

1. Every statement about cover is tied to a quoted line, and every quote is
   searched for again in the source by the server. What cannot be found is
   marked, not hidden.
2. Every rupee is computed in code from the clauses. No model does arithmetic on
   a hospital bill.

## Operating Context

- Used standing up, one-handed, on a phone, on hospital Wi-Fi or mobile data,
  under bright corridor lighting or in a dark ward.
- Alongside: the policy schedule, the TPA's phone number, the hospital's
  insurance desk, a pre-authorisation form, a discharge bill.
- Deadlines that matter: 48 hours' notice for a planned admission, 24 hours'
  intimation after an emergency one, 30 days to file a reimbursement claim
  (Meridian sample policy; every document differs).

## Capabilities and Constraints

- Four screens: landing, coverage, hospitals, journey. Plus privacy and terms.
- Input: three bundled sample policies, pasted text, or a text PDF. No OCR.
- Runs in Demo Mode without `ANTHROPIC_API_KEY`: samples only, and it says so.
- Consent is required before reading someone's own document, in the browser and
  again on the server.
- No database, cookies or analytics. The session lives in the browser tab.
- Never diagnoses, judges severity, recommends treatment, or guarantees a claim.
  The disclosure sits on every screen and cannot be dismissed.
- All hospital data is invented and labelled "Illustrative".
- Pages stay statically prerendered; the content-security policy allows nothing
  from another origin.
- Vocabulary: sum insured, room limit, proportionate deduction, co-payment,
  sub-limit, cashless, intimation, pre-authorisation, TPA.

## Brand Commitments

- Name: Hospitality. The mark is a doorway.
- Voice: plain, short, specific, on the reader's side. Never salesy.

## Evidence on Hand

- Three complete synthetic policy documents (`lib/data/samplePolicies.ts`).
- Fourteen illustrative Bengaluru hospitals with 62 rooms (`data/hospitals/`).
- The Meridian example, computed from its own clauses: a ₹11,500 a day room
  against a ₹5,000 limit costs ₹26,000 in room difference over four days and a
  further ₹1,32,939 through proportionate deduction. With ₹9,800 of items never
  covered, the reader pays ₹1,68,739 of a ₹2,91,000 bill (`lib/bill.ts`).
- No testimonials, user counts, ratings, insurer partnerships or outcomes data
  exist. None may be implied.

## Product Principles

1. Show the line. An answer without its source is not finished.
2. Say the cost before the choice is made, not after.
3. Never say more than the document says. Unknown is an answer.
4. One thing to do next, always visible.
5. Calm is a feature: no urgency tactics, no jargon left unexplained.

## Accessibility & Inclusion

- WCAG 2.2 AA on every screen, in light and dark, checked by axe in the e2e
  suite.
- Fully usable by keyboard and screen reader; reduced motion honoured.
- Nothing smaller than 12px. Status never carried by colour alone.
- Readers may be more comfortable in Kannada or Hindi than English *(inferred;
  the product's content is English today)*.

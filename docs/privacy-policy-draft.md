# Privacy & Data Retention Policy — Draft

**Status: draft for legal review.** This was written to be a genuinely
useful starting point aligned with India's Digital Personal Data
Protection Act, 2023 (DPDP Act) — not a substitute for a lawyer's review.
Have this checked by counsel before it's published or before you collect
data from real students, especially minors.

_Last updated: [fill in before publishing]_

---

## 1. Who this covers

This policy applies to [App Name]'s planner app, used by students
preparing for competitive and board exams in India, including minors
(under 18) with parental consent.

## 2. What personal data we collect and why

| Data | Why we collect it | DPDP basis |
|---|---|---|
| Email address | Account identification and login (OTP) | Consent |
| Name (optional) | Personalizing the app | Consent |
| Parent's email address (if student is a minor) | Parental consent verification, required under DPDP Section 9 for processing a minor's data | Legal requirement (Section 9) |
| Exam name, date, subjects, chapters | Core function — building your study plan | Consent |
| Study session data (time spent, completion status) | Adjusting your plan's difficulty/pace automatically | Consent |
| Mock test scores | Identifying weak areas to prioritize | Consent |
| Quiz answers and confidence ratings | Same as above | Consent |
| Availability (free hours, sleep, commute) | Fitting the plan into your actual schedule | Consent |
| Push notification subscription (if enabled) | Sending reminders you've opted into | Consent |

We do **not** collect: precise location, payment information (this app is
currently free), contacts, photos beyond an optionally-uploaded syllabus
document, or any data unrelated to study planning.

## 3. Minors and parental consent (DPDP Section 9)

If a student indicates they are under 18:
- We collect a parent/guardian's email address.
- We do not activate any study-plan features until the parent verifies
  consent via a one-time code sent to their email.
- A parent can request a copy of their child's data, or request deletion,
  by [contact method — fill in].
- We do not serve behavioral advertising or use tracking that could enable
  behavioral monitoring or targeted advertising directed at children, per
  DPDP Section 9(3).

## 4. How long we keep data

- **Account and study data**: retained while the account is active, plus
  12 months of inactivity, after which we send a deletion warning before
  removing the account.
- **OTP codes**: expire after 5 minutes and are deleted immediately after
  use or expiry — never retained.
- **Mock test / quiz data**: retained with the account; deleted when the
  account is deleted.
- **Push notification subscriptions**: deleted immediately if a student
  disables notifications, or if delivery fails permanently (e.g. the
  browser revokes it).

## 5. Your rights (DPDP Act)

As a Data Principal under the DPDP Act, you (or a parent, for a minor)
can:
- **Access** — request a copy of the personal data we hold about you.
- **Correct** — ask us to fix inaccurate data.
- **Erase** — ask us to delete your account and associated data.
- **Withdraw consent** — stop using the app at any time; withdrawing
  consent doesn't affect processing already done.
- **Grievance redressal** — contact [Grievance Officer name/email — fill
  in before publishing; DPDP Act requires a named contact] with any
  complaint. We aim to respond within [X] days.

## 6. Where data is stored

Data is stored in a Postgres database hosted by [Supabase / your chosen
host — fill in]. [State the hosting region — DPDP doesn't currently
mandate India-only storage the way some other jurisdictions do, but
confirm this against current guidance before publishing, since rules in
this area have been evolving.]

## 7. Third parties we share data with

- **Email provider** (Resend or similar) — receives your email address
  solely to deliver OTP codes. Not used for marketing by us or, per their
  terms, by them.
- **AI provider** (Anthropic, if the syllabus-extraction or quiz features
  are enabled) — receives the syllabus text/image or chapter name you
  submit, solely to generate the extraction/quiz. Not used to train
  Anthropic's models per their API terms; confirm current terms before
  publishing.
- We do not sell personal data. We do not share data with advertisers.

## 8. Security

- Passwords are not used — authentication is via one-time codes.
- [Fill in once production auth (Supabase Auth) is wired in: session
  token handling, encryption at rest, etc.]

## 9. Changes to this policy

We'll notify users of material changes via an in-app notice before they
take effect.

## 10. Contact

[Grievance Officer name]
[Email]
[Physical address, if required for your entity type]

---

### Reminder for whoever finalizes this

- Fill in every `[bracketed]` placeholder before publishing.
- Confirm current DPDP Act rules and any sector-specific EdTech guidance
  at the time of publishing — this was drafted using understanding current
  as of early-to-mid 2026 and DPDP implementation rules were still being
  finalized; check for updates.
- Get this reviewed by a lawyer, especially the minor-consent section,
  before collecting a single real student's data.

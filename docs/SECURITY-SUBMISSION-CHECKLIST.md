# Security and submission checklist

## Data safety

- [ ] Confirm every person, vessel, registration, phone number, receipt, and transaction is fictional.
- [ ] Confirm email fixtures use reserved example domains.
- [ ] Run `npm run scan` and investigate every match.
- [ ] Search commit history as well as the working tree for removed secrets.
- [ ] Confirm no `.env`, key, certificate, database, browser profile, or exported customer file is tracked.
- [ ] Confirm screenshots and archives do not expose unrelated desktop or account data.

## Repository

- [ ] Run `npm run verify`.
- [ ] Confirm `git remote -v` is empty or contains no embedded credentials.
- [ ] Confirm `git status --short` shows only intended changes before the final commit.
- [ ] Confirm `node_modules`, `dist`, `coverage`, and `artifacts` are ignored and untracked.
- [ ] Review author names and emails in `git log`; use the declared fictional submission identity.
- [ ] Confirm no signing key, credential helper output, or access token appears in `.git/config`.

## Product behavior

- [ ] Exercise each route at desktop and mobile widths.
- [ ] Create a valid reservation.
- [ ] Verify a date collision and an undersized slip are rejected.
- [ ] Verify a maintenance berth is not offered.
- [ ] Record fuel and payment transactions with valid and invalid amounts.
- [ ] Refresh and confirm local persistence.
- [ ] Reset demo data and verify the confirmation prompt.
- [ ] Navigate with keyboard only and test dialog Escape behavior.

## Quality gates

- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] `npm run loc`
- [ ] Review package audit results and distinguish runtime from development exposure.

## Archive

- [ ] Run `npm run package`.
- [ ] Open the zip and confirm `.git` is present.
- [ ] Confirm `node_modules`, `dist`, `coverage`, and nested prior archives are absent.
- [ ] Extract into a clean directory and run `npm install`.
- [ ] Re-run lint, typecheck, tests, and build from the extracted copy.
- [ ] Record the exact revision, LOC, command outcomes, and known limitations with the submission.

## Production caveats

This demonstration has no authentication or authorization and must not be deployed for real customer data. Local storage can be read by scripts running on the same origin. A production system requires server-side validation, access controls, secure session handling, encrypted transport, dependency monitoring, backups, tenant isolation, immutable financial records, and a compliant payment provider. Never collect raw card details in this app.

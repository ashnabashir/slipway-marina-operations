# Interview talking points

## Product framing

Marina operations combine physical inventory, time-based allocation, customer service, maintenance, retail fuel, and accounts receivable. Slipway makes those dependencies visible without pretending every function is independent. A reservation is only valid when dates, vessel dimensions, berth state, and existing stays all agree.

## Technical decisions to discuss

### Why a domain module

The riskiest behavior is not rendering; it is overlap, fit, occupancy, and accounting logic. Those rules are pure functions so tests describe policy directly. UI code receives useful validation messages but does not implement policy ad hoc.

### Why a context repository

The task requires local persistence rather than a backend. Context provides a small command surface and prevents pages from manipulating storage. This also creates a migration seam: an async API-backed provider can replace the local provider while pages retain intent-focused commands.

### How conflicts work

Ranges are half-open: arrival is included and departure excluded. `[May 1, May 4)` does not conflict with `[May 4, May 7)`. Cancelled and completed records do not block. A production database would enforce this atomically because two browser clients could otherwise race.

### How financial values work

Invoices calculate line extension, selective tax, payment sum, and non-negative balance separately. Status is derived after payment. The demo uses numbers and a tolerance for paid comparison; production should use integer cents/decimal arithmetic and explicit rounding rules.

### Accessibility

Navigation uses semantic links and a skip link. Forms have programmatic labels. Status is represented by text as well as color. Dialogs use dialog semantics, move initial focus, close on Escape, and restore focus. The design supports reduced motion and responsive horizontal overflow for dense operational layouts.

### Failure handling

The repository catches invalid persisted JSON, restores a known state, and reports write failures. Feature lists have empty states; the app has a deliberate initial loading skeleton; commands surface validation errors in dialogs.

## Suggested demonstration path

1. Start on Dashboard and explain derived metrics.
2. Open Slips and change a berth to maintenance.
3. Create a reservation and show dimension-filtered slip choices.
4. Attempt a conflicting date to demonstrate domain validation.
5. Move a service card through its workflow.
6. Record a fuel ticket and observe calculated total.
7. Expand an invoice and record a partial payment.
8. Review reports and then show the audit event in Settings.
9. Refresh to demonstrate local persistence.
10. Reset the fictional workspace.

## Honest limitations

- Local storage is not a database or backup strategy.
- There is no authentication or authorization.
- Audit entries are useful UX but not tamper-proof compliance records.
- There is no payment processor and no raw card data is accepted.
- Reports are operational snapshots, not a general ledger.
- The seed date window is fixed; some dashboard items vary with evaluation date.
- Browser clients cannot safely resolve simultaneous berth assignments.

## Follow-up improvements

Add repository contracts, a server transaction for reservations, schema migrations, tenant/role models, integer-money values, a parts catalog, meter reconciliation, invoice PDF/export, CSV import, end-to-end browser tests, automated accessibility checks, and offline synchronization with conflict policy.

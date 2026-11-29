# Architecture

## Goals and boundaries

Slipway is a browser-only marina operations demonstration. The architecture favors explicit domain functions, a narrow mutation boundary, and feature pages that remain understandable in an interview. It intentionally avoids a pretend backend, credentials, and network dependencies.

The UI is a single React tree under `BrowserRouter`. `StoreProvider` owns the current `MarinaData` aggregate. Components read state and call named mutation functions; they never write local storage directly. Each successful mutation appends an audit event and updates affected records in one React state transition.

## Layers

### Domain

`src/domain.ts` contains TypeScript entities and pure rules. Examples include berth fit, date overlap, invoice totals, status derivation, occupancy, and reservation validation. Pure functions make edge cases testable without mounting React.

`src/advanced.ts` extends that foundation across seasonal contracts, yard equipment, vessel documents, dynamic rates, waitlist scoring, utilities, credentials, repair estimates, labor, technicians, inventory, purchasing, fuel reconciliation, POS, credits, refunds, safety, staffing, notifications, reports, CSV, revisions, roles, and backup integrity. It deliberately remains framework-independent.

`src/workflow.ts` owns cross-entity application behavior: guarded state transitions, an optimistic-concurrency repository, occupancy matrices, conflict suggestions, aging and KPI aggregation, typed import dry runs, notification scheduling, report projection, undo windows, and invoice-posting checks.

### Repository and application services

`src/store.tsx` provides the in-process repository. Initialization parses persisted JSON defensively and merges it over a complete fictional seed. Persistence is isolated in an effect. Named commands validate input, generate IDs, update related entities, and produce audit events.

For a production migration, the context API can remain while its implementation calls HTTP endpoints. Server-side commands should repeat every validation rule because client validation is not a security boundary.

### Presentation

Feature pages are grouped by operational concern:

- `OperationsPages` — dashboard, slips, customers, and boats.
- `ReservationPages` — stays and waitlist.
- `ServicePages` — work orders and fuel.
- `AdminPages` — invoices, payments, reports, settings, and audit.
- `AdvancedOperationsPage` — twelve focused operational workspaces with interactive validation and scenario tools.
- `HelpPage` — task-based onboarding, keyboard reference, glossary, and explicit product boundaries.

`ui.tsx` owns repeated accessibility and visual patterns: labeled fields, statuses, notices, loading skeletons, empty states, metrics, and keyboard-dismissable dialogs.

### Styling

`design.css` defines design tokens and responsive layouts. The application uses system fonts to avoid network calls. Breakpoints preserve table scrolling and kanban horizontal scrolling instead of crushing operational data. Focus rings and reduced-motion behavior are explicit.

## Reliability decisions

- Date strings are stored as local calendar dates (`YYYY-MM-DD`) and compared lexically.
- Reservation end dates are exclusive, allowing same-day turnover.
- Physical fit checks length, beam, and draft independently.
- Completed and cancelled stays do not block availability.
- Invoice tax is calculated only on taxable lines.
- UI payments cannot exceed the remaining invoice balance.
- Storage parse failures return a known-good seed rather than crashing the tree.
- Every user mutation uses immutable updates, avoiding accidental cross-record mutation.
- Dialogs restore previous focus and close on Escape.

## Known tradeoffs

The aggregate is appropriate for a small demo but not a high-volume marina. Repeated array scans are readable and negligible at this scale. Production should use indexed server queries, optimistic concurrency versions, an append-only financial ledger, durable backups, and permissions.

Browser local storage is synchronous and quota constrained. It provides useful persistence for evaluation but no multi-device durability. Schema migration/versioning would be required before changing persisted entity shapes in production.

JavaScript numbers are sufficient for a demonstration but binary floating-point is unsuitable as the source of truth for accounting. A backend implementation should store cents as integers or use a decimal library and specify rounding policy.

## Evolution path

1. Define an async repository interface matching the current commands and queries.
2. Move validation into a shared package and enforce it again on a server.
3. Use a relational database with foreign keys, exclusion constraints for berth overlap, and transaction boundaries.
4. Add identity, roles, marina tenancy, and per-event actor attribution.
5. Add payment-provider tokenization; never accept raw card data.
6. Add observability, backups, retention rules, and export/reconciliation workflows.

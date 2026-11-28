# Data model

## Aggregate

`MarinaData` is the persisted root. It contains collections of customers, boats, slips, reservations, waitlist entries, work orders, fuel sales, invoices, payments, audit events, and one settings record.

## Relationships

- A customer owns zero or more boats.
- A boat belongs to exactly one customer.
- A reservation joins one boat to one slip for a date range.
- A waitlist entry references both the requesting customer and boat.
- A work order belongs to a boat; customer ownership is resolved through that boat.
- A fuel sale may reference a boat and customer, allowing a non-account dock sale.
- An invoice belongs to a customer and contains embedded line items.
- A payment belongs to one invoice.
- An audit event references an entity by type and ID without owning it.

## Entity notes

### Slip

Capacity is represented by length, maximum beam, and maximum draft. Shore power is a constrained value. Operational status is separate from calculated reservation occupancy so staff can record maintenance or immediate conditions.

### Reservation

Dates are calendar strings. `startDate` is inclusive and `endDate` is exclusive. A valid reservation has a known boat and slip, increasing dates, a physically compatible berth, no maintenance state, and no overlap with active reservations.

Status supports inquiry, confirmed, checked-in, completed, and cancelled. Only active states block a berth.

### Work order

Estimate and actual labor remain separate. Parts total is currently summarized rather than itemized. The workflow supports new, scheduled, in-progress, waiting-parts, and complete states.

### Invoice and payment

Line items preserve description, quantity, unit price, and taxability. Tax rate is snapshotted on the invoice. Payments are separate records so partial tender and history are retained. The displayed invoice status is derived after payment against total, due date, and exceptional draft/void states.

### Audit event

Events capture time, actor label, action code, entity reference, and human summary. The demo app prepends events and does not expose deletion. A production audit system should be server-written, tamper evident, access controlled, and retention governed.

## Data integrity not expressible locally

The browser model cannot guarantee concurrent uniqueness or serializable booking. A relational implementation should add:

- unique IDs and invoice numbers;
- foreign keys for all entity references;
- positive checks for dimensions, quantities, rates, and payment values;
- an exclusion constraint or serialized command for overlapping slip ranges;
- optimistic version columns for editable records;
- immutable posted financial transactions and compensating reversals.

## Fictional seed policy

Seed records are deliberately small and clearly fictional. Email addresses use the reserved `.invalid` top-level domain. Phone values use the fictional 555 range. Registrations, receipt references, vessel makes, and people are invented for this project. The seed supports demonstrations but is not intended to dominate the repository.

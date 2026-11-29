# Slipway

Slipway is an original, local-first marina operations application built with React, Vite, and TypeScript. It brings berth inventory, fictional vessel/customer records, reservations, waitlist demand, repair work, fuel transactions, billing, reporting, and audit history into one responsive interface.

All seed records are fictional. The app contains no authentication secrets, uses no external API, and persists data in browser `localStorage`.

## Run and verify

```bash
npm install
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
npm run loc
npm run scan
npm run verify
npm run package
```

Packaging creates `../slipway-submission.zip`, including `.git` while excluding dependencies, build output, coverage, prior artifacts, and editor workspace metadata.

## Feature summary

- Dashboard for occupancy, arrivals, service backlog, receivables, and activity.
- Dimension-aware slips and conflict-aware reservations.
- Searchable fictional customers and boats.
- Prioritized waitlist and compatible-slip counts.
- Repair board with labor, parts, priority, assignee, and due date.
- Fuel tickets and invoices with selective tax, partial payments, balances, and aging.
- Derived reports, persistent audit events, responsive layouts, and accessible dialogs.
- A multi-dock occupancy timeline, seasonal contract validation, yard movement scheduling, and vessel-document expiry review.
- Utility meter ledgers, access credentials, repair estimate revisions, labor controls, technician conflicts, parts inventory, purchasing, and reorder suggestions.
- Fuel tank reconciliation, delivery validation, configurable price composition, POS totals, invoice aging, credits, and refund safeguards.
- Safety incidents, inspection controls, staff shifts, local role-policy previews, CSV dry runs, checksummed backup previews, and task-based onboarding.

## Architecture

`src/domain.ts` owns calculations and validation. `src/store.tsx` is the local repository and mutation boundary. Routed features live under `src/pages`; reusable accessible primitives live in `src/ui.tsx`. See `docs/` for the full architecture, data model, interview notes, ownership declaration, and security/submission checklist.

## Limitations

This is a portfolio demonstration, not production accounting software. It has no authentication, payment processor, multi-user concurrency, server backup, tax-jurisdiction engine, or offline conflict resolution. A production ledger should store money as integer minor units or decimal values.

## Scaffold note

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": [
    "react",
    "typescript",
    "oxc"
  ],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": [
      "warn",
      {
        "allowConstantExport": true
      }
    ]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

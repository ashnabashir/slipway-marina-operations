import {
  describe,
  expect,
  it,
} from "vitest";
import {
  boatFitsSlip,
  daysBetween,
  invoiceBalance,
  invoiceTax,
  invoiceTotal,
  occupancyForDate,
  rangesOverlap,
  recomputeInvoiceStatus,
  reservationIssues,
} from "./domain";
import { seedData } from "./seed";

describe("date and availability rules", () => {
  it("counts marina nights without time-zone drift", () => {
    expect(
      daysBetween(
        "2026-03-01",
        "2026-03-05",
      ),
    ).toBe(4);
    expect(
      daysBetween(
        "2026-03-05",
        "2026-03-01",
      ),
    ).toBe(0);
  });

  it("treats a same-day turnover as non-overlapping", () => {
    expect(
      rangesOverlap(
        "2026-05-01",
        "2026-05-04",
        "2026-05-04",
        "2026-05-07",
      ),
    ).toBe(false);
    expect(
      rangesOverlap(
        "2026-05-01",
        "2026-05-05",
        "2026-05-04",
        "2026-05-07",
      ),
    ).toBe(true);
  });

  it("checks all vessel dimensions", () => {
    const boat =
      seedData.boats[1];
    expect(
      boatFitsSlip(
        boat,
        seedData
          .slips[0],
      ),
    ).toBe(false);
    expect(
      boatFitsSlip(
        boat,
        seedData
          .slips[3],
      ),
    ).toBe(true);
  });

  it("rejects conflicting reservations", () => {
    const issues =
      reservationIssues(
        {
          boatId:
            "boat_aster",
          slipId:
            "slip_a02",
          startDate:
            "2026-11-29",
          endDate:
            "2026-12-01",
        },
        seedData,
      );
    expect(
      issues.some(
        (issue) =>
          issue.message.includes(
            "Conflicts",
          ),
      ),
    ).toBe(true);
  });

  it("rejects maintenance slips and reversed dates", () => {
    const issues =
      reservationIssues(
        {
          boatId:
            "boat_aster",
          slipId:
            "slip_b02",
          startDate:
            "2026-12-05",
          endDate:
            "2026-12-02",
        },
        seedData,
      );
    expect(
      issues.map(
        (issue) =>
          issue.field,
      ),
    ).toContain(
      "endDate",
    );
    expect(
      issues.map(
        (issue) =>
          issue.field,
      ),
    ).toContain(
      "slipId",
    );
  });

  it("calculates occupancy from active stays only", () => {
    expect(
      occupancyForDate(
        seedData,
        "2026-11-29",
      ),
    ).toBeCloseTo(1 / 7);
  });
});

describe("invoice accounting", () => {
  const invoice =
    seedData.invoices[0];

  it("calculates selective tax and total", () => {
    expect(
      invoiceTax(
        invoice,
      ),
    ).toBeCloseTo(41.76);
    expect(
      invoiceTotal(
        invoice,
      ),
    ).toBeCloseTo(
      767.76,
    );
  });

  it("subtracts payments without allowing negative balances", () => {
    expect(
      invoiceBalance(
        invoice,
        seedData.payments,
      ),
    ).toBeCloseTo(
      467.76,
    );
    expect(
      invoiceBalance(
        invoice,
        [
          {
            id: "p",
            invoiceId:
              invoice.id,
            amount: 900,
            paidAt: "",
            method:
              "cash",
            reference:
              "",
          },
        ],
      ),
    ).toBe(0);
  });

  it("derives paid, partial, overdue, and sent states", () => {
    expect(
      recomputeInvoiceStatus(
        invoice,
        seedData.payments,
        "2026-11-29",
      ),
    ).toBe("partial");
    expect(
      recomputeInvoiceStatus(
        {
          ...invoice,
          status: "sent",
        },
        [],
        "2027-01-01",
      ),
    ).toBe("overdue");
    expect(
      recomputeInvoiceStatus(
        {
          ...invoice,
          status: "sent",
        },
        [
          {
            id: "p",
            invoiceId:
              invoice.id,
            amount: 1000,
            paidAt: "",
            method:
              "cash",
            reference:
              "",
          },
        ],
      ),
    ).toBe("paid");
    expect(
      recomputeInvoiceStatus(
        {
          ...invoice,
          status: "sent",
          dueAt:
            "2027-01-01",
        },
        [],
        "2026-11-29",
      ),
    ).toBe("sent");
  });
});

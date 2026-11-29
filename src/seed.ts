import type { MarinaData } from "./domain";

export const seedData: MarinaData =
  {
    customers: [
      {
        id: "cus_elm",
        name: "Mara Vell",
        email:
          "mara.vell@example.invalid",
        phone:
          "(555) 010-0142",
        notes:
          "Prefers text updates.",
        createdAt:
          "2026-01-08T10:00:00Z",
      },
      {
        id: "cus_north",
        name: "Jonas Pike",
        email:
          "jonas.pike@example.invalid",
        phone:
          "(555) 010-0188",
        notes:
          "Annual transient guest.",
        createdAt:
          "2026-02-13T10:00:00Z",
      },
      {
        id: "cus_coast",
        name: "Lina Corby",
        email:
          "lina.corby@example.invalid",
        phone:
          "(555) 010-0163",
        notes:
          "Account billing approved.",
        createdAt:
          "2026-03-19T10:00:00Z",
      },
      {
        id: "cus_bay",
        name: "Theo March",
        email:
          "theo.march@example.invalid",
        phone:
          "(555) 010-0196",
        notes: "",
        createdAt:
          "2026-04-04T10:00:00Z",
      },
    ],
    boats: [
      {
        id: "boat_aster",
        customerId:
          "cus_elm",
        name: "Aster Wake",
        registration:
          "FX-1042",
        make: "Harborline",
        model:
          "Coastal 32",
        year: 2019,
        lengthFt: 32,
        beamFt: 10.5,
        draftFt: 4.2,
        power: "power",
      },
      {
        id: "boat_lantern",
        customerId:
          "cus_north",
        name: "Blue Lantern",
        registration:
          "FX-2218",
        make: "Northstar",
        model:
          "Sloop 36",
        year: 2016,
        lengthFt: 36,
        beamFt: 11.8,
        draftFt: 5.9,
        power: "sail",
      },
      {
        id: "boat_meridian",
        customerId:
          "cus_coast",
        name: "Meridian Finch",
        registration:
          "FX-7750",
        make: "Ternworks",
        model:
          "Pilot 28",
        year: 2022,
        lengthFt: 28,
        beamFt: 9.4,
        draftFt: 3.1,
        power: "power",
      },
      {
        id: "boat_quiet",
        customerId:
          "cus_bay",
        name: "Quiet Current",
        registration:
          "FX-9033",
        make: "Voltide",
        model: "E30",
        year: 2025,
        lengthFt: 30,
        beamFt: 10.1,
        draftFt: 3.4,
        power:
          "electric",
      },
    ],
    slips: [
      {
        id: "slip_a01",
        dock: "A",
        number: "01",
        lengthFt: 30,
        maxBeamFt: 10,
        maxDraftFt: 4,
        shorePower:
          "30A",
        nightlyRate: 82,
        status:
          "available",
        notes:
          "Near launch ramp.",
      },
      {
        id: "slip_a02",
        dock: "A",
        number: "02",
        lengthFt: 35,
        maxBeamFt: 12,
        maxDraftFt: 5,
        shorePower:
          "30A",
        nightlyRate: 96,
        status:
          "occupied",
        notes: "",
      },
      {
        id: "slip_a03",
        dock: "A",
        number: "03",
        lengthFt: 40,
        maxBeamFt: 13,
        maxDraftFt: 6.5,
        shorePower:
          "50A",
        nightlyRate: 119,
        status:
          "reserved",
        notes: "",
      },
      {
        id: "slip_b01",
        dock: "B",
        number: "01",
        lengthFt: 45,
        maxBeamFt: 14.5,
        maxDraftFt: 7,
        shorePower:
          "50A",
        nightlyRate: 145,
        status:
          "available",
        notes:
          "Wide fairway.",
      },
      {
        id: "slip_b02",
        dock: "B",
        number: "02",
        lengthFt: 50,
        maxBeamFt: 16,
        maxDraftFt: 8,
        shorePower:
          "100A",
        nightlyRate: 178,
        status:
          "maintenance",
        notes:
          "Pedestal inspection.",
      },
      {
        id: "slip_c01",
        dock: "C",
        number: "01",
        lengthFt: 32,
        maxBeamFt: 11,
        maxDraftFt: 4.5,
        shorePower:
          "30A",
        nightlyRate: 88,
        status:
          "available",
        notes: "",
      },
      {
        id: "slip_c02",
        dock: "C",
        number: "02",
        lengthFt: 38,
        maxBeamFt: 12.5,
        maxDraftFt: 6,
        shorePower:
          "50A",
        nightlyRate: 108,
        status:
          "available",
        notes: "",
      },
      {
        id: "slip_c03",
        dock: "C",
        number: "03",
        lengthFt: 42,
        maxBeamFt: 14,
        maxDraftFt: 7,
        shorePower:
          "50A",
        nightlyRate: 132,
        status:
          "available",
        notes: "",
      },
    ],
    reservations: [
      {
        id: "res_1001",
        boatId:
          "boat_aster",
        slipId:
          "slip_a02",
        startDate:
          "2026-11-27",
        endDate:
          "2026-12-03",
        status:
          "checked-in",
        source:
          "returning",
        notes:
          "Late departure requested.",
        createdAt:
          "2026-11-02T14:00:00Z",
      },
      {
        id: "res_1002",
        boatId:
          "boat_lantern",
        slipId:
          "slip_a03",
        startDate:
          "2026-11-30",
        endDate:
          "2026-12-08",
        status:
          "confirmed",
        source: "phone",
        notes: "",
        createdAt:
          "2026-11-12T16:30:00Z",
      },
      {
        id: "res_1003",
        boatId:
          "boat_meridian",
        slipId:
          "slip_c01",
        startDate:
          "2026-12-05",
        endDate:
          "2026-12-09",
        status:
          "confirmed",
        source: "web",
        notes:
          "Needs fuel on arrival.",
        createdAt:
          "2026-11-20T09:10:00Z",
      },
    ],
    waitlist: [
      {
        id: "wait_01",
        customerId:
          "cus_bay",
        boatId:
          "boat_quiet",
        desiredStart:
          "2026-12-02",
        desiredEnd:
          "2026-12-14",
        minLengthFt: 32,
        priority:
          "returning",
        status:
          "waiting",
        createdAt:
          "2026-11-24T11:00:00Z",
      },
    ],
    workOrders: [
      {
        id: "wo_201",
        boatId:
          "boat_aster",
        title:
          "Bilge pump diagnosis",
        description:
          "Intermittent cycling under shore power.",
        assignedTo:
          "Casey Reed",
        status:
          "in-progress",
        priority: "high",
        estimateHours: 3,
        laborHours: 1.5,
        partsTotal: 42,
        dueDate:
          "2026-12-01",
        createdAt:
          "2026-11-28T08:00:00Z",
      },
      {
        id: "wo_202",
        boatId:
          "boat_lantern",
        title:
          "Rigging inspection",
        description:
          "Seasonal standing rigging review.",
        assignedTo:
          "Morgan Vale",
        status:
          "scheduled",
        priority:
          "normal",
        estimateHours: 4,
        laborHours: 0,
        partsTotal: 0,
        dueDate:
          "2026-12-04",
        createdAt:
          "2026-11-26T13:00:00Z",
      },
      {
        id: "wo_203",
        boatId:
          "boat_meridian",
        title:
          "Replace zincs",
        description:
          "Haul-out not required.",
        assignedTo:
          "Casey Reed",
        status:
          "waiting-parts",
        priority:
          "normal",
        estimateHours: 2,
        laborHours: 0.5,
        partsTotal: 67.5,
        dueDate:
          "2026-12-06",
        createdAt:
          "2026-11-25T10:20:00Z",
      },
    ],
    fuelSales: [
      {
        id: "fuel_01",
        boatId:
          "boat_aster",
        customerId:
          "cus_elm",
        soldAt:
          "2026-11-28T15:40:00Z",
        fuelType:
          "diesel",
        gallons: 24.7,
        pricePerGallon: 4.89,
        pump: "D-1",
        paymentMethod:
          "account",
      },
      {
        id: "fuel_02",
        boatId:
          "boat_meridian",
        customerId:
          "cus_coast",
        soldAt:
          "2026-11-27T12:15:00Z",
        fuelType:
          "gasoline",
        gallons: 18.2,
        pricePerGallon: 4.42,
        pump: "G-1",
        paymentMethod:
          "card",
      },
    ],
    invoices: [
      {
        id: "inv_501",
        customerId:
          "cus_elm",
        number:
          "INV-2026-0501",
        issuedAt:
          "2026-11-28",
        dueAt:
          "2026-12-12",
        status:
          "partial",
        taxRate: 0.0725,
        notes:
          "Fuel charged separately.",
        lines: [
          {
            id: "line_1",
            description:
              "Transient slip — 6 nights",
            quantity: 6,
            unitPrice: 96,
            taxable: true,
          },
          {
            id: "line_2",
            description:
              "Bilge pump diagnosis deposit",
            quantity: 1,
            unitPrice: 150,
            taxable: false,
          },
        ],
      },
      {
        id: "inv_502",
        customerId:
          "cus_north",
        number:
          "INV-2026-0502",
        issuedAt:
          "2026-11-22",
        dueAt:
          "2026-11-28",
        status:
          "overdue",
        taxRate: 0.0725,
        notes: "",
        lines: [
          {
            id: "line_3",
            description:
              "Rigging inspection deposit",
            quantity: 1,
            unitPrice: 220,
            taxable: false,
          },
        ],
      },
      {
        id: "inv_503",
        customerId:
          "cus_coast",
        number:
          "INV-2026-0503",
        issuedAt:
          "2026-11-27",
        dueAt:
          "2026-12-11",
        status: "paid",
        taxRate: 0.0725,
        notes: "",
        lines: [
          {
            id: "line_4",
            description:
              "Fuel dock sale",
            quantity: 18.2,
            unitPrice: 4.42,
            taxable: true,
          },
        ],
      },
    ],
    payments: [
      {
        id: "pay_01",
        invoiceId:
          "inv_501",
        amount: 300,
        paidAt:
          "2026-11-28T17:00:00Z",
        method: "card",
        reference:
          "Demo card receipt 8142",
      },
      {
        id: "pay_02",
        invoiceId:
          "inv_503",
        amount: 86.31,
        paidAt:
          "2026-11-27T12:20:00Z",
        method: "card",
        reference:
          "Demo card receipt 2901",
      },
    ],
    audit: [
      {
        id: "audit_01",
        at: "2026-11-28T17:00:00Z",
        actor:
          "Harbor office",
        action:
          "payment.recorded",
        entity:
          "invoice",
        entityId:
          "inv_501",
        summary:
          "Recorded a $300.00 card payment.",
      },
      {
        id: "audit_02",
        at: "2026-11-28T15:40:00Z",
        actor:
          "Fuel dock",
        action:
          "fuel.sale.created",
        entity:
          "fuel sale",
        entityId:
          "fuel_01",
        summary:
          "Sold 24.7 gallons of diesel.",
      },
      {
        id: "audit_03",
        at: "2026-11-28T08:00:00Z",
        actor:
          "Service desk",
        action:
          "work-order.updated",
        entity:
          "work order",
        entityId:
          "wo_201",
        summary:
          "Moved work order to in progress.",
      },
    ],
    settings: {
      marinaName:
        "Slipway Harbor (Demo)",
      timezone:
        "America/New_York",
      currency: "USD",
      defaultTaxRate: 0.0725,
      laborRate: 125,
      reservationLeadDays: 180,
      cancellationHours: 48,
    },
  };

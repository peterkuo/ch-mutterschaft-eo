'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "ch-mutterschaft-eo",
  "revision": "1.1.0",
  "mode": "production",
  "templates": [
    "A",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "CH",
    "jurisdiction": "Switzerland-Federal",
    "taxYear": 2026,
    "effectiveFrom": "2025-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2026-11-01",
    "authority": "Swiss Federal Assembly / BSV / Informationsstelle AHV/IV — EOG (SR 834.1) Art. 11, 16b–16m, 19a (AS 2022 604), EOV (SR 834.11) Art. 5–7, 23–34e, BVG (SR 831.40) Art. 8 Abs. 3, Merkblätter 6.02, 6.04, 2.01 & 2.08",
    "officialUrl": "https://www.bsv.admin.ch/bsv/de/home/sozialversicherungen/eo-msv.html",
    "checkedAt": "2026-12-30",
    "timeZone": "Europe/Zurich",
    "sources": [
      "fedlex.admin.ch — Bundesgesetz über den Erwerbsersatz (EOG, SR 834.1), Art. 11, 16b–16m, 19a; AS 2022 604 (CHF 220/day cap unchanged 2023–2026).",
      "fedlex.admin.ch — Verordnung zum Erwerbsersatzgesetz (EOV, SR 834.11), Art. 5–7 (monthly/30, annual/360) & Art. 23–34e (MSE/EAE).",
      "ahv-iv.ch — Merkblatt 6.02 (MSE: 14w / 98d, >=14d hospital up to +56d, no NBUV on direct EO) & Merkblatt 6.04 (EAE: max 14d in 6m, +2d per 5 workdays).",
      "ahv-iv.ch & bsv.admin.ch — Merkblatt 2.01 & 2.08 (5.3% AHV/IV/EO + 1.1% ALV up to CHF 148,200/yr), BSV EO-Tabellen (CHF 1.00 ceil -> CHF 0.80 steps), KS MSEAE & BVG Art. 8 Abs. 3."
    ],
    "exclusions": [
      "Prior IV / UVG / KVG / ALV / MV daily-allowance guarantee (EOG Art. 16g / 16m, which can exceed CHF 220/day) is explicitly retracted as OUT_OF_SCOPE_PRIOR_ALLOWANCE with Ausgleichskasse referral.",
      "Unemployed hospital-extension special case (EOV Art. 29), cantonal/federal income tax, Quellensteuer (B-permit), BVG pension fund employee contribution amounts, and cantonal supplements (such as Geneva LAMat) are out of scope.",
      "Adoption Allowance (AdopE) and Care Allowance for severely ill children (BUE) are excluded from v1."
    ],
    "assumptions": [
      "All arithmetic uses exact BigInt Rappen and rational fractions with binding BSV EO Table whole-CHF ceiling rounding (EOG Art. 11 Abs. 1 -> CHF 0.80 steps, capped at CHF 220.00/day).",
      "Per-deduction CHF 0.01 (1 Rappen) half-up rounding and pro-rating the CHF 148,200/yr ALV ceiling over EO paid days on combined employer top-up are estimator conventions (AHV Merkblatt 2.08).",
      "Employer voluntary top-up (Lohnfortzahlung to 100%) is a user-editable employer policy assumption, clearly separated from statutory EO entitlement."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "ch-eo-2025-26",
      "from": "2025-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "ch2025_26"
    }
  ],
  "format": {
    "currency": "CHF",
    "moneyDigits": 2,
    "decimal": ".",
    "group": "'",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "leaveType",
      "type": "enum",
      "options": [
        "mse",
        "eae"
      ],
      "default": "mse",
      "privacy": "public",
      "required": true
    },
    {
      "id": "employmentType",
      "type": "enum",
      "options": [
        "employee",
        "self_employed"
      ],
      "default": "employee",
      "privacy": "private",
      "required": true
    },
    {
      "id": "salaryBasis",
      "type": "enum",
      "options": [
        "monthly_12",
        "monthly_13",
        "annual",
        "daily"
      ],
      "default": "monthly_12",
      "privacy": "public",
      "required": true
    },
    {
      "id": "grossSalaryChf",
      "type": "money",
      "min": "0",
      "max": "50000000",
      "default": "6000.00",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "priorDailyAllowanceGuarantee",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "ahvMonthsBeforeBirth",
      "type": "integer",
      "min": "0",
      "max": "60",
      "default": "9",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "ahvMinMonthsThreshold",
      "type": "enum",
      "options": [
        "9",
        "8",
        "7",
        "6"
      ],
      "default": "9",
      "privacy": "private",
      "required": true
    },
    {
      "id": "workMonthsBeforeBirth",
      "type": "integer",
      "min": "0",
      "max": "60",
      "default": "9",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "activeAtBirth",
      "type": "enum",
      "options": [
        "1",
        "0"
      ],
      "default": "1",
      "privacy": "private",
      "required": true
    },
    {
      "id": "withinSixMonthsOfBirth",
      "type": "enum",
      "options": [
        "1",
        "0"
      ],
      "default": "1",
      "privacy": "private",
      "required": true
    },
    {
      "id": "hospitalDays",
      "type": "integer",
      "min": "0",
      "max": "180",
      "default": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "resumesWorkAfterLeave",
      "type": "enum",
      "options": [
        "1",
        "0"
      ],
      "default": "1",
      "privacy": "private",
      "required": true
    },
    {
      "id": "earlyReturnEnabled",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "actualDaysBeforeReturn",
      "type": "integer",
      "min": "1",
      "max": "154",
      "default": "98",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "eaeWorkdaysTaken",
      "type": "integer",
      "min": "0",
      "max": "10",
      "default": "10",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "employerTopUpEnabled",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "private",
      "required": true
    },
    {
      "id": "employerTopUpPct",
      "type": "integer",
      "min": "80",
      "max": "100",
      "default": "100",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "employerTopUpDays",
      "type": "integer",
      "min": "0",
      "max": "154",
      "default": "98",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "mseMid6000",
      "kind": "official",
      "values": {
        "leaveType": "mse",
        "employmentType": "employee",
        "salaryBasis": "monthly_12",
        "grossSalaryChf": "6000.00",
        "priorDailyAllowanceGuarantee": "0",
        "ahvMonthsBeforeBirth": "9",
        "ahvMinMonthsThreshold": "9",
        "workMonthsBeforeBirth": "9",
        "activeAtBirth": "1",
        "withinSixMonthsOfBirth": "1",
        "hospitalDays": "0",
        "resumesWorkAfterLeave": "1",
        "earlyReturnEnabled": "0",
        "actualDaysBeforeReturn": "98",
        "eaeWorkdaysTaken": "10",
        "employerTopUpEnabled": "0",
        "employerTopUpPct": "100",
        "employerTopUpDays": "98"
      }
    },
    {
      "id": "mseCap10000TopUp",
      "kind": "official",
      "values": {
        "leaveType": "mse",
        "employmentType": "employee",
        "salaryBasis": "monthly_12",
        "grossSalaryChf": "10000.00",
        "priorDailyAllowanceGuarantee": "0",
        "ahvMonthsBeforeBirth": "9",
        "ahvMinMonthsThreshold": "9",
        "workMonthsBeforeBirth": "9",
        "activeAtBirth": "1",
        "withinSixMonthsOfBirth": "1",
        "hospitalDays": "0",
        "resumesWorkAfterLeave": "1",
        "earlyReturnEnabled": "0",
        "actualDaysBeforeReturn": "98",
        "eaeWorkdaysTaken": "10",
        "employerTopUpEnabled": "1",
        "employerTopUpPct": "100",
        "employerTopUpDays": "98"
      }
    },
    {
      "id": "mseHospital28d",
      "kind": "official",
      "values": {
        "leaveType": "mse",
        "employmentType": "employee",
        "salaryBasis": "monthly_12",
        "grossSalaryChf": "8250.00",
        "priorDailyAllowanceGuarantee": "0",
        "ahvMonthsBeforeBirth": "9",
        "ahvMinMonthsThreshold": "9",
        "workMonthsBeforeBirth": "9",
        "activeAtBirth": "1",
        "withinSixMonthsOfBirth": "1",
        "hospitalDays": "28",
        "resumesWorkAfterLeave": "1",
        "earlyReturnEnabled": "0",
        "actualDaysBeforeReturn": "98",
        "eaeWorkdaysTaken": "10",
        "employerTopUpEnabled": "0",
        "employerTopUpPct": "100",
        "employerTopUpDays": "98"
      }
    },
    {
      "id": "eaePaternity10d",
      "kind": "official",
      "values": {
        "leaveType": "eae",
        "employmentType": "employee",
        "salaryBasis": "monthly_12",
        "grossSalaryChf": "7500.00",
        "priorDailyAllowanceGuarantee": "0",
        "ahvMonthsBeforeBirth": "9",
        "ahvMinMonthsThreshold": "9",
        "workMonthsBeforeBirth": "9",
        "activeAtBirth": "1",
        "withinSixMonthsOfBirth": "1",
        "hospitalDays": "0",
        "resumesWorkAfterLeave": "1",
        "earlyReturnEnabled": "0",
        "actualDaysBeforeReturn": "98",
        "eaeWorkdaysTaken": "10",
        "employerTopUpEnabled": "0",
        "employerTopUpPct": "100",
        "employerTopUpDays": "14"
      }
    }
  ],
  "params": {
    "ch2025_26": {
      "eoDailyCapRappen": "22000",
      "mseBaseDays": "98",
      "hospitalMinDays": "14",
      "hospitalMaxExtDays": "56",
      "eaeMaxDays": "14",
      "ahvIvEoRatePermille": "53",
      "alvRatePermille": "11",
      "alvAnnualCapRappen": "14820000",
      "maxSalaryRappen": "50000000"
    }
  },
  "nodes": [
    {
      "id": "isMse",
      "op": "logic.eq",
      "args": [
        "$in.leaveType",
        "mse"
      ]
    },
    {
      "id": "isEmployee",
      "op": "logic.eq",
      "args": [
        "$in.employmentType",
        "employee"
      ]
    },
    {
      "id": "isPriorAllowance",
      "op": "logic.eq",
      "args": [
        "$in.priorDailyAllowanceGuarantee",
        "1"
      ]
    },
    {
      "id": "notPriorAllowance",
      "op": "logic.not",
      "args": [
        "$n.isPriorAllowance"
      ]
    },
    {
      "id": "isMonthly12",
      "op": "logic.eq",
      "args": [
        "$in.salaryBasis",
        "monthly_12"
      ]
    },
    {
      "id": "isMonthly13",
      "op": "logic.eq",
      "args": [
        "$in.salaryBasis",
        "monthly_13"
      ]
    },
    {
      "id": "isAnnual",
      "op": "logic.eq",
      "args": [
        "$in.salaryBasis",
        "annual"
      ]
    },
    {
      "id": "salMul13",
      "op": "math.mul",
      "args": [
        "$in.grossSalaryChf",
        "13"
      ]
    },
    {
      "id": "dailyIncomeNum",
      "op": "logic.if",
      "args": [
        "$n.isMonthly13",
        "$n.salMul13",
        "$in.grossSalaryChf"
      ]
    },
    {
      "id": "denAnnualOr13",
      "op": "logic.or",
      "args": [
        "$n.isMonthly13",
        "$n.isAnnual"
      ]
    },
    {
      "id": "denNonMonthly12",
      "op": "logic.if",
      "args": [
        "$n.denAnnualOr13",
        "360",
        "1"
      ]
    },
    {
      "id": "dailyIncomeDen",
      "op": "logic.if",
      "args": [
        "$n.isMonthly12",
        "30",
        "$n.denNonMonthly12"
      ]
    },
    {
      "id": "dailyIncomeDenChf",
      "op": "math.mul",
      "args": [
        "$n.dailyIncomeDen",
        "100"
      ]
    },
    {
      "id": "dailyIncomeCeilChf",
      "op": "math.divRound",
      "args": [
        "$n.dailyIncomeNum",
        "$n.dailyIncomeDenChf"
      ],
      "rounding": "CEIL"
    },
    {
      "id": "rawDailyEoRappen",
      "op": "math.mul",
      "args": [
        "$n.dailyIncomeCeilChf",
        "80"
      ]
    },
    {
      "id": "cappedDailyEoRappen",
      "op": "math.min",
      "args": [
        "$n.rawDailyEoRappen",
        "$p.eoDailyCapRappen"
      ]
    },
    {
      "id": "isThresh6",
      "op": "logic.eq",
      "args": [
        "$in.ahvMinMonthsThreshold",
        "6"
      ]
    },
    {
      "id": "isThresh7",
      "op": "logic.eq",
      "args": [
        "$in.ahvMinMonthsThreshold",
        "7"
      ]
    },
    {
      "id": "isThresh8",
      "op": "logic.eq",
      "args": [
        "$in.ahvMinMonthsThreshold",
        "8"
      ]
    },
    {
      "id": "ahvMin8or9",
      "op": "logic.if",
      "args": [
        "$n.isThresh8",
        "8",
        "9"
      ]
    },
    {
      "id": "ahvMin7to9",
      "op": "logic.if",
      "args": [
        "$n.isThresh7",
        "7",
        "$n.ahvMin8or9"
      ]
    },
    {
      "id": "ahvMinMonthsNum",
      "op": "logic.if",
      "args": [
        "$n.isThresh6",
        "6",
        "$n.ahvMin7to9"
      ]
    },
    {
      "id": "ahvGate",
      "op": "logic.gte",
      "args": [
        "$in.ahvMonthsBeforeBirth",
        "$n.ahvMinMonthsNum"
      ]
    },
    {
      "id": "workGate",
      "op": "logic.gte",
      "args": [
        "$in.workMonthsBeforeBirth",
        "5"
      ]
    },
    {
      "id": "activeGate",
      "op": "logic.eq",
      "args": [
        "$in.activeAtBirth",
        "1"
      ]
    },
    {
      "id": "within6mFlag",
      "op": "logic.eq",
      "args": [
        "$in.withinSixMonthsOfBirth",
        "1"
      ]
    },
    {
      "id": "eaeWindowGate",
      "op": "logic.if",
      "args": [
        "$n.isMse",
        true,
        "$n.within6mFlag"
      ]
    },
    {
      "id": "elig1",
      "op": "logic.and",
      "args": [
        "$n.ahvGate",
        "$n.workGate"
      ]
    },
    {
      "id": "elig2",
      "op": "logic.and",
      "args": [
        "$n.elig1",
        "$n.activeGate"
      ]
    },
    {
      "id": "elig3",
      "op": "logic.and",
      "args": [
        "$n.elig2",
        "$n.eaeWindowGate"
      ]
    },
    {
      "id": "eligible",
      "op": "logic.and",
      "args": [
        "$n.elig3",
        "$n.notPriorAllowance"
      ]
    },
    {
      "id": "dailyEoRappen",
      "op": "logic.if",
      "args": [
        "$n.eligible",
        "$n.cappedDailyEoRappen",
        "0"
      ]
    },
    {
      "id": "meetsHospitalMin",
      "op": "logic.gte",
      "args": [
        "$in.hospitalDays",
        "$p.hospitalMinDays"
      ]
    },
    {
      "id": "resumesWork",
      "op": "logic.eq",
      "args": [
        "$in.resumesWorkAfterLeave",
        "1"
      ]
    },
    {
      "id": "hospCond1",
      "op": "logic.and",
      "args": [
        "$n.isMse",
        "$n.meetsHospitalMin"
      ]
    },
    {
      "id": "hospEligible",
      "op": "logic.and",
      "args": [
        "$n.hospCond1",
        "$n.resumesWork"
      ]
    },
    {
      "id": "hospitalCapped",
      "op": "math.min",
      "args": [
        "$in.hospitalDays",
        "$p.hospitalMaxExtDays"
      ]
    },
    {
      "id": "hospitalExtensionDaysRaw",
      "op": "logic.if",
      "args": [
        "$n.hospEligible",
        "$n.hospitalCapped",
        "0"
      ]
    },
    {
      "id": "hospitalExtensionDays",
      "op": "logic.if",
      "args": [
        "$n.eligible",
        "$n.hospitalExtensionDaysRaw",
        "0"
      ]
    },
    {
      "id": "mseFullStatutoryDaysRaw",
      "op": "math.add",
      "args": [
        "$p.mseBaseDays",
        "$n.hospitalExtensionDaysRaw"
      ]
    },
    {
      "id": "eaeFullWeeks",
      "op": "math.divRound",
      "args": [
        "$in.eaeWorkdaysTaken",
        "5"
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "eaeWeekendBonusRaw",
      "op": "math.mul",
      "args": [
        "$n.eaeFullWeeks",
        "2"
      ]
    },
    {
      "id": "eaePaidRaw",
      "op": "math.add",
      "args": [
        "$in.eaeWorkdaysTaken",
        "$n.eaeWeekendBonusRaw"
      ]
    },
    {
      "id": "eaePaidCapped",
      "op": "math.min",
      "args": [
        "$n.eaePaidRaw",
        "$p.eaeMaxDays"
      ]
    },
    {
      "id": "fullStatutoryDaysRaw",
      "op": "logic.if",
      "args": [
        "$n.isMse",
        "$n.mseFullStatutoryDaysRaw",
        "$n.eaePaidCapped"
      ]
    },
    {
      "id": "fullStatutoryDays",
      "op": "logic.if",
      "args": [
        "$n.eligible",
        "$n.fullStatutoryDaysRaw",
        "0"
      ]
    },
    {
      "id": "isEarlyReturn",
      "op": "logic.eq",
      "args": [
        "$in.earlyReturnEnabled",
        "1"
      ]
    },
    {
      "id": "earlyReturnActive",
      "op": "logic.and",
      "args": [
        "$n.isMse",
        "$n.isEarlyReturn"
      ]
    },
    {
      "id": "earlyReturnExceedsFull",
      "op": "logic.gt",
      "args": [
        "$in.actualDaysBeforeReturn",
        "$n.mseFullStatutoryDaysRaw"
      ]
    },
    {
      "id": "earlyReturnViolationRaw",
      "op": "logic.and",
      "args": [
        "$n.earlyReturnActive",
        "$n.earlyReturnExceedsFull"
      ]
    },
    {
      "id": "earlyReturnViolation",
      "op": "logic.and",
      "args": [
        "$n.earlyReturnViolationRaw",
        "$n.notPriorAllowance"
      ]
    },
    {
      "id": "earlyReturnGuardDen",
      "op": "logic.if",
      "args": [
        "$n.earlyReturnViolation",
        "0",
        "1"
      ]
    },
    {
      "id": "earlyReturnGuardZero",
      "op": "math.divRound",
      "args": [
        "0",
        "$n.earlyReturnGuardDen"
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "msePaidDaysRaw",
      "op": "logic.if",
      "args": [
        "$n.earlyReturnActive",
        "$in.actualDaysBeforeReturn",
        "$n.mseFullStatutoryDaysRaw"
      ]
    },
    {
      "id": "paidDaysRaw",
      "op": "logic.if",
      "args": [
        "$n.isMse",
        "$n.msePaidDaysRaw",
        "$n.eaePaidCapped"
      ]
    },
    {
      "id": "paidDaysClean",
      "op": "logic.if",
      "args": [
        "$n.eligible",
        "$n.paidDaysRaw",
        "0"
      ]
    },
    {
      "id": "paidDays",
      "op": "math.add",
      "args": [
        "$n.paidDaysClean",
        "$n.earlyReturnGuardZero"
      ]
    },
    {
      "id": "weekendBonusDays",
      "op": "logic.if",
      "args": [
        "$n.isMse",
        "0",
        "$n.eaeWeekendBonusRaw"
      ]
    },
    {
      "id": "weekendBonusDaysOut",
      "op": "logic.if",
      "args": [
        "$n.eligible",
        "$n.weekendBonusDays",
        "0"
      ]
    },
    {
      "id": "eoGrossRappen",
      "op": "math.mul",
      "args": [
        "$n.dailyEoRappen",
        "$n.paidDays"
      ]
    },
    {
      "id": "eoAhvIvEoRappen",
      "op": "math.mulDivRound",
      "args": [
        "$n.eoGrossRappen",
        "$p.ahvIvEoRatePermille",
        "1000"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "eoAlvRawRappen",
      "op": "math.mulDivRound",
      "args": [
        "$n.eoGrossRappen",
        "$p.alvRatePermille",
        "1000"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "eoAlvRappen",
      "op": "logic.if",
      "args": [
        "$n.isEmployee",
        "$n.eoAlvRawRappen",
        "0"
      ]
    },
    {
      "id": "eoDeductionsRappen",
      "op": "math.add",
      "args": [
        "$n.eoAhvIvEoRappen",
        "$n.eoAlvRappen"
      ]
    },
    {
      "id": "eoNetRappen",
      "op": "math.sub",
      "args": [
        "$n.eoGrossRappen",
        "$n.eoDeductionsRappen"
      ]
    },
    {
      "id": "isTopUpEnabled",
      "op": "logic.eq",
      "args": [
        "$in.employerTopUpEnabled",
        "1"
      ]
    },
    {
      "id": "isSelfEmployed",
      "op": "logic.not",
      "args": [
        "$n.isEmployee"
      ]
    },
    {
      "id": "selfEmpTopUpRaw",
      "op": "logic.and",
      "args": [
        "$n.isSelfEmployed",
        "$n.isTopUpEnabled"
      ]
    },
    {
      "id": "selfEmpTopUpViolation",
      "op": "logic.and",
      "args": [
        "$n.selfEmpTopUpRaw",
        "$n.notPriorAllowance"
      ]
    },
    {
      "id": "topUpCheckActive",
      "op": "logic.and",
      "args": [
        "$n.isTopUpEnabled",
        "$n.eligible"
      ]
    },
    {
      "id": "topUpExceedsPaid",
      "op": "logic.gt",
      "args": [
        "$in.employerTopUpDays",
        "$n.paidDays"
      ]
    },
    {
      "id": "topUpDaysViolation",
      "op": "logic.and",
      "args": [
        "$n.topUpCheckActive",
        "$n.topUpExceedsPaid"
      ]
    },
    {
      "id": "topUpViolation",
      "op": "logic.or",
      "args": [
        "$n.topUpDaysViolation",
        "$n.selfEmpTopUpViolation"
      ]
    },
    {
      "id": "topUpGuardDen",
      "op": "logic.if",
      "args": [
        "$n.topUpViolation",
        "0",
        "1"
      ]
    },
    {
      "id": "topUpGuardZero",
      "op": "math.divRound",
      "args": [
        "0",
        "$n.topUpGuardDen"
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "topUpCoveredDays",
      "op": "logic.if",
      "args": [
        "$n.topUpCheckActive",
        "$in.employerTopUpDays",
        "0"
      ]
    },
    {
      "id": "topUpDaysPct",
      "op": "math.mul",
      "args": [
        "$n.topUpCoveredDays",
        "$in.employerTopUpPct"
      ]
    },
    {
      "id": "dailyIncomeDen100",
      "op": "math.mul",
      "args": [
        "$n.dailyIncomeDen",
        "100"
      ]
    },
    {
      "id": "topUpTargetGrossRappen",
      "op": "math.mulDivRound",
      "args": [
        "$n.dailyIncomeNum",
        "$n.topUpDaysPct",
        "$n.dailyIncomeDen100"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "eoCoveredRappen",
      "op": "math.mul",
      "args": [
        "$n.dailyEoRappen",
        "$n.topUpCoveredDays"
      ]
    },
    {
      "id": "topUpDiffRappen",
      "op": "math.sub",
      "args": [
        "$n.topUpTargetGrossRappen",
        "$n.eoCoveredRappen"
      ]
    },
    {
      "id": "employerTopUpGrossClean",
      "op": "math.max",
      "args": [
        "0",
        "$n.topUpDiffRappen"
      ]
    },
    {
      "id": "employerTopUpGrossRappen",
      "op": "math.add",
      "args": [
        "$n.employerTopUpGrossClean",
        "$n.topUpGuardZero"
      ]
    },
    {
      "id": "combinedGrossRappen",
      "op": "math.add",
      "args": [
        "$n.eoGrossRappen",
        "$n.employerTopUpGrossRappen"
      ]
    },
    {
      "id": "combinedAhvIvEoRappen",
      "op": "math.mulDivRound",
      "args": [
        "$n.combinedGrossRappen",
        "$p.ahvIvEoRatePermille",
        "1000"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "alvPeriodCapRappen",
      "op": "math.mulDivRound",
      "args": [
        "$p.alvAnnualCapRappen",
        "$n.paidDays",
        "360"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "combinedAlvBaseRappen",
      "op": "math.min",
      "args": [
        "$n.combinedGrossRappen",
        "$n.alvPeriodCapRappen"
      ]
    },
    {
      "id": "combinedAlvRawRappen",
      "op": "math.mulDivRound",
      "args": [
        "$n.combinedAlvBaseRappen",
        "$p.alvRatePermille",
        "1000"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "combinedAlvRappen",
      "op": "logic.if",
      "args": [
        "$n.isEmployee",
        "$n.combinedAlvRawRappen",
        "0"
      ]
    },
    {
      "id": "combinedDeductionsRappen",
      "op": "math.add",
      "args": [
        "$n.combinedAhvIvEoRappen",
        "$n.combinedAlvRappen"
      ]
    },
    {
      "id": "combinedNetRappen",
      "op": "math.sub",
      "args": [
        "$n.combinedGrossRappen",
        "$n.combinedDeductionsRappen"
      ]
    }
  ],
  "outputs": [
    {
      "id": "priorAllowanceRetracted",
      "ref": "$n.isPriorAllowance",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "eligible",
      "ref": "$n.eligible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "dailyIncomeCeilChf",
      "ref": "$n.dailyIncomeCeilChf",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "dailyEoRappen",
      "ref": "$n.dailyEoRappen",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "hospitalExtensionDays",
      "ref": "$n.hospitalExtensionDays",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "weekendBonusDays",
      "ref": "$n.weekendBonusDaysOut",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "fullStatutoryDays",
      "ref": "$n.fullStatutoryDays",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "paidDays",
      "ref": "$n.paidDays",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "eoGrossRappen",
      "ref": "$n.eoGrossRappen",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "eoAhvIvEoRappen",
      "ref": "$n.eoAhvIvEoRappen",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "eoAlvRappen",
      "ref": "$n.eoAlvRappen",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "eoDeductionsRappen",
      "ref": "$n.eoDeductionsRappen",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "eoNetRappen",
      "ref": "$n.eoNetRappen",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "employerTopUpGrossRappen",
      "ref": "$n.employerTopUpGrossRappen",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "combinedGrossRappen",
      "ref": "$n.combinedGrossRappen",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "combinedAhvIvEoRappen",
      "ref": "$n.combinedAhvIvEoRappen",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "combinedAlvRappen",
      "ref": "$n.combinedAlvRappen",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "combinedDeductionsRappen",
      "ref": "$n.combinedDeductionsRappen",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "combinedNetRappen",
      "ref": "$n.combinedNetRappen",
      "type": "money",
      "role": "primary"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "combinedNetRappen",
          "eoGrossRappen",
          "dailyEoRappen",
          "employerTopUpGrossRappen"
        ]
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "ch-01-mse-mid-6000-12x",
      "ch-02-mse-high-10000-12x-cap",
      "ch-03-mse-exact-cap-8250-12x",
      "ch-04-mse-boundary-8220-00",
      "ch-05-mse-boundary-8220-01-ceil",
      "ch-06-mse-13th-month-6000",
      "ch-07-mse-annual-99000-cap",
      "ch-08-mse-daily-150-direct",
      "ch-09-mse-hospital-13d-no-ext",
      "ch-10-mse-hospital-14d-exact",
      "ch-11-mse-hospital-28d",
      "ch-12-mse-hospital-70d-cap-56",
      "ch-13-mse-hospital-28d-no-resume",
      "ch-14-mse-early-return-during-hospital-110-of-126",
      "ch-15-mse-early-return-base-70",
      "ch-16-eae-10-workdays-14-paid",
      "ch-17-eae-5-workdays-7-paid",
      "ch-18-eae-7-workdays-9-paid",
      "ch-19-eae-4-workdays-4-paid-no-bonus",
      "ch-20-eae-0-workdays",
      "ch-21-eae-past-6-months-ineligible",
      "ch-22-eae-high-earner-cap-220",
      "ch-23-self-employed-mse-no-alv",
      "ch-24-self-employed-eae-no-alv",
      "ch-25-ineligible-ahv-8-months",
      "ch-26-premature-birth-7-ahv-months-eligible",
      "ch-27-ineligible-work-4-months",
      "ch-28-prior-allowance-guarantee-retracted",
      "ch-29-employer-topup-100-above-cap",
      "ch-30-employer-topup-above-alv-cap-180k",
      "ch-31-premature-6m-threshold-5m-ineligible",
      "ch-32-premature-6m-threshold-6m-eligible"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));

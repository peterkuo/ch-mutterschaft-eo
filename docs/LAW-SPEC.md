# LAW-SPEC — `ch-mutterschaft-eo` (`Switzerland` `2025 & 2026`)

> **Truth-First Constitution (R274 r3 #3431 生效)**：
> 1. **沒有經過查核的真實知識規格，不開發。**（寫任何 `descriptor.json`、`calc.js`、`app.js` 或 Oracle 之前，必須先完成本文件並通過 R0 獨立雙核。）
> 2. **沒有確認真實依據的變動，不修改既有計算規則。**（凡例行巡檢或外界回報異動，必先走「變更核實閘門」確認是否為已生效修法；只要確認本文件不合現況，即使舊自動化測試全綠，App 也必須連動修改。）
> 3. **Oracle 必須獨立推導自一次官方法源**，禁止從 `descriptor.json` 或程式執行結果反推標準答案。

---

## 1. Metadata & Effective Window

- **App Slug**: `ch-mutterschaft-eo`
- **Primary Model / Region**: `M05` (L2) · `CH` (`timeZone`: `Europe/Zurich`)
- **Active Law Window**: `2025-01-01` to `2026-12-31` (`reviewDue`: `2026-11-01`)
  - *Continuity Note*: The statutory EO daily maximum of `CHF 220.00/day` (`EOG Art. 16f Abs. 1`) took effect on `2023-01-01` (`AS 2022 604`) and remained **unchanged** through both `2025` (Verordnung 25) and `2026`. Social insurance employee contribution rates (`5.3%` AHV/IV/EO + `1.1%` ALV up to `CHF 148,200/yr`) also remain unchanged across `2025–2026`.
- **R0 Status**: `R0-VERIFIED` · Checked At: `2026-12-30`
- **Rule pin**:
  - `ch-eo-mse-eae-2025-26` (`v2025.01.01`, in-force `2025-01-01`–`2026-12-31`, `SR 834.1` EOG Art. 11, 16b–16m, 19a + `SR 834.11` EOV Art. 5–7, 23–34e + BSV EO-Tabellen):
    - **Mutterschaftsentschädigung (MSE)**: `80%` of pre-birth average daily AHV-liable income (rounded UP to the next whole CHF per `EOG Art. 11 Abs. 1` / BSV binding tables → `CHF 0.80` steps), capped at `CHF 220.00/day` (max qualifying income `CHF 275.00/day` = `CHF 8,250.00/mo` = `CHF 99,000.00/yr`; first monthly salary hitting cap via table ceiling is `CHF 8,220.01/mo` → `CHF 274.0003/d` → `ceil = CHF 275/d` → `CHF 220.00/d`), base duration `14 weeks` (`98` consecutive daily allowances).
    - **Hospitalized Newborn Extension (`EOG Art. 16c Abs. 3`, eff. `2021-07-01`)**: If the newborn stays continuously in hospital for `>= 14` consecutive days (`mindestens zwei Wochen`) immediately after birth AND the mother proves intent at birth to resume gainful employment after maternity leave (`EOV Art. 24`), MSE extends by exact hospital stay days up to `+56` additional daily allowances (full statutory entitlement `fullDays = 98 + min(hospitalDays, 56)`, max `154` days). Note: `EOV Art. 29` unemployed special case is out of scope.
    - **Early Return to Work Truncation (`EOG Art. 16d Abs. 2–3`)**: Full statutory entitlement days (`fullDays = 98 + hospitalExtensionDays`) are computed FIRST, then truncated by `actualDaysBeforeReturn` (`1 <= actualDaysBeforeReturn <= fullDays`, return day excluded). Thus an early return during the hospital extension period (e.g., `110` days taken out of `126` full days) pays exactly `110` daily allowances.
    - **Entschädigung des andern Elternteils (EAE / Vaterschaftsurlaub, `EOG Art. 16i–16m`)**: `80%` of pre-birth average daily income, capped at `CHF 220.00/day`, max `2 weeks` (`14` daily allowances per `EOG Art. 16k Abs. 2`) within a `6-month` framework period from birth (`withinSixMonthsOfBirth = true`; if `false`, EAE = `CHF 0`), `7` daily allowances per full week (`EOG Art. 16k Abs. 3`), and `+2` additional weekend daily allowances per `5` workdays (`EOG Art. 16k Abs. 4`: `5 workdays = 7 daily allowances`; `10 workdays = 14 daily allowances`).
    - **Existing Daily-Allowance Guarantee Retraction (`EOG Art. 16g` / `Art. 16m`, `BSV KS MSEAE`)**: v1.0 is scoped to standard employed and self-employed pre-birth earnings. Cases with a prior IV / UVG / KVG / ALV / MV daily-allowance guarantee (which can exceed the `CHF 220.00/day` cap under `EOG Art. 16g` / `Art. 16m`) are explicitly retracted as **`OUT_OF_SCOPE_PRIOR_ALLOWANCE`** with referral to the user's *Ausgleichskasse* (`BSV KS MSEAE`).
    - **Employee Social Deductions on Direct EO Payout**: `5.3%` AHV/IV/EO (`4.35%` AHV + `0.70%` IV + `0.25%` EO, uncapped) + `1.1%` ALV (up to `CHF 148,200/yr` insured earnings cap) = `6.4%` total for employees (`5.3%` AHV/IV/EO, `0%` ALV for self-employed). Per-deduction `CHF 0.01` (1 Rappen) half-up rounding is an estimator convention (`roundHalfUp`). **No NBUV** accident insurance deduction on direct EO payout. **BVG (2nd pillar)** coordinated salary may not be reduced during statutory MSE/EAE (`BVG Art. 8 Abs. 3`) unless employee requests it.
  - Scope exclusions: Prior IV/UVG/KVG/ALV/MV daily-allowance guarantee (`EOG Art. 16g`/`16m` — retracted as `OUT_OF_SCOPE_PRIOR_ALLOWANCE`), unemployed hospital-extension special case (`EOV Art. 29`), cantonal/municipal/federal income tax and Quellensteuer (B-permit withholding tax), BVG pension fund employee contribution amounts (plan/age-specific), employer-specific KTG/NBUV deductions on voluntary salary top-ups, Adoption Allowance (`AdopE`, `EOG Art. 16t–16x`), Care Allowance for severely ill children (`BUE`, `EOG Art. 16n–16s`), cantonal supplements (such as Geneva LAMat — federal EOG baseline only), and premature-birth shortened AHV insurance-month schedules (`EOV Art. 27` noted as eligibility info).
  - Refuse calculation and retract outputs on negative/non-numeric inputs, out-of-range days (e.g. `workdaysTaken > 10` for EAE, `hospitalDays < 0`, `actualDaysBeforeReturn > fullStatutoryDays`, `topUpDays > paidDays`), or contradictory eligibility inputs.
- **Review**: Independently audited by Codex R0 against Swiss federal primary statutes (`fedlex.admin.ch` SR 834.1 EOG, SR 834.11 EOV, SR 831.40 BVG), BSV official EO guidance & binding EO tables (`bsv.admin.ch`), and Informationsstelle AHV/IV Merkblätter `6.02`, `6.04`, `2.01`, and `2.08` (`ahv-iv.ch`). Employer voluntary top-up (`Lohnfortzahlung` to `100%`) and combined-pay ALV pro-ration (`AHV 2.08`) are explicitly marked as user-configurable employer policy / estimator assumptions, not statutory entitlements.

---

## 2. Official Primary Sources（一次官方法源）

| # | Authority / Statute / Gazette | Effective Window | Status | Official URL |
|---|---|---|---|---|
| S1 | Swiss Federal Assembly — *Bundesgesetz über den Erwerbsersatz (Erwerbsersatzgesetz, EOG, SR 834.1)*, Art. 11 (binding rounded tables), Art. 16b–16h (MSE: 98 days, Art. 16c Abs. 3 hospital extension +56 days, Art. 16d Abs. 2–3 early return, Art. 16e 80%, Art. 16f CHF 220 max, Art. 16g prior daily-allowance guarantee), Art. 16i–16m (EAE: Art. 16k Abs. 2 max 14d, Abs. 3 7d/wk, Abs. 4 +2 days per 5 workdays, Art. 16l 80%/CHF 220, Art. 16m prior guarantee), Art. 19a (social contributions); 2023 revision `AS 2022 604` | `2023-01-01` – `2026-12-31` | `in-force` | https://www.fedlex.admin.ch/eli/cc/1952/1021_1046_1050/de |
| S2 | Swiss Federal Council — *Verordnung zum Erwerbsersatzgesetz (Erwerbsersatzverordnung, EOV, SR 834.11)*, Art. 5–7 (pre-birth daily income conversion: monthly `/ 30`, annual `/ 360`, 4-week `/ 28`, hourly `× hrs / 7`, irregular 3-month average, self-employed AHV assessment), Art. 23–34e (MSE & EAE calculation, Art. 24 medical certificate for `>= 14 days` hospital stay & work-resumption proof, Art. 27 premature birth 6/7/8-month AHV thresholds, Art. 29 unemployed, Art. 31–32) | `2023-01-01` – `2026-12-31` | `in-force` | https://www.fedlex.admin.ch/redirect/rs/834.11/de |
| S3 | Informationsstelle AHV/IV — *Merkblatt 6.02: Mutterschaftsentschädigung (MSE)* (9-month AHV / 5-month work eligibility, 14 weeks / 98 days, `80%` max `CHF 220/day` at `CHF 8,250/mo` or `CHF 99,000/yr`, hospital stay `>= 14 days` up to `+56 days`, AHV/IV/EO/ALV deductions, no NBUV deduction) | `2025-01-01` – `2026-12-31` | `in-force` | https://www.ahv-iv.ch/p/6.02.d |
| S4 | Informationsstelle AHV/IV — *Merkblatt 6.04: Entschädigung des andern Elternteils (EAE)* (legal father or mother's wife under Art. 255a ZGB, 2 weeks / max 14 daily allowances within 6 months, 5 workdays = 7 daily allowances / 10 workdays = 14 daily allowances, `80%` max `CHF 220/day`) | `2025-01-01` – `2026-12-31` | `in-force` | https://www.ahv-iv.ch/p/6.04.d |
| S5 | Informationsstelle AHV/IV — *Merkblatt 2.01: Lohnbeiträge an die AHV, die IV und die EO* (`5.3%` employee AHV/IV/EO = `4.35%` AHV + `0.70%` IV + `0.25%` EO) & *Merkblatt 2.08: Beiträge an die Arbeitslosenversicherung (ALV)* (`1.1%` employee ALV up to `CHF 148,200/yr` insured salary cap) | `2025-01-01` – `2026-12-31` | `in-force` | https://www.ahv-iv.ch/p/2.08.d |
| S6 | Bundesamt für Sozialversicherungen (BSV) — *Tabellen zur Ermittlung der EO-Tagesentschädigungen & Kreisschreiben über die Mutterschaftsentschädigung und die Entschädigung des andern Elternteils (KS MSEAE)* (binding rounded EO daily allowance tables valid from `2023-01-01`, confirmed unchanged for `2025` & `2026`, `CHF 1.00` daily income steps → `CHF 0.80` allowance steps, intermediate values rounded UP to next whole CHF) | `2023-01-01` – `2026-12-31` | `in-force` | https://sozialversicherungen.admin.ch/de/d/6144/download |
| S7 | Swiss Federal Assembly — *Bundesgesetz über die berufliche Alters-, Hinterlassenen- und Invalidenvorsorge (BVG, SR 831.40)*, Art. 8 Abs. 3 (coordinated salary remains unchanged during statutory MSE Art. 329f OR and EAE Art. 329g OR unless insured person requests reduction) | `2021-01-01` – `2026-12-31` | `in-force` | https://www.fedlex.admin.ch/eli/cc/1983/797_797_797/de |

---

## 3. Statutory Parameters, Tables & Calculation Semantics

### 3.1 Parameters & Thresholds (`2025–2026`)

| Parameter | `2025–2026` Statutory Value | Statutory Basis |
|---|---|---|
| **EO Replacement Rate** | `80%` of pre-birth average daily AHV-liable income | S1 (`EOG Art. 16e Abs. 2`, `Art. 16l Abs. 1`) |
| **EO Maximum Daily Allowance** | `CHF 220.00 / day` (unchanged since `2023-01-01`, `AS 2022 604`) | S1 (`EOG Art. 16f Abs. 1`), S3, S4, S6 |
| **Max Qualifying Pre-Birth Income** | `CHF 275.00 / day` = `CHF 8,250.00 / mo` (`12×`) = `CHF 99,000.00 / yr` (first cap trigger via table ceil: `CHF 8,220.01/mo`) | S1 (`EOG Art. 11 Abs. 1`), S3, S4, S6 |
| **MSE Base Duration** | `14 weeks` = `98 consecutive daily allowances` | S1 (`EOG Art. 16d Abs. 1`), S3 |
| **MSE Hospitalized Newborn Trigger** | `>= 14 consecutive days` (`mindestens zwei Wochen`) immediately after birth + proven intent at birth to resume work | S1 (`EOG Art. 16c Abs. 3`), S2 (`EOV Art. 24`), S3 |
| **MSE Hospitalized Newborn Max Extension** | `+56 daily allowances` (full statutory max `98 + 56 = 154` days; truncated by early return per `EOG Art. 16d Abs. 2–3`) | S1 (`EOG Art. 16c Abs. 3`, `Art. 16d Abs. 2–3`), S3 |
| **EAE (Paternity / Other Parent) Max Duration** | `2 weeks` = `14 daily allowances` within `6-month` framework period (`withinSixMonthsOfBirth`) | S1 (`EOG Art. 16j`, `Art. 16k Abs. 2–3`), S4 |
| **EAE Weekend Bonus Rule** | `+2` daily allowances per `5` workdays (`5 workdays = 7 days`; `10 workdays = 14 days`) | S1 (`EOG Art. 16k Abs. 4`), S4 |
| **Prior Daily-Allowance Guarantee** | IV / UVG / KVG / ALV / MV guarantee can exceed `CHF 220/day` → retracted as `OUT_OF_SCOPE_PRIOR_ALLOWANCE` | S1 (`EOG Art. 16g`, `Art. 16m`), S6 (`KS MSEAE`) |
| **Eligibility — Prior AHV Insurance** | `>= 9 months` standard; premature birth reduces threshold to `8m` (8th month), `7m` (7th month), or `6m` (before 7th month) per `EOV Art. 27` (never `0`) | S1 (`EOG Art. 16b`, `Art. 16i`), S2 (`EOV Art. 27`), S3, S4 |
| **Eligibility — Prior Gainful Employment** | `>= 5 months` during the 9-month period | S1 (`EOG Art. 16b`, `Art. 16i`), S3, S4 |
| **Employee AHV/IV/EO Deduction** | `5.3%` (`4.35%` AHV + `0.70%` IV + `0.25%` EO, uncapped) | S1 (`EOG Art. 19a`), S5 (`Merkblatt 2.01`) |
| **Employee ALV Deduction** | `1.1%` up to `CHF 148,200 / yr` (`CHF 12,350 / mo`) insured salary cap (`0%` for self-employed) | S5 (`Merkblatt 2.01`, `2.08`), `AVIG Art. 3` |
| **NBUV Deduction on Direct EO Payout** | `0%` (no NBUV premium deducted from direct EO allowance; cover continues) | S3 (`Merkblatt 6.02`), S4 |
| **BVG (2nd Pillar) Coordinated Salary** | Unchanged during statutory MSE/EAE unless employee requests reduction (plan-specific; not deducted from statutory EO net) | S7 (`BVG Art. 8 Abs. 3`) |

### 3.2 Formula, Calculation Order & Exact BigInt Rational Rounding

All arithmetic is performed in **exact `BigInt` Rappen (1 CHF = 100 Rappen) / rational fractions** (zero IEEE-754 floats):

1. **Prior Daily-Allowance Guarantee Gate (`EOG Art. 16g` / `Art. 16m`)**:
   - Checked FIRST (before cross-field return/top-up checks): if `priorDailyAllowanceGuarantee === true`, immediately return `ok = true, actionsAllowed = false, status = 'OUT_OF_SCOPE_PRIOR_ALLOWANCE'`, retract all cash figures (`eoGrossRappen = null`, `eoNetRappen = null`), and refer the user to their *Ausgleichskasse* (`BSV KS MSEAE`), because prior IV/UVG/KVG/ALV/MV daily allowances can override the `CHF 220.00/day` cap.
2. **Pre-Birth Average Daily AHV-Liable Income (`EOV Art. 5 Abs. 2`, `Art. 31`)**:
   - **Monthly Salary (12×)**: `dailyIncomeNum = monthlyRappen`, `dailyIncomeDen = 30n` (identically `monthlyRappen × 12 / 360`).
   - **Monthly Salary with 13th Month (13×)**: `dailyIncomeNum = monthlyRappen * 13n`, `dailyIncomeDen = 360n`.
   - **Annual Gross Salary (incl. 13th / regular allowances)**: `dailyIncomeNum = annualRappen`, `dailyIncomeDen = 360n`.
   - **Direct Daily Income**: `dailyIncomeNum = dailyRappen`, `dailyIncomeDen = 1n`.
3. **Binding BSV EO Table Rounding (`EOG Art. 11 Abs. 1` & BSV *Tabellen zur Ermittlung der EO-Tagesentschädigungen*)**:
   - Intermediate daily incomes are rounded **UP** (`nächsthöherer Ansatz`) to the next whole CHF (`100n` Rappen):
     - `dailyIncomeCeilChf = ceilDiv(dailyIncomeNum, dailyIncomeDen * 100n)` (integer CHF, `>= 0n`).
     - `rawDailyEoRappen = dailyIncomeCeilChf * 80n` (exact `80%` of whole-CHF daily income, in exact `CHF 0.80` steps).
     - `dailyEoRappen = min(rawDailyEoRappen, 22000n)` (`CHF 220.00/day` statutory cap).
   - *Boundary example*: `CHF 8,220.00/mo` → `822000 / 30 = 27400` Rappen (`CHF 274.00/day` exact) → `274 × 0.80 = CHF 219.20/day`. `CHF 8,220.01/mo` → `822001 / 30 = 27400.033...` Rappen → `ceil = CHF 275.00/day` → `275 × 0.80 = CHF 220.00/day` (cap reached!).
4. **Paid Daily Allowances (`paidDays`)**:
   - **MSE (`leaveType === 'mse'`)**:
     - Eligibility gate: `ahvMonthsBeforeBirth >= Number(ahvMinMonthsThreshold)` (`9` standard; `8`/`7`/`6` for premature birth per `EOV Art. 27`) AND `workMonths >= 5` AND `activeAtBirth === true`. If ineligible, `eligible = false`, `paidDays = 0`, `eoGrossRappen = 0n`.
     - Step A — Full statutory entitlement (`EOG Art. 16c Abs. 3`, `EOV Art. 24`):
       - If `hospitalDays >= 14 && resumesWorkAfterLeave === true`: `hospitalExtensionDays = min(hospitalDays, 56)`
       - Else: `hospitalExtensionDays = 0`.
       - `fullStatutoryDays = 98 + hospitalExtensionDays` (range `98..154`).
     - Step B — Early return truncation (`EOG Art. 16d Abs. 2–3`):
       - If `earlyReturnEnabled === true`: require `1 <= actualDaysBeforeReturn <= fullStatutoryDays` (reject any `actualDaysBeforeReturn > fullStatutoryDays` or `< 1` with zero silent clamping); `paidDays = actualDaysBeforeReturn`.
       - Else: `paidDays = fullStatutoryDays`.
   - **EAE / Paternity Leave (`leaveType === 'eae'`)**:
     - Eligibility gate: `ahvMonths >= 9` AND `workMonths >= 5` AND `activeAtBirth === true` AND `withinSixMonthsOfBirth === true`. If `withinSixMonthsOfBirth === false` (or any other gate fails), `eligible = false`, `paidDays = 0`, `eoGrossRappen = 0n`.
     - Require `workdaysTaken` integer in `0..10` (for standard 5-day/week schedule):
       - `weekendBonusDays = 2 * Math.floor(workdaysTaken / 5)` (`EOG Art. 16k Abs. 4`).
       - `paidDays = workdaysTaken + weekendBonusDays` (`1..4 -> 1..4`, `5 -> 7`, `6..9 -> 8..11`, `10 -> 14`, max `14` per `EOG Art. 16k Abs. 2`).
5. **Gross Statutory EO Payout**:
   - `eoGrossRappen = dailyEoRappen * BigInt(paidDays)`.
6. **Social Insurance Deductions on Direct EO Payout (`EOG Art. 19a`, `Merkblatt 2.01`)**:
   - Per-deduction `CHF 0.01` (1 Rappen) half-up rounding (`roundHalfUp`) is an estimator convention matching standard Swiss payroll accounting:
   - `ahvIvEoRappen = roundHalfUp(eoGrossRappen * 53n, 1000n)` (`5.3%`, uncapped).
   - `alvRappen`:
     - If `employmentType === 'employee'`: Since `dailyEoRappen <= 22,000` Rappen (`CHF 79,200/yr` annualized on 360-day basis) is always strictly below the `CHF 148,200/yr` ALV ceiling, `alvRappen = roundHalfUp(eoGrossRappen * 11n, 1000n)` (`1.1%`).
     - If `employmentType === 'self_employed'`: `alvRappen = 0n` (self-employed are not insured under ALV).
   - `totalSocialDeductionsRappen = ahvIvEoRappen + alvRappen`.
   - `eoNetRappen = eoGrossRappen - totalSocialDeductionsRappen`.
7. **Employer Voluntary Top-Up (`Lohnfortzahlung`, User-Configurable — Non-Statutory)**:
   - Clearly separated in UI and breakdown as **Employer Policy (Non-Statutory)**; rejected for `self_employed` (`employmentType === 'self_employed' && employerTopUpEnabled === '1'`).
   - When enabled (`topUpTargetPct` in `80..100`, `topUpDays` in `0..paidDays`; reject `topUpDays > paidDays` with zero silent clamping):
     - Full pre-birth gross for covered days: `targetGrossRappen = roundHalfUp(dailyIncomeNum * BigInt(topUpDays) * BigInt(topUpTargetPct), dailyIncomeDen * 100n)`.
     - Statutory EO on those covered days: `eoCoveredRappen = dailyEoRappen * BigInt(topUpDays)`.
     - `employerTopUpGrossRappen = max(0n, targetGrossRappen - eoCoveredRappen)`.
     - `combinedGrossRappen = eoGrossRappen + employerTopUpGrossRappen`.
     - **ALV Ceiling on Combined Pay (Estimator Assumption — `Merkblatt 2.08`)**: Pro-rating the `CHF 148,200/yr` ALV ceiling by EO paid days (`alvCapForPeriodRappen = roundHalfUp(14820000n * BigInt(paidDays), 360n)`) is an estimator assumption (actual employer payroll applies ALV per calendar pay period / cumulative annual earnings).
       - `combinedAhvIvEoRappen = roundHalfUp(combinedGrossRappen * 53n, 1000n)`.
       - For `employee`, `combinedAlvRappen = roundHalfUp(min(combinedGrossRappen, alvCapForPeriodRappen) * 11n, 1000n)`; for `self_employed`, `0n`.
       - `combinedNetRappen = combinedGrossRappen - combinedAhvIvEoRappen - combinedAlvRappen` (before income tax, BVG, and any employer NBUV/KTG on top-up).

### 3.3 Eligibility, Exceptions & Exclusions

- **Eligibility**: Compulsory AHV insurance for `>= 9 months` before birth (shortened for premature births before month 7/8/9 per `EOV Art. 27`), `>= 5 months` gainful employment during that period, and active employment/self-employment status at birth; for EAE, leave must be taken within `6 months` of birth (`EOG Art. 16j`).
- **Early Return to Work (MSE)**: Resuming gainful employment (even part-time) before the end of full statutory entitlement (`98 + hospitalExtensionDays`) terminates MSE entitlement on the day of return (`EOG Art. 16d Abs. 2–3`).
- **Hospital Extension Condition**: Requires continuous hospital stay of `>= 14` days immediately post-birth, medical certificate (`EOV Art. 24`), and mother's proven intent at birth to resume gainful employment after leave (`EOG Art. 16c Abs. 3`). Unemployed special case (`EOV Art. 29`) is out of scope.
- **Exclusions**: Prior IV/UVG/KVG/ALV/MV daily-allowance guarantee (`EOG Art. 16g`/`16m` — retracted as `OUT_OF_SCOPE_PRIOR_ALLOWANCE`), cantonal/federal income tax & Quellensteuer, BVG pension contributions (age/plan-specific), cantonal supplements (e.g. Geneva LAMat), Adoption (`AdopE`) and Care (`BUE`) allowances.

---

## 4. Independent Ground-Truth Spot Checks（10 筆獨立手算官方算例）

> Derived directly from Section 2–3 primary statutory text BEFORE coding:

1. **Case 1 (MSE — Standard Mid-Earner Below Cap, 12× Monthly Salary, 98 Days)**: `leaveType = MSE`, `employmentType = employee`, `monthlyGross = CHF 6,000.00 (12×)`, `hospitalDays = 0`, `employerTopUp = none` → `dailyIncome = 6,000 / 30 = CHF 200.00/day` → `dailyEO = min(220.00, 200 × 0.80) = CHF 160.00/day` → Gross MSE (`98 days`) = `98 × 160.00` = **`CHF 15,680.00`**; Deductions = `5.3%` AHV/IV/EO (`CHF 831.04`) + `1.1%` ALV (`CHF 172.48`) = **`CHF 1,003.52`**; Net MSE = **`CHF 14,676.48`**.
2. **Case 2 (MSE — High-Earner Above Statutory Cap `CHF 220/day`, 98 Days)**: `leaveType = MSE`, `employmentType = employee`, `monthlyGross = CHF 10,000.00 (12×)`, `hospitalDays = 0`, `employerTopUp = none` → `dailyIncome = 10,000 / 30 = CHF 333.33...` (`> CHF 275.00/day` cap) → `dailyEO = CHF 220.00/day` → Gross MSE (`98 days`) = `98 × 220.00` = **`CHF 21,560.00`**; Deductions = `5.3%` (`CHF 1,142.68`) + `1.1%` (`CHF 237.16`) = **`CHF 1,379.84`**; Net MSE = **`CHF 20,180.16`**.
3. **Case 3 (MSE — 13th Month Salary Included + BSV Binding Table Ceiling Rounding, 98 Days)**: `leaveType = MSE`, `employmentType = employee`, `monthlyGross = CHF 6,000.00` with `13th month` (`annualGross = CHF 78,000.00`), `hospitalDays = 0` → `dailyIncome = 78,000 / 360 = CHF 216.6667` → BSV EO Table (`EOG Art. 11 Abs. 1`) rounds UP to `CHF 217.00/day` → `dailyEO = 217 × 0.80 = CHF 173.60/day` → Gross MSE (`98 days`) = `98 × 173.60` = **`CHF 17,012.80`**; Deductions = `5.3%` (`CHF 901.68`) + `1.1%` (`CHF 187.14`) = **`CHF 1,088.82`**; Net MSE = **`CHF 15,923.98`**.
4. **Case 4 (MSE — Hospitalized Newborn Extension `EOG Art. 16c Abs. 3`, 13 vs 14 vs 28 vs 70 Hospital Days)**: `leaveType = MSE`, `employmentType = employee`, `monthlyGross = CHF 8,250.00 (12×, exact CHF 275/day → CHF 220.00/day)`, `resumesWorkAfterLeave = true` → (a) `hospitalDays = 13 (< 14)`: extension `0d`, total `98d`, Gross = **`CHF 21,560.00`**; (b) `hospitalDays = 14 (exact threshold)`: extension `+14d`, total `112d`, Gross = `112 × 220.00` = **`CHF 24,640.00`**, Deductions `CHF 1,576.96`, Net = **`CHF 23,063.04`**; (c) `hospitalDays = 28`: extension `+28d`, total `126d`, Gross = `126 × 220.00` = **`CHF 27,720.00`**, Deductions `CHF 1,774.08`, Net = **`CHF 25,945.92`**; (d) `hospitalDays = 70 (> 56 cap)`: extension capped at `+56d`, total `154d`, Gross = `154 × 220.00` = **`CHF 33,880.00`**, Deductions `CHF 2,168.32`, Net = **`CHF 31,711.68`**.
5. **Case 5 (EAE / Paternity Leave — 14-Day Weekend Rule `EOG Art. 16k Abs. 4`, 5 vs 10 vs 7 Workdays)**: `leaveType = EAE`, `employmentType = employee`, `withinSixMonthsOfBirth = true`, `monthlyGross = CHF 7,500.00 (12× → CHF 250.00/day → CHF 200.00/day)` → (a) `workdaysTaken = 5`: `paidDays = 5 + 2 = 7d`, Gross = **`CHF 1,400.00`**, Deductions `CHF 89.60`, Net = **`CHF 1,310.40`**; (b) `workdaysTaken = 10`: `paidDays = 10 + 4 = 14d`, Gross = **`CHF 2,800.00`**, Deductions `CHF 179.20`, Net = **`CHF 2,620.80`**; (c) `workdaysTaken = 7`: `paidDays = 7 + 2 = 9d`, Gross = **`CHF 1,800.00`**, Deductions `CHF 115.20`, Net = **`CHF 1,684.80`**.
6. **Case 6 (MSE — Employer Voluntary 100% Top-Up Above `CHF 8,250/mo` Cap, 98 Days)**: `leaveType = MSE`, `employmentType = employee`, `monthlyGross = CHF 10,000.00 (12× = CHF 120,000/yr <= CHF 148,200 ALV cap)`, `hospitalDays = 0`, `employerTopUp = 100% for 98 days` → Full 98-day salary = `98 × 10,000 / 30` = **`CHF 32,666.67`**; Statutory Gross MSE = **`CHF 21,560.00`**; Employer Top-Up Gross = `32,666.67 - 21,560.00` = **`CHF 11,106.67`**; Combined Deductions (`5.3%` `CHF 1,731.33` + `1.1%` `CHF 359.33`) = **`CHF 2,090.66`**; Combined Net = **`CHF 30,576.01`**.
7. **Case 7 (BSV Table Ceiling Boundary — `CHF 8,220.00` vs `CHF 8,220.01` Monthly Salary)**: `leaveType = MSE`, `employmentType = employee`, `hospitalDays = 0`: (a) `monthlyGross = CHF 8,220.00 (12×)` → `8,220 / 30 = CHF 274.00/day` exact → `dailyEO = 274 × 0.80` = **`CHF 219.20/day`**, Gross (`98d`) = **`CHF 21,481.60`**; (b) `monthlyGross = CHF 8,220.01 (12×)` → `8,220.01 / 30 = CHF 274.00033...` → BSV Table ceiling = `CHF 275.00/day` → `dailyEO = 275 × 0.80` = **`CHF 220.00/day`** (hits statutory cap!), Gross (`98d`) = **`CHF 21,560.00`**.
8. **Case 8 (Self-Employed MSE — `0%` ALV Deduction, `5.3%` AHV/IV/EO Only)**: `leaveType = MSE`, `employmentType = self_employed`, `monthlyGross = CHF 6,000.00 (12× → CHF 160.00/day)`, `hospitalDays = 0` → Gross MSE (`98d`) = **`CHF 15,680.00`**; AHV/IV/EO `5.3%` = **`CHF 831.04`**; ALV = **`CHF 0.00`**; Net MSE = `15,680.00 - 831.04` = **`CHF 14,848.96`**.
9. **Case 9 (MSE — Early Return During Hospital Extension Period `EOG Art. 16d Abs. 2–3`)**: `leaveType = MSE`, `employmentType = employee`, `monthlyGross = CHF 8,250.00 (12× → CHF 220.00/day)`, `hospitalDays = 28`, `resumesWorkAfterLeave = true`, `earlyReturnEnabled = true`, `actualDaysBeforeReturn = 110` → `fullStatutoryDays = 98 + 28 = 126d` → truncated to `paidDays = 110d` → Gross MSE = `110 × 220.00` = **`CHF 24,200.00`**; Deductions (`5.3%` `CHF 1,282.60` + `1.1%` `CHF 266.20`) = **`CHF 1,548.80`**; Net MSE = **`CHF 22,651.20`**.
10. **Case 10 (Retraction & Expiry Guards — Prior Daily-Allowance Guarantee `EOG Art. 16g/16m` & EAE Past 6-Month Window)**: (a) `priorDailyAllowanceGuarantee = true` → status = **`OUT_OF_SCOPE_PRIOR_ALLOWANCE`**, outputs retracted (`null`), Ausgleichskasse referral; (b) `leaveType = EAE`, `withinSixMonthsOfBirth = false`, `workdaysTaken = 10` → `eligible = false`, `paidDays = 0`, Gross EAE = **`CHF 0.00`**.

---

## 5. Uncertainties & Open Questions

- None.

---

## 6. Change Verification Gate Log（既有 App 變更核實紀錄）

| Date | Reported Change | Classification | Primary Evidence | Action Taken |
|---|---|---|---|---|
| `2026-12-30` | Initial R0 statutory research baseline + Codex R0 dual-audit fixes (`EOG Art. 16g/16m` prior daily-allowance retraction, `EOG Art. 16d Abs. 2–3` early return during hospital extension, `EOG Art. 16k Abs. 4` weekend citation, EAE 6-month toggle, `AS 2022 604`, combined ALV pro-ration disclosure, 4 additional boundary spot checks) | `verified-enacted-in-force` | S1, S2, S3, S4, S5, S6, S7 | Updated `docs/LAW-SPEC.md` and marked `R0-VERIFIED`; cleared for build |

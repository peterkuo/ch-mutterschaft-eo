# Mutterschafts- & Vaterschaftsentschädigung (EO · CH 2025–2026)

Offline-first Swiss federal EO maternity (`MSE`, 14 weeks / 98 days + up to +56 days hospitalized newborn extension) and other-parent / paternity (`EAE`, 2 weeks / 14 daily allowances within 6 months) calculator using exact `BigInt` Rappen arithmetic and binding BSV EO Table rounding (`EOG Art. 11`, `CHF 220.00/day` statutory cap).

## Key Features
- **Bilingual (`de-CH` primary + `en` secondary)** with instant language toggle and zero-write opt-in privacy.
- **MSE (`EOG Art. 16b–16h`)**: `80%` pre-birth daily income (`monthly/30`, `monthly×13/360`, `annual/360`, or direct daily), BSV binding whole-CHF ceiling (`CHF 0.80` steps), capped at `CHF 220.00/day`, hospitalized newborn extension (`>= 14` days up to `+56` days, total max `154` days), and early-return truncation (`EOG Art. 16d Abs. 2–3`).
- **EAE (`EOG Art. 16i–16m`)**: Max `14` daily allowances within `6 months` of birth, `+2` weekend daily allowances per `5` workdays (`EOG Art. 16k Abs. 4`).
- **Prior Daily-Allowance Guarantee Retraction (`EOG Art. 16g/16m`)**: Explicitly retracts cash estimates with *Ausgleichskasse* referral (`BSV KS MSEAE`).
- **Social Insurance & Voluntary Employer Top-Up**: `5.3%` AHV/IV/EO + `1.1%` ALV (`0%` self-employed), no NBUV on direct EO payout, `BVG Art. 8 Abs. 3` disclosure, and optional employer salary continuation (`Lohnfortzahlung`).
- **100% Offline**: PWA + self-contained `offline.html`, CSV export, A4 print.

## Verification
```powershell
node --test tools/verify.mjs
```

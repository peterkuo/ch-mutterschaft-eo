# KNOWLEDGE — `ch-mutterschaft-eo`

## 🎯 願景、憲法與真人原話
- 遵循 `webapp-kit` Truth-First Constitution（R274 r3）：先完成 `docs/LAW-SPEC.md` 並通過 Codex R0 獨立雙核，再實作 `calculator-kit v1.1.0` 純 `BigInt` 引擎與獨立手算 Oracle。
- 預設零寫入（`privacy.storage: "optIn"`），使用者未主動開啟前（含切換 `de-CH`/`en` 語系）絕不寫入 `localStorage`。

## 💡 給人看的技術真相與決策依據
- **BSV EO 表格無條件進位（`EOG Art. 11 Abs. 1`）**：瑞士聯邦 EO 表格將日薪無條件進位至下一個整數瑞郎（`ceil(dailyIncome)`），再乘以 `80%` 得 `CHF 0.80` 級距，上限 `CHF 220.00/天`。因此月薪 `CHF 8,220.00`（日薪整除 `CHF 274.00`）為 `CHF 219.20/天`，而 `CHF 8,220.01` 進位至 `CHF 275/天` 即達 `CHF 220.00/天` 上限。
- **既有日額保障撤回（`EOG Art. 16g / 16m`）**：若產前已領取 IV/UVG/KVG/ALV/MV 日額，依法享有 Besitzstandsgarantie 且可突破 `CHF 220/天` 上限，故本工具明確撤回金額並導引至 *Ausgleichskasse*（`BSV KS MSEAE`）。
- **住院延長與提前復工順序（`EOG Art. 16c Abs. 3` & `Art. 16d Abs. 2–3`）**：先算足額法定天數（`98 + min(hospitalDays, 56)`），再依提前復工日截斷，確保住院延長期間復工仍精確扣減。

## ⭐ 核心決策與踩坑解法
- `createStrictStateSchema` 所有 enum 欄位統一使用 `options: [...]`（非 `values`），`parseStrictIsoDate` 讀取 `parsed.value.iso`。
- `kitEngine.evaluate()` 回傳 `ev.status === 'ok'`（非 `ev.ok`）。
- 跨欄位矛盾同時寫入 `descriptor.json` 除零守衛與 `calc.js` 前置檢查，確保原生引擎與配接器行為 100% 一致且零靜默截斷。

## 📥 近期收件區
- `2026-12-30`：完成 R0 Codex 雙核修繕並建立 `v001` 完整雙語（`de-CH` / `en`）離線試算 App 與 30 筆獨立手算 Oracle。

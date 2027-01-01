'use strict';

(() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const calcMod = isNodeCjs
  ? require('./calc.js')
  : (typeof ChMutterschaftCalc !== 'undefined' ? ChMutterschaftCalc : null);
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);

if (!calcMod || !CK) {
  throw new Error('ChMutterschaftCalc (calc.js) and CalculatorKit (calc-kit.js) must be loaded before app.js');
}

const {
  LAW_META,
  isLawReviewDue,
  MAX_SALARY_RAPPEN,
  EO_DAILY_CAP_RAPPEN,
  ALV_ANNUAL_CAP_RAPPEN,
  VALID_LEAVE_TYPES,
  VALID_EMPLOYMENT_TYPES,
  VALID_SALARY_BASES,
  VALID_AHV_THRESHOLDS,
  VALID_BOOL_FLAGS,
  DEFAULT_STATE,
  SCENARIO_PRESETS,
  fmtChf,
  fmtSignedChf,
  fmtChfRappen,
  fmtSignedChfRappen,
  formatRappenForInput,
  parseChfRappenStrict,
  parseIntStrict,
  normalizeStateRuntime,
  encodeScenarioHash,
  parseScenarioHash,
  parseScenarioHashStatus,
  computeChMutterschaft,
  evaluateRuntimeWithDrafts
} = calcMod;

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);

  const OPTIN_KEY = 'ch-mutterschaft-eo.storageOptIn';
  const OPTIN_GEN_KEY = 'ch-mutterschaft-eo.storageOptInGen';
  const STORAGE_V2_KEY = 'ch-mutterschaft-eo.state.v2';
  const STORAGE_V1_KEY = 'ch-mutterschaft-eo.state.v1';
  const STORAGE_MIRROR_KEY = 'ch-mutterschaft-eo.state.v2.mirror';
  const LANG_KEY = 'ch-mutterschaft-eo.language';

  const DERIVED_OUTPUT_IDS = Object.freeze([
    'heroTotalOut', 'heroSubOut',
    'barEoVal', 'barTopUpVal', 'barDedVal', 'barNetVal',
    'dailyEoOut', 'dailyEoSub',
    'paidDaysOut', 'paidDaysSub',
    'dedOut', 'dedSub',
    'topUpOut', 'topUpSub',
    'basisRowOut', 'extRowOut', 'socialRowOut',
    'traceRuleVal'
  ]);

  // Strict v1.1.0 schema using `options: [...]` for all enum fields
  const stateSchema = CK.createStrictStateSchema({
    leaveType: { type: 'enum', options: [...VALID_LEAVE_TYPES], default: DEFAULT_STATE.leaveType },
    employmentType: { type: 'enum', options: [...VALID_EMPLOYMENT_TYPES], default: DEFAULT_STATE.employmentType },
    salaryBasis: { type: 'enum', options: [...VALID_SALARY_BASES], default: DEFAULT_STATE.salaryBasis },
    grossSalaryRappen: { type: 'int', min: 0, max: MAX_SALARY_RAPPEN, default: DEFAULT_STATE.grossSalaryRappen, v2String: true },
    priorDailyAllowanceGuarantee: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.priorDailyAllowanceGuarantee },
    ahvMonthsBeforeBirth: { type: 'int', min: 0, max: 60, default: DEFAULT_STATE.ahvMonthsBeforeBirth },
    ahvMinMonthsThreshold: { type: 'enum', options: [...VALID_AHV_THRESHOLDS], default: DEFAULT_STATE.ahvMinMonthsThreshold },
    workMonthsBeforeBirth: { type: 'int', min: 0, max: 60, default: DEFAULT_STATE.workMonthsBeforeBirth },
    activeAtBirth: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.activeAtBirth },
    withinSixMonthsOfBirth: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.withinSixMonthsOfBirth },
    hospitalDays: { type: 'int', min: 0, max: 180, default: DEFAULT_STATE.hospitalDays },
    resumesWorkAfterLeave: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.resumesWorkAfterLeave },
    earlyReturnEnabled: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.earlyReturnEnabled },
    actualDaysBeforeReturn: { type: 'int', min: 1, max: 154, default: DEFAULT_STATE.actualDaysBeforeReturn },
    eaeWorkdaysTaken: { type: 'int', min: 0, max: 10, default: DEFAULT_STATE.eaeWorkdaysTaken },
    employerTopUpEnabled: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.employerTopUpEnabled },
    employerTopUpPct: { type: 'int', min: 80, max: 100, default: DEFAULT_STATE.employerTopUpPct },
    employerTopUpDays: { type: 'int', min: 0, max: 154, default: DEFAULT_STATE.employerTopUpDays }
  });

  let currentLang = 'de-CH';
  let storageOptIn = false;
  let optInGen = null;
  let corruptSeenGen = null;
  let storageCorruptError = false;
  let storageBannerMode = 'none'; // 'none' | 'corrupt' | 'conflict'
  let shareIncludeScenario = false;
  let state = { ...DEFAULT_STATE };
  let drafts = {};
  let editingDomId = null;
  let activeHashError = null;
  let lastValidResult = null;
  let toastUndoSnapshot = null;
  let toastTimer = null;

  function t(key) {
    const dict = (typeof messages !== 'undefined' && (messages[currentLang] || messages['de-CH'])) || {};
    return dict[key] ?? key;
  }

  function newGenToken() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function syncStorageBanner() {
    const banner = el('storageBanner');
    const txt = el('storageBannerText');
    const recBtn = el('recoverStorageBtn');
    const disBtn = el('dismissConflictBtn');
    if (!banner) return;
    if (storageBannerMode === 'corrupt') {
      if (txt) txt.textContent = t('storageRecoveryMsg');
      if (recBtn) recBtn.hidden = false;
      if (disBtn) disBtn.hidden = true;
      banner.hidden = false;
    } else if (storageBannerMode === 'conflict') {
      if (txt) txt.textContent = t('storageConflictMsg');
      if (recBtn) recBtn.hidden = true;
      if (disBtn) disBtn.hidden = false;
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }

  function createGatedAdapter(ctrlGen) {
    return {
      isAuthorized() {
        if (!storageOptIn || !ctrlGen || optInGen !== ctrlGen) return false;
        try {
          return localStorage.getItem(OPTIN_KEY) === '1' && localStorage.getItem(OPTIN_GEN_KEY) === ctrlGen;
        } catch {
          return false;
        }
      },
      setItem(key, val) {
        if (!this.isAuthorized()) {
          handleCrossTabRevoke();
          return { ok: false, reason: 'revoked' };
        }
        try {
          localStorage.setItem(key, val);
          return { ok: true, reason: null };
        } catch {
          return { ok: false, reason: 'quota' };
        }
      }
    };
  }

  function handleCrossTabRevoke() {
    storageOptIn = false;
    optInGen = null;
    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
    clearAllHistory(state);
    if (!storageCorruptError) {
      storageBannerMode = 'conflict';
      syncStorageBanner();
    }
  }

  function saveStateIfOptIn() {
    if (!storageOptIn || !optInGen || !lastValidResult || !lastValidResult.ok || !lastValidResult.actionsAllowed || activeHashError || storageCorruptError || Object.keys(drafts).length > 0) return true;
    const adapter = createGatedAdapter(optInGen);
    const res = adapter.setItem(STORAGE_V2_KEY, JSON.stringify(stateSchema.runtimeToV2(state)));
    if (!res.ok && res.reason === 'quota') {
      showToast(t('saveQuotaFailed'));
      return false;
    }
    return true;
  }

  function saveLangIfOptIn() {
    if (!storageOptIn || !optInGen || storageCorruptError) return true;
    const adapter = createGatedAdapter(optInGen);
    const res = adapter.setItem(LANG_KEY, currentLang);
    if (!res.ok && res.reason === 'quota') {
      showToast(t('saveQuotaFailed'));
      return false;
    }
    return true;
  }

  // NEVER delete .state.v2.lock
  function clearAllAppStorage() {
    try {
      for (const k of [OPTIN_KEY, OPTIN_GEN_KEY, STORAGE_V2_KEY, STORAGE_V1_KEY, STORAGE_MIRROR_KEY, LANG_KEY]) {
        localStorage.removeItem(k);
      }
    } catch { /* ignore */ }
  }

  function applyTranslations() {
    document.documentElement.lang = currentLang;
    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (key) node.textContent = t(key);
    }
    syncStorageBanner();
  }

  function loadInitialStorageAndHash() {
    let detected = typeof detectLanguage === 'function'
      ? detectLanguage(typeof navigator !== 'undefined' ? (navigator.languages || [navigator.language]) : [])
      : 'de-CH';
    currentLang = detected;

    try {
      if (localStorage.getItem(OPTIN_KEY) === '1') {
        const storedGen = localStorage.getItem(OPTIN_GEN_KEY);
        if (storedGen) {
          storageOptIn = true;
          optInGen = storedGen;
        } else {
          storageOptIn = true;
          optInGen = newGenToken();
        }
        const savedLang = localStorage.getItem(LANG_KEY);
        if (savedLang && typeof matchLanguage === 'function') {
          const matched = matchLanguage(savedLang);
          if (matched) currentLang = matched;
        }
        const raw = localStorage.getItem(STORAGE_V2_KEY);
        if (raw !== null) {
          const parsed = JSON.parse(raw);
          if (stateSchema.isValidV2(parsed)) {
            const candidate = { ...stateSchema.v2ToRuntime(parsed) };
            if (computeChMutterschaft(candidate).ok) {
              state = candidate;
            } else {
              storageCorruptError = true;
              corruptSeenGen = storedGen || optInGen;
              storageBannerMode = 'corrupt';
            }
          } else {
            storageCorruptError = true;
            corruptSeenGen = storedGen || optInGen;
            storageBannerMode = 'corrupt';
          }
        }
      }
    } catch {
      storageCorruptError = true;
      try { corruptSeenGen = localStorage.getItem(OPTIN_GEN_KEY); } catch {}
      storageBannerMode = 'corrupt';
    }

    const initHash = parseScenarioHashStatus(location.hash);
    if (initHash.status === 'invalid') {
      activeHashError = initHash.reason || 'invalid-hash';
    } else if (initHash.status === 'valid' && initHash.state) {
      state = { ...initHash.state };
    }
  }

  loadInitialStorageAndHash();

  const historyStack = CK.createHistoryStack({
    limit: 50,
    initial: { state: { ...state }, drafts: {} }
  });

  function syncUndoButtons() {
    if (el('undoStepBtn')) el('undoStepBtn').disabled = !historyStack.canUndo();
    if (el('redoStepBtn')) el('redoStepBtn').disabled = !historyStack.canRedo();
  }

  function clearAllHistory(cleanState) {
    toastUndoSnapshot = null;
    if (el('undoBtn')) el('undoBtn').hidden = true;
    historyStack.clear({ state: { ...cleanState }, drafts: {} });
    syncUndoButtons();
  }

  function showToast(msg, { withUndo = false } = {}) {
    const toast = el('toast');
    const txt = el('toastText');
    const uBtn = el('undoBtn');
    if (!toast || !txt) return;
    txt.textContent = String(msg ?? '');
    if (uBtn) uBtn.hidden = !withUndo;
    if (typeof toast.showPopover === 'function') {
      try { if (!toast.matches(':popover-open')) toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, 2800);
  }

  function clearHashErrorOnUserAction() {
    if (activeHashError) {
      activeHashError = null;
      if (typeof history !== 'undefined' && typeof history.replaceState === 'function' && location.hash) {
        try { history.replaceState(history.state, '', location.pathname + location.search); } catch {}
      }
    }
  }

  const PRESET_BTN_MAP = [
    ['mseMid6000', 'presetMseMidBtn'],
    ['mseCap10000TopUp', 'presetMseTopUpBtn'],
    ['mseHospital28d', 'presetHospitalBtn'],
    ['eaePaternity10d', 'presetEaeBtn']
  ];

  function statesMatch(a, b) {
    for (const k of Object.keys(DEFAULT_STATE)) {
      if (a[k] !== b[k]) return false;
    }
    return true;
  }

  function syncControlsFromState() {
    const setSel = (id, v) => { if (el(id)) el(id).value = String(v); };
    setSel('leaveTypeIn', state.leaveType);
    setSel('employmentTypeIn', state.employmentType);
    setSel('salaryBasisIn', state.salaryBasis);
    setSel('priorGuaranteeIn', state.priorDailyAllowanceGuarantee);
    setSel('ahvMinThresholdIn', state.ahvMinMonthsThreshold);
    setSel('activeAtBirthIn', state.activeAtBirth);
    setSel('within6mIn', state.withinSixMonthsOfBirth);
    setSel('resumesWorkIn', state.resumesWorkAfterLeave);
    setSel('earlyReturnEnabledIn', state.earlyReturnEnabled);
    setSel('employerTopUpEnabledIn', state.employerTopUpEnabled);

    const isMse = state.leaveType === 'mse';
    if (el('hospitalDaysField')) el('hospitalDaysField').hidden = !isMse;
    if (el('resumesWorkField')) el('resumesWorkField').hidden = !isMse;
    if (el('eaeWorkdaysField')) el('eaeWorkdaysField').hidden = isMse;
    if (el('within6mField')) el('within6mField').hidden = isMse;
    if (el('topUpDetails')) el('topUpDetails').hidden = state.employmentType === 'self_employed';

    const syncMoney = (domId, draftKey, valRappen) => {
      const inp = el(domId);
      if (!inp) return;
      if (editingDomId !== domId && !Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = formatRappenForInput(valRappen);
      }
      inp.classList.toggle('is-invalid', Object.prototype.hasOwnProperty.call(drafts, draftKey));
    };
    const syncInt = (domId, draftKey, valInt) => {
      const inp = el(domId);
      if (!inp) return;
      if (editingDomId !== domId && !Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = String(valInt);
      }
      inp.classList.toggle('is-invalid', Object.prototype.hasOwnProperty.call(drafts, draftKey));
    };

    syncMoney('grossSalaryIn', 'grossSalaryChf', state.grossSalaryRappen);
    syncInt('ahvMonthsIn', 'ahvMonthsBeforeBirth', state.ahvMonthsBeforeBirth);
    syncInt('workMonthsIn', 'workMonthsBeforeBirth', state.workMonthsBeforeBirth);
    syncInt('hospitalDaysIn', 'hospitalDays', state.hospitalDays);
    syncInt('actualDaysIn', 'actualDaysBeforeReturn', state.actualDaysBeforeReturn);
    syncInt('eaeWorkdaysIn', 'eaeWorkdaysTaken', state.eaeWorkdaysTaken);
    syncInt('employerTopUpPctIn', 'employerTopUpPct', state.employerTopUpPct);
    syncInt('employerTopUpDaysIn', 'employerTopUpDays', state.employerTopUpDays);

    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', storageOptIn ? 'true' : 'false');
    if (el('shareIncludeScenarioBtn')) el('shareIncludeScenarioBtn').setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');

    const hasDraft = Object.keys(drafts).length > 0;
    for (const [presetKey, btnId] of PRESET_BTN_MAP) {
      el(btnId)?.classList.toggle('is-active', !activeHashError && !hasDraft && statesMatch(state, SCENARIO_PRESETS[presetKey]));
    }
  }

  function setRetracted(message, { statusKey = 'statusInvalid', statusType = 'error', noticeText = null, actionsAllowed = false } = {}) {
    if (!actionsAllowed) lastValidResult = null;
    for (const id of DERIVED_OUTPUT_IDS) {
      const node = el(id);
      if (node) node.textContent = '—';
    }
    const pill = el('statusPill');
    if (pill) {
      pill.textContent = t(statusKey);
      pill.dataset.status = statusType;
    }
    for (const id of ['barEoFill', 'barTopUpFill', 'barDedFill', 'barNetFill']) {
      const bar = el(id);
      if (bar) bar.style.width = '0%';
    }
    const msgEl = el('validationMsg');
    if (msgEl) {
      msgEl.textContent = message || '';
      msgEl.hidden = !message;
    }
    const polEl = el('policyNotice');
    if (polEl) {
      polEl.textContent = noticeText || '';
      polEl.hidden = !noticeText;
    }
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = !actionsAllowed;
    }
  }

  function errorMessageForReason(reason) {
    switch (reason) {
      case 'early-return-exceeds-full-days': return t('errEarlyReturnExceeds');
      case 'topup-days-exceed-paid-days': return t('errTopUpExceedsPaid');
      case 'self-employed-employer-topup': return t('errSelfEmpTopUp');
      default: return t('errInvalidInput');
    }
  }

  function render() {
    syncControlsFromState();
    syncUndoButtons();
    syncStorageBanner();

    if (storageCorruptError) {
      setRetracted(t('errCorruptStorage'));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }
    if (activeHashError) {
      setRetracted(t('errInvalidHash'));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }

    const res = evaluateRuntimeWithDrafts(state, drafts);
    if (!res.ok) {
      setRetracted(errorMessageForReason(res.reason));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }

    lastValidResult = res;
    if (res.status === 'OUT_OF_SCOPE_PRIOR_ALLOWANCE') {
      setRetracted('', {
        statusKey: 'statusPriorGuarantee',
        statusType: 'warn',
        noticeText: t('noticePriorGuarantee'),
        actionsAllowed: false
      });
      if (el('traceRuleVal')) el('traceRuleVal').textContent = `${res.snapshot.ruleSetId} · Art. 16g/16m`;
      return { ok: true, actionsAllowed: false, snapshot: res.snapshot, result: res };
    }

    if (el('validationMsg')) {
      el('validationMsg').textContent = '';
      el('validationMsg').hidden = true;
    }
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = false;
    }

    if (el('traceRuleVal')) el('traceRuleVal').textContent = `${res.snapshot.ruleSetId} · ${state.leaveType.toUpperCase()}`;

    const pill = el('statusPill');
    const notice = el('policyNotice');
    const isDe = currentLang === 'de-CH';

    if (!res.eligible) {
      pill.textContent = t('statusIneligible');
      pill.dataset.status = 'warn';
      if (notice) {
        notice.textContent = (state.leaveType === 'eae' && state.withinSixMonthsOfBirth === '0')
          ? t('noticeIneligibleEae6m')
          : t('noticeIneligibleBase');
        notice.hidden = false;
      }
    } else {
      pill.textContent = state.leaveType === 'mse' ? t('statusMse') : t('statusEae');
      pill.dataset.status = 'ok';
      if (notice) {
        if (state.employerTopUpEnabled === '1' && res.employerTopUpGrossRappen > 0) {
          notice.textContent = t('noticeTopUpAssump');
          notice.hidden = false;
        } else if (state.leaveType === 'mse' && state.hospitalDays >= 14) {
          notice.textContent = t('noticeHospitalCap');
          notice.hidden = false;
        } else {
          notice.textContent = '';
          notice.hidden = true;
        }
      }
    }

    el('heroTotalOut').textContent = fmtChfRappen(res.combinedNetRappen);
    el('heroSubOut').textContent = isDe
      ? `Brutto ${fmtChfRappen(res.combinedGrossRappen)} − Abzüge ${fmtChfRappen(res.combinedDeductionsRappen)} (${res.paidDays} Tage)`
      : `Gross ${fmtChfRappen(res.combinedGrossRappen)} − Deductions ${fmtChfRappen(res.combinedDeductionsRappen)} (${res.paidDays} days)`;

    const maxBar = Math.max(res.combinedGrossRappen, res.eoGrossRappen, res.employerTopUpGrossRappen, res.combinedNetRappen, 1);
    const pct = v => (res.combinedGrossRappen > 0 ? `${Math.min(100, Math.max(0, (v / maxBar) * 100)).toFixed(1)}%` : '0%');
    el('barEoVal').textContent = fmtChfRappen(res.eoGrossRappen);
    el('barTopUpVal').textContent = fmtChfRappen(res.employerTopUpGrossRappen);
    el('barDedVal').textContent = res.combinedDeductionsRappen > 0 ? fmtSignedChfRappen(-res.combinedDeductionsRappen) : fmtChfRappen(0);
    el('barNetVal').textContent = fmtChfRappen(res.combinedNetRappen);
    el('barEoFill').style.width = pct(res.eoGrossRappen);
    el('barTopUpFill').style.width = pct(res.employerTopUpGrossRappen);
    el('barDedFill').style.width = pct(res.combinedDeductionsRappen);
    el('barNetFill').style.width = pct(res.combinedNetRappen);

    el('dailyEoOut').textContent = fmtChfRappen(res.dailyEoRappen);
    el('dailyEoSub').textContent = res.eligible
      ? (res.dailyEoRappen >= EO_DAILY_CAP_RAPPEN
        ? (isDe ? `Höchstbetrag CHF 220/Tag erreicht` : `Capped at CHF 220/day max`)
        : (isDe ? `80 % von CHF ${res.dailyIncomeCeilChf}/Tag` : `80% of CHF ${res.dailyIncomeCeilChf}/day`))
      : (isDe ? 'Kein Anspruch' : 'Not eligible');

    el('paidDaysOut').textContent = isDe ? `${res.paidDays} Tage` : `${res.paidDays} days`;
    if (state.leaveType === 'mse') {
      el('paidDaysSub').textContent = res.hospitalExtensionDays > 0
        ? (isDe ? `98 Basis + ${res.hospitalExtensionDays} Spital (max. ${res.fullStatutoryDays})` : `98 base + ${res.hospitalExtensionDays} hospital (full ${res.fullStatutoryDays})`)
        : (isDe ? `14 Wochen (Basis 98 Tage)` : `14 weeks (98 base days)`);
    } else {
      el('paidDaysSub').textContent = isDe
        ? `${state.eaeWorkdaysTaken} AT + ${res.weekendBonusDays} Wochenend-Tage`
        : `${state.eaeWorkdaysTaken} wd + ${res.weekendBonusDays} weekend days`;
    }

    el('dedOut').textContent = fmtChfRappen(res.combinedDeductionsRappen);
    el('dedSub').textContent = `AHV ${fmtChfRappen(res.combinedAhvIvEoRappen)} · ALV ${fmtChfRappen(res.combinedAlvRappen)}`;

    el('topUpOut').textContent = fmtChfRappen(res.employerTopUpGrossRappen);
    el('topUpSub').textContent = res.employerTopUpGrossRappen > 0
      ? (isDe ? `Auf ${state.employerTopUpPct} % für ${state.employerTopUpDays} Tage` : `To ${state.employerTopUpPct}% for ${state.employerTopUpDays} days`)
      : (isDe ? 'Optional (nicht gesetzlich)' : 'Optional (non-statutory)');

    el('basisRowOut').textContent = isDe
      ? `CHF ${res.dailyIncomeCeilChf}/Tag (BSV-Aufrundung) · Cap CHF 275/Tag`
      : `CHF ${res.dailyIncomeCeilChf}/day (BSV ceil) · Cap CHF 275/day`;

    if (state.leaveType === 'mse') {
      el('extRowOut').textContent = isDe
        ? `+${res.hospitalExtensionDays} Spitaltage · Vollanspruch ${res.fullStatutoryDays} Tage`
        : `+${res.hospitalExtensionDays} hospital days · Full ${res.fullStatutoryDays} days`;
    } else {
      el('extRowOut').textContent = isDe
        ? `${state.eaeWorkdaysTaken} AT → +${res.weekendBonusDays} Tage (Art. 16k Abs. 4 EOG)`
        : `${state.eaeWorkdaysTaken} wd → +${res.weekendBonusDays} days (EOG Art. 16k(4))`;
    }

    el('socialRowOut').textContent = `${fmtChfRappen(res.combinedAhvIvEoRappen)} · ${fmtChfRappen(res.combinedAlvRappen)}`;

    return { ok: true, actionsAllowed: true, snapshot: res.snapshot, result: res };
  }

  function buildSummaryText() {
    if (!lastValidResult || lastValidResult.status === 'OUT_OF_SCOPE_PRIOR_ALLOWANCE') return '';
    const r = lastValidResult;
    const isDe = currentLang === 'de-CH';
    return [
      isDe
        ? `CH Mutterschafts-/Vaterschaftsentschädigung (${r.snapshot.ruleSetId}, ${state.leaveType.toUpperCase()})`
        : `CH Maternity/Paternity EO (${r.snapshot.ruleSetId}, ${state.leaveType.toUpperCase()})`,
      `${isDe ? 'EO-Taggeld' : 'EO Daily Rate'}: ${fmtChfRappen(r.dailyEoRappen)} × ${r.paidDays} ${isDe ? 'Tage' : 'days'}`,
      `${isDe ? 'EO Brutto' : 'EO Gross'}: ${fmtChfRappen(r.eoGrossRappen)}`,
      `${isDe ? 'Arbeitgeber-Aufstockung (Policy)' : 'Employer Top-Up (Policy)'}: ${fmtChfRappen(r.employerTopUpGrossRappen)}`,
      `AHV/IV/EO (5.3%): −${fmtChfRappen(r.combinedAhvIvEoRappen)} | ALV (1.1%): −${fmtChfRappen(r.combinedAlvRappen)}`,
      `${isDe ? 'Netto Gesamt (vor Steuern & BVG)' : 'Total Net (before tax & BVG)'}: ${fmtChfRappen(r.combinedNetRappen)}`
    ].join('\n');
  }

  function buildCleanUrl() {
    if (!/^https?:$/.test(location.protocol)) return '';
    try {
      const u = new URL(location.href);
      u.search = '';
      u.hash = '';
      return u.toString();
    } catch {
      return `${location.origin}${location.pathname}`;
    }
  }

  async function copyTextSafe(text, successMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return true;
      } catch { /* fallback below */ }
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
      area.remove();
      showToast(ok ? successMsg : t('shareFailed'));
      return ok;
    } catch {
      showToast(t('shareFailed'));
      return false;
    }
  }

  function exportCsv() {
    if (!lastValidResult || lastValidResult.status === 'OUT_OF_SCOPE_PRIOR_ALLOWANCE') return;
    const r = lastValidResult;
    const rows = [
      [{ kind: 'text', value: 'Metric' }, { kind: 'text', value: 'Value' }, { kind: 'text', value: 'Unit' }],
      [{ kind: 'text', value: 'Rule Set' }, { kind: 'text', value: r.snapshot.ruleSetId }, { kind: 'text', value: 'code' }],
      [{ kind: 'text', value: 'Leave Type' }, { kind: 'text', value: state.leaveType.toUpperCase() }, { kind: 'text', value: 'type' }],
      [{ kind: 'text', value: 'EO Daily Allowance' }, { kind: 'validated-number', minor: BigInt(r.dailyEoRappen), digits: 2 }, { kind: 'text', value: 'CHF/day' }],
      [{ kind: 'text', value: 'Paid Daily Allowances' }, { kind: 'validated-number', minor: BigInt(r.paidDays), digits: 0 }, { kind: 'text', value: 'days' }],
      [{ kind: 'text', value: 'EO Gross Payout' }, { kind: 'validated-number', minor: BigInt(r.eoGrossRappen), digits: 2 }, { kind: 'text', value: 'CHF' }],
      [{ kind: 'text', value: 'Employer Top-Up Gross (Policy)' }, { kind: 'validated-number', minor: BigInt(r.employerTopUpGrossRappen), digits: 2 }, { kind: 'text', value: 'CHF' }],
      [{ kind: 'text', value: 'Combined Gross' }, { kind: 'validated-number', minor: BigInt(r.combinedGrossRappen), digits: 2 }, { kind: 'text', value: 'CHF' }],
      [{ kind: 'text', value: 'AHV/IV/EO Deduction (5.3%)' }, { kind: 'validated-number', minor: BigInt(r.combinedAhvIvEoRappen), digits: 2 }, { kind: 'text', value: 'CHF' }],
      [{ kind: 'text', value: 'ALV Deduction (1.1%)' }, { kind: 'validated-number', minor: BigInt(r.combinedAlvRappen), digits: 2 }, { kind: 'text', value: 'CHF' }],
      [{ kind: 'text', value: 'Total Net Payout (before tax & BVG)' }, { kind: 'validated-number', minor: BigInt(r.combinedNetRappen), digits: 2 }, { kind: 'text', value: 'CHF' }]
    ];
    const csvText = CK.serializeCsvWithBom(rows);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ch-mutterschaft-eo-${state.leaveType}-${r.snapshot.ruleSetId}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t('csvDownloaded'));
  }

  function commitStatePatch(patch, mergeKey = null) {
    clearHashErrorOnUserAction();
    state = { ...state, ...patch };
    historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey });
    const out = render();
    if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
  }

  function wireMoneyInput(domId, draftKey, stateKey, maxRappen) {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('input', e => {
      editingDomId = domId;
      clearHashErrorOnUserAction();
      const raw = e.target.value;
      const parsed = parseChfRappenStrict(raw, { min: 0, max: maxRappen });
      if (parsed === null) {
        drafts = { ...drafts, [draftKey]: raw };
      } else {
        const nextDrafts = { ...drafts };
        delete nextDrafts[draftKey];
        drafts = nextDrafts;
        state = { ...state, [stateKey]: parsed };
      }
      historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey: `in-${draftKey}` });
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });
    inp.addEventListener('blur', () => {
      if (editingDomId === domId) editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = formatRappenForInput(state[stateKey]);
      }
    });
  }

  function wireIntInput(domId, draftKey, stateKey, min, max) {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('input', e => {
      editingDomId = domId;
      clearHashErrorOnUserAction();
      const raw = e.target.value;
      const parsed = parseIntStrict(raw, { min, max });
      if (parsed === null) {
        drafts = { ...drafts, [draftKey]: raw };
      } else {
        const nextDrafts = { ...drafts };
        delete nextDrafts[draftKey];
        drafts = nextDrafts;
        state = { ...state, [stateKey]: parsed };
      }
      historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey: `in-${draftKey}` });
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });
    inp.addEventListener('blur', () => {
      if (editingDomId === domId) editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = String(state[stateKey]);
      }
    });
  }

  function wireEvents() {
    el('langBtn')?.addEventListener('click', () => {
      currentLang = currentLang === 'de-CH' ? 'en' : 'de-CH';
      applyTranslations();
      saveLangIfOptIn();
      render();
    });

    el('leaveTypeIn')?.addEventListener('change', e => {
      const nextLt = e.target.value;
      const patch = { leaveType: nextLt };
      if (nextLt === 'eae' && state.employerTopUpEnabled === '1' && state.employerTopUpDays > 14) {
        patch.employerTopUpDays = Math.min(14, state.eaeWorkdaysTaken + 2 * Math.floor(state.eaeWorkdaysTaken / 5));
      }
      commitStatePatch(patch, 'leaveType');
    });
    el('employmentTypeIn')?.addEventListener('change', e => {
      const nextEt = e.target.value;
      const patch = { employmentType: nextEt };
      if (nextEt === 'self_employed') patch.employerTopUpEnabled = '0';
      commitStatePatch(patch, 'employmentType');
    });
    el('salaryBasisIn')?.addEventListener('change', e => commitStatePatch({ salaryBasis: e.target.value }, 'salaryBasis'));
    el('priorGuaranteeIn')?.addEventListener('change', e => commitStatePatch({ priorDailyAllowanceGuarantee: e.target.value }, 'priorDailyAllowanceGuarantee'));
    el('ahvMinThresholdIn')?.addEventListener('change', e => commitStatePatch({ ahvMinMonthsThreshold: e.target.value }, 'ahvMinMonthsThreshold'));
    el('activeAtBirthIn')?.addEventListener('change', e => commitStatePatch({ activeAtBirth: e.target.value }, 'activeAtBirth'));
    el('within6mIn')?.addEventListener('change', e => commitStatePatch({ withinSixMonthsOfBirth: e.target.value }, 'withinSixMonthsOfBirth'));
    el('resumesWorkIn')?.addEventListener('change', e => commitStatePatch({ resumesWorkAfterLeave: e.target.value }, 'resumesWorkAfterLeave'));
    el('earlyReturnEnabledIn')?.addEventListener('change', e => commitStatePatch({ earlyReturnEnabled: e.target.value }, 'earlyReturnEnabled'));
    el('employerTopUpEnabledIn')?.addEventListener('change', e => commitStatePatch({ employerTopUpEnabled: e.target.value }, 'employerTopUpEnabled'));

    wireMoneyInput('grossSalaryIn', 'grossSalaryChf', 'grossSalaryRappen', MAX_SALARY_RAPPEN);
    wireIntInput('ahvMonthsIn', 'ahvMonthsBeforeBirth', 'ahvMonthsBeforeBirth', 0, 60);
    wireIntInput('workMonthsIn', 'workMonthsBeforeBirth', 'workMonthsBeforeBirth', 0, 60);
    wireIntInput('hospitalDaysIn', 'hospitalDays', 'hospitalDays', 0, 180);
    wireIntInput('actualDaysIn', 'actualDaysBeforeReturn', 'actualDaysBeforeReturn', 1, 154);
    wireIntInput('eaeWorkdaysIn', 'eaeWorkdaysTaken', 'eaeWorkdaysTaken', 0, 10);
    wireIntInput('employerTopUpPctIn', 'employerTopUpPct', 'employerTopUpPct', 80, 100);
    wireIntInput('employerTopUpDaysIn', 'employerTopUpDays', 'employerTopUpDays', 0, 154);

    for (const [presetKey, btnId] of PRESET_BTN_MAP) {
      el(btnId)?.addEventListener('click', () => {
        editingDomId = null;
        clearHashErrorOnUserAction();
        drafts = {};
        state = { ...SCENARIO_PRESETS[presetKey] };
        if (state.employerTopUpEnabled === '1' && el('topUpDetails')) el('topUpDetails').open = true;
        historyStack.push({ state: { ...state }, drafts: {} }, presetKey);
        const out = render();
        if (out.ok) saveStateIfOptIn();
      });
    }

    el('undoStepBtn')?.addEventListener('click', () => {
      const prev = historyStack.undo();
      if (!prev) return;
      editingDomId = null;
      state = { ...prev.state };
      drafts = { ...(prev.drafts || {}) };
      clearHashErrorOnUserAction();
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });

    el('redoStepBtn')?.addEventListener('click', () => {
      const next = historyStack.redo();
      if (!next) return;
      editingDomId = null;
      state = { ...next.state };
      drafts = { ...(next.drafts || {}) };
      clearHashErrorOnUserAction();
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) saveStateIfOptIn();
    });

    el('saveLocalBtn')?.addEventListener('click', () => {
      if (!storageOptIn) {
        const nextGen = newGenToken();
        try {
          localStorage.setItem(OPTIN_KEY, '1');
          localStorage.setItem(OPTIN_GEN_KEY, nextGen);
          if (lastValidResult && lastValidResult.ok && lastValidResult.actionsAllowed && !activeHashError && !storageCorruptError && Object.keys(drafts).length === 0) {
            localStorage.setItem(STORAGE_V2_KEY, JSON.stringify(stateSchema.runtimeToV2(state)));
          }
          localStorage.setItem(LANG_KEY, currentLang);
          storageOptIn = true;
          optInGen = nextGen;
          if (storageBannerMode === 'conflict') storageBannerMode = 'none';
          el('saveLocalBtn').setAttribute('aria-pressed', 'true');
          syncStorageBanner();
        } catch {
          // P1-01: Complete atomic rollback across all 4 write stages guarded by myGen (never touches .state.v2.lock!)
          try {
            const liveGen = localStorage.getItem(OPTIN_GEN_KEY);
            if (liveGen === nextGen || liveGen === null) {
              clearAllAppStorage();
            }
          } catch {}
          storageOptIn = false;
          optInGen = null;
          el('saveLocalBtn').setAttribute('aria-pressed', 'false');
          showToast(t('quotaFailed'));
        }
      } else {
        // Generation-fenced opt-out: stale tab NEVER deletes newer-generation keys!
        let liveGen = null;
        try { liveGen = localStorage.getItem(OPTIN_GEN_KEY); } catch {}
        const sameGen = !liveGen || liveGen === optInGen;
        storageOptIn = false;
        optInGen = null;
        el('saveLocalBtn').setAttribute('aria-pressed', 'false');
        if (sameGen) {
          clearAllAppStorage();
        } else if (!storageCorruptError) {
          storageBannerMode = 'conflict';
          syncStorageBanner();
        }
        clearAllHistory(state);
      }
    });

    el('dismissConflictBtn')?.addEventListener('click', () => {
      if (storageBannerMode === 'conflict') {
        storageBannerMode = 'none';
        syncStorageBanner();
      }
    });

    el('shareIncludeScenarioBtn')?.addEventListener('click', () => {
      shareIncludeScenario = !shareIncludeScenario;
      el('shareIncludeScenarioBtn').setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');
    });

    if (el('shareBtn')) {
      el('shareBtn').onclick = async () => {
        if (!lastValidResult || lastValidResult.status === 'OUT_OF_SCOPE_PRIOR_ALLOWANCE') return;
        const base = buildCleanUrl();
        const url = shareIncludeScenario && base ? `${base}${encodeScenarioHash(state)}` : base;
        const title = document.title;
        const payload = shareIncludeScenario
          ? (url ? { title, text: buildSummaryText(), url } : { title, text: buildSummaryText() })
          : (url ? { title, url } : { title });
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share(payload);
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        const fallback = shareIncludeScenario
          ? (url ? `${buildSummaryText()}\n${url}` : buildSummaryText())
          : (url || title);
        await copyTextSafe(fallback, t('shareCopied'));
      };
    }

    if (el('share')) {
      el('share').onclick = async () => {
        const cleanUrl = buildCleanUrl();
        const title = document.title;
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share(cleanUrl ? { title, url: cleanUrl } : { title });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        await copyTextSafe(cleanUrl || title, t('shareCopied'));
      };
    }

    if (el('copySummaryBtn')) el('copySummaryBtn').onclick = () => copyTextSafe(buildSummaryText(), t('copied'));
    if (el('exportCsvBtn')) el('exportCsvBtn').onclick = () => exportCsv();
    if (el('printBtn')) el('printBtn').onclick = () => window.print();

    // Normal #resetBtn NEVER clears storageCorruptError!
    const doReset = () => {
      editingDomId = null;
      toastUndoSnapshot = { ...state };
      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      historyStack.push({ state: { ...state }, drafts: {} }, 'reset');
      const out = render();
      const savedOk = out.ok ? saveStateIfOptIn() : true;
      if (savedOk) showToast(t('toastReset'), { withUndo: true });
    };
    el('resetBtn')?.addEventListener('click', doReset);
    el('errorReset')?.addEventListener('click', () => {
      if (el('errorBanner')) el('errorBanner').hidden = true;
      doReset();
    });

    el('undoBtn')?.addEventListener('click', () => {
      if (!toastUndoSnapshot) return;
      editingDomId = null;
      state = { ...toastUndoSnapshot };
      toastUndoSnapshot = null;
      drafts = {};
      historyStack.push({ state: { ...state }, drafts: {} }, 'undo-reset');
      const out = render();
      if (out.ok) saveStateIfOptIn();
    });

    const clearSaved = () => {
      // P1-03: Generation-fenced clearSaved & corrupt recovery — NEVER delete another tab's newer active generation!
      let liveOpt = null;
      let liveGen = null;
      try {
        liveOpt = localStorage.getItem(OPTIN_KEY);
        liveGen = localStorage.getItem(OPTIN_GEN_KEY);
      } catch {}
      const myGen = optInGen || corruptSeenGen;
      const ownedByOtherNewerTab = liveOpt === '1' && Boolean(liveGen) && liveGen !== myGen;
      editingDomId = null;
      storageOptIn = false;
      optInGen = null;
      corruptSeenGen = null;
      storageCorruptError = false;
      if (ownedByOtherNewerTab) {
        storageBannerMode = 'conflict';
      } else {
        clearAllAppStorage();
        storageBannerMode = 'none';
      }
      syncStorageBanner();
      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      clearAllHistory(state);
      render();
      showToast(ownedByOtherNewerTab ? t('storageConflictMsg') : t('toastSavedClear'));
    };
    el('clearSavedBtn')?.addEventListener('click', clearSaved);
    el('recoverStorageBtn')?.addEventListener('click', clearSaved);

    el('help')?.addEventListener('click', () => {
      const dlg = el('helpDialog');
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });
    el('closeHelpBtn')?.addEventListener('click', () => {
      const dlg = el('helpDialog');
      if (dlg && dlg.open && typeof dlg.close === 'function') dlg.close();
    });

    const grid = document.querySelector('.workbench-grid');
    for (const btn of document.querySelectorAll('.tab-btn')) {
      btn.addEventListener('click', () => {
        if (grid) grid.dataset.activeTab = btn.dataset.tab;
        for (const b of document.querySelectorAll('.tab-btn')) {
          b.classList.toggle('is-active', b === btn);
        }
      });
    }

    window.addEventListener('hashchange', () => {
      const status = parseScenarioHashStatus(location.hash);
      if (status.status === 'empty') {
        activeHashError = null;
        clearAllHistory(state);
        render();
      } else if (status.status === 'invalid') {
        activeHashError = status.reason || 'invalid-hash';
        clearAllHistory(state);
        render();
      } else if (status.status === 'valid' && status.state) {
        activeHashError = null;
        editingDomId = null;
        drafts = {};
        state = { ...status.state };
        clearAllHistory(state);
        render();
      }
    });

    let printSavedDetails = null;
    window.addEventListener('beforeprint', () => {
      if (printSavedDetails) return;
      const list = [...document.querySelectorAll('main details')];
      printSavedDetails = list.map(d => ({ el: d, open: d.open }));
      for (const d of list) d.open = true;
    });
    window.addEventListener('afterprint', () => {
      if (!printSavedDetails) return;
      for (const item of printSavedDetails) item.el.open = item.open;
      printSavedDetails = null;
    });

    window.addEventListener('error', () => { if (el('errorBanner')) el('errorBanner').hidden = false; });
    window.addEventListener('unhandledrejection', () => { if (el('errorBanner')) el('errorBanner').hidden = false; });
  }

  if (el('version') && typeof RELEASE === 'string') el('version').textContent = RELEASE;
  if (el('activeVersion') && typeof RELEASE === 'string') el('activeVersion').textContent = RELEASE;
  if (el('lawReview')) el('lawReview').hidden = !isLawReviewDue();

  applyTranslations();
  wireEvents();
  render();
  globalThis.webAppCanReload = () => Object.keys(drafts).length === 0;
}

if (isNodeCjs) {
  module.exports = {
    LAW_META,
    isLawReviewDue,
    MAX_SALARY_RAPPEN,
    EO_DAILY_CAP_RAPPEN,
    ALV_ANNUAL_CAP_RAPPEN,
    VALID_LEAVE_TYPES,
    VALID_EMPLOYMENT_TYPES,
    VALID_SALARY_BASES,
    VALID_AHV_THRESHOLDS,
    VALID_BOOL_FLAGS,
    DEFAULT_STATE,
    SCENARIO_PRESETS,
    fmtChf,
    fmtSignedChf,
    fmtChfRappen,
    fmtSignedChfRappen,
    formatRappenForInput,
    parseChfRappenStrict,
    parseIntStrict,
    normalizeStateRuntime,
    encodeScenarioHash,
    parseScenarioHash,
    parseScenarioHashStatus,
    computeChMutterschaft,
    evaluateRuntimeWithDrafts
  };
}
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();

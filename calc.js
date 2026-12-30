'use strict';

// Single-source-of-truth adapter delegating all Switzerland 2025–2026 Mutterschaftsentschädigung (MSE),
// Entschädigung des andern Elternteils (EAE / Vaterschaftsurlaub), hospitalized newborn extension,
// AHV/IV/EO/ALV deductions, and voluntary employer top-up exact BigInt calculations
// to calculator-kit v1.1.0 + calc-descriptor.js.
const ChMutterschaftCalc = (() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const DESCRIPTOR = isNodeCjs
  ? require('./calc-descriptor.js')
  : (typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const CH_PARAMS = DESCRIPTOR.params.ch2025_26;

const LAW_META = Object.freeze({
  region: 'CH',
  jurisdiction: DESCRIPTOR.LAW_META.jurisdiction,
  taxYear: Number(DESCRIPTOR.LAW_META.taxYear),
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  effectiveTo: DESCRIPTOR.LAW_META.effectiveTo,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  timeZone: DESCRIPTOR.LAW_META.timeZone,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function isLawReviewDue(now = new Date()) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError('isLawReviewDue requires a valid Date');
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: LAW_META.timeZone || 'Europe/Zurich',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now).map(p => [p.type, p.value])
  );
  const localDay = Number(`${parts.year}${parts.month}${parts.day}`);
  return localDay >= Number(LAW_META.reviewDue.replaceAll('-', ''));
}

const MAX_SALARY_RAPPEN = Number(CH_PARAMS.maxSalaryRappen); // 50000000 (CHF 500,000.00)
const EO_DAILY_CAP_RAPPEN = Number(CH_PARAMS.eoDailyCapRappen); // 22000 (CHF 220.00/day)
const ALV_ANNUAL_CAP_RAPPEN = Number(CH_PARAMS.alvAnnualCapRappen); // 14820000 (CHF 148,200.00/yr)

const VALID_LEAVE_TYPES = Object.freeze(['mse', 'eae']);
const VALID_EMPLOYMENT_TYPES = Object.freeze(['employee', 'self_employed']);
const VALID_SALARY_BASES = Object.freeze(['monthly_12', 'monthly_13', 'annual', 'daily']);
const VALID_AHV_THRESHOLDS = Object.freeze(['9', '8', '7', '6']);
const VALID_BOOL_FLAGS = Object.freeze(['0', '1']);

const DEFAULT_EVAL_DATE = '2026-06-15';

const RUNTIME_STATE_ALLOWED_KEYS = Object.freeze([
  'leaveType',
  'employmentType',
  'salaryBasis',
  'grossSalaryRappen',
  'priorDailyAllowanceGuarantee',
  'ahvMonthsBeforeBirth',
  'ahvMinMonthsThreshold',
  'workMonthsBeforeBirth',
  'activeAtBirth',
  'withinSixMonthsOfBirth',
  'hospitalDays',
  'resumesWorkAfterLeave',
  'earlyReturnEnabled',
  'actualDaysBeforeReturn',
  'eaeWorkdaysTaken',
  'employerTopUpEnabled',
  'employerTopUpPct',
  'employerTopUpDays'
]);
const RUNTIME_STATE_KEY_SET = new Set(RUNTIME_STATE_ALLOWED_KEYS);

const RUNTIME_DRAFT_ALLOWED_KEYS = Object.freeze([
  'grossSalaryChf',
  'ahvMonthsBeforeBirth',
  'workMonthsBeforeBirth',
  'hospitalDays',
  'actualDaysBeforeReturn',
  'eaeWorkdaysTaken',
  'employerTopUpPct',
  'employerTopUpDays'
]);
const RUNTIME_DRAFT_KEY_SET = new Set(RUNTIME_DRAFT_ALLOWED_KEYS);

const COMPUTE_INPUT_ALLOWED_KEYS = Object.freeze([
  ...RUNTIME_STATE_ALLOWED_KEYS,
  'grossSalaryChf',
  'evaluationDate'
]);
const COMPUTE_INPUT_KEY_SET = new Set(COMPUTE_INPUT_ALLOWED_KEYS);

const OPTIONS_ALLOWED_KEYS = Object.freeze(['evaluationDate', 'now']);
const OPTIONS_KEY_SET = new Set(OPTIONS_ALLOWED_KEYS);

const HASH_ALLOWED_KEYS = Object.freeze([
  'lt', 'et', 'sb', 'gs', 'pg', 'am', 'at', 'wm', 'ab', 'w6',
  'hd', 'rw', 'er', 'ad', 'ew', 'tu', 'tp', 'td'
]);
const HASH_KEY_SET = new Set(HASH_ALLOWED_KEYS);

const DEFAULT_STATE = Object.freeze({
  leaveType: 'mse',
  employmentType: 'employee',
  salaryBasis: 'monthly_12',
  grossSalaryRappen: 600000,
  priorDailyAllowanceGuarantee: '0',
  ahvMonthsBeforeBirth: 9,
  ahvMinMonthsThreshold: '9',
  workMonthsBeforeBirth: 9,
  activeAtBirth: '1',
  withinSixMonthsOfBirth: '1',
  hospitalDays: 0,
  resumesWorkAfterLeave: '1',
  earlyReturnEnabled: '0',
  actualDaysBeforeReturn: 98,
  eaeWorkdaysTaken: 10,
  employerTopUpEnabled: '0',
  employerTopUpPct: 100,
  employerTopUpDays: 98
});

const SCENARIO_PRESETS = Object.freeze({
  mseMid6000: DEFAULT_STATE,
  mseCap10000TopUp: Object.freeze({
    ...DEFAULT_STATE,
    grossSalaryRappen: 1000000,
    employerTopUpEnabled: '1',
    employerTopUpPct: 100,
    employerTopUpDays: 98
  }),
  mseHospital28d: Object.freeze({
    ...DEFAULT_STATE,
    grossSalaryRappen: 825000,
    hospitalDays: 28,
    resumesWorkAfterLeave: '1'
  }),
  eaePaternity10d: Object.freeze({
    ...DEFAULT_STATE,
    leaveType: 'eae',
    grossSalaryRappen: 750000,
    eaeWorkdaysTaken: 10,
    employerTopUpDays: 14
  })
});

function fmtChfRappen(rappen) {
  return CK.formatMinorCurrencyBigInt(rappen, {
    digits: 2,
    decimal: '.',
    group: "'",
    symbol: 'CHF',
    symbolPosition: 'prefix',
    space: ' ',
    signed: false
  });
}

function fmtSignedChfRappen(rappen) {
  return CK.formatMinorCurrencyBigInt(rappen, {
    digits: 2,
    decimal: '.',
    group: "'",
    symbol: 'CHF',
    symbolPosition: 'prefix',
    space: ' ',
    signed: true
  });
}

function fmtChf(major) {
  const minor = CK.roundMajorNumberToMinorBigInt(major, 2, 'HALF_UP');
  return fmtChfRappen(minor);
}

function fmtSignedChf(major) {
  const minor = CK.roundMajorNumberToMinorBigInt(major, 2, 'HALF_UP');
  return fmtSignedChfRappen(minor);
}

function formatRappenForInput(rappen) {
  return CK.formatMinorCurrencyBigInt(rappen, {
    digits: 2,
    decimal: '.',
    group: '',
    symbol: '',
    signed: false
  });
}

function parseChfRappenStrict(raw, { min = 0, max = MAX_SALARY_RAPPEN } = {}) {
  if (raw === undefined || raw === null || typeof raw !== 'string') return null;
  const parsed = CK.parseStrictInputNumber(raw, {
    digits: 2,
    decimal: '.',
    group: "'",
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') return null;
  return Number(parsed.value);
}

function parseIntStrict(raw, { min = 0, max = 180 } = {}) {
  if (raw === undefined || raw === null) return null;
  const str = typeof raw === 'number' && Number.isSafeInteger(raw) ? String(raw) : raw;
  if (typeof str !== 'string') return null;
  const parsed = CK.parseStrictInputNumber(str, {
    digits: 0,
    decimal: '.',
    group: "'",
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') return null;
  return Number(parsed.value);
}

function assertSafeIntInRange(val, min, max, label) {
  if (typeof val !== 'number' || !Number.isSafeInteger(val) || val < min || val > max) {
    throw new RangeError(`${label} must be a safe integer in [${min}, ${max}]`);
  }
  return val;
}

function normalizeStateRuntime(input = {}) {
  CK.assertPlainObjectKeys(input, RUNTIME_STATE_KEY_SET, {
    allowUndefinedValues: false,
    rejectAccessors: true,
    label: 'state'
  });
  const m = { ...DEFAULT_STATE, ...input };
  if (!VALID_LEAVE_TYPES.includes(m.leaveType)) throw new RangeError(`Invalid leaveType: ${m.leaveType}`);
  if (!VALID_EMPLOYMENT_TYPES.includes(m.employmentType)) throw new RangeError(`Invalid employmentType: ${m.employmentType}`);
  if (!VALID_SALARY_BASES.includes(m.salaryBasis)) throw new RangeError(`Invalid salaryBasis: ${m.salaryBasis}`);
  if (!VALID_AHV_THRESHOLDS.includes(m.ahvMinMonthsThreshold)) throw new RangeError(`Invalid ahvMinMonthsThreshold: ${m.ahvMinMonthsThreshold}`);
  for (const k of ['priorDailyAllowanceGuarantee', 'activeAtBirth', 'withinSixMonthsOfBirth', 'resumesWorkAfterLeave', 'earlyReturnEnabled', 'employerTopUpEnabled']) {
    if (!VALID_BOOL_FLAGS.includes(m[k])) throw new RangeError(`Invalid ${k}: ${m[k]}`);
  }
  assertSafeIntInRange(m.grossSalaryRappen, 0, MAX_SALARY_RAPPEN, 'grossSalaryRappen');
  assertSafeIntInRange(m.ahvMonthsBeforeBirth, 0, 60, 'ahvMonthsBeforeBirth');
  assertSafeIntInRange(m.workMonthsBeforeBirth, 0, 60, 'workMonthsBeforeBirth');
  assertSafeIntInRange(m.hospitalDays, 0, 180, 'hospitalDays');
  assertSafeIntInRange(m.actualDaysBeforeReturn, 1, 154, 'actualDaysBeforeReturn');
  assertSafeIntInRange(m.eaeWorkdaysTaken, 0, 10, 'eaeWorkdaysTaken');
  assertSafeIntInRange(m.employerTopUpPct, 80, 100, 'employerTopUpPct');
  assertSafeIntInRange(m.employerTopUpDays, 0, 154, 'employerTopUpDays');

  return Object.freeze({
    leaveType: m.leaveType,
    employmentType: m.employmentType,
    salaryBasis: m.salaryBasis,
    grossSalaryRappen: m.grossSalaryRappen,
    priorDailyAllowanceGuarantee: m.priorDailyAllowanceGuarantee,
    ahvMonthsBeforeBirth: m.ahvMonthsBeforeBirth,
    ahvMinMonthsThreshold: m.ahvMinMonthsThreshold,
    workMonthsBeforeBirth: m.workMonthsBeforeBirth,
    activeAtBirth: m.activeAtBirth,
    withinSixMonthsOfBirth: m.withinSixMonthsOfBirth,
    hospitalDays: m.hospitalDays,
    resumesWorkAfterLeave: m.resumesWorkAfterLeave,
    earlyReturnEnabled: m.earlyReturnEnabled,
    actualDaysBeforeReturn: m.actualDaysBeforeReturn,
    eaeWorkdaysTaken: m.eaeWorkdaysTaken,
    employerTopUpEnabled: m.employerTopUpEnabled,
    employerTopUpPct: m.employerTopUpPct,
    employerTopUpDays: m.employerTopUpDays
  });
}

function encodeScenarioHash(stateInput) {
  const s = normalizeStateRuntime(stateInput);
  const parts = [
    `lt=${encodeURIComponent(s.leaveType)}`,
    `et=${encodeURIComponent(s.employmentType)}`,
    `sb=${encodeURIComponent(s.salaryBasis)}`,
    `gs=${encodeURIComponent(formatRappenForInput(s.grossSalaryRappen))}`,
    `pg=${encodeURIComponent(s.priorDailyAllowanceGuarantee)}`,
    `am=${encodeURIComponent(String(s.ahvMonthsBeforeBirth))}`,
    `at=${encodeURIComponent(s.ahvMinMonthsThreshold)}`,
    `wm=${encodeURIComponent(String(s.workMonthsBeforeBirth))}`,
    `ab=${encodeURIComponent(s.activeAtBirth)}`,
    `w6=${encodeURIComponent(s.withinSixMonthsOfBirth)}`,
    `hd=${encodeURIComponent(String(s.hospitalDays))}`,
    `rw=${encodeURIComponent(s.resumesWorkAfterLeave)}`,
    `er=${encodeURIComponent(s.earlyReturnEnabled)}`,
    `ad=${encodeURIComponent(String(s.actualDaysBeforeReturn))}`,
    `ew=${encodeURIComponent(String(s.eaeWorkdaysTaken))}`,
    `tu=${encodeURIComponent(s.employerTopUpEnabled)}`,
    `tp=${encodeURIComponent(String(s.employerTopUpPct))}`,
    `td=${encodeURIComponent(String(s.employerTopUpDays))}`
  ];
  return `#${parts.join('&')}`;
}

function parseScenarioHashStatus(rawHash) {
  if (typeof rawHash !== 'string') return { status: 'invalid', state: null, reason: 'hash-not-string' };
  const trimmed = rawHash.trim();
  if (trimmed === '' || trimmed === '#') return { status: 'empty', state: null, reason: null };
  const body = trimmed.startsWith('#') ? trimmed.slice(1) : trimmed;
  if (!body || body.startsWith('?') || body.includes('&&') || body.startsWith('&') || body.endsWith('&')) {
    return { status: 'invalid', state: null, reason: 'malformed-hash' };
  }
  const seen = new Set();
  const kv = Object.create(null);
  for (const seg of body.split('&')) {
    const eq = seg.indexOf('=');
    if (eq <= 0) return { status: 'invalid', state: null, reason: 'malformed-pair' };
    let k, v;
    try {
      k = decodeURIComponent(seg.slice(0, eq));
      v = decodeURIComponent(seg.slice(eq + 1));
    } catch {
      return { status: 'invalid', state: null, reason: 'malformed-uri-component' };
    }
    if (!HASH_KEY_SET.has(k) || seen.has(k)) return { status: 'invalid', state: null, reason: `invalid-or-duplicate-key:${k}` };
    seen.add(k);
    kv[k] = v;
  }

  const out = { ...DEFAULT_STATE };
  if (kv.lt !== undefined) { if (!VALID_LEAVE_TYPES.includes(kv.lt)) return { status: 'invalid', state: null, reason: 'invalid-lt' }; out.leaveType = kv.lt; }
  if (kv.et !== undefined) { if (!VALID_EMPLOYMENT_TYPES.includes(kv.et)) return { status: 'invalid', state: null, reason: 'invalid-et' }; out.employmentType = kv.et; }
  if (kv.sb !== undefined) { if (!VALID_SALARY_BASES.includes(kv.sb)) return { status: 'invalid', state: null, reason: 'invalid-sb' }; out.salaryBasis = kv.sb; }
  if (kv.gs !== undefined) {
    const p = parseChfRappenStrict(kv.gs, { min: 0, max: MAX_SALARY_RAPPEN });
    if (p === null) return { status: 'invalid', state: null, reason: 'invalid-gs' };
    out.grossSalaryRappen = p;
  }
  if (kv.at !== undefined) {
    if (!VALID_AHV_THRESHOLDS.includes(kv.at)) return { status: 'invalid', state: null, reason: 'invalid-at' };
    out.ahvMinMonthsThreshold = kv.at;
  }
  const boolMap = [
    ['pg', 'priorDailyAllowanceGuarantee'],
    ['ab', 'activeAtBirth'],
    ['w6', 'withinSixMonthsOfBirth'],
    ['rw', 'resumesWorkAfterLeave'],
    ['er', 'earlyReturnEnabled'],
    ['tu', 'employerTopUpEnabled']
  ];
  for (const [hk, sk] of boolMap) {
    if (kv[hk] !== undefined) {
      if (!VALID_BOOL_FLAGS.includes(kv[hk])) return { status: 'invalid', state: null, reason: `invalid-${hk}` };
      out[sk] = kv[hk];
    }
  }
  const intMap = [
    ['am', 'ahvMonthsBeforeBirth', 0, 60],
    ['wm', 'workMonthsBeforeBirth', 0, 60],
    ['hd', 'hospitalDays', 0, 180],
    ['ad', 'actualDaysBeforeReturn', 1, 154],
    ['ew', 'eaeWorkdaysTaken', 0, 10],
    ['tp', 'employerTopUpPct', 80, 100],
    ['td', 'employerTopUpDays', 0, 154]
  ];
  for (const [hk, sk, min, max] of intMap) {
    if (kv[hk] !== undefined) {
      const p = parseIntStrict(kv[hk], { min, max });
      if (p === null) return { status: 'invalid', state: null, reason: `invalid-${hk}` };
      out[sk] = p;
    }
  }

  try {
    const norm = normalizeStateRuntime(out);
    const check = computeChMutterschaft(norm);
    if (!check.ok) return { status: 'invalid', state: null, reason: check.reason || 'cross-field-invalid' };
    return { status: 'valid', state: norm, reason: null };
  } catch {
    return { status: 'invalid', state: null, reason: 'normalize-failed' };
  }
}

function parseScenarioHash(rawHash) {
  const res = parseScenarioHashStatus(rawHash);
  return res.status === 'valid' ? res.state : null;
}

function failResult(reason, errorField = null) {
  return Object.freeze({
    ok: false,
    actionsAllowed: false,
    reason: String(reason || 'invalid-input'),
    errorField,
    snapshot: null
  });
}

function computeChMutterschaft(rawInput = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(rawInput, COMPUTE_INPUT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'input'
    });
    CK.assertPlainObjectKeys(options, OPTIONS_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'options'
    });
  } catch (err) {
    return failResult(err.message || 'invalid-object-keys');
  }

  if (Object.prototype.hasOwnProperty.call(rawInput, 'grossSalaryChf') &&
      Object.prototype.hasOwnProperty.call(rawInput, 'grossSalaryRappen')) {
    return failResult('conflicting-gross-salary-fields', 'grossSalaryChf');
  }

  let evalDate = DEFAULT_EVAL_DATE;
  if (Object.prototype.hasOwnProperty.call(rawInput, 'evaluationDate') &&
      Object.prototype.hasOwnProperty.call(options, 'evaluationDate') &&
      rawInput.evaluationDate !== options.evaluationDate) {
    return failResult('conflicting-evaluation-date', 'evaluationDate');
  }
  const rawDate = Object.prototype.hasOwnProperty.call(options, 'evaluationDate')
    ? options.evaluationDate
    : (Object.prototype.hasOwnProperty.call(rawInput, 'evaluationDate') ? rawInput.evaluationDate : DEFAULT_EVAL_DATE);

  if (typeof rawDate !== 'string') return failResult('invalid-evaluation-date', 'evaluationDate');
  const parsedDate = CK.parseStrictIsoDate(rawDate);
  if (parsedDate.status !== 'ok') return failResult('invalid-evaluation-date', 'evaluationDate');
  evalDate = parsedDate.value.iso;

  const merged = { ...DEFAULT_STATE };
  for (const k of ['leaveType', 'employmentType', 'salaryBasis', 'priorDailyAllowanceGuarantee', 'ahvMinMonthsThreshold', 'activeAtBirth', 'withinSixMonthsOfBirth', 'resumesWorkAfterLeave', 'earlyReturnEnabled', 'employerTopUpEnabled']) {
    if (Object.prototype.hasOwnProperty.call(rawInput, k)) merged[k] = rawInput[k];
  }

  if (Object.prototype.hasOwnProperty.call(rawInput, 'grossSalaryChf')) {
    const p = parseChfRappenStrict(rawInput.grossSalaryChf, { min: 0, max: MAX_SALARY_RAPPEN });
    if (p === null) return failResult('invalid-gross-salary', 'grossSalaryChf');
    merged.grossSalaryRappen = p;
  } else if (Object.prototype.hasOwnProperty.call(rawInput, 'grossSalaryRappen')) {
    const v = rawInput.grossSalaryRappen;
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v > MAX_SALARY_RAPPEN) {
      return failResult('invalid-gross-salary-rappen', 'grossSalaryRappen');
    }
    merged.grossSalaryRappen = v;
  }

  const intSpecs = [
    ['ahvMonthsBeforeBirth', 0, 60],
    ['workMonthsBeforeBirth', 0, 60],
    ['hospitalDays', 0, 180],
    ['actualDaysBeforeReturn', 1, 154],
    ['eaeWorkdaysTaken', 0, 10],
    ['employerTopUpPct', 80, 100],
    ['employerTopUpDays', 0, 154]
  ];
  for (const [k, min, max] of intSpecs) {
    if (!Object.prototype.hasOwnProperty.call(rawInput, k)) continue;
    const rawV = rawInput[k];
    if (typeof rawV === 'number') {
      if (!Number.isSafeInteger(rawV) || rawV < min || rawV > max) {
        return failResult(`invalid-${k}`, k);
      }
      merged[k] = rawV;
    } else if (typeof rawV === 'string') {
      const p = parseIntStrict(rawV, { min, max });
      if (p === null) return failResult(`invalid-${k}`, k);
      merged[k] = p;
    } else {
      return failResult(`invalid-${k}`, k);
    }
  }

  let norm;
  try {
    norm = normalizeStateRuntime(merged);
  } catch (err) {
    return failResult(err.message || 'invalid-state');
  }

  // P1-02: Prior daily-allowance guarantee gate FIRST (before early-return / top-up cross-field checks)
  const engineInputs = {
    leaveType: norm.leaveType,
    employmentType: norm.employmentType,
    salaryBasis: norm.salaryBasis,
    grossSalaryChf: formatRappenForInput(norm.grossSalaryRappen),
    priorDailyAllowanceGuarantee: norm.priorDailyAllowanceGuarantee,
    ahvMonthsBeforeBirth: String(norm.ahvMonthsBeforeBirth),
    ahvMinMonthsThreshold: norm.ahvMinMonthsThreshold,
    workMonthsBeforeBirth: String(norm.workMonthsBeforeBirth),
    activeAtBirth: norm.activeAtBirth,
    withinSixMonthsOfBirth: norm.withinSixMonthsOfBirth,
    hospitalDays: String(norm.hospitalDays),
    resumesWorkAfterLeave: norm.resumesWorkAfterLeave,
    earlyReturnEnabled: norm.earlyReturnEnabled,
    actualDaysBeforeReturn: String(norm.actualDaysBeforeReturn),
    eaeWorkdaysTaken: String(norm.eaeWorkdaysTaken),
    employerTopUpEnabled: norm.employerTopUpEnabled,
    employerTopUpPct: String(norm.employerTopUpPct),
    employerTopUpDays: String(norm.employerTopUpDays)
  };

  if (norm.priorDailyAllowanceGuarantee === '1') {
    const evPrior = kitEngine.evaluate(engineInputs, { evaluationDate: evalDate });
    if (evPrior.status !== 'ok') {
      return failResult(evPrior.reason || 'engine-failed', evPrior.errorField || null);
    }
    const retractedOutputs = Object.freeze({
      priorAllowanceRetracted: true,
      eligible: false,
      dailyIncomeCeilChf: null,
      dailyEoRappen: null,
      hospitalExtensionDays: null,
      weekendBonusDays: null,
      fullStatutoryDays: null,
      paidDays: null,
      eoGrossRappen: null,
      eoAhvIvEoRappen: null,
      eoAlvRappen: null,
      eoDeductionsRappen: null,
      eoNetRappen: null,
      employerTopUpGrossRappen: null,
      combinedGrossRappen: null,
      combinedAhvIvEoRappen: null,
      combinedAlvRappen: null,
      combinedDeductionsRappen: null,
      combinedNetRappen: null
    });
    const retractedSnapshot = Object.freeze({
      revision: evPrior.snapshot.revision,
      ruleSetId: evPrior.snapshot.ruleSetId,
      evaluationDate: evPrior.snapshot.evaluationDate,
      evaluationDateSource: evPrior.snapshot.evaluationDateSource,
      engineVersion: evPrior.snapshot.engineVersion,
      validity: 'retracted',
      reviewNotice: evPrior.snapshot.reviewNotice,
      outputs: retractedOutputs,
      csv: '',
      shareFragment: ''
    });
    return Object.freeze({
      ok: true,
      actionsAllowed: false,
      status: 'OUT_OF_SCOPE_PRIOR_ALLOWANCE',
      ruleSetId: evPrior.snapshot.ruleSetId,
      evaluationDate: evalDate,
      ...retractedOutputs,
      snapshot: retractedSnapshot
    });
  }

  // P1-05: Self-employed cannot combine with voluntary employer salary top-up
  if (norm.employmentType === 'self_employed' && norm.employerTopUpEnabled === '1') {
    return failResult('self-employed-employer-topup', 'employerTopUpEnabled');
  }

  // Explicit cross-field validation (mirrors descriptor.json guards with zero silent clamping!)
  const hospExtCandidate = (norm.leaveType === 'mse' && norm.hospitalDays >= 14 && norm.resumesWorkAfterLeave === '1')
    ? Math.min(norm.hospitalDays, 56)
    : 0;
  const mseFullDaysCandidate = 98 + hospExtCandidate;
  if (norm.leaveType === 'mse' && norm.earlyReturnEnabled === '1' && norm.actualDaysBeforeReturn > mseFullDaysCandidate) {
    return failResult('early-return-exceeds-full-days', 'actualDaysBeforeReturn');
  }

  const eligibleCandidate =
    norm.ahvMonthsBeforeBirth >= Number(norm.ahvMinMonthsThreshold) &&
    norm.workMonthsBeforeBirth >= 5 &&
    norm.activeAtBirth === '1' &&
    (norm.leaveType === 'mse' || norm.withinSixMonthsOfBirth === '1');
  const paidDaysCandidate = !eligibleCandidate ? 0 : (
    norm.leaveType === 'mse'
      ? (norm.earlyReturnEnabled === '1' ? norm.actualDaysBeforeReturn : mseFullDaysCandidate)
      : Math.min(14, norm.eaeWorkdaysTaken + 2 * Math.floor(norm.eaeWorkdaysTaken / 5))
  );
  if (norm.employerTopUpEnabled === '1' && eligibleCandidate && norm.employerTopUpDays > paidDaysCandidate) {
    return failResult('topup-days-exceed-paid-days', 'employerTopUpDays');
  }

  const ev = kitEngine.evaluate(engineInputs, { evaluationDate: evalDate });
  if (ev.status !== 'ok') {
    return failResult(ev.reason || 'engine-failed', ev.errorField || null);
  }

  const o = ev.outputs;
  const numVal = id => Number(o[id].value);
  const boolVal = id => Boolean(o[id].value);

  const priorAllowanceRetracted = boolVal('priorAllowanceRetracted');
  const eligible = boolVal('eligible');
  const status = eligible ? 'ELIGIBLE' : 'INELIGIBLE';

  return Object.freeze({
    ok: true,
    actionsAllowed: true,
    status,
    ruleSetId: ev.snapshot.ruleSetId,
    evaluationDate: evalDate,
    priorAllowanceRetracted,
    eligible,
    dailyIncomeCeilChf: numVal('dailyIncomeCeilChf'),
    dailyEoRappen: numVal('dailyEoRappen'),
    hospitalExtensionDays: numVal('hospitalExtensionDays'),
    weekendBonusDays: numVal('weekendBonusDays'),
    fullStatutoryDays: numVal('fullStatutoryDays'),
    paidDays: numVal('paidDays'),
    eoGrossRappen: numVal('eoGrossRappen'),
    eoAhvIvEoRappen: numVal('eoAhvIvEoRappen'),
    eoAlvRappen: numVal('eoAlvRappen'),
    eoDeductionsRappen: numVal('eoDeductionsRappen'),
    eoNetRappen: numVal('eoNetRappen'),
    employerTopUpGrossRappen: numVal('employerTopUpGrossRappen'),
    combinedGrossRappen: numVal('combinedGrossRappen'),
    combinedAhvIvEoRappen: numVal('combinedAhvIvEoRappen'),
    combinedAlvRappen: numVal('combinedAlvRappen'),
    combinedDeductionsRappen: numVal('combinedDeductionsRappen'),
    combinedNetRappen: numVal('combinedNetRappen'),
    snapshot: ev.snapshot
  });
}

function getActiveDraftKeys(stateObj) {
  const m = { ...DEFAULT_STATE, ...stateObj };
  const active = new Set(['grossSalaryChf', 'ahvMonthsBeforeBirth', 'workMonthsBeforeBirth']);
  if (m.leaveType === 'mse') {
    active.add('hospitalDays');
    if (m.earlyReturnEnabled === '1') active.add('actualDaysBeforeReturn');
  } else {
    active.add('eaeWorkdaysTaken');
  }
  if (m.employmentType === 'employee' && m.employerTopUpEnabled === '1') {
    active.add('employerTopUpPct');
    active.add('employerTopUpDays');
  }
  return active;
}

function evaluateRuntimeWithDrafts(stateObj = {}, draftsObj = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(stateObj, RUNTIME_STATE_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'state'
    });
    CK.assertPlainObjectKeys(draftsObj, RUNTIME_DRAFT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'drafts'
    });
  } catch (err) {
    return failResult(err.message || 'invalid-drafts');
  }

  // P2-01: Ignore hidden/irrelevant drafts (e.g., hospitalDays when switched to EAE)
  const activeKeys = getActiveDraftKeys(stateObj);
  for (const [k, rawVal] of Object.entries(draftsObj)) {
    if (typeof rawVal !== 'string') return failResult(`invalid-draft-${k}`, k);
    if (activeKeys.has(k)) return failResult(`invalid-draft-${k}`, k);
  }
  return computeChMutterschaft(stateObj, options);
}

const exported = Object.freeze({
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
});

if (isNodeCjs) {
  module.exports = exported;
}
return exported;
})();

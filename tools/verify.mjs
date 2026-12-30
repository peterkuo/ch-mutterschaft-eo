import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';
import { loadProfile } from './test-profile.mjs';

const require = createRequire(import.meta.url);
const { messages, detectLanguage, matchLanguage } = require('../locales.js');
const CK = require('../calc-kit.js');
const DESCRIPTOR = require('../calc-descriptor.js');
const {
  LAW_META,
  isLawReviewDue,
  fmtChf,
  fmtSignedChf,
  fmtChfRappen,
  fmtSignedChfRappen,
  formatRappenForInput,
  parseChfRappenStrict,
  parseIntStrict,
  normalizeStateRuntime,
  parseScenarioHash,
  parseScenarioHashStatus,
  encodeScenarioHash,
  evaluateRuntimeWithDrafts,
  computeChMutterschaft
} = require('../app.js');

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('R219 test scope is versioned, linked and confirmed', t => {
  const plan = loadProfile(process.cwd());
  assert.ok(!plan.reasons.includes('missing'), 'Restore tools/test-profile.json');
  assert.match(read('docs/HANDOFF.md'), /\]\(\.\.\/tools\/test-profile\.json\)/);
  if (plan.status !== 'planned') t.diagnostic('R219 scope pending.');
});

test('manual update instructions, static traceRuleVal = —, descriptor parity, and offline bundle invariants', () => {
  const page = read('index.html');
  assert.match(page, /<html\b[^>]*\blang="de-CH"[^>]*\bdata-region="CH"/);
  assert.match(page, /<code id="traceRuleVal"[^>]*>—<\/code>/);
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);

  const jsonDesc = JSON.parse(read('tools/calculator-kit/descriptor.json'));
  assert.deepEqual(DESCRIPTOR, jsonDesc, 'calc-descriptor.js must equal tools/calculator-kit/descriptor.json');
});

test('bilingual de-CH & en dictionary completeness and safe fallback', () => {
  assert.deepEqual(Object.keys(messages), ['de-CH', 'en']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages['de-CH'])) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], `${lang}:${field}`);
  }
  assert.equal(matchLanguage('de-CH'), 'de-CH');
  assert.equal(matchLanguage('de-DE'), 'de-CH');
  assert.equal(matchLanguage('en-US'), 'en');
  assert.equal(detectLanguage(['fr-CH']), 'de-CH');
});

test('all 32 independent-hand-calculation Oracles in tools/oracles/index.json match computeChMutterschaft and native engine exactly', () => {
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  assert.equal(oracleDoc.cases.length, 32);
  const nativeEngine = CK.createCalculatorEngine(DESCRIPTOR);
  for (const c of oracleDoc.cases) {
    assert.equal(c.origin, 'independent-hand-calculation', c.id);
    const res = computeChMutterschaft(c.input, { evaluationDate: c.evaluationDate });
    assert.equal(res.ok, true, `${c.id} should evaluate ok (got ${res.reason})`);
    assert.equal(res.ruleSetId, c.ruleVersion, `${c.id}.ruleSetId`);
    const nativeRes = nativeEngine.evaluate(c.input, { evaluationDate: c.evaluationDate });
    assert.equal(nativeRes.status, 'ok', `${c.id} native engine ok`);
    for (const [k, exp] of Object.entries(c.expected)) {
      assert.equal(String(res[k]), String(exp), `${c.id}.${k}`);
      assert.equal(String(nativeRes.outputs[k].value), String(exp), `${c.id}.native.${k}`);
    }
  }
});

test('strict API validation, cross-field contradiction rejection (adapter + native engine parity), and 15 R230 boundary probes', () => {
  const nativeEngine = CK.createCalculatorEngine(DESCRIPTOR);

  // 1. Bad grossSalaryRappen values rejected
  for (const badVal of ['600000', '6000.00', ['600000'], 60.5, null, true, NaN, -1, 50000001]) {
    const r = computeChMutterschaft({ grossSalaryRappen: badVal });
    assert.equal(r.ok, false, `should reject grossSalaryRappen=${JSON.stringify(badVal)}`);
    assert.equal(r.actionsAllowed, false);
  }
  // 2. Conflicting grossSalaryChf + grossSalaryRappen rejected
  assert.equal(computeChMutterschaft({ grossSalaryChf: '6000.00', grossSalaryRappen: 600000 }).ok, false);
  // 3. Conflicting evaluationDate rejected
  assert.equal(computeChMutterschaft({ evaluationDate: '2026-06-15' }, { evaluationDate: '2025-06-15' }).ok, false);
  assert.equal(computeChMutterschaft({ evaluationDate: '2026-06-15' }, { evaluationDate: '2026-06-15' }).ok, true);
  // 4. Unknown, undefined, non-enumerable, Symbol keys rejected
  for (const badObj of [{ foo: 1 }, { taxYear: 2026 }]) {
    assert.equal(computeChMutterschaft(badObj).ok, false);
    assert.equal(evaluateRuntimeWithDrafts(badObj, {}).ok, false);
    assert.equal(evaluateRuntimeWithDrafts({}, badObj).ok, false);
    assert.throws(() => normalizeStateRuntime(badObj), TypeError);
    assert.throws(() => encodeScenarioHash(badObj), TypeError);
  }
  assert.equal(computeChMutterschaft({ grossSalaryRappen: undefined }).ok, false);
  const nonEnum = {};
  Object.defineProperty(nonEnum, 'hospitalDays', { value: 14, enumerable: false });
  assert.equal(computeChMutterschaft(nonEnum).ok, false);
  assert.equal(computeChMutterschaft({ [Symbol('x')]: 1 }).ok, false);

  // 5–15: R230 Cross-field & statutory boundary probes (BOTH adapter and native engine!)
  // Probe 5: earlyReturnEnabled=1 & actualDaysBeforeReturn > 98 (no hospital extension) -> rejected by BOTH
  assert.equal(computeChMutterschaft({ earlyReturnEnabled: '1', actualDaysBeforeReturn: 99, hospitalDays: 0 }).reason, 'early-return-exceeds-full-days');
  assert.notEqual(nativeEngine.evaluate({ ...DESCRIPTOR.presets[0].values, earlyReturnEnabled: '1', actualDaysBeforeReturn: '99', hospitalDays: '0' }, { evaluationDate: '2026-06-15' }).status, 'ok');
  // Probe 6: earlyReturnEnabled=1 & actualDaysBeforeReturn > 126 (with 28d hospital) -> rejected by BOTH
  assert.equal(computeChMutterschaft({ earlyReturnEnabled: '1', actualDaysBeforeReturn: 127, hospitalDays: 28, resumesWorkAfterLeave: '1' }).reason, 'early-return-exceeds-full-days');
  assert.notEqual(nativeEngine.evaluate({ ...DESCRIPTOR.presets[0].values, earlyReturnEnabled: '1', actualDaysBeforeReturn: '127', hospitalDays: '28', resumesWorkAfterLeave: '1' }, { evaluationDate: '2026-06-15' }).status, 'ok');
  // Probe 7: employerTopUpEnabled=1 & employerTopUpDays > paidDays (MSE 98d) -> rejected by BOTH
  assert.equal(computeChMutterschaft({ employerTopUpEnabled: '1', employerTopUpDays: 99 }).reason, 'topup-days-exceed-paid-days');
  assert.notEqual(nativeEngine.evaluate({ ...DESCRIPTOR.presets[0].values, employerTopUpEnabled: '1', employerTopUpDays: '99' }, { evaluationDate: '2026-06-15' }).status, 'ok');
  // Probe 8: employerTopUpEnabled=1 & employerTopUpDays > paidDays (EAE 5wd = 7d) -> rejected by BOTH
  assert.equal(computeChMutterschaft({ leaveType: 'eae', eaeWorkdaysTaken: 5, employerTopUpEnabled: '1', employerTopUpDays: 8 }).reason, 'topup-days-exceed-paid-days');
  assert.notEqual(nativeEngine.evaluate({ ...DESCRIPTOR.presets[3].values, eaeWorkdaysTaken: '5', employerTopUpEnabled: '1', employerTopUpDays: '8' }, { evaluationDate: '2026-06-15' }).status, 'ok');
  // Probe 9: zero salary -> CHF 0.00 cleanly
  assert.equal(computeChMutterschaft({ grossSalaryRappen: 0 }).eoGrossRappen, 0);
  // Probe 10: BSV table 1 Rappen above whole CHF bumps by CHF 0.80/day (CHF 30.01/mo -> 1.0003/d -> ceil 2 -> CHF 1.60/d)
  assert.equal(computeChMutterschaft({ grossSalaryRappen: 3000 }).dailyEoRappen, 80);
  assert.equal(computeChMutterschaft({ grossSalaryRappen: 3001 }).dailyEoRappen, 160);
  // Probe 11: EOG Art. 16g/16m prior guarantee checked FIRST & retracts with actionsAllowed=false, null cash
  const priorRes = computeChMutterschaft({
    priorDailyAllowanceGuarantee: '1',
    grossSalaryRappen: 1000000,
    earlyReturnEnabled: '1',
    actualDaysBeforeReturn: 150
  });
  assert.equal(priorRes.ok, true);
  assert.equal(priorRes.actionsAllowed, false);
  assert.equal(priorRes.status, 'OUT_OF_SCOPE_PRIOR_ALLOWANCE');
  assert.equal(priorRes.eoGrossRappen, null);
  assert.equal(priorRes.eoNetRappen, null);
  assert.equal(priorRes.snapshot.validity, 'retracted');
  assert.equal(priorRes.snapshot.outputs.eoGrossRappen, null);
  assert.equal(priorRes.snapshot.outputs.eoNetRappen, null);
  assert.equal(priorRes.snapshot.csv, '');
  // P1-05: self_employed + employerTopUpEnabled='1' rejected by BOTH adapter and native engine
  assert.equal(computeChMutterschaft({ employmentType: 'self_employed', employerTopUpEnabled: '1' }).reason, 'self-employed-employer-topup');
  assert.notEqual(nativeEngine.evaluate({ ...DESCRIPTOR.presets[0].values, employmentType: 'self_employed', employerTopUpEnabled: '1' }, { evaluationDate: '2026-06-15' }).status, 'ok');
  // P2-01: hidden/irrelevant draft (hospitalDays when switched to EAE) does NOT block evaluation
  assert.equal(evaluateRuntimeWithDrafts({ leaveType: 'eae', eaeWorkdaysTaken: 10 }, { hospitalDays: 'bad' }).ok, true);
  assert.equal(evaluateRuntimeWithDrafts({ leaveType: 'mse' }, { hospitalDays: 'bad' }).ok, false);
  // Probe 12: EAE 10 workdays = 14 paid days, 9 workdays = 11 paid days, 1 workday = 1 paid day
  assert.equal(computeChMutterschaft({ leaveType: 'eae', eaeWorkdaysTaken: 10 }).paidDays, 14);
  assert.equal(computeChMutterschaft({ leaveType: 'eae', eaeWorkdaysTaken: 9 }).paidDays, 11);
  assert.equal(computeChMutterschaft({ leaveType: 'eae', eaeWorkdaysTaken: 1 }).paidDays, 1);
  // Probe 13: Out-of-window date rejected
  assert.equal(computeChMutterschaft({}, { evaluationDate: '2027-01-01' }).ok, false);
  assert.equal(computeChMutterschaft({}, { evaluationDate: '2024-12-31' }).ok, false);
  // Probe 14: Exact BigInt CHF formatters
  assert.equal(fmtChfRappen(1568000), "CHF 15'680.00");
  assert.equal(fmtSignedChfRappen(-100352), "−CHF 1'003.52");
  assert.equal(fmtChf(220), 'CHF 220.00');
  assert.equal(fmtSignedChf(10.5), '+CHF 10.50');
  assert.equal(formatRappenForInput(600000), '6000.00');
  // Probe 15: Strict number parsers reject grouping/decimals where disallowed
  assert.equal(parseChfRappenStrict('6000.00'), 600000);
  assert.equal(parseChfRappenStrict("6'000.00"), null);
  assert.equal(parseIntStrict('14', { min: 0, max: 180 }), 14);
  assert.equal(parseIntStrict('14.5', { min: 0, max: 180 }), null);
});

test('strict scenario hash round-trip, malformed hash rejection, and empty-# recovery', () => {
  const hash = encodeScenarioHash({
    leaveType: 'mse',
    employmentType: 'employee',
    salaryBasis: 'monthly_13',
    grossSalaryRappen: 825000,
    priorDailyAllowanceGuarantee: '0',
    ahvMonthsBeforeBirth: 12,
    ahvMinMonthsThreshold: '9',
    workMonthsBeforeBirth: 12,
    activeAtBirth: '1',
    withinSixMonthsOfBirth: '1',
    hospitalDays: 28,
    resumesWorkAfterLeave: '1',
    earlyReturnEnabled: '1',
    actualDaysBeforeReturn: 110,
    eaeWorkdaysTaken: 10,
    employerTopUpEnabled: '1',
    employerTopUpPct: 100,
    employerTopUpDays: 110
  });
  const parsed = parseScenarioHashStatus(hash);
  assert.equal(parsed.status, 'valid');
  assert.equal(parsed.state.hospitalDays, 28);
  assert.equal(parsed.state.actualDaysBeforeReturn, 110);
  assert.deepEqual(parseScenarioHash(hash), parsed.state);

  assert.equal(parseScenarioHashStatus('').status, 'empty');
  assert.equal(parseScenarioHashStatus('#').status, 'empty');

  for (const bad of ['#?lt=mse', '#lt=mse&&hd=14', '#lt=mse&lt=eae', '#bogus=1', "#gs=6'000.00", '#ew=11', '#er=1&ad=100&hd=0']) {
    assert.equal(parseScenarioHashStatus(bad).status, 'invalid', `should reject ${bad}`);
    assert.equal(parseScenarioHash(bad), null);
  }
});

test('LAW_META & Europe/Zurich reviewDue boundary + directory/preview/offline/sw checks', () => {
  assert.equal(LAW_META.region, 'CH');
  assert.equal(LAW_META.timeZone, 'Europe/Zurich');
  assert.equal(LAW_META.reviewDue, '2026-11-01');
  assert.equal(isLawReviewDue(new Date('2026-10-31T22:59:00Z')), false);
  assert.equal(isLawReviewDue(new Date('2026-10-31T23:01:00Z')), true); // CET UTC+1 -> 2026-11-01 00:01!

  validateDirectoryNames(JSON.parse(read('tools/directory-names.json')));
  assert.equal(isAllowedPreviewFile('index.html'), true);
  assert.equal(isAllowedPreviewFile('calc.js'), true);
  assert.equal(isAllowedPreviewFile('../secret'), false);

  const off = read('offline.html');
  assert.equal(off, offlineHTML(), 'Rebuild offline.html with node tools/offline.mjs');
  assert.ok(fixedHTML(off, 'v001', read('LICENSE')).includes('ch-mutterschaft-eo'));

  const files = new Set();
  const selfObj = { registration: { scope: 'https://example.org/ch-mutterschaft-eo/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self: selfObj, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) {
    if (url === './offline.html' || url === './history/' || url === './LICENSE') continue;
    assert.ok(files.has(url), url);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.ok(new RegExp(`(['"\`#])${escaped}\\b`).test(scripts), `Orphan <${tag} id="${id}"> in index.html`);
  }
});

test('real app.js lifecycle: 0 writes before opt-in (incl. lang switch), QuotaExceededError rollback, 2-tab OPTIN_GEN_KEY fence & conflict banner, corrupt V2 recovery, clean share + AbortError, mid-typing preservation', async () => {
  const html = read('index.html');
  const appSrc = read('app.js');
  const calcSrc = read('calc.js');
  const kitSrc = read('calc-kit.js');
  const descSrc = read('calc-descriptor.js');
  const locSrc = read('locales.js');

  const makeTab = (sharedStore, { failQuotaKey = null, href = 'https://peterkuo.github.io/ch-mutterschaft-eo/?utm=1#lt=mse' } = {}) => {
    const nodes = new Map();
    for (const [, tag, id] of html.matchAll(/<([a-z0-9-]+)\b[^>]*\bid="([^"]+)"/gi)) {
      if (nodes.has(id)) continue;
      const listeners = new Map();
      const classes = new Set();
      const attrs = new Map();
      const node = {
        id,
        tagName: tag.toUpperCase(),
        value: '',
        textContent: '',
        innerHTML: '',
        hidden: ['storageBanner', 'errorBanner', 'validationMsg', 'policyNotice', 'dismissConflictBtn'].includes(id),
        disabled: false,
        open: false,
        dataset: {},
        style: {},
        classList: {
          add: c => classes.add(c),
          remove: c => classes.delete(c),
          toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c))),
          contains: c => classes.has(c)
        },
        setAttribute: (k, v) => attrs.set(k, String(v)),
        getAttribute: k => attrs.get(k) ?? null,
        addEventListener: (ev, fn) => {
          if (!listeners.has(ev)) listeners.set(ev, []);
          listeners.get(ev).push(fn);
        },
        dispatchEvent: ev => {
          const list = listeners.get(ev.type) || [];
          for (const fn of list) fn(ev);
        },
        click: () => {
          if (typeof node.onclick === 'function') node.onclick({ type: 'click', target: node });
          for (const fn of listeners.get('click') || []) fn({ type: 'click', target: node });
        },
        querySelector: () => null
      };
      nodes.set(id, node);
    }

    const winListeners = new Map();
    const sharedShareCalls = [];
    let quotaKeyArmed = failQuotaKey;
    const localStorageObj = {
      getItem: k => (sharedStore.has(k) ? sharedStore.get(k) : null),
      setItem: (k, v) => {
        if (quotaKeyArmed && k === quotaKeyArmed) {
          const err = new Error('QuotaExceededError');
          err.name = 'QuotaExceededError';
          throw err;
        }
        sharedStore.set(k, String(v));
      },
      removeItem: k => sharedStore.delete(k)
    };

    const urlObj = new URL(href);
    const locObj = {
      protocol: urlObj.protocol,
      origin: urlObj.origin,
      pathname: urlObj.pathname,
      search: urlObj.search,
      hash: urlObj.hash,
      get href() { return `${this.origin}${this.pathname}${this.search}${this.hash}`; }
    };

    const ctx = {
      console,
      URL,
      setTimeout,
      clearTimeout,
      RELEASE: 'v001',
      localStorage: localStorageObj,
      location: locObj,
      history: { state: null, replaceState: (_s, _t, u) => { const nu = new URL(u, locObj.origin); locObj.pathname = nu.pathname; locObj.search = nu.search; locObj.hash = nu.hash; } },
      navigator: {
        languages: ['de-CH'],
        language: 'de-CH',
        share: async payload => { sharedShareCalls.push(payload); },
        clipboard: { writeText: async () => {} }
      },
      document: {
        title: 'CH MSE/EAE',
        documentElement: { lang: 'de-CH' },
        getElementById: id => nodes.get(id) || null,
        querySelector: () => null,
        querySelectorAll: () => [],
        createElement: () => ({ setAttribute() {}, style: {}, select() {}, remove() {} }),
        body: { append() {} }
      },
      window: {
        addEventListener: (ev, fn) => {
          if (!winListeners.has(ev)) winListeners.set(ev, []);
          winListeners.get(ev).push(fn);
        },
        print: () => {}
      },
      globalThis: {}
    };
    ctx.globalThis = ctx;

    runInNewContext(locSrc, ctx);
    runInNewContext(kitSrc, ctx);
    runInNewContext(descSrc, ctx);
    runInNewContext(calcSrc, ctx);
    runInNewContext(appSrc, ctx);

    return {
      nodes,
      ctx,
      shareCalls: sharedShareCalls,
      setQuotaKey: v => { quotaKeyArmed = v; },
      fireHash: h => {
        locObj.hash = h;
        for (const fn of winListeners.get('hashchange') || []) fn({ type: 'hashchange' });
      }
    };
  };

  // 1. 0 localStorage writes before opt-in (including language switch!)
  const store1 = new Map();
  const tab1 = makeTab(store1, { href: 'https://peterkuo.github.io/ch-mutterschaft-eo/?utm=1' });
  assert.equal(store1.size, 0, '0 writes on boot before opt-in');
  tab1.nodes.get('langBtn').click();
  assert.equal(tab1.ctx.document.documentElement.lang, 'en');
  assert.equal(store1.size, 0, '0 writes on language switch before opt-in');

  // 2. Clean share URL strips BOTH search AND hash + AbortError returns silently
  const tabShare = makeTab(new Map(), { href: 'https://peterkuo.github.io/ch-mutterschaft-eo/?utm=1#lt=mse' });
  await tabShare.nodes.get('share').onclick();
  assert.equal(tabShare.shareCalls.length, 1);
  assert.equal(tabShare.shareCalls[0].url, 'https://peterkuo.github.io/ch-mutterschaft-eo/');
  tabShare.ctx.navigator.share = async () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; };
  await tabShare.nodes.get('shareBtn').onclick(); // must not throw

  // 3. Mid-typing preservation (focus + input does NOT reformat value)
  const salIn = tab1.nodes.get('grossSalaryIn');
  salIn.dispatchEvent({ type: 'focus', target: salIn });
  salIn.value = '7500.';
  salIn.dispatchEvent({ type: 'input', target: salIn });
  assert.equal(salIn.value, '7500.', 'mid-typing must not reformat');
  assert.equal(tab1.nodes.get('heroTotalOut').textContent, '—', 'invalid draft retracts derived outputs');

  // 4. P1-01: Complete atomic rollback on QuotaExceededError across ALL 4 write stages (OPTIN_KEY, OPTIN_GEN_KEY, .state.v2, .language)
  for (const failKey of ['ch-mutterschaft-eo.storageOptIn', 'ch-mutterschaft-eo.storageOptInGen', 'ch-mutterschaft-eo.state.v2', 'ch-mutterschaft-eo.language']) {
    const storeQuota = new Map([['ch-mutterschaft-eo.state.v2.lock', 'keep-lock']]);
    const tabQ = makeTab(storeQuota, { failQuotaKey: failKey, href: 'https://peterkuo.github.io/ch-mutterschaft-eo/' });
    tabQ.nodes.get('saveLocalBtn').click();
    assert.equal(storeQuota.has('ch-mutterschaft-eo.storageOptIn'), false, `rollback OPTIN_KEY when failing at ${failKey}`);
    assert.equal(storeQuota.has('ch-mutterschaft-eo.storageOptInGen'), false, `rollback OPTIN_GEN_KEY when failing at ${failKey}`);
    assert.equal(storeQuota.has('ch-mutterschaft-eo.state.v2'), false, `rollback V2 when failing at ${failKey}`);
    assert.equal(storeQuota.has('ch-mutterschaft-eo.language'), false, `rollback LANG_KEY when failing at ${failKey}`);
    assert.equal(storeQuota.get('ch-mutterschaft-eo.state.v2.lock'), 'keep-lock', `preserve lock when failing at ${failKey}`);
    assert.equal(tabQ.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false');
  }

  // 5. Real 2-tab generation-fenced opt-out & conflict banner (stale Tab A NEVER deletes Tab B's newer keys, Dismiss NEVER deletes keys, .state.v2.lock preserved)
  const store2 = new Map([['ch-mutterschaft-eo.state.v2.lock', 'lock-token']]);
  const tabA = makeTab(store2, { href: 'https://peterkuo.github.io/ch-mutterschaft-eo/' });
  const tabB = makeTab(store2, { href: 'https://peterkuo.github.io/ch-mutterschaft-eo/' });
  tabA.nodes.get('saveLocalBtn').click(); // Tab A opts in (gen A)
  const genA = store2.get('ch-mutterschaft-eo.storageOptInGen');
  assert.ok(genA);
  tabB.nodes.get('saveLocalBtn').click(); // Tab B opts in (gen B, newer!)
  const genB = store2.get('ch-mutterschaft-eo.storageOptInGen');
  assert.notEqual(genA, genB);
  tabA.nodes.get('saveLocalBtn').click(); // Stale Tab A opts out -> MUST NOT delete gen B!
  assert.equal(store2.get('ch-mutterschaft-eo.storageOptIn'), '1', 'stale tab opt-out must not delete newer tab OPTIN_KEY');
  assert.equal(store2.get('ch-mutterschaft-eo.storageOptInGen'), genB, 'stale tab opt-out must not delete newer tab OPTIN_GEN_KEY');
  assert.equal(tabA.nodes.get('storageBanner').hidden, false, 'stale tab shows conflict banner');
  assert.equal(tabA.nodes.get('dismissConflictBtn').hidden, false);
  tabA.nodes.get('dismissConflictBtn').click();
  assert.equal(tabA.nodes.get('storageBanner').hidden, true);
  assert.equal(store2.get('ch-mutterschaft-eo.storageOptInGen'), genB, 'Dismiss must never delete keys');
  assert.equal(store2.get('ch-mutterschaft-eo.state.v2.lock'), 'lock-token', '.state.v2.lock must never be deleted');

  // 6. Corrupt V2 storage recovery: normal #resetBtn NEVER clears storageCorruptError; #recoverStorageBtn clears it & preserves .state.v2.lock
  const storeCorrupt = new Map([
    ['ch-mutterschaft-eo.storageOptIn', '1'],
    ['ch-mutterschaft-eo.storageOptInGen', 'gen-corrupt'],
    ['ch-mutterschaft-eo.state.v2', '{broken-json'],
    ['ch-mutterschaft-eo.state.v2.lock', 'keep-lock']
  ]);
  const tabC = makeTab(storeCorrupt, { href: 'https://peterkuo.github.io/ch-mutterschaft-eo/' });
  assert.equal(tabC.nodes.get('storageBanner').hidden, false);
  assert.equal(tabC.nodes.get('heroTotalOut').textContent, '—');
  tabC.nodes.get('resetBtn').click();
  assert.equal(tabC.nodes.get('heroTotalOut').textContent, '—', 'normal #resetBtn must NOT clear storageCorruptError');
  tabC.nodes.get('recoverStorageBtn').click();
  assert.equal(tabC.nodes.get('storageBanner').hidden, true);
  assert.equal(tabC.nodes.get('heroTotalOut').textContent, "CHF 14'676.48");
  assert.equal(storeCorrupt.get('ch-mutterschaft-eo.state.v2.lock'), 'keep-lock', '.state.v2.lock preserved on recovery');

  // 7. P1-03: 2-tab generation-fenced corrupt recovery & clearSavedBtn (stale Tab A NEVER deletes Tab B's newer active generation!)
  const storeCorrupt2 = new Map([
    ['ch-mutterschaft-eo.storageOptIn', '1'],
    ['ch-mutterschaft-eo.storageOptInGen', 'gen-old-corrupt'],
    ['ch-mutterschaft-eo.state.v2', '{broken-json']
  ]);
  const tabOldCorrupt = makeTab(storeCorrupt2, { href: 'https://peterkuo.github.io/ch-mutterschaft-eo/' });
  // Simulate Tab B already recovering & establishing a newer valid generation
  storeCorrupt2.set('ch-mutterschaft-eo.storageOptIn', '1');
  storeCorrupt2.set('ch-mutterschaft-eo.storageOptInGen', 'gen-new-valid');
  storeCorrupt2.set('ch-mutterschaft-eo.state.v2', '{"v":2}');
  tabOldCorrupt.nodes.get('recoverStorageBtn').click();
  assert.equal(storeCorrupt2.get('ch-mutterschaft-eo.storageOptInGen'), 'gen-new-valid', 'corrupt recovery must NOT delete newer active tab keys');
  assert.equal(storeCorrupt2.get('ch-mutterschaft-eo.state.v2'), '{"v":2}', 'corrupt recovery must NOT delete newer V2 state');
  assert.equal(tabOldCorrupt.nodes.get('storageBanner').hidden, false);
  assert.equal(tabOldCorrupt.nodes.get('dismissConflictBtn').hidden, false);

  // 8. P1-01 (R2): Subsequent QuotaExceededError after opt-in shows saveQuotaFailed toast on salary edit AND on reset (not overwritten by toastReset)
  const storePostQuota = new Map();
  const tabPQ = makeTab(storePostQuota, { href: 'https://peterkuo.github.io/ch-mutterschaft-eo/' });
  tabPQ.nodes.get('saveLocalBtn').click(); // initial opt-in succeeds
  const savedBefore = storePostQuota.get('ch-mutterschaft-eo.state.v2');
  assert.ok(savedBefore);
  tabPQ.setQuotaKey('ch-mutterschaft-eo.state.v2'); // arm quota failure for subsequent writes
  const pqSal = tabPQ.nodes.get('grossSalaryIn');
  pqSal.dispatchEvent({ type: 'focus', target: pqSal });
  pqSal.value = '7000.00';
  pqSal.dispatchEvent({ type: 'input', target: pqSal });
  assert.equal(storePostQuota.get('ch-mutterschaft-eo.state.v2'), savedBefore, 'stale V2 remains unchanged on quota failure');
  assert.equal(tabPQ.nodes.get('toastText').textContent, messages['de-CH'].saveQuotaFailed, 'subsequent edit shows saveQuotaFailed toast');
  tabPQ.nodes.get('toastText').textContent = '';
  tabPQ.nodes.get('resetBtn').click();
  assert.equal(tabPQ.nodes.get('toastText').textContent, messages['de-CH'].saveQuotaFailed, 'reset preserves saveQuotaFailed toast instead of overwriting with toastReset');
});

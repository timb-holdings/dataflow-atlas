// Records retention and disposition, data subject requests and the fuller record
// of processing, added to the Data Flow Atlas's engine from outside it. The engine
// (atlas.generated.js) is vendored and never edited, so this layer extends it
// the way the React sheets reach it: through the A object. It adds four lists to
// the register (schedule, holds, dispositions, dsars), their record kinds and
// forms, and their findings, which join the engine's in one numbered list.
//
// Deadlines for rights requests follow the regime the request falls under:
//   GDPR and UK GDPR, Art. 12(3): one month from receipt, extendable by two more.
//   CCPA/CPRA regulations, 11 CCR 7021 and 7026: know, delete and correct in 45
//     calendar days, extendable once by 45 (90 in all), acknowledged within 10
//     business days; opt-out of sale or sharing and limit use within 15 business days.
//   HIPAA, 45 CFR 164.524: access in 30 days plus one 30-day extension, and 15 days
//     plus one 30-day extension for requests received from the final rule's
//     compliance date (91 FR 74848, Nov. 19, 2026: compliance by July 19, 2027).
//     Amendment, 164.526: 60 days plus 30.
import type { Atlas } from './atlas.generated';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

export const RX_LISTS: [string, string, string][] = [['schedule', 'rs', 'Retention series'], ['holds', 'lh', 'Legal hold'], ['dispositions', 'ds', 'Disposition'], ['dsars', 'dsr', 'Rights request']];
export const DISPOSITIONS = ['Destroy', 'Delete', 'Anonymise', 'Archive', 'Transfer', 'Review'];
export const TRIGGERS = ['Creation', 'Last activity', 'End of relationship', 'End of employment', 'Account closure', 'Contract end', 'End of financial year', 'Event'];
export const METHODS = ['Clear', 'Purge', 'Destroy', 'Cryptographic erase', 'Anonymise', 'Archive transfer'];
export const DSR_TYPES = ['Access', 'Erasure', 'Rectification', 'Portability', 'Restriction', 'Objection', 'Opt-out of sale or sharing', 'Limit use of sensitive data'];
export const REGIMES = ['GDPR', 'UK GDPR', 'CCPA/CPRA', 'HIPAA', 'Other'];
export const DSR_STATUS = ['Received', 'Verifying', 'In progress', 'Completed', 'Refused', 'Withdrawn'];
export const CLOSED = ['Completed', 'Refused', 'Withdrawn'];
export const HIPAA_15_FROM = '2027-07-19';
const RIGHTS = 'Data subject rights';
const DOWN1: Record<string, string> = { P1: 'High', P2: 'Medium', P3: 'Low', P4: 'Low' };
const RX_META: Record<string, number> = { dispositionCycleMonths: 12, holdReviewMonths: 24, dsarDefaultDays: 30, dsarWarnDays: 7 };
const RX_THRESHOLDS: [string, string, string][] = [['dispositionCycleMonths', 'Disposition cycle, months', 'how often each series is disposed of'],
  ['holdReviewMonths', 'Legal hold review, months', 'flag holds open longer'], ['dsarDefaultDays', 'Other requests, days', 'deadline where no regime applies'], ['dsarWarnDays', 'Requests due soon, days', 'warn this close to the deadline']];

/** the clock a rights request runs on */
export type Clock = { base: string; ext: string | null; due: string; ack: string | null; rule: string };

const arr = (v: unknown) => Array.isArray(v) ? v.map(String) : typeof v === 'string' && v ? v.split(/[;,]/).map(s => s.trim()).filter(Boolean) : [];
const isoOf = (d: Date) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const parse = (s: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
export function addDays(s: string, n: number) { const d = parse(s); if (!d) return ''; d.setDate(d.getDate() + n); return isoOf(d); }
/** n business days after s, Monday to Friday; public holidays are not counted out */
export function addBiz(s: string, n: number) { const d = parse(s); if (!d) return ''; let k = 0; while (k < n) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w !== 0 && w !== 6) k++; } return isoOf(d); }
export function addMonthsIso(s: string, n: number) {
  const d = parse(s); if (!d) return '';
  const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last));
  return isoOf(d);
}

/** the deadline for a request: received date, regime and type decide it */
export function clockFor(r: Any, defDays = 30): Clock {
  const rec = r.received || '', reg = REGIMES.indexOf(r.regime) >= 0 ? r.regime : 'Other', t = r.type || '';
  let base = '', ext: string | null = null, ack: string | null = null, rule = '';
  if (!rec) return { base: '', ext: null, due: '', ack: null, rule: 'No received date' };
  if (reg === 'GDPR' || reg === 'UK GDPR') { base = addMonthsIso(rec, 1); ext = addMonthsIso(rec, 3); rule = 'One month, extendable by two more (Art. 12(3))'; }
  else if (reg === 'CCPA/CPRA') {
    if (t === 'Opt-out of sale or sharing' || t === 'Limit use of sensitive data') { base = addBiz(rec, 15); rule = '15 business days, no extension'; }
    else { base = addDays(rec, 45); ext = addDays(rec, 90); ack = addBiz(rec, 10); rule = '45 days, extendable once by 45; acknowledge within 10 business days'; }
  } else if (reg === 'HIPAA') {
    if (t === 'Rectification') { base = addDays(rec, 60); ext = addDays(rec, 90); rule = 'Amendment: 60 days plus one 30-day extension (164.526)'; }
    else if (t === 'Access' || t === 'Portability') {
      const n = rec >= HIPAA_15_FROM ? 15 : 30; base = addDays(rec, n); ext = addDays(base, 30);
      rule = n + ' days plus one 30-day extension (164.524)' + (n === 30 ? '; 15 days for requests received from ' + HIPAA_15_FROM : '');
    } else { base = addDays(rec, defDays); rule = 'Not a timed HIPAA right; ' + defDays + ' days set in Settings'; }
  } else { base = addDays(rec, defDays); rule = defDays + ' days, set in Settings'; }
  return { base, ext, due: r.extended && ext ? ext : base, ack, rule };
}

/** extend a freshly created Data Flow Atlas engine; returns the same object */
export function extendRecords(A: Atlas): Atlas {
  if (A.__rx) return A;
  A.__rx = true;
  const today = () => A.isoToday() as string;
  const base = {
    findings: A.findings, kindOf: A.kindOf, anyObj: A.anyObj, nameOf: A.nameOf, label: A.label, normalise: A.normalise, referencesTo: A.referencesTo,
    removeRecord: A.removeRecord, kpiData: A.kpiData, ropaRow: A.ropaRow, findingsCSV: A.findingsCSV, validate: A.validate
  };
  const DB = () => A.DB;

  /* the engine's own tables learn the new lists and kinds */
  RX_LISTS.forEach(([list, kind, name]) => {
    if (A.LISTS.indexOf(list) < 0) A.LISTS.push(list);
    A.KIND_LIST[kind] = list; A.KIND_NAME[kind] = name; A.CSV_KIND_NAME[kind] = list;
    if (!A.DIFF_KINDS.some((d: Any) => d[0] === list)) A.DIFF_KINDS.push([list, name]);
  });
  if (A.CATS.indexOf(RIGHTS) < 0) A.CATS.push(RIGHTS);
  Object.keys(RX_META).forEach(k => { if (A.DEF_META[k] == null) A.DEF_META[k] = RX_META[k]; });
  RX_THRESHOLDS.forEach(t => { if (!A.THRESHOLDS.some((x: Any) => x[0] === t[0])) A.THRESHOLDS.push(t); });
  Object.assign(A.KIND_PREFIX, { rs: ['RS-', 2], lh: ['LH-', 2], ds: ['DS-', 3], dsr: ['DSR-', 3] });
  Object.assign(A.NEW_DEFAULTS, {
    rs: { categories: [], trigger: 'Creation', disposition: 'Destroy' }, lh: { categories: [], systems: [], opened: today() },
    ds: { date: today(), action: 'Destroy' }, dsr: { received: today(), status: 'Received', regime: 'GDPR', type: 'Access', searched: [] }
  });
  const sysItems = () => DB().systems.map((s: Any) => [s.id, A.esc(s.id + ' ' + s.name) + ' <em>' + A.esc((s.type || '') + (s.jurisdiction ? ' · ' + s.jurisdiction : '')) + '</em>']);
  const rsOpts = () => [['', '(none)']].concat(DB().schedule.map((r: Any) => [r.id, r.id + ' ' + r.name]));
  const subjOpts = () => [['', '(not known)']].concat(DB().subjects.map((s: string) => [s, s]));
  A.FIELDS.rs = [['id', 'ID', 'id'], ['name', 'Records series', 'text', { req: 1, wide: 2 }], ['owner', 'Records owner', 'text'], ['vital', 'Vital record', 'bool', { hint: 'needed to keep operating' }],
    ['categories', 'Data it covers', 'multi', { items: A.catItems, wide: 4 }],
    ['retainMonths', 'Keep, months', 'num', { hint: 'from the trigger' }], ['permanent', 'Keep permanently', 'bool'], ['trigger', 'Starts from', 'combo', { opts: TRIGGERS }],
    ['disposition', 'Then', 'combo', { opts: DISPOSITIONS }], ['method', 'Method', 'combo', { opts: [''].concat(METHODS), hint: 'NIST SP 800-88 for media' }],
    ['citation', 'Legal or business basis', 'text', { wide: 3, hint: 'statute, regulation, contract or business need' }], ['notes', 'Notes', 'area', { wide: 4 }]];
  A.FIELDS.lh = [['id', 'ID', 'id'], ['name', 'Matter', 'text', { req: 1, wide: 2 }], ['opened', 'In force from', 'date'], ['released', 'Released', 'date', { hint: 'blank while in force' }],
    ['custodian', 'Custodian', 'text', { hint: 'who keeps the data' }], ['counsel', 'Counsel', 'text'],
    ['categories', 'Data it covers', 'multi', { items: A.catItems, wide: 4 }], ['systems', 'Systems it covers', 'multi', { items: sysItems, wide: 4 }], ['notes', 'Notes', 'area', { wide: 4 }]];
  A.FIELDS.ds = [['id', 'ID', 'id'], ['date', 'Disposed on', 'date'], ['name', 'What was disposed', 'text', { req: 1, wide: 2 }], ['series', 'Records series', 'ref', { opts: rsOpts, wide: 2 }],
    ['system', 'System', 'ref', { opts: () => A.sysOpts(), wide: 2 }], ['action', 'Action', 'combo', { opts: DISPOSITIONS }], ['method', 'Method', 'combo', { opts: [''].concat(METHODS) }],
    ['records', 'Records or items', 'num'], ['approvedBy', 'Approved by', 'text'], ['vendor', 'Carried out by', 'ref', { opts: () => A.vendorOpts(), hint: 'a vendor, if not you' }],
    ['evidence', 'Evidence', 'text', { wide: 3, hint: 'certificate, ticket or log reference' }], ['notes', 'Notes', 'area', { wide: 4 }]];
  A.FIELDS.dsr = [['id', 'ID', 'id'], ['name', 'Reference', 'text', { req: 1, hint: 'case or ticket number, not the person\'s name' }], ['received', 'Received', 'date'],
    ['regime', 'Regime', 'combo', { opts: REGIMES, hint: 'sets the deadline' }], ['type', 'Request', 'combo', { opts: DSR_TYPES }], ['subject', 'Subject group', 'ref', { opts: subjOpts }],
    ['status', 'Status', 'sel', { opts: DSR_STATUS }], ['acknowledged', 'Acknowledged', 'date'], ['verified', 'Identity verified', 'date'],
    ['extended', 'Extended', 'bool', { hint: 'notice sent in time' }], ['extReason', 'Why extended', 'text', { wide: 2 }], ['completed', 'Closed on', 'date'],
    ['searched', 'Systems searched', 'multi', { items: sysItems, wide: 4 }], ['notes', 'Notes', 'area', { wide: 4, hint: 'no personal data about the requester' }]];

  /* the new lists, always present and in shape */
  const own = (db: Any) => {
    if (!db) return db;
    RX_LISTS.forEach(([l]) => { if (!Array.isArray(db[l])) db[l] = []; db[l] = db[l].filter((x: Any) => x && typeof x === 'object' && x.id); });
    db.schedule.forEach((r: Any) => { r.categories = arr(r.categories); r.retainMonths = A.num(r.retainMonths); r.permanent = !!r.permanent; r.vital = !!r.vital; });
    db.holds.forEach((h: Any) => { h.categories = arr(h.categories); h.systems = arr(h.systems); });
    db.dispositions.forEach((d: Any) => { d.records = A.num(d.records); });
    db.dsars.forEach((r: Any) => { r.searched = arr(r.searched); r.extended = !!r.extended; r.status = r.status || 'Received'; });
    Object.keys(RX_META).forEach(k => { if (db.meta && A.num(db.meta[k]) == null) db.meta[k] = RX_META[k]; });
    return db;
  };
  A.normalise = (db: Any) => own(base.normalise(db));
  // through the extended normalise again, so meta keys fall in the order any later load gives them
  // and a register read back for the base compares equal to the one on screen
  A.DB = A.normalise(A.DB); if (A.BASE) A.BASE = A.normalise(A.BASE);

  /* lookups */
  const idx = () => A.memo('rx:idx', () => { const o: Record<string, Any> = {}; RX_LISTS.forEach(([l, k]) => (DB()[l] || []).forEach((x: Any) => { o[x.id] = { kind: k, o: x }; })); return o; });
  A.kindOf = (id: string) => base.kindOf(id) || (id && idx()[id] ? idx()[id].kind : null);
  A.anyObj = (id: string) => base.anyObj(id) || (id && idx()[id] ? idx()[id].o : null);
  A.nameOf = (id: string) => base.kindOf(id) ? base.nameOf(id) : idx()[id] ? idx()[id].o.name || id : id;
  A.label = (id: string) => A.anyObj(id) ? id + ' ' + A.nameOf(id) : id;
  const series = (id: string) => (idx()[id] || {}).kind === 'rs' ? idx()[id].o : null;
  A.rxSeries = series;
  const inForce = (h: Any, on?: string) => { const d = on || today(); return (!h.opened || h.opened <= d) && (!h.released || h.released >= d); };
  A.rxInForce = inForce;
  /** does hold h cover data category c in system s (either may be blank) */
  const covers = (h: Any, s: string | null, c: string | null) => {
    const hs = h.systems || [], hc = h.categories || [];
    if (!hs.length && !hc.length) return false;
    return (!hs.length || !s || hs.indexOf(s) >= 0) && (!hc.length || !c || hc.indexOf(c) >= 0);
  };
  A.rxCovers = covers;
  const holdsOn = (s: string | null, c: string | null) => DB().holds.filter((h: Any) => inForce(h) && covers(h, s, c));
  A.rxHoldsOn = holdsOn;
  /** the series that govern a category, longest first */
  const seriesFor = (c: string) => A.memo('rx:sf:' + c, () => DB().schedule.filter((r: Any) => (r.categories || []).indexOf(c) >= 0)
    .sort((a: Any, b: Any) => (b.permanent ? 1e9 : b.retainMonths || 0) - (a.permanent ? 1e9 : a.retainMonths || 0)));
  A.rxSeriesFor = seriesFor;
  const period = (r: Any) => r.permanent ? 'Permanent' : r.retainMonths != null ? A.months(r.retainMonths) : 'No period';
  A.rxPeriod = period;
  const storing = (c: string) => A.catHolders(c).filter((s: string) => A.sys(s) && A.storesData(A.sys(s)));
  /** where a series applies: each storing system holding its data, with what it keeps against the schedule */
  const applies = (r: Any) => A.memo('rx:ap:' + r.id, () => {
    const o: Record<string, string[]> = {};
    (r.categories || []).forEach((c: string) => { if (A.cat(c)) storing(c).forEach((s: string) => { (o[s] = o[s] || []).push(c); }); });
    return Object.keys(o).sort().map(s => {
      const S = A.sys(s), keep = S.retentionMonths, held = holdsOn(s, null).filter((h: Any) => o[s].some(c => covers(h, s, c)));
      const state = held.length ? 'On hold' : keep == null ? 'Not recorded' : keep === 0 ? 'Not kept' : r.permanent ? 'Short of the schedule' : r.retainMonths == null ? 'No period'
        : keep > r.retainMonths ? 'Over' : keep < r.retainMonths ? 'Short of the schedule' : 'Matches';
      return { sys: s, cats: o[s], keep, state, holds: held.map((h: Any) => h.id) };
    });
  });
  A.rxApplies = applies;
  const lastDisposal = (r: Any) => DB().dispositions.filter((d: Any) => d.series === r.id && d.date).map((d: Any) => d.date).sort().pop() || '';
  const cycle = () => A.num(DB().meta.dispositionCycleMonths) || 12;
  /** a series's disposition status: when it was last run and when it is next due */
  const dispState = (r: Any) => A.memo('rx:dsp:' + r.id, () => {
    const last = lastDisposal(r), live = applies(r).length > 0;
    if (r.permanent || r.disposition === 'Review' || r.retainMonths == null) return { last, due: '', state: r.permanent ? 'Kept permanently' : r.retainMonths == null ? 'No period' : 'Reviewed, not disposed' };
    if (!live) return { last, due: '', state: 'Not held anywhere' };
    const cats = r.categories || [];
    if (cats.length && cats.every((c: string) => holdsOn(null, c).length)) return { last, due: '', state: 'Suspended by legal hold' };
    if (!last) return { last, due: '', state: 'Never recorded' };
    const due = addMonthsIso(last, cycle());
    return { last, due, state: due < today() ? 'Overdue' : 'Current' };
  });
  A.rxDispState = dispState;
  /** where to look and what stands in the way, for one rights request */
  const plan = (r: Any) => A.memo('rx:plan:' + r.id, () => {
    const cats: string[] = (r.subject ? A.subjectCats(r.subject) : DB().categories.filter((c: Any) => A.personal(A.catTier(c))).map((c: Any) => c.id)).filter((c: string) => A.cat(c));
    const systems: string[] = A.uniq(([] as Any[]).concat(...cats.map(storing))).sort();
    const vendors: string[] = A.uniq(systems.map((s: string) => A.vendorOfSys(s)).filter(Boolean)).sort();
    const holds: string[] = A.uniq(([] as Any[]).concat(...systems.map(s => cats.filter(c => (A.held(s) || []).indexOf(c) >= 0).flatMap(c => holdsOn(s, c).map((h: Any) => h.id))))).sort();
    const keep: string[] = A.uniq(([] as Any[]).concat(...cats.map(c => seriesFor(c).filter((x: Any) => x.permanent || x.retainMonths).map((x: Any) => x.id)))).sort();
    const missed = systems.filter(s => (r.searched || []).indexOf(s) < 0);
    return { cats, systems, vendors, holds, keep, missed };
  });
  A.rxPlan = plan;
  const clock = (r: Any) => clockFor(r, A.num(DB().meta.dsarDefaultDays) || 30);
  A.rxClock = clock;
  A.rxOpen = (r: Any) => CLOSED.indexOf(r.status) < 0;

  /* findings: the engine's and these, in one list */
  const extra = () => {
    const F: Any[] = [], m = DB().meta, t0 = today();
    const add = (code: string, sev: string, cat: string, id: string, title: string, detail: string, sheet: string, x?: string) =>
      F.push({ code, key: code + '|' + (id || '') + (x ? '|' + x : ''), sev, cat, id, title, detail: detail || '', sheet: sheet || '' });
    const tierOfCats = (cs: string[]) => A.bestTier(cs.map((c: string) => A.catTier(A.cat(c))).filter(Boolean));
    const sched = DB().schedule;
    /* the schedule */
    if (!sched.length && DB().categories.some((c: Any) => A.personal(A.catTier(c)) && storing(c.id).length))
      add('rs-none', 'Medium', 'Retention', '', 'No records retention schedule', 'Personal data is kept but no records series says how long, from when, or what happens at the end. Add retention series on Sheet 08.', 'records');
    else DB().categories.forEach((c: Any) => {
      const t = A.catTier(c);
      if (A.personal(t) && storing(c.id).length && !seriesFor(c.id).length) add('rs-none', DOWN1[t] || 'Low', 'Retention', c.id, 'Not on the retention schedule', 'Held in ' + A.plural(storing(c.id).length, 'system') + ' with no records series to say when it goes.', 'records');
    });
    sched.forEach((r: Any) => {
      const t = tierOfCats(r.categories || []);
      if (!(r.categories || []).length) add('rs-scope', 'Low', 'Retention', r.id, 'Series covers no data categories', 'Tick the categories it governs so systems can be checked against it.', 'records');
      if (!r.permanent && r.retainMonths == null) add('rs-period', 'Medium', 'Retention', r.id, 'No retention period', 'Set a period in months, or tick Keep permanently.', 'records');
      if (!r.citation) add('rs-cite', 'Low', 'Retention', r.id, 'No legal or business basis cited', 'Record the statute, regulation, contract or business need that sets the period.', 'records');
      if (!r.owner) add('rs-owner', 'Low', 'Retention', r.id, 'No records owner', '', 'records');
      (r.categories || []).forEach((c: string) => {
        const C = A.cat(c); if (!C) { add('rs-ref', 'Low', 'Data quality', r.id, 'Unknown data category ' + c, '', 'records', c); return; }
        if (C.retentionMonths != null && (r.permanent || (r.retainMonths != null && r.retainMonths > C.retentionMonths)))
          add('rs-policy', 'Medium', 'Retention', r.id, 'Schedule keeps ' + C.name + ' longer than the privacy limit', 'The series keeps it ' + period(r).toLowerCase() + '; the category allows ' + A.months(C.retentionMonths) + '. One of the two needs to change, or the longer period needs a recorded legal basis.', 'records', c);
      });
      applies(r).forEach((a: Any) => {
        const S = A.sys(a.sys);
        if (a.state === 'Over') add('rs-over', DOWN1[t || 'P3'] || 'Low', 'Retention', a.sys, 'Keeps ' + r.name + ' records longer than the schedule', S.name + ' keeps data ' + A.months(a.keep) + '; ' + r.id + ' says ' + A.months(r.retainMonths) + ' from ' + (r.trigger || 'creation').toLowerCase() + ', then ' + (r.disposition || 'destroy').toLowerCase() + '. Covers ' + a.cats.join(', ') + '.', 'records', r.id);
        if (a.state === 'Short of the schedule') add('rs-under', 'Medium', 'Retention', a.sys, 'Deletes ' + r.name + ' records before the schedule allows', S.name + ' keeps data ' + A.months(a.keep) + '; ' + r.id + ' needs ' + period(r).toLowerCase() + (r.citation ? ' (' + r.citation + ')' : '') + '. Covers ' + a.cats.join(', ') + '.', 'records', r.id);
      });
      const D = dispState(r);
      if (D.state === 'Never recorded') add('ds-due', 'Medium', 'Retention', r.id, 'No disposition recorded', 'The schedule says ' + (r.disposition || 'destroy').toLowerCase() + ' after ' + period(r).toLowerCase() + ', and ' + A.plural(applies(r).length, 'system') + ' hold the data. Record each disposition run on Sheet 08.', 'records');
      if (D.state === 'Overdue') add('ds-due', 'Medium', 'Retention', r.id, 'Disposition overdue', 'Last run ' + A.fmtD(D.last) + '; the cycle is every ' + A.plural(cycle(), 'month') + ', so it was due ' + A.fmtD(D.due) + '.', 'records');
    });
    /* legal holds */
    const review = A.num(m.holdReviewMonths) || 24;
    DB().holds.forEach((h: Any) => {
      const live = inForce(h);
      if (!(h.categories || []).length && !(h.systems || []).length) add('lh-scope', live ? 'Medium' : 'Low', 'Retention', h.id, 'Hold names no data or systems', 'Nothing can be checked against it, and disposition runs will not see it.', 'records');
      if (live && !h.custodian) add('lh-cust', 'Medium', 'Retention', h.id, 'Hold has no custodian', 'Name who keeps the data safe while the hold stands.', 'records');
      if (live && h.opened && addMonthsIso(h.opened, review) < t0) add('lh-review', 'Low', 'Retention', h.id, 'Hold in force for more than ' + A.plural(review, 'month'), 'In force since ' + A.fmtD(h.opened) + '. Confirm with counsel that the matter is still live; release it when it is not.', 'records');
      if (h.released && h.opened && h.released < h.opened) add('lh-dates', 'Low', 'Data quality', h.id, 'Released before it was opened', '', 'records');
    });
    /* the disposition log */
    DB().dispositions.forEach((d: Any) => {
      const r = series(d.series), cats: string[] = r ? r.categories || [] : (d.system ? A.held(d.system) : []);
      if (d.series && !r) add('ds-ref', 'Low', 'Data quality', d.id, 'Unknown records series ' + d.series, '', 'records');
      if (d.system && !A.sys(d.system)) add('ds-ref', 'Low', 'Data quality', d.id, 'Unknown system ' + d.system, '', 'records', 'sys');
      if (!d.date) add('ds-date', 'Medium', 'Data quality', d.id, 'No disposal date', '', 'records');
      if (!d.approvedBy || !d.evidence) add('ds-incomplete', 'Low', 'Retention', d.id, 'Disposition ' + (!d.approvedBy && !d.evidence ? 'not approved and without evidence' : !d.approvedBy ? 'has no approver' : 'has no evidence'), 'Record who approved it and the certificate, ticket or log that shows it was done.', 'records');
      const p1 = cats.some((c: string) => A.catTier(A.cat(c)) === 'P1');
      if (p1 && d.method === 'Clear' && (d.action === 'Destroy' || d.action === 'Delete')) add('ds-method', 'Medium', 'Retention', d.id, 'P1 data cleared, not purged or destroyed', 'NIST SP 800-88 calls for purge or destroy for the most sensitive data, and whenever the media leaves your control.', 'records');
      if (d.date) DB().holds.forEach((h: Any) => {
        if (!inForce(h, d.date)) return;
        const hit = d.system ? (cats.length ? cats.some((c: string) => covers(h, d.system, c)) : covers(h, d.system, null)) : cats.some((c: string) => covers(h, null, c));
        if (hit) add('lh-disp', 'Critical', 'Retention', d.id, 'Disposed of data under legal hold ' + h.id, 'Disposed ' + A.fmtD(d.date) + ' while ' + h.id + ' ' + h.name + ' was in force (from ' + A.fmtD(h.opened) + (h.released ? ' to ' + A.fmtD(h.released) : '') + '). Tell counsel.', 'records', h.id);
      });
    });
    /* rights requests */
    const warn = A.num(m.dsarWarnDays); const soon = warn == null ? 7 : warn;
    DB().dsars.forEach((r: Any) => {
      const K = clock(r), open = CLOSED.indexOf(r.status) < 0, P = plan(r);
      if (!r.received) { add('dsr-date', 'Medium', 'Data quality', r.id, 'No received date', 'The deadline runs from receipt; without it the request cannot be tracked.', 'dsars'); return; }
      if (r.subject && DB().subjects.indexOf(r.subject) < 0) add('dsr-ref', 'Low', 'Data quality', r.id, 'Unknown subject group ' + r.subject, '', 'dsars');
      if (open) {
        const d = A.daysTo(K.due);
        if (d != null && d < 0) add('dsr-over', 'High', RIGHTS, r.id, (r.type || 'Request') + ' overdue', 'Due ' + A.fmtD(K.due) + ' under ' + (r.regime || 'Other') + ': ' + K.rule.charAt(0).toLowerCase() + K.rule.slice(1) + '.' + (!r.extended && K.ext && K.ext >= t0 ? ' An extension runs to ' + A.fmtD(K.ext) + ' if the requester was told in time.' : ''), 'dsars');
        else if (d != null && d <= soon) add('dsr-soon', 'Low', RIGHTS, r.id, (r.type || 'Request') + ' due ' + (d === 0 ? 'today' : 'in ' + A.plural(d, 'day')), 'Due ' + A.fmtD(K.due) + ' under ' + (r.regime || 'Other') + '.', 'dsars');
        if (K.ack && !r.acknowledged && K.ack < t0) add('dsr-ack', 'Medium', RIGHTS, r.id, 'Not acknowledged within 10 business days', 'CCPA regulations need confirmation of receipt and how the request will be handled by ' + A.fmtD(K.ack) + '.', 'dsars');
        const needsId = ['Opt-out of sale or sharing', 'Limit use of sensitive data', 'Objection'].indexOf(r.type) < 0;
        if (needsId && !r.verified && addDays(r.received, 10) < t0) add('dsr-verify', 'Low', RIGHTS, r.id, 'Identity not verified after 10 days', 'The clock keeps running while identity is checked.', 'dsars');
        if (r.type === 'Erasure' && P.holds.length) add('dsr-hold', 'Medium', RIGHTS, r.id, 'Erasure request reaches data under legal hold', 'Data in ' + P.holds.join(', ') + ' cannot be erased while the hold stands; tell the requester which data is kept and why.', 'dsars');
      } else {
        if (r.completed && K.due && r.completed > K.due) add('dsr-late', 'Low', RIGHTS, r.id, 'Answered late', 'Closed ' + A.fmtD(r.completed) + '; due ' + A.fmtD(K.due) + '.', 'dsars');
        if (r.status === 'Completed' && P.missed.length && ['Access', 'Erasure', 'Portability', 'Rectification'].indexOf(r.type) >= 0)
          add('dsr-search', 'Medium', RIGHTS, r.id, 'Completed without searching every system', 'The map puts this subject group\'s data in ' + P.missed.join(', ') + ' as well.', 'dsars');
      }
      if (r.extended && !r.extReason) add('dsr-ext', 'Low', RIGHTS, r.id, 'Extended with no reason recorded', 'Each regime that allows an extension needs the requester told why.', 'dsars');
      if (r.extended && !K.ext) add('dsr-noext', 'Medium', RIGHTS, r.id, 'Extended where the rule allows none', K.rule + '.', 'dsars');
    });
    /* the record of processing, Article 30 */
    DB().activities.forEach((a: Any) => {
      const R = A.ropaRow(a);
      if (!R.flows.length) return;
      if (!a.purpose) add('ropa-purpose', 'Low', 'Accountability', a.id, 'No purpose on the record of processing', 'Article 30(1)(b). Flows may carry their own purposes, but the record names the activity\'s.', 'ropa');
      if (!R.retention) add('ropa-ret', 'Low', 'Accountability', a.id, 'No time limit for erasure', 'Article 30(1)(f). Put its data on the retention schedule, or word the rule on the activity.', 'ropa');
      if (a.role === 'Processor' && !a.controllerFor) add('ropa-ctrl', 'Medium', 'Accountability', a.id, 'Processor record names no controller', 'Article 30(2)(a): the record kept as a processor names each controller it acts for.', 'ropa');
    });
    return F;
  };
  const sortF = (a: Any, b: Any) => A.SEV_RANK[a.sev] - A.SEV_RANK[b.sev] || A.CATS.indexOf(a.cat) - A.CATS.indexOf(b.cat) || String(a.id).localeCompare(String(b.id)) || a.key.localeCompare(b.key);
  A.findings = () => A.memo('rx:find', () => {
    const acc: Record<string, Any> = {}; (DB().acceptances || []).forEach((a: Any) => { acc[a.key] = a; });
    const mine = extra().map(f => { f.ref = A.refOf(f.key); const a = acc[f.key]; if (a) { f.acc = a; f.accLive = !a.expires || a.expires >= today(); } return f; });
    const all = base.findings().concat(mine).sort(sortF);
    all.forEach((f: Any, i: number) => { f.n = 'F-' + String(i + 1).padStart(3, '0'); });
    return all;
  });
  A.activeFindings = () => A.memo('rx:afind', () => A.findings().filter((f: Any) => !f.accLive));
  A.findingsFor = (id: string) => A.memo('rx:ff:' + id, () => A.activeFindings().filter((f: Any) => f.id === id));
  A.topSev = (id: string) => { const f = A.findingsFor(id); return f.length ? f[0].sev : null; };
  A.findingsCSV = (list?: Any[]) => base.findingsCSV(list || A.findings());
  A.kpiData = () => A.memo('rx:kpi', () => {
    const K = base.kpiData(), F = A.activeFindings();
    return Object.assign({}, K, { F, ch: F.filter((f: Any) => f.sev === 'Critical' || f.sev === 'High'), acc: A.findings().length - F.length });
  });

  /* the record of processing takes its time limits from the schedule when the activity words none */
  A.ropaRow = (a: Any) => {
    const r = base.ropaRow(a);
    const rs: Any[] = A.uniq(([] as Any[]).concat(...r.cats.map((c: string) => seriesFor(c)))) as Any[];
    r.schedule = rs;
    if (!a.retention && rs.length) r.retention = rs.map((x: Any) => x.name + ': ' + period(x).toLowerCase() + (x.trigger ? ' from ' + x.trigger.toLowerCase() : '') + ', then ' + (x.disposition || 'destroy').toLowerCase()).join('; ');
    return r;
  };
  A.FIELDS.act = A.FIELDS.act.filter((f: Any) => f[0] !== 'controllerFor');
  A.FIELDS.act.splice(A.FIELDS.act.findIndex((f: Any) => f[0] === 'purpose'), 0, ['controllerFor', 'Processor for', 'text', { wide: 2, hint: 'the controller, when the role is Processor' }]);
  /** Article 30(1) items an activity's record has and lacks */
  A.rxArt30 = (a: Any) => {
    const r = A.ropaRow(a), m = DB().meta;
    return {
      a: !!((m.controllerName || m.org) && m.controllerContact), b: !!a.purpose, c: r.subjects.length > 0 && r.cats.length > 0, d: r.flows.length > 0,
      e: !r.xb.some((f: Any) => A.transfer(f).ok === false), f: !!r.retention, g: !!a.securityMeasures
    };
  };
  A.ropaCSV = () => {
    const m = DB().meta, ctl = [m.controllerName || m.org || '', m.controllerContact || '', [m.dpoName, m.dpoContact].filter(Boolean).join(', '), m.euRepresentative || ''];
    return A.toCSV([['Controller', 'Controller contact', 'DPO', 'EU or UK representative', 'Activity ID', 'Activity', 'Role', 'Processor for', 'Owner', 'Purpose', 'Lawful basis', 'Highest tier', 'Data subjects', 'Data categories', 'Special or restricted data',
      'Recipients (vendors)', 'Internal systems', 'Cross-border transfers', 'Time limit for erasure', 'Retention series', 'Security measures', 'DPIA', 'DPIA date', 'Flows']].concat(DB().activities.map((a: Any) => {
      const r = A.ropaRow(a), internal = A.uniq(([] as Any[]).concat(...r.flows.map((f: Any) => [f.from, f.to]))).filter((s: string) => A.sys(s) && !A.vendorOfSys(s));
      return ctl.concat([a.id, a.name, a.role || '', a.controllerFor || '', a.owner || '', a.purpose || '', a.lawfulBasis || '', r.tier || '', r.subjects.join('; '), r.cats.map((c: string) => A.cat(c).name).join('; '),
        r.cats.filter((c: string) => A.catTier(A.cat(c)) === 'P1').map((c: string) => A.cat(c).name).join('; '), r.vendors.map((v: string) => A.vendor(v).name).join('; '), internal.map((s: string) => A.sys(s).name).join('; '),
        r.transfers.join('; '), r.retention, r.schedule.map((x: Any) => x.id).join('; '), a.securityMeasures || '', a.dpia || '', a.dpiaDate || '', r.flows.map((f: Any) => f.id).join('; ')]);
    })));
  };
  /** the four new registers as CSV */
  A.rxCSV = (list: string) => {
    const j = (v: Any) => Array.isArray(v) ? v.join('; ') : v == null ? '' : v === true ? 'Yes' : v === false ? '' : String(v);
    if (list === 'schedule') return A.toCSV([['ID', 'Records series', 'Data categories', 'Keep', 'Starts from', 'Then', 'Method', 'Legal or business basis', 'Owner', 'Vital', 'Systems holding it', 'Last disposition', 'Disposition status', 'Notes']]
      .concat(DB().schedule.map((r: Any) => { const D = dispState(r); return [r.id, r.name, j(r.categories), period(r), r.trigger || '', r.disposition || '', r.method || '', r.citation || '', r.owner || '', j(r.vital), applies(r).map((x: Any) => x.sys).join('; '), D.last, D.state, r.notes || '']; })));
    if (list === 'holds') return A.toCSV([['ID', 'Matter', 'In force from', 'Released', 'In force today', 'Custodian', 'Counsel', 'Data categories', 'Systems', 'Notes']]
      .concat(DB().holds.map((h: Any) => [h.id, h.name, h.opened || '', h.released || '', inForce(h) ? 'Yes' : 'No', h.custodian || '', h.counsel || '', j(h.categories), j(h.systems), h.notes || ''])));
    if (list === 'dispositions') return A.toCSV([['ID', 'Disposed on', 'What was disposed', 'Records series', 'System', 'Action', 'Method', 'Records or items', 'Approved by', 'Carried out by', 'Evidence', 'Notes']]
      .concat(DB().dispositions.map((d: Any) => [d.id, d.date || '', d.name, d.series || '', d.system || '', d.action || '', d.method || '', j(d.records), d.approvedBy || '', d.vendor || '', d.evidence || '', d.notes || ''])));
    return A.toCSV([['ID', 'Reference', 'Received', 'Regime', 'Request', 'Subject group', 'Status', 'Acknowledged', 'Verified', 'Extended', 'Why extended', 'Due', 'Rule', 'Closed on', 'Systems to search', 'Systems searched', 'Vendors to tell', 'Legal holds']]
      .concat(DB().dsars.map((r: Any) => { const K = clock(r), P = plan(r); return [r.id, r.name, r.received || '', r.regime || '', r.type || '', r.subject || '', r.status || '', r.acknowledged || '', r.verified || '', j(r.extended), r.extReason || '', K.due, K.rule, r.completed || '', P.systems.join('; '), j(r.searched), P.vendors.join('; '), P.holds.join('; ')]; })));
  };

  /* a register read from JSON: the new lists are lists of records, each ID used once across the register */
  A.validate = (o: Any) => {
    const e: string[] = base.validate(o);
    if (e.length || !o || typeof o !== 'object') return e;
    const ids: Record<string, string> = {};
    ['systems', 'flows', 'categories', 'activities', 'vendors'].forEach(l => (o[l] || []).forEach((x: Any) => { if (x && x.id) ids[x.id] = l; }));
    const has = (l: string, id: string) => (o[l] || []).some((x: Any) => x && x.id === id);
    RX_LISTS.forEach(([l, , name]) => {
      if (o[l] === undefined) return;
      if (!Array.isArray(o[l])) { e.push(l + ' must be a list'); return; }
      o[l].forEach((x: Any, i: number) => {
        if (!x || typeof x !== 'object' || !x.id) { e.push(l + '[' + i + '] has no id'); return; }
        if (!A.ID_SAFE.test(String(x.id))) e.push(name + ' ID "' + String(x.id).slice(0, 40) + '" uses characters IDs cannot use');
        if (ids[x.id]) e.push('Duplicate id ' + x.id + ' (' + ids[x.id] + ' and ' + l + ')');
        ids[x.id] = l;
      });
    });
    (o.schedule || []).forEach((r: Any) => arr(r && r.categories).forEach(c => { if (!has('categories', c)) e.push(r.id + ': unknown data category ' + c); }));
    (o.holds || []).forEach((h: Any) => { arr(h && h.categories).forEach(c => { if (!has('categories', c)) e.push(h.id + ': unknown data category ' + c); }); arr(h && h.systems).forEach(sy => { if (!has('systems', sy)) e.push(h.id + ': unknown system ' + sy); }); });
    (o.dispositions || []).forEach((d: Any) => { if (d && d.series && !has('schedule', d.series)) e.push(d.id + ': unknown records series ' + d.series); });
    return e;
  };

  /* forms, references and removal know the new kinds */
  A.rxCheck = (kind: string, rec: Any) => {
    const e: string[] = [];
    if (kind === 'rs' && rec.permanent && rec.retainMonths != null) e.push('Choose a period or Keep permanently, not both.');
    if (kind === 'lh' && rec.released && rec.opened && rec.released < rec.opened) e.push('A hold cannot be released before it is in force.');
    if (kind === 'dsr') {
      if (!rec.received) e.push('Received date is required; the deadline runs from it.');
      if (rec.completed && rec.received && rec.completed < rec.received) e.push('A request cannot close before it arrives.');
      if (CLOSED.indexOf(rec.status) >= 0 && !rec.completed) e.push('Add the date it closed.');
    }
    if (kind === 'ds' && !rec.date) e.push('Add the date it was disposed of.');
    return e;
  };
  A.referencesTo = (id: string) => {
    const out: string[] = base.referencesTo(id), k = A.kindOf(id);
    if (k === 'cat') DB().schedule.concat(DB().holds).forEach((x: Any) => { if ((x.categories || []).indexOf(id) >= 0) out.push(x.id); });
    if (k === 'sys') { DB().holds.forEach((h: Any) => { if ((h.systems || []).indexOf(id) >= 0) out.push(h.id); }); DB().dispositions.forEach((d: Any) => { if (d.system === id) out.push(d.id); }); DB().dsars.forEach((r: Any) => { if ((r.searched || []).indexOf(id) >= 0) out.push(r.id); }); }
    if (k === 'rs') DB().dispositions.forEach((d: Any) => { if (d.series === id) out.push(d.id); });
    if (k === 'vendor') DB().dispositions.forEach((d: Any) => { if (d.vendor === id) out.push(d.id); });
    return A.uniq(out);
  };
  A.removeRecord = (kind: string, id: string) => {
    base.removeRecord(kind, id);
    const D = DB(), drop = (l: string[]) => (l || []).filter(x => x !== id);
    D.schedule.forEach((r: Any) => { r.categories = drop(r.categories); });
    D.holds.forEach((h: Any) => { h.categories = drop(h.categories); h.systems = drop(h.systems); });
    D.dispositions.forEach((d: Any) => { if (d.series === id) d.series = ''; if (d.system === id) d.system = ''; if (d.vendor === id) d.vendor = ''; });
    D.dsars.forEach((r: Any) => { r.searched = drop(r.searched); });
  };
  A.bust();
  return A;
}

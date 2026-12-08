// Sheets 08 and 09 of the Data Flow Atlas in The Atlas Series: records retention
// and disposition, and data subject requests, with the Article 30 additions to
// Sheet 04 and the file panel for the new records. Their engine is records.ts.
import type { ReactNode } from 'react';
import { CLOSED, HIPAA_15_FROM, REGIMES } from './records';
import { Btn, Go, Kv, Lnk, Pill, Sec, SevTag, SheetHead, SortTable, Tab, TierChip, Tiles, useAA, type Any } from './ui';

const muted = (t: ReactNode) => <span className="mono-muted">{t}</span>;
const bad = (t: ReactNode) => <span className="bad">{t}</span>;
const good = (t: ReactNode) => <span className="good">{t}</span>;
const sub = (t: ReactNode, cls = 'mono-muted') => <div className={cls}>{t}</div>;
const Page = ({ n, title, lede, children }: { n: string; title: string; lede: ReactNode; children: ReactNode }) =>
  <div className="page" style={{ maxWidth: 'none' }}><SheetHead n={n} title={title} lede={lede} />{children}</div>;

/** record IDs as chips, each with the tier of what it is */
export function IdChips({ ids, max = 8 }: { ids: string[]; max?: number }) {
  const { A, select } = useAA();
  if (!ids.length) return muted('None');
  const tiered = (i: string) => ['cat', 'sys', 'vendor'].indexOf(A.kindOf(i)) >= 0;
  const tier = (i: string) => { const k = A.kindOf(i); return k === 'cat' ? A.catTier(A.cat(i)) : k === 'sys' ? A.sysTier(i) : A.vendorRoll(i).tier; };
  return <span className="chips">{ids.slice(0, max).map(i =>
    <span className="chip" key={i} data-sel={i} data-tip={A.esc(A.label(i))} onClick={e => { e.stopPropagation(); select(i); }}>{tiered(i) ? <TierChip t={tier(i)} /> : null}<span className="nm">{i}</span></span>)}
    {ids.length > max ? <> {muted('+' + (ids.length - max))}</> : null}</span>;
}
const stateCls = (s: string) => s === 'Over' || s === 'Overdue' || s === 'Never recorded' || s === 'Short of the schedule' ? 'bad' : s === 'Matches' || s === 'Current' ? 'good' : s === 'On hold' || s === 'Suspended by legal hold' ? 'warnc' : 'mono-muted';
const Sev = ({ id }: { id: string }) => { const { A } = useAA(); const s = A.topSev(id); return s ? <SevTag s={s} /> : muted('None'); };
const sevV = (A: Any, id: string) => { const s = A.topSev(id); return s ? A.SEV_RANK[s] : 9; };

/* sheet 08: retention and disposition */
export function RecordsSheet() {
  const { A, openForm, print } = useAA();
  const { DB } = A;
  const RS = DB.schedule, H = DB.holds, D = DB.dispositions;
  const live = H.filter((h: Any) => A.rxInForce(h));
  const uncovered = DB.categories.filter((c: Any) => A.personal(A.catTier(c)) && A.catHolders(c.id).some((s: string) => A.sys(s) && A.storesData(A.sys(s))) && !A.rxSeriesFor(c.id).length);
  const rows: Any[] = []; RS.forEach((r: Any) => A.rxApplies(r).forEach((a: Any) => rows.push({ r, ...a })));
  const off = rows.filter(x => x.state === 'Over' || x.state === 'Short of the schedule');
  const due = RS.filter((r: Any) => ['Overdue', 'Never recorded'].indexOf(A.rxDispState(r).state) >= 0);
  const add = (k: string, t: string) => print ? null : <Btn cls="sm" onClick={() => openForm(k, null)}>{t}</Btn>;
  return (
    <Page n="08" title="Retention and disposition" lede={<>The records retention schedule, set against what each system keeps, the legal holds that suspend it, and the log of what has been disposed of. A series says how long its data is kept, from what trigger and what happens at the end; every system holding that data on the <Go view="map">map</Go> is checked against it. A legal hold in force stops disposal of the data it covers and takes those systems out of the over-retention check. The category limits on <Go view="protect">Sheet 05</Go> are the privacy ceiling; the schedule is the records rule, and the two must agree.</>}>
      <Tiles list={[['Series', RS.length, false, A.plural(uncovered.length, 'category', 'categories') + ' not covered'], ['Systems off schedule', A.uniq(off.map(x => x.sys)).length, off.length > 0, 'over or short'],
        ['Holds in force', live.length, false, A.plural(H.length - live.length, 'released')], ['Disposition due', due.length, due.length > 0, 'overdue or never run'], ['Dispositions logged', D.length, false, 'cycle ' + A.plural(A.num(DB.meta.dispositionCycleMonths) || 12, 'month')]]} />
      <div className="fig"><Tab n="8.1" title="Retention schedule" cap={<>One row per records series. Disposition is due one cycle after the last run (Settings). {add('rs', '+ Series')}</>} />
        <SortTable k="rs" cols={[
          ['id', 'ID', 'nw', r => r.id, r => r.id],
          ['n', 'Series', '', r => r.name, r => <><b>{r.name}</b>{sub((r.owner || 'No owner') + (r.vital ? ' · vital record' : ''), r.owner ? 'mono-muted' : 'bad')}</>],
          ['c', 'Data', '', r => (r.categories || []).length, r => <IdChips ids={r.categories || []} max={5} />],
          ['k', 'Keep', 'nw', r => r.permanent ? 1e9 : r.retainMonths == null ? -1 : r.retainMonths, r => <>{r.permanent || r.retainMonths != null ? A.rxPeriod(r) : bad('No period')}{sub('from ' + (r.trigger || 'creation').toLowerCase())}</>],
          ['d', 'Then', 'nw', r => r.disposition || '', r => <>{r.disposition || ''}{r.method ? sub(r.method) : null}</>],
          ['b', 'Basis', '', r => r.citation || '~', r => r.citation ? <span className="ev">{A.trunc(r.citation, 70)}</span> : bad('None cited')],
          ['s', 'Systems', 'r', r => A.rxApplies(r).length, r => A.rxApplies(r).length || muted('0')],
          ['l', 'Last disposed', 'nw', r => A.rxDispState(r).last || '', r => { const S = A.rxDispState(r); return <>{S.last ? A.fmtD(S.last) : muted('Never')}{sub(<span className={stateCls(S.state)}>{S.state}{S.due ? ' · due ' + A.fmtD(S.due) : ''}</span>)}</>; }],
          ['f', 'Findings', 'nw', r => sevV(A, r.id), r => <Sev id={r.id} />]]}
          rows={RS} rowAttrs={r => ({ id: r.id })} /></div>
      <div className="fig"><Tab n="8.2" title="Where the schedule applies" cap="Every system that stores a series's data, with what it keeps against the schedule. Off-schedule rows first." />
        <SortTable k="rsa" cols={[
          ['s', 'System', '', x => x.sys, x => <><Lnk id={x.sys} /> {A.sys(x.sys).name}</>],
          ['r', 'Series', '', x => x.r.id, x => <><span className="mono-muted">{x.r.id}</span> {x.r.name}</>],
          ['c', 'Data', '', x => x.cats.length, x => <IdChips ids={x.cats} max={5} />],
          ['k', 'Keeps', 'nw', x => x.keep == null ? 1e9 : x.keep, x => A.months(x.keep)],
          ['p', 'Schedule', 'nw', x => x.r.permanent ? 1e9 : x.r.retainMonths ?? -1, x => A.rxPeriod(x.r)],
          ['v', 'Verdict', 'nw', x => ['Over', 'Short of the schedule', 'Not recorded', 'On hold'].indexOf(x.state) < 0 ? 9 : ['Over', 'Short of the schedule', 'Not recorded', 'On hold'].indexOf(x.state),
            x => <><span className={stateCls(x.state)}>{x.state}</span>{x.holds.length ? sub(x.holds.join(', ')) : null}</>]]}
          rows={rows} rowAttrs={x => ({ id: x.sys, cls: x.state === 'Over' || x.state === 'Short of the schedule' ? 'hot' : '' })} def={{ k: 'v', d: 1 }} /></div>
      {uncovered.length ? <div className="fig"><Tab n="8.3" title="Personal data on no schedule" cap="Categories that are stored somewhere but belong to no series." />
        <p><IdChips ids={uncovered.map((c: Any) => c.id)} max={40} /></p></div> : null}
      <div className="fig"><Tab n="8.4" title="Legal holds" cap={<>A hold covers the data categories and systems it names; naming only one of the two covers all of the other. {add('lh', '+ Hold')}</>} />
        <SortTable k="lh" cols={[
          ['id', 'ID', 'nw', h => h.id, h => h.id],
          ['n', 'Matter', '', h => h.name, h => <><b>{h.name}</b>{h.counsel ? sub(h.counsel) : null}</>],
          ['st', 'Status', 'nw', h => A.rxInForce(h) ? 0 : 1, h => A.rxInForce(h) ? <span className="warnc">In force</span> : muted(h.released ? 'Released' : 'Not yet')],
          ['o', 'From', 'nw', h => h.opened || '', h => <>{A.fmtD(h.opened)}{h.released ? sub('to ' + A.fmtD(h.released)) : null}</>],
          ['cu', 'Custodian', '', h => h.custodian || '~', h => h.custodian || (A.rxInForce(h) ? bad('None') : '')],
          ['c', 'Data', '', h => (h.categories || []).length, h => (h.categories || []).length ? <IdChips ids={h.categories} max={5} /> : muted('All, in its systems')],
          ['s', 'Systems', '', h => (h.systems || []).length, h => (h.systems || []).length ? <IdChips ids={h.systems} max={5} /> : muted('All holding its data')],
          ['f', 'Findings', 'nw', h => sevV(A, h.id), h => <Sev id={h.id} />]]}
          rows={H} rowAttrs={h => ({ id: h.id })} def={{ k: 'st', d: 1 }} /></div>
      <div className="fig"><Tab n="8.5" title="Disposition log" cap={<>What was disposed of, when, how, on whose approval and with what evidence. A disposal dated while a hold covering its data was in force is a critical finding. {add('ds', '+ Disposition')}</>} />
        <SortTable k="ds" cols={[
          ['d', 'Date', 'nw', d => d.date || '', d => <>{A.fmtD(d.date)}{sub(d.id)}</>],
          ['n', 'What', '', d => d.name, d => <b>{d.name}</b>],
          ['r', 'Series', 'nw', d => d.series || '~', d => A.rxSeries(d.series) ? <Lnk id={d.series} /> : muted(d.series || 'None')],
          ['s', 'System', '', d => d.system || '~', d => d.system ? <><Lnk id={d.system} /> {A.sys(d.system) ? A.sys(d.system).name : ''}</> : muted('Not named')],
          ['a', 'Action', 'nw', d => d.action || '', d => <>{d.action || ''}{d.method ? sub(d.method) : null}</>],
          ['k', 'Records', 'r', d => d.records ?? -1, d => d.records != null ? Number(d.records).toLocaleString('en-US') : ''],
          ['ap', 'Approved', '', d => d.approvedBy || '~', d => d.approvedBy || bad('No approver')],
          ['e', 'Evidence', '', d => d.evidence || '~', d => d.evidence ? <span className="ev">{A.trunc(d.evidence, 50)}</span> : bad('None')],
          ['f', 'Findings', 'nw', d => sevV(A, d.id), d => <Sev id={d.id} />]]}
          rows={D} rowAttrs={d => ({ id: d.id, cls: A.findingsFor(d.id).some((f: Any) => f.code === 'lh-disp') ? 'hot' : '' })} def={{ k: 'd', d: -1 }} /></div>
    </Page>);
}

/* sheet 09: data subject requests */
export function DsarSheet() {
  const { A, openForm, print } = useAA();
  const { DB } = A;
  const R = DB.dsars, open = R.filter(A.rxOpen), t0 = A.isoToday();
  const over = open.filter((r: Any) => { const K = A.rxClock(r); return K.due && K.due < t0; });
  const warn = A.num(DB.meta.dsarWarnDays) ?? 7;
  const soon = open.filter((r: Any) => { const d = A.daysTo(A.rxClock(r).due); return d != null && d >= 0 && d <= warn; });
  const late = R.filter((r: Any) => !A.rxOpen(r) && r.completed && A.rxClock(r).due && r.completed > A.rxClock(r).due);
  const days = (r: Any) => { const d = A.daysTo(A.rxClock(r).due); return d == null ? null : d; };
  const statusCell = (r: Any) => {
    if (!A.rxOpen(r)) { const K = A.rxClock(r); return <>{r.status}{r.completed ? sub(A.fmtD(r.completed) + (K.due && r.completed > K.due ? ' · late' : ''), K.due && r.completed > K.due ? 'bad' : 'mono-muted') : null}</>; }
    const d = days(r);
    return <>{r.status}{d == null ? null : sub(d < 0 ? A.plural(-d, 'day') + ' overdue' : d === 0 ? 'due today' : A.plural(d, 'day') + ' left', d < 0 ? 'bad' : d <= warn ? 'warnc' : 'mono-muted')}</>;
  };
  const cols = (k: string, rows: Any[], def: { k: string; d: number }) => <SortTable k={k} cols={[
    ['id', 'ID', 'nw', r => r.id, r => <>{r.id}{sub(r.name)}</>],
    ['t', 'Request', '', r => r.type || '', r => <><b>{r.type || ''}</b>{sub((r.regime || 'Other') + (r.subject ? ' · ' + r.subject : ''))}</>],
    ['r', 'Received', 'nw', r => r.received || '', r => A.fmtD(r.received)],
    ['d', 'Due', 'nw', r => A.rxClock(r).due || '9', r => <>{A.fmtD(A.rxClock(r).due)}{r.extended ? sub('extended') : null}</>],
    ['s', 'Status', 'nw', r => A.rxOpen(r) ? (days(r) ?? 1e6) : 1e7, statusCell],
    ['ck', 'Checks', '', r => (r.acknowledged ? 1 : 0) + (r.verified ? 1 : 0), r => <>{r.acknowledged ? 'Acknowledged ' + A.fmtD(r.acknowledged) : muted('Not acknowledged')}{sub(r.verified ? 'Verified ' + A.fmtD(r.verified) : 'Not verified')}</>],
    ['p', 'Search', '', r => A.rxPlan(r).systems.length, r => { const P = A.rxPlan(r); return <>{A.plural((r.searched || []).length, 'system') + ' of ' + P.systems.length}{P.holds.length && r.type === 'Erasure' ? sub('hold: ' + P.holds.join(', '), 'warnc') : null}</>; }],
    ['f', 'Findings', 'nw', r => sevV(A, r.id), r => <Sev id={r.id} />]]}
    rows={rows} rowAttrs={r => ({ id: r.id, cls: over.indexOf(r) >= 0 ? 'hot' : '' })} def={def} />;
  const RULES: [string, string, string][] = [
    ['GDPR and UK GDPR', 'One month from receipt; up to two more months for complex or numerous requests, telling the requester within the first month why.', 'Art. 12(3)'],
    ['CCPA/CPRA: know, delete, correct', '45 calendar days, extendable once by 45 (90 in all) with notice and a reason; confirm receipt within 10 business days.', '11 CCR 7021'],
    ['CCPA/CPRA: opt-out and limit', '15 business days from receipt; no extension.', '11 CCR 7026, 7027'],
    ['HIPAA: access', '30 days plus one 30-day extension; 15 days plus one 30-day extension for requests received from ' + A.fmtD(HIPAA_15_FROM) + ', the final rule\'s compliance date.', '45 CFR 164.524; 91 FR 74848'],
    ['HIPAA: amendment', '60 days plus one 30-day extension.', '45 CFR 164.526'],
    ['Other', A.plural(A.num(DB.meta.dsarDefaultDays) || 30, 'day') + ', set in Settings.', '']];
  return (
    <Page n="09" title="Data subject requests" lede={<>Every rights request, its deadline under the regime it falls under, and where to look. The plan for each request comes from the map: the subject group's data categories, every system that stores them, the vendors that hold them, and any legal hold or retention series that stops erasure. Record a reference, not the requester's name; this register is not where their personal data belongs. Select a request for its plan.</>}>
      <Tiles list={[['Open', open.length, false, (R.length - open.length) + ' closed'], ['Overdue', over.length, over.length > 0, 'past the deadline'], ['Due soon', soon.length, soon.length > 0, 'within ' + A.plural(warn, 'day')],
        ['Answered late', late.length, late.length > 0, 'closed after the deadline'], ['Erasure on hold', open.filter((r: Any) => r.type === 'Erasure' && A.rxPlan(r).holds.length).length, false, 'blocked in part']]} />
      <div className="fig"><Tab n="9.1" title="Open requests" cap={<>Soonest deadline first. {print ? null : <Btn cls="sm" onClick={() => openForm('dsr', null)}>+ Request</Btn>}</>} />
        {cols('dso', open, { k: 's', d: 1 })}</div>
      <div className="fig"><Tab n="9.2" title="Closed requests" />{cols('dsc', R.filter((r: Any) => !A.rxOpen(r)), { k: 'r', d: -1 })}</div>
      <div className="fig"><Tab n="9.3" title="Deadlines" cap={'The rule each regime applies. Regimes: ' + REGIMES.join(', ') + '. Business days skip weekends only; count public holidays yourself.'} />
        <table className="t narrow"><thead><tr><th>Regime and request</th><th>Deadline</th><th>Source</th></tr></thead>
          <tbody>{RULES.map(r => <tr key={r[0]}><td><b>{r[0]}</b></td><td>{r[1]}</td><td className="nw">{r[2]}</td></tr>)}</tbody></table></div>
    </Page>);
}

/* Sheet 04 additions: Article 30 completeness and the processor record */
export function RopaExtra() {
  const { A } = useAA();
  const { DB } = A;
  const acts = DB.activities.filter((a: Any) => A.ropaRow(a).flows.length);
  const keys: [string, string][] = [['a', '(a) Controller and contacts'], ['b', '(b) Purposes'], ['c', '(c) Subjects and data'], ['d', '(d) Recipients'], ['e', '(e) Transfers and safeguards'], ['f', '(f) Time limits for erasure'], ['g', '(g) Security measures']];
  const proc = DB.activities.filter((a: Any) => a.role === 'Processor');
  const tick = (v: boolean) => v ? good('Yes') : bad('Missing');
  return <>
    <div className="fig"><Tab n="4.3" title="Article 30(1) completeness" cap="What the record of processing holds for each activity with flows. Time limits come from the activity's own rule, the retention schedule on Sheet 08, or the category limits, in that order." />
      <SortTable k="a30" cols={([
        ['id', 'Activity', '', (a: Any) => a.id, (a: Any) => <><span className="mono-muted">{a.id}</span> {a.name}</>]
      ] as Any[]).concat(keys.map(([k, l]) => [k, l, 'nw', (a: Any) => A.rxArt30(a)[k] ? 1 : 0, (a: Any) => tick(A.rxArt30(a)[k])]))
        .concat([['n', 'Complete', 'nw', (a: Any) => Object.values(A.rxArt30(a)).filter(Boolean).length, (a: Any) => { const n = Object.values(A.rxArt30(a)).filter(Boolean).length; return <span className={n === 7 ? 'good' : 'bad'}>{n} of 7</span>; }]])}
        rows={acts} rowAttrs={(a: Any) => ({ id: a.id })} def={{ k: 'n', d: 1 }} /></div>
    <div className="fig"><Tab n="4.4" title="Processor record, Article 30(2)" cap="Activities where this organisation acts as a processor. Set the role and Processor for on the activity." />
      {proc.length ? <SortTable k="a302" cols={[
        ['id', 'Activity', '', a => a.id, a => <><span className="mono-muted">{a.id}</span> {a.name}</>],
        ['c', '(a) On behalf of', '', a => a.controllerFor || '~', a => a.controllerFor || bad('Not named')],
        ['p', '(b) Categories of processing', '', a => a.purpose || '~', a => a.purpose || bad('Not described')],
        ['x', '(c) Transfers', '', a => A.ropaRow(a).transfers.length, a => A.ropaRow(a).transfers.join('; ') || muted('None')],
        ['g', '(d) Security measures', '', a => a.securityMeasures || '~', a => a.securityMeasures ? <span className="ev">{A.trunc(a.securityMeasures, 80)}</span> : bad('Not described')]]}
        rows={proc} rowAttrs={a => ({ id: a.id })} /> : <p className="mono-muted">No activity has the Processor role.</p>}</div>
  </>;
}

/* the file panel for the new records, and what the old ones gain */
export function RecordsDossier({ id, Head }: { id: string; Head: (p: { id: string; kindText: string; pills: ReactNode[] }) => ReactNode }) {
  const { A } = useAA();
  const k = A.kindOf(id), o = A.anyObj(id);
  const out: ReactNode[] = [];
  if (k === 'rs') {
    const D = A.rxDispState(o), ap = A.rxApplies(o);
    out.push(<Head key="h" id={id} kindText="Retention series" pills={[<Pill key="p">{A.rxPeriod(o)}</Pill>, <Pill key="d">{o.disposition || 'Destroy'}</Pill>, o.vital ? <Pill key="v">Vital record</Pill> : null,
      <Pill key="s" cls={stateCls(D.state) === 'bad' ? 'warn' : ''}>{D.state}</Pill>]} />);
    out.push(<Sec key="d" title="Rule"><Kv rows={[['Keep', A.rxPeriod(o) + ' from ' + (o.trigger || 'creation').toLowerCase()], ['Then', (o.disposition || '') + (o.method ? ' · ' + o.method : '')], ['Basis', o.citation || bad('None cited')], ['Owner', o.owner || bad('None')],
      ['Last disposed', D.last ? A.fmtD(D.last) : muted('Never')], ['Next due', D.due ? A.fmtD(D.due) : muted(D.state)], ['Notes', o.notes || '']]} /></Sec>);
    out.push(<Sec key="c" title="Data" n={String((o.categories || []).length)}><IdChips ids={o.categories || []} max={30} /></Sec>);
    out.push(<Sec key="a" title="Held in" n={String(ap.length)}>{ap.length ? <div className="lst">{ap.map((x: Any) => <div className="li" key={x.sys}><TierChip t={A.sysTier(x.sys)} /> <Lnk id={x.sys} /> <span>{A.sys(x.sys).name + ' · ' + A.months(x.keep)} <span className={stateCls(x.state)}>{x.state.toLowerCase()}</span></span></div>)}</div> : <p className="mono-muted">No system stores its data.</p>}</Sec>);
    const log = A.DB.dispositions.filter((d: Any) => d.series === id);
    out.push(<Sec key="l" title="Dispositions" n={String(log.length)}>{log.length ? <div className="lst">{log.map((d: Any) => <div className="li" key={d.id}><Lnk id={d.id} /> <span>{A.fmtD(d.date) + ' · ' + d.name}</span></div>)}</div> : <p className="mono-muted">None recorded</p>}</Sec>);
  } else if (k === 'lh') {
    const on = A.rxInForce(o);
    out.push(<Head key="h" id={id} kindText="Legal hold" pills={[<Pill key="s" cls={on ? 'warn' : ''}>{on ? 'In force' : o.released ? 'Released' : 'Not yet in force'}</Pill>]} />);
    out.push(<Sec key="d" title="Details"><Kv rows={[['In force from', A.fmtD(o.opened)], ['Released', o.released ? A.fmtD(o.released) : muted('Not released')], ['Custodian', o.custodian || bad('None')], ['Counsel', o.counsel || ''], ['Notes', o.notes || '']]} /></Sec>);
    out.push(<Sec key="c" title="Data" n={String((o.categories || []).length)}>{(o.categories || []).length ? <IdChips ids={o.categories} max={30} /> : muted('All data in its systems')}</Sec>);
    out.push(<Sec key="s" title="Systems" n={String((o.systems || []).length)}>{(o.systems || []).length ? <IdChips ids={o.systems} max={30} /> : muted('Every system holding its data')}</Sec>);
    const blocks = A.DB.dsars.filter((r: Any) => A.rxOpen(r) && r.type === 'Erasure' && A.rxPlan(r).holds.indexOf(id) >= 0).map((r: Any) => r.id);
    if (blocks.length) out.push(<Sec key="b" title="Erasure requests it blocks" n={String(blocks.length)}><IdChips ids={blocks} /></Sec>);
  } else if (k === 'ds') {
    out.push(<Head key="h" id={id} kindText="Disposition" pills={[<Pill key="d">{A.fmtD(o.date)}</Pill>, o.action ? <Pill key="a">{o.action}</Pill> : null, o.method ? <Pill key="m">{o.method}</Pill> : null]} />);
    out.push(<Sec key="d" title="Details"><Kv rows={[['Series', o.series ? <Lnk id={o.series} text={A.label(o.series)} /> : muted('None')], ['System', o.system ? <Lnk id={o.system} text={A.label(o.system)} /> : muted('Not named')],
      ['Records', o.records != null ? Number(o.records).toLocaleString('en-US') : ''], ['Approved by', o.approvedBy || bad('No approver')], ['Carried out by', o.vendor ? <Lnk id={o.vendor} text={A.label(o.vendor)} /> : 'In house'],
      ['Evidence', o.evidence || bad('None')], ['Notes', o.notes || '']]} /></Sec>);
  } else if (k === 'dsr') {
    const K = A.rxClock(o), P = A.rxPlan(o), d = A.daysTo(K.due);
    out.push(<Head key="h" id={id} kindText="Rights request" pills={[<Pill key="t">{o.type || ''}</Pill>, <Pill key="r">{o.regime || 'Other'}</Pill>,
      <Pill key="s" cls={A.rxOpen(o) && d != null && d < 0 ? 'warn' : ''}>{o.status + (A.rxOpen(o) && d != null ? (d < 0 ? ', overdue' : ', ' + A.plural(d, 'day') + ' left') : '')}</Pill>]} />);
    out.push(<Sec key="c" title="Clock"><Kv rows={[['Received', A.fmtD(o.received)], ['Due', <>{A.fmtD(K.due)}{o.extended ? <> {muted('extended')}</> : null}</>], ['Rule', K.rule],
      K.ext && !o.extended ? ['Extension to', A.fmtD(K.ext)] : null, K.ack ? ['Acknowledge by', <>{A.fmtD(K.ack)} {o.acknowledged ? good('done ' + A.fmtD(o.acknowledged)) : CLOSED.indexOf(o.status) < 0 ? bad('not yet') : null}</>] : ['Acknowledged', o.acknowledged ? A.fmtD(o.acknowledged) : muted('Not recorded')],
      ['Verified', o.verified ? A.fmtD(o.verified) : muted('Not yet')], o.extended ? ['Why extended', o.extReason || bad('Not recorded')] : null, ['Closed', o.completed ? A.fmtD(o.completed) : muted('Open')], ['Notes', o.notes || '']]} /></Sec>);
    out.push(<Sec key="p" title="Where to look" n={String(P.systems.length)}><p className="mono-muted">{(o.subject ? o.subject + ': ' : 'Subject group not set, so every personal category: ') + A.plural(P.cats.length, 'data category', 'data categories')}.</p>
      {P.systems.length ? <div className="lst">{P.systems.map((s: string) => <div className="li" key={s}><TierChip t={A.sysTier(s)} /> <Lnk id={s} /> <span>{A.sys(s).name}{A.vendorOfSys(s) ? ' · ' + A.vendor(A.vendorOfSys(s)).name : ''} {(o.searched || []).indexOf(s) >= 0 ? good('searched') : A.rxOpen(o) ? muted('to search') : bad('not searched')}</span></div>)}</div> : <p className="mono-muted">No system stores this group's data.</p>}</Sec>);
    if (P.vendors.length) out.push(<Sec key="v" title={o.type === 'Erasure' || o.type === 'Rectification' ? 'Vendors to pass it on to' : 'Vendors holding the data'} n={String(P.vendors.length)}><IdChips ids={P.vendors} max={20} /></Sec>);
    if (o.type === 'Erasure' && (P.holds.length || P.keep.length)) out.push(<Sec key="x" title="What may have to stay"><Kv rows={[
      P.holds.length ? ['Legal holds', <IdChips ids={P.holds} />] : null, P.keep.length ? ['Retention series', <><IdChips ids={P.keep} />{sub('Records the schedule requires may be kept for their period; tell the requester what and why.')}</>] : null]} /></Sec>);
  } else if (k === 'cat') {
    const rs = A.rxSeriesFor(id), hs = A.rxHoldsOn(null, id);
    out.push(<Sec key="rx" title="Retention schedule" n={String(rs.length)}>{rs.length ? <div className="lst">{rs.map((r: Any) => <div className="li" key={r.id}><Lnk id={r.id} /> <span>{r.name + ' · ' + A.rxPeriod(r).toLowerCase() + ', then ' + (r.disposition || 'destroy').toLowerCase()}</span></div>)}</div> : <p className="bad">On no records series</p>}
      {hs.length ? <p className="warnc">Under legal hold: {hs.map((h: Any) => h.id).join(', ')}</p> : null}</Sec>);
  } else if (k === 'sys') {
    const hs = A.rxHoldsOn(id, null), rows: Any[] = [];
    A.DB.schedule.forEach((r: Any) => A.rxApplies(r).filter((x: Any) => x.sys === id).forEach((x: Any) => rows.push({ r, ...x })));
    if (rows.length || hs.length) out.push(<Sec key="rx" title="Retention schedule" n={String(rows.length)}>{rows.length ? <div className="lst">{rows.map(x => <div className="li" key={x.r.id}><Lnk id={x.r.id} /> <span>{x.r.name + ' · ' + A.rxPeriod(x.r).toLowerCase()} <span className={stateCls(x.state)}>{x.state.toLowerCase()}</span></span></div>)}</div> : null}
      {hs.length ? <p className="warnc">Under legal hold: {hs.map((h: Any) => h.id).join(', ')}</p> : null}</Sec>);
  } else if (k === 'act' && (o.role === 'Processor' || o.controllerFor)) {
    out.push(<Sec key="rx" title="Processor record"><Kv rows={[['On behalf of', o.controllerFor || bad('Not named')]]} /></Sec>);
  }
  return <>{out}</>;
}

// Sheets 03 to 08 of the Data Flow Atlas (web/js/07-analysis.js), in React.
import type { ReactNode } from 'react';
import { useRegBits } from './Register';
import { VendorFile } from './VendorFile';
import { RopaExtra } from './RecordsSheets';
import { AccLine, AgreeTag, Bar, Btn, Fig, Go, Kv, Lnk, SevTag, SheetHead, SortTable, Tab, TierChip, TierLabel, Tiles, YnTag, useAA, type Any } from './ui';

const muted = (t: ReactNode) => <span className="mono-muted">{t}</span>;
const bad = (t: ReactNode) => <span className="bad">{t}</span>;
const sub = (t: ReactNode, cls = 'mono-muted') => <div className={cls}>{t}</div>;
const Page = ({ n, title, lede, children }: { n: string; title: string; lede: ReactNode; children: ReactNode }) =>
  <div className="page" style={{ maxWidth: 'none' }}><SheetHead n={n} title={title} lede={lede} />{children}</div>;

/** chips: each record with its tier */
export function Chips({ ids, max = 8 }: { ids: string[]; max?: number }) {
  const { A, select } = useAA();
  const tierOf = (i: string) => { const k = A.kindOf(i); return k === 'cat' ? A.catTier(A.cat(i)) : k === 'sys' ? A.sysTier(i) : k === 'vendor' ? A.vendorRoll(i).tier : k === 'flow' ? A.flowTier(A.anyObj(i)) : null; };
  return <span className="chips">{ids.slice(0, max).map(i =>
    <span className="chip" key={i} data-sel={i} data-tip={A.esc(A.label(i))} onClick={e => { e.stopPropagation(); select(i); }}><TierChip t={tierOf(i)} /><span className="nm">{i}</span></span>)}
    {ids.length > max ? <> <span className="mono-muted">+{ids.length - max}</span></> : null}</span>;
}
const Verdict = ({ ok, txt }: { ok: boolean | null | undefined; txt: string }) => <span className={ok === false ? 'bad' : ok === true ? 'good' : 'mono-muted'}>{txt}</span>;
function Trace({ id, children }: { id: string; children: ReactNode }) {
  const { A, go, print } = useAA();
  if (print) return null;
  return <a className="lnk" data-trace={id} onClick={e => { e.preventDefault(); e.stopPropagation(); A.st.trace = id; A.st.sel = null; go('map'); }}>{children}</a>;
}
function useCols() {
  const { A } = useAA();
  const { worstCell, sevVal, tierVal } = useRegBits();
  const route = (f: Any) => A.nameOf(f.from) + ' → ' + A.nameOf(f.to);
  return { A, worstCell, sevVal, tierVal, route };
}

/* sheet 03: transfers */
export function TransfersSheet() {
  const { A, worstCell, sevVal, tierVal, route } = useCols();
  const { DB } = A;
  const X = A.transfers().filter(A.flowPass), gaps = X.filter((f: Any) => A.transfer(f).ok === false), need = X.filter((f: Any) => A.transfer(f).need), unk = A.liveFlows().filter((f: Any) => A.transfer(f).state === 'Not checked');
  const J: string[] = A.uniq(DB.jurisdictions.map((j: Any) => j.id).concat(DB.systems.map((s: Any) => s.jurisdiction).filter(Boolean)));
  const cell: Record<string, Any> = {};
  X.forEach((f: Any) => { const t = A.transfer(f), k = t.from + '>' + t.to; cell[k] = cell[k] || { n: 0, g: 0, ids: [] }; cell[k].n++; cell[k].ids.push(f.id); if (t.ok === false) cell[k].g++; });
  return (
    <Page n="03" title="Transfers" lede="Every flow whose two ends sit in different jurisdictions. Data that has been held in a jurisdiction marked as restricting transfers carries that jurisdiction's rules with it: every later hop to a destination that is neither that jurisdiction nor on its adequacy list needs a mechanism, including onward transfers from a third country. The mechanism must fit: DPF only to a certified recipient in the United States, the IDTA only for UK data. Both lists are set in Settings for each client.">
      <Tiles list={[['Cross-border flows', X.length, false, ''], ['Need a mechanism', need.length, false, 'restricted, no adequacy'], ['Gaps', gaps.length, gaps.length > 0, 'no valid mechanism'], ['Not checked', unk.length, unk.length > 0, 'jurisdiction missing']]} />
      <div className="fig"><Fig n="3.1" title="From and to" cap="Rows are where data starts, columns where it lands. Shaded cells hold a gap. Hover a number for its flows; the table below lists them all." />
        <table className="t narrow xm"><thead><tr><th>From \ to</th>{J.map(j => <th key={j} className="r">{j}</th>)}</tr></thead>
          <tbody>{J.map(a => { const Ja = A.jur(a); return (
            <tr key={a}><td><b>{a}</b> <span className="mono-muted">{(Ja ? Ja.name : 'not in Settings') + (Ja && Ja.restricted ? ' · restricts' : '')}</span></td>
              {J.map(b => { const c = cell[a + '>' + b]; return <td key={b} className={'r' + (c && c.g ? ' xgap' : '')}>{a === b ? muted('·') : c ? <span className={c.g ? 'bad' : ''} data-tip={A.esc(c.ids.join(', '))}><b>{c.n}</b>{c.g ? ' · ' + c.g + ' gap' + (c.g > 1 ? 's' : '') : ''}</span> : ''}</td>; })}</tr>); })}</tbody></table></div>
      <div className="fig"><Tab n="3.2" title="Cross-border flows" cap="Gaps first." />
        <SortTable k="xf" cols={[
          ['id', 'Flow', 'nw', f => f.id, f => f.id],
          ['route', 'Route', '', f => A.nameOf(f.from), route],
          ['j', 'From › to', 'nw', f => A.transfer(f).from + A.transfer(f).to, f => { const x = A.transfer(f); return <b>{x.from + ' › ' + x.to}</b>; }],
          ['t', 'Tier', 'nw', f => tierVal(A.flowTier(f)), f => <TierLabel t={A.flowTier(f)} />],
          ['d', 'Data', '', f => A.catNames(f), f => A.trunc(A.catNames(f), 60)],
          ['m', 'Mechanism', 'nw', f => f.mechanism || '~', f => f.mechanism || 'None recorded'],
          ['s', 'Status', '', f => { const x = A.transfer(f); return x.ok === false ? 0 : x.need ? 1 : 2; },
            f => { const x = A.transfer(f); return <><Verdict ok={x.ok} txt={x.state} />{x.requiredBy.length ? sub(A.joinList(x.requiredBy) + ' rules' + (x.onward ? ', onward' : '')) : null}{x.why ? sub(x.why, 'bad') : null}</>; }],
          ['f', 'Findings', 'nw', f => sevVal(f.id), f => worstCell(f.id)]]}
          rows={X} rowAttrs={f => ({ id: f.id, cls: A.transfer(f).ok === false ? 'hot' : '' })} def={{ k: 's', d: 1 }} /></div>
      <div className="fig"><Tab n="3.3" title="Jurisdictions" cap={<>Edit these in <Go view="settings">Settings</Go>. The rule is deliberately simple and fixed, so the same register always gives the same answer; record anything subtler in the flow notes.</>} />
        <table className="t narrow"><thead><tr><th>ID</th><th>Name</th><th>Regime</th><th>Restricts transfers</th><th>Adequate destinations</th><th className="r">Systems</th></tr></thead>
          <tbody>{DB.jurisdictions.map((j: Any) => <tr key={j.id}><td>{j.id}</td><td>{j.name}</td><td>{j.regime || ''}</td><td>{j.restricted ? <b>Yes</b> : 'No'}</td><td>{(j.adequate || []).join(', ') || (j.restricted ? 'None' : '')}</td>
            <td className="r">{DB.systems.filter((s: Any) => s.jurisdiction === j.id).length}</td></tr>)}</tbody></table></div>
    </Page>);
}

/* sheet 04: purpose, basis and the record of processing */
export function RopaSheet() {
  const { A, tierVal, route } = useCols();
  const { DB } = A;
  const rows = DB.activities.map(A.ropaRow).filter((r: Any) => !A.filtersOn() || r.flows.some(A.flowPass));
  const gaps = A.liveFlows().filter((f: Any) => A.personal(A.flowTier(f)) && (!A.effBasis(f) || !A.effPurpose(f) || !f.activity) && A.flowPass(f));
  const m = DB.meta, dp = A.activeFindings().filter((f: Any) => f.code === 'dpia');
  return (
    <Page n="04" title="Record of processing (RoPA)" lede="The record of processing activities, built from the flows: each activity's data, subjects, recipients, transfers and retention come from the flows linked to it, and its time limits for erasure from the retention schedule where the activity words none. A flow with no purpose or lawful basis of its own takes the activity's. Tables 4.3 and 4.4 check the record against Article 30.">
      <Tiles list={[['Activities', DB.activities.length, false, ''], ['Flows linked', A.liveFlows().filter((f: Any) => A.act(f.activity)).length, false, 'of ' + A.liveFlows().length],
        ['Flows with gaps', gaps.length, gaps.length > 0, 'basis, purpose or activity'], ['DPIAs outstanding', dp.length, dp.length > 0, 'on P1 or P2 activities']]} />
      <div className="fig"><Tab n="4.0" title="Controller" cap="Article 30(1)(a). Set these in Settings." />
        <Kv rows={[['Controller', m.controllerName || m.org || ''], ['Contact', m.controllerContact ? m.controllerContact : bad('Not recorded')],
          ['DPO', [m.dpoName, m.dpoContact].filter(Boolean).join(', ') || muted('None recorded')], ['EU or UK representative', m.euRepresentative || '']]} /></div>
      <div className="fig"><Tab n="4.1" title="Record of processing activities" cap="Export it as CSV from Export." />
        <SortTable k="ropa" cols={[
          ['id', 'ID', 'nw', r => r.a.id, r => r.a.id],
          ['n', 'Activity', '', r => r.a.name, r => <><b>{r.a.name}</b>{sub((r.a.role || '') + (r.a.owner ? ' · ' + r.a.owner : ''))}</>],
          ['t', 'Tier', 'nw', r => tierVal(r.tier), r => <TierLabel t={r.tier} />],
          ['p', 'Purpose and basis', '', r => r.a.purpose, r => <>{r.a.purpose || ''}{sub(r.a.lawfulBasis || 'No basis', r.a.lawfulBasis ? 'mono-muted' : 'bad')}</>],
          ['s', 'Subjects', '', r => r.subjects.join(', '), r => r.subjects.join(', ')],
          ['c', 'Data', '', r => r.cats.length, r => <Chips ids={r.cats} max={6} />],
          ['v', 'Recipients', '', r => r.vendors.length, r => r.vendors.length ? <Chips ids={r.vendors} max={6} /> : muted('Internal only')],
          ['x', 'Transfers', '', r => r.transfers.length, r => r.transfers.join('; ') || muted('None')],
          ['r', 'Retention', '', r => r.retention, r => <span className="ev">{A.trunc(r.retention, 90)}</span>],
          ['sm', 'Security measures', '', r => r.a.securityMeasures || '~', r => r.a.securityMeasures ? <span className="ev">{A.trunc(r.a.securityMeasures, 90)}</span> : <span className={A.hi(r.tier) ? 'bad' : 'mono-muted'}>Not described</span>],
          ['d', 'DPIA', 'nw', r => r.a.dpia || '~', r => { const d = r.a.dpia || ''; return <span className={d === 'Done' || d === 'Not needed' ? '' : A.hi(r.tier) ? 'bad' : 'mono-muted'}>{d || 'Not recorded'}</span>; }]]}
          rows={rows} rowAttrs={r => ({ id: r.a.id })} /></div>
      <div className="fig"><Tab n="4.2" title="Flows missing a purpose, basis or activity" cap="Personal data flows only." />
        <SortTable k="rg" cols={[
          ['id', 'Flow', 'nw', f => f.id, f => f.id],
          ['r', 'Route', '', f => A.nameOf(f.from), route],
          ['t', 'Tier', 'nw', f => tierVal(A.flowTier(f)), f => <TierLabel t={A.flowTier(f)} />],
          ['a', 'Activity', '', f => f.activity || '~', f => A.act(f.activity) ? A.act(f.activity).name : bad('None')],
          ['p', 'Purpose', '', f => A.effPurpose(f) || '~', f => A.effPurpose(f) ? A.effPurpose(f) : bad('None')],
          ['b', 'Lawful basis', '', f => A.effBasis(f) || '~', f => A.effBasis(f) ? A.effBasis(f) : bad('None')]]}
          rows={gaps} rowAttrs={f => ({ id: f.id })} /></div>
      <RopaExtra />
    </Page>);
}

/* sheet 05: protection and retention */
export function ProtectSheet() {
  const { A, tierVal, route } = useCols();
  const { DB } = A;
  const LF = A.liveFlows().filter((f: Any) => A.flowTier(f) && A.flowPass(f));
  const S = DB.systems.filter((s: Any) => A.storesData(s) && A.sysTier(s.id) && A.nodePass(s.id));
  const tbad = LF.filter((f: Any) => A.findingsFor(f.id).some((x: Any) => /^transit/.test(x.code)));
  const rbad = S.filter((s: Any) => A.findingsFor(s.id).some((x: Any) => /^rest/.test(x.code)));
  const ret = S.filter((s: Any) => { const R = A.retention(s.id); return R.over.length || (R.unknown && A.hi(A.sysTier(s.id))); });
  const risky = (f: Any) => A.flowTier(f) === 'P1' && A.RISKY_METHODS.indexOf(f.method) >= 0;
  const encV = (k: string, v: string) => { const e = A.sem(k, v); return e === 'No' ? 0 : e === 'Unknown' ? 1 : 2; };
  return (
    <Page n="05" title="Protection and retention" lede="Encryption and retention against the policy for the most sensitive data each flow carries and each system holds. Tier policy is in Settings.">
      <Tiles list={[['Flows short of policy', tbad.length, tbad.length > 0, 'in transit'], ['Systems short of policy', rbad.length, rbad.length > 0, 'at rest'], ['Retention issues', ret.length, ret.length > 0, 'over policy or unknown'],
        ['Risky methods', LF.filter(risky).length, false, 'P1 by email or media']]} />
      <div className="fig"><Tab n="5.1" title="In transit" />
        <SortTable k="pt" cols={[
          ['id', 'Flow', 'nw', f => f.id, f => f.id],
          ['r', 'Route', '', f => A.nameOf(f.from), route],
          ['t', 'Tier', 'nw', f => tierVal(A.flowTier(f)), f => <TierLabel t={A.flowTier(f)} />],
          ['m', 'Method', 'nw', f => f.method || '~', f => <span className={risky(f) ? 'bad' : ''}>{f.method || ''}</span>],
          ['p', 'Policy', 'nw', f => A.tierOf(A.flowTier(f)).transit, f => A.tierOf(A.flowTier(f)).transit],
          ['e', 'Encrypted', 'nw', f => encV('encryptTransit', f.encryptTransit), f => <YnTag v={f.encryptTransit} />]]}
          rows={LF} rowAttrs={f => ({ id: f.id, cls: tbad.indexOf(f) >= 0 ? 'hot' : '' })} def={{ k: 'e', d: 1 }} /></div>
      <div className="pair">
        <div className="fig"><Tab n="5.2" title="At rest" cap="Sources are left out; they are where data is collected, not kept." />
          <SortTable k="pr" cols={[
            ['id', 'System', '', s => s.id, s => s.id + ' ' + s.name],
            ['t', 'Holds', 'nw', s => tierVal(A.sysTier(s.id)), s => <TierLabel t={A.sysTier(s.id)} />],
            ['p', 'Policy', 'nw', s => A.tierOf(A.sysTier(s.id)).rest, s => A.tierOf(A.sysTier(s.id)).rest],
            ['e', 'Encrypted', 'nw', s => encV('encryptRest', s.encryptRest), s => <YnTag v={s.encryptRest} need="rest" />]]}
            rows={S} rowAttrs={s => ({ id: s.id, cls: rbad.indexOf(s) >= 0 ? 'hot' : '' })} def={{ k: 'e', d: 1 }} /></div>
        <div className="fig"><Tab n="5.3" title="Retention" cap="What each system keeps against the shortest policy among the categories it holds." />
          <SortTable k="rt" cols={[
            ['id', 'System', '', s => s.id, s => s.id + ' ' + s.name],
            ['k', 'Keeps', 'nw', s => s.retentionMonths == null ? 1e9 : s.retentionMonths, s => A.months(s.retentionMonths)],
            ['p', 'Shortest policy', 'nw', s => { const m = A.minPolicy(s.id); return m == null ? 1e9 : m; }, s => { const m = A.minPolicy(s.id); return m == null ? muted('None set') : A.months(m); }],
            ['o', 'Over policy for', '', s => A.retention(s.id).over.length, s => { const R = A.retention(s.id); return R.over.length ? <Chips ids={R.over} /> : R.unknown ? muted('Retention not recorded') : <span className="good">Within policy</span>; }]]}
            rows={S} rowAttrs={s => ({ id: s.id, cls: A.retention(s.id).over.length ? 'hot' : '' })} def={{ k: 'o', d: -1 }} /></div>
      </div>
    </Page>);
}

/* sheet 06: vendors, with one data file per vendor */
export function VendorsSheet() {
  const { A, worstCell, sevVal, tierVal } = useCols();
  const { st, redraw, exportDialog, x, print } = useAA();
  const { DB } = A;
  const V = DB.vendors.filter(A.vendorPass), F = A.activeFindings();
  const withP = DB.vendors.filter((v: Any) => A.personal(A.vendorRoll(v.id).tier));
  const cg = A.uniq(F.filter((f: Any) => ['dpa', 'baa', 'dsa', 'dpa-nr'].indexOf(f.code) >= 0).map((f: Any) => f.id));
  const od = DB.vendors.filter((v: Any) => { const s = A.assessment(v.id).state; return s === 'Overdue' || s === 'Never assessed'; });
  const fourth = A.uniq([].concat(...DB.vendors.map((v: Any) => A.vendorRoll(v.id).chain.filter((c: Any) => c.hops > 1).map((c: Any) => c.id))));
  const p1 = A.p1Total();
  const cc = p1 ? DB.vendors.map((v: Any) => ({ v, n: A.vendorRoll(v.id).cats.filter((c: string) => A.catTier(A.cat(c)) === 'P1').length })).filter((z: Any) => z.n).sort((a: Any, b: Any) => b.n - a.n) : [];
  const cur = A.vendor(st.vsel) ? st.vsel : (V[0] || DB.vendors[0] || {}).id;
  const asCls = (s: string) => s === 'Overdue' || s === 'Never assessed' ? 'bad' : s === 'Due soon' ? 'warnc' : 'mono-muted';
  return (
    <Page n="06" title="Vendors" lede="Each vendor's data file pulls together what it receives, from where, why, on what basis, where it goes next and what the contract says. Export one or all of them as a report, a flat CSV row, a field and value sheet or JSON, for a GRC system that has no structure for data flows.">
      <Tiles list={[['Vendors', DB.vendors.length, false, withP.length + ' hold personal data'], ['Contract gaps', cg.length, cg.length > 0, 'DPA, BAA or sharing'], ['Assessments due', od.length, od.length > 0, 'overdue or never'], ['Fourth parties', fourth.length, false, 'two or more hops away']]} />
      <div className="fig"><Tab n="6.1" title="Vendor overview" cap="Click a row to open its file on the right, or Data file to open it below." />
        <SortTable k="vo" cols={[
          ['id', 'ID', 'nw', v => v.id, v => v.id],
          ['n', 'Vendor', '', v => v.name, v => <><b>{v.name}</b>{sub((v.type || '') + (v.jurisdiction ? ' · ' + v.jurisdiction : ''))}</>],
          ['t', 'Holds', 'nw', v => tierVal(A.vendorRoll(v.id).tier), v => { const R = A.vendorRoll(v.id); return <><TierLabel t={R.tier} />{sub([R.flags.phi ? 'PHI' : '', R.flags.pci ? 'PCI' : '', R.flags.special ? 'Special' : '', R.flags.children ? 'Children' : '', R.flags.credentials ? 'Credentials' : ''].filter(Boolean).join(' · '))}</>; }],
          ['c', 'Categories', 'r', v => A.vendorRoll(v.id).cats.length, v => A.vendorRoll(v.id).cats.length],
          ['dpa', 'DPA', 'nw', v => v.dpa, v => <AgreeTag v={v.dpa} />],
          ['baa', 'BAA', 'nw', v => v.baa, v => A.vendorRoll(v.id).flags.phi ? <AgreeTag v={v.baa} f="baa" /> : muted('n/a')],
          ['a', 'Assessment', 'nw', v => ['Never assessed', 'Overdue', 'Due soon', 'Current', 'Not required'].indexOf(A.assessment(v.id).state),
            v => { const S = A.assessment(v.id); return <><span className={asCls(S.state)}>{S.state}</span>{S.due ? sub('due ' + A.fmtD(S.due)) : null}</>; }],
          ['ch', 'Onward', '', v => A.vendorRoll(v.id).chain.length, v => { const R = A.vendorRoll(v.id); return R.chain.length ? <Chips ids={R.chain.map((c: Any) => c.id)} max={5} /> : muted('None'); }],
          ['f', 'Findings', 'nw', v => sevVal(v.id), v => worstCell(v.id)],
          ['x', '', 'nw', () => 0, v => print ? '' : <Btn cls="sm" onClick={() => x.vfile(v.id)}>Data file</Btn>]]}
          rows={V} rowAttrs={v => ({ id: v.id })} def={{ k: 't', d: 1 }} /></div>
      {p1 ? <div className="fig"><Fig n="6.2" title="Concentration of restricted data" cap={'Share of the ' + A.plural(p1, 'P1 category', 'P1 categories') + ' in use that each vendor holds. The flag in Settings is at ' + DB.meta.vendorConcentrationPct + '%.'} />
        <div className="cov">{cc.map((z: Any) => { const pc = z.n / p1 * 100; return <Row key={z.v.id} lab={<Lnk id={z.v.id} text={z.v.id + ' ' + A.trunc(z.v.name, 22)} />} bar={<Bar pct={pc} cls={pc >= (A.num(DB.meta.vendorConcentrationPct) || 100) ? 'hi' : ''} />} val={z.n + ' · ' + Math.round(pc) + '%'} />; })}</div></div> : null}
      {cur && !print ? <div className="fig" id="vfile"><Tab n="6.3" title="Vendor data file" cap="The same content goes into every export of this vendor." />
        <div className="scn"><label>Vendor <select id="vsel" value={cur} onChange={e => { st.vsel = e.target.value; redraw(); setTimeout(() => document.getElementById('vfile')?.scrollIntoView(), 0); }}>
          {DB.vendors.map((v: Any) => <option key={v.id} value={v.id}>{v.id + ' ' + v.name}</option>)}</select></label>
          <button className="btn pri" type="button" onClick={() => exportDialog(cur)}>Export this vendor</button><button className="btn" type="button" onClick={() => exportDialog('*')}>Export every vendor</button></div>
        <div className="vfile"><VendorFile vid={cur} /></div></div> : null}
    </Page>);
}
function Row({ lab, bar, val }: { lab: ReactNode; bar: ReactNode; val: ReactNode }) {
  return <><div className="lab">{lab}</div><div>{bar}</div><div className="val">{val}</div></>;
}

/* sheet 07: data subjects */
function SubjectTable({ cur }: { cur: string }) {
  const { A } = useAA();
  const R = A.subjectReach(cur);
  return <SortTable k="sr" cols={[
    ['id', 'System', '', r => r.id, r => { const S = A.sys(r.id); return <><b>{r.id + ' ' + S.name}</b>{sub(S.type)}</>; }],
    ['v', 'Run by', '', r => (A.vendor(A.sys(r.id).vendor) || {}).name || '~', r => { const V = A.vendor(A.sys(r.id).vendor); return V ? <Lnk id={V.id} text={V.name} /> : muted('Internal'); }],
    ['j', 'Jurisdiction', 'nw', r => A.sys(r.id).jurisdiction || '~', r => A.sys(r.id).jurisdiction || ''],
    ['c', 'Their data', '', r => r.cats.length, r => <Chips ids={r.cats} />],
    ['k', 'Kept', 'nw', r => { const m = A.sys(r.id).retentionMonths; return m == null ? 1e9 : m; }, r => { const S = A.sys(r.id); return A.storesData(S) ? A.months(S.retentionMonths) : muted('collected here'); }],
    ['o', 'Owner', '', r => A.sys(r.id).owner || '~', r => A.sys(r.id).owner || '']]}
    rows={R.filter((r: Any) => A.nodePass(r.id))} rowAttrs={r => ({ id: r.id })} />;
}
function LineageTable() {
  const { A, st } = useAA();
  const { tierVal } = useRegBits();
  const cats = A.DB.categories.filter((c: Any) => A.catFlows(c.id).length && (!st.tier || A.catTier(c) === st.tier));
  return (
    <div className="fig"><Tab n="7.2" title="Category lineage" cap="Where each category enters, how many systems keep it, and which vendors receive it." />
      <SortTable k="cl" cols={[
        ['id', 'Category', '', c => c.id, c => <b>{c.id + ' ' + c.name}</b>],
        ['t', 'Tier', 'nw', c => tierVal(A.catTier(c)), c => <TierLabel t={A.catTier(c)} />],
        ['s', 'Collected at', '', () => 0, c => { const s = A.catHolders(c.id).filter((x: string) => A.typeOf(A.sys(x)) === 'Source'); return s.length ? <Chips ids={s} /> : muted('No source mapped'); }],
        ['h', 'Held in', 'r', c => A.catHolders(c.id).length, c => A.catHolders(c.id).length],
        ['v', 'Vendors', '', () => 0, c => { const v = A.uniq(A.catHolders(c.id).map(A.vendorOfSys).filter(Boolean)).sort(); return v.length ? <Chips ids={v} /> : muted('None'); }],
        ['x', '', 'nw', () => 0, c => <Trace id={c.id}>Trace</Trace>]]}
        rows={cats} rowAttrs={c => ({ id: c.id })} /></div>);
}
export function SubjectsSheet() {
  const { A, st, redraw, print } = useAA();
  const { DB } = A;
  const cur = DB.subjects.indexOf(st.ssel) >= 0 ? st.ssel : DB.subjects[0];
  let body: ReactNode;
  if (st.allSubj) body = DB.subjects.map((s: string, i: number) => <div className="fig" key={s}><Tab n={'7.1.' + (i + 1)} title={'Where ' + s.toLowerCase() + "' data is held"} /><SubjectTable cur={s} /></div>);
  else if (cur) {
    const R = A.subjectReach(cur), vs = A.uniq(R.map((r: Any) => A.vendorOfSys(r.id)).filter(Boolean));
    body = <>
      {print ? null : <div className="subtabs">{DB.subjects.map((s: string) => <button key={s} className={'btn' + (s === cur ? ' on' : '')} type="button" onClick={() => { st.ssel = s; redraw(); }}>{s} <span className="mono-muted">{A.subjectReach(s).length}</span></button>)}
        <span className="tabsp" /><Trace id={'subj:' + cur}>Trace {cur.toLowerCase()} on the map</Trace></div>}
      <Tiles list={[['Systems', R.length, false, 'hold their data'], ['Vendors', vs.length, false, 'to include in a request'], ['Categories', A.subjectCats(cur).length, false, ''],
        ['Jurisdictions', A.uniq(R.map((r: Any) => A.sys(r.id).jurisdiction).filter(Boolean)).length, false, '']]} />
      <div className="fig"><Tab n="7.1" title={'Where ' + cur.toLowerCase() + "' data is held"} cap="A request for this group has to reach every system here. Vendor-run systems need the vendor to act." /><SubjectTable cur={cur} /></div>
    </>;
  } else body = <p className="mono-muted">No subject groups yet. Add them in <Go view="settings">Settings</Go>.</p>;
  return (
    <Page n="07" title="Subjects" lede="Every system that holds a group's data, for access, correction and erasure requests, and where each data category is collected, kept and sent.">
      {body}<LineageTable />
    </Page>);
}

/* sheet 08: findings */
export function FindingsSheet() {
  const { A, st, redraw, go, revoke, accept, print } = useAA();
  const all = A.findings(), open = A.activeFindings();
  const F = all.filter((f: Any) => {
    const k = A.kindOf(f.id);
    return (st.facc || !f.accLive) && (!st.fsev || f.sev === st.fsev) && (!st.fcat || f.cat === st.fcat) &&
      (!f.id || !k || (k === 'sys' ? A.nodePass(f.id) : k === 'flow' ? A.flowPass(A.anyObj(f.id)) : k === 'vendor' ? A.vendorPass(A.anyObj(f.id)) : !A.filtersOn()));
  });
  const acc = all.filter((f: Any) => f.accLive), lapsed = all.filter((f: Any) => f.acc && !f.accLive);
  const sheetName: Record<string, string> = { map: '01', register: '02', transfers: '03', ropa: '04', protect: '05', vendors: '06', subjects: '07', records: '08', dsars: '09', settings: 'S', data: 'A' };
  const live: Record<string, Any> = {}; all.forEach((f: Any) => { live[f.key] = f; });
  const AR = (A.DB.acceptances || []).map((a: Any) => ({ a, f: live[a.key] || null }));
  return (
    <Page n="10" title="Findings" lede="Every check on the register in one list, ordered by severity. Each finding is worked out from the data on the other sheets; nothing here is entered by hand. Severity follows the tier of the most sensitive data involved. Accept a risk to take it out of the counts until its review date. Track findings elsewhere by their DFA reference, which stays the same across revisions; the F-number is only this revision's running count.">
      <Tiles list={A.SEV.map((s: string) => { const n = open.filter((f: Any) => f.sev === s).length; return [s, n, (s === 'Critical' || s === 'High') && n > 0, 'open']; })
        .concat([['Accepted', acc.length, false, lapsed.length ? lapsed.length + ' lapsed' : 'until review'], ['Total', all.length, false, '']])} />
      {print ? null : <div className="scn">
        <label>Severity <select id="fsev" className="sm" value={st.fsev} onChange={e => { st.fsev = e.target.value; redraw(); }}><option value="">All</option>{A.SEV.map((s: string) => <option key={s} value={s}>{s}</option>)}</select></label>
        <label>Area <select id="fcat" className="sm" value={st.fcat} onChange={e => { st.fcat = e.target.value; redraw(); }}><option value="">All</option>{A.CATS.map((c: string) => <option key={c} value={c}>{c}</option>)}</select></label>
        <label className="chk"><input type="checkbox" id="facc" checked={!!st.facc} onChange={e => { st.facc = e.target.checked; redraw(); }} /> Include accepted</label>
        <span className="mono-muted">{A.plural(F.length, 'finding')} shown</span></div>}
      <div className="fig"><Tab n="10.1" title="Findings" />
        <SortTable k="fd" cols={[
          ['n', 'No.', 'nw', f => f.n, f => <><span className="mono-muted">{f.n}</span><div className="mono-muted" data-tip="Stable reference: the same check on the same record keeps it across revisions. Use it in a GRC system.">{f.ref}</div></>],
          ['s', 'Severity', 'nw', f => A.SEV_RANK[f.sev], f => <SevTag s={f.sev} />],
          ['c', 'Area', 'nw', f => A.CATS.indexOf(f.cat), f => f.cat],
          ['i', 'Item', '', f => f.id || '~', f => f.id && A.kindOf(f.id) ? <><span className="mono-muted">{f.id}</span> {A.trunc(A.nameOf(f.id), 34)}</> : muted(f.id || 'Register')],
          ['t', 'Finding', '', f => f.title, f => <><b>{f.title}</b>{f.detail ? <div className="evl">{f.detail}</div> : null}{f.acc && !print ? <AccLine f={f} /> : null}</>],
          ['st', 'Status', 'nw', f => f.accLive ? 2 : f.acc ? 1 : 0, f => f.accLive ? <span className="good">Accepted</span> : f.acc ? bad('Lapsed') : print ? '' : <Btn cls="sm" onClick={() => accept(f.key)}>Accept risk</Btn>],
          ['sh', 'Sheet', 'nw', f => f.sheet, f => f.sheet ? <a className="lnk" href={'#' + f.sheet} onClick={e => { e.preventDefault(); e.stopPropagation(); go(f.sheet); }}>{sheetName[f.sheet] || f.sheet}</a> : '']]}
          rows={F} rowAttrs={f => ({ id: f.id && A.kindOf(f.id) ? f.id : null, cls: f.accLive ? 'off' : '' })} /></div>
      <div className="fig"><Tab n="10.2" title="Accepted risks" cap="Who accepted what, why, and when it comes back for review. An acceptance whose finding no longer appears can be removed." />
        <SortTable k="ar" cols={[
          ['e', 'Review by', 'nw', r => r.a.expires || '', r => <span className={r.a.expires && r.a.expires < A.isoToday() ? 'bad' : ''}>{A.fmtD(r.a.expires)}</span>],
          ['s', 'Severity', 'nw', r => A.SEV_RANK[r.a.sev] || 9, r => r.a.sev ? <SevTag s={r.a.sev} /> : ''],
          ['i', 'Item', '', r => r.a.id, r => <><span className="mono-muted">{r.a.id || 'Register'}</span> {r.a.title || ''}</>],
          ['o', 'Accepted by', '', r => r.a.owner, r => <>{r.a.owner}{sub(A.fmtD(r.a.date))}</>],
          ['r', 'Reason', '', r => r.a.reason, r => r.a.reason],
          ['x', 'Finding', 'nw', r => r.f ? 0 : 1, r => r.f ? muted('Still raised') : <><span className="good">Cleared</span> {print ? null : <Btn cls="sm" onClick={() => revoke(r.a.key)}>Remove</Btn>}</>]]}
          rows={AR} rowAttrs={r => ({ id: r.a.id && A.kindOf(r.a.id) ? r.a.id : null })} def={{ k: 'e', d: 1 }} /></div>
    </Page>);
}

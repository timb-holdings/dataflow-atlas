// Sheet 02, the register (web/js/06-register.js), in React.
import type { ReactNode } from 'react';
import { AgreeTag, Btn, SevTag, SheetHead, SortTable, TierLabel, YnTag, useAA, type Any, type Col } from './ui';

export const REG_TABS: [string, string, string][] = [['systems', 'Systems', 'sys'], ['flows', 'Flows', 'flow'], ['categories', 'Data categories', 'cat'], ['activities', 'Processing activities', 'act'], ['vendors', 'Vendors', 'vendor']];
const muted = (t: ReactNode) => <span className="mono-muted">{t}</span>;
const bad = (t: ReactNode) => <span className="bad">{t}</span>;
const sub = (t: ReactNode, cls = 'mono-muted') => <div className={cls}>{t}</div>;

export function useRegBits() {
  const { A } = useAA();
  const worstCell = (id: string) => { const f = A.findingsFor(id); return f.length ? <><SevTag s={f[0].sev} /> {muted(f.length)}</> : muted('None'); };
  const sevVal = (id: string) => { const f = A.findingsFor(id); return f.length ? A.SEV_RANK[f[0].sev] * 100 - f.length : 999; };
  const tierVal = (t: string) => { const i = A.TIER_ORDER.indexOf(t); return i < 0 ? 9 : i; };
  return { worstCell, sevVal, tierVal };
}

/** regTable: the rows each list shows under the filters, and its columns */
export function useRegTable(which: string): { rows: Any[]; cols: Col[] } {
  const { A, st } = useAA();
  const { worstCell, sevVal, tierVal } = useRegBits();
  const DB = A.DB, G = A.graph();
  const idcol: Col = ['id', 'ID', 'nw', o => o.id, o => o.id];
  const fcol: Col = ['f', 'Findings', 'nw', o => sevVal(o.id), o => worstCell(o.id)];
  const q = (st.q || '').trim().toLowerCase();
  if (which === 'systems') return {
    rows: DB.systems.filter((s: Any) => A.nodePass(s.id)),
    cols: [idcol,
      ['name', 'System', '', s => s.name, s => <><b>{s.name}</b>{sub(s.type + (s.hosting ? ' · ' + s.hosting : ''))}</>],
      ['tier', 'Holds', 'nw', s => tierVal(A.sysTier(s.id)), s => <TierLabel t={A.sysTier(s.id)} />],
      ['jur', 'Jurisdiction', 'nw', s => s.jurisdiction || '~', s => s.jurisdiction || ''],
      ['vendor', 'Vendor', '', s => (A.vendor(s.vendor) || {}).name || '~', s => { const V = A.vendor(s.vendor); return V ? V.name : muted('Internal'); }],
      ['owner', 'Owner', '', s => s.owner || '~', s => s.owner ? s.owner : bad('None')],
      ['cats', 'Categories', 'r', s => A.held(s.id).length, s => A.held(s.id).length],
      ['io', 'In / out', 'r nw', s => A.flowsOf(s.id).length, s => (G.inn[s.id] || []).length + ' / ' + (G.out[s.id] || []).length],
      ['rest', 'At rest', 'nw', s => s.encryptRest, s => A.storesData(s) ? <YnTag v={s.encryptRest} need="rest" /> : muted('n/a')],
      ['ret', 'Retention', 'nw', s => s.retentionMonths == null ? 1e9 : s.retentionMonths, s => { const R = A.retention(s.id); return A.storesData(s) ? <span className={R.over.length ? 'bad' : ''}>{A.months(s.retentionMonths)}</span> : ''; }],
      fcol]
  };
  if (which === 'flows') return {
    rows: DB.flows.filter(A.flowPass),
    cols: [['id', 'ID', 'nw', f => f.id, f => <>{f.id}{A.sem0(f.status) !== 'Active' ? sub(f.status) : null}</>],
      ['route', 'Route', '', f => A.nameOf(f.from) + ' ' + A.nameOf(f.to), f => <><b>{A.nameOf(f.from)}</b> → <b>{A.nameOf(f.to)}</b>{sub(A.trunc(A.catNames(f), 70))}</>],
      ['tier', 'Tier', 'nw', f => tierVal(A.flowTier(f)), f => <TierLabel t={A.flowTier(f)} />],
      ['purpose', 'Purpose and basis', '', f => A.effPurpose(f) || '~', f => <>{A.effPurpose(f) ? A.effPurpose(f) : bad('No purpose')}{sub(A.effBasis(f) || 'No lawful basis', A.effBasis(f) ? 'mono-muted' : 'bad')}</>],
      ['method', 'Method', 'nw', f => f.method || '~', f => <>{f.method || ''}{sub(f.frequency || '')}</>],
      ['enc', 'In transit', 'nw', f => f.encryptTransit, f => <YnTag v={f.encryptTransit} />],
      ['xb', 'Transfer', 'nw', f => { const X = A.transfer(f); return X.ok === false ? 0 : A.crossBorder(f) ? 1 : 2; },
        f => { const X = A.transfer(f); return A.crossBorder(f) ? <><span className={X.ok === false ? 'bad' : ''}>{X.from + '›' + X.to}</span>{sub(X.state)}</> : muted(X.state); }],
      ['vol', 'A month', 'r', f => f.volume || 0, f => f.volume != null ? Number(f.volume).toLocaleString('en-US') : ''],
      fcol]
  };
  if (which === 'categories') return {
    rows: DB.categories.filter((c: Any) => (!q || [c.id, c.name, c.class, c.description, c.regimes].join(' ').toLowerCase().indexOf(q) >= 0) && (!st.subj || (c.subjects || []).indexOf(st.subj) >= 0) && (!st.tier || A.catTier(c) === st.tier)),
    cols: [idcol,
      ['name', 'Category', '', c => c.name, c => <><b>{c.name}</b>{sub(A.trunc(c.description || '', 70))}</>],
      ['tier', 'Tier', 'nw', c => tierVal(A.catTier(c)), c => <TierLabel t={A.catTier(c)} />],
      ['class', 'Class', '', c => c.class, c => <>{c.class || ''}{c.class && A.classOf(c) !== c.class ? sub('as ' + A.classOf(c)) : null}</>],
      ['subj', 'Subjects', '', c => (c.subjects || []).join(', '), c => (c.subjects || []).join(', ')],
      ['ret', 'Retention policy', 'nw', c => c.retentionMonths == null ? 1e9 : c.retentionMonths, c => A.months(c.retentionMonths)],
      ['held', 'Held in', 'r', c => A.catHolders(c.id).length, c => A.catHolders(c.id).length],
      ['fl', 'Flows', 'r', c => A.catFlows(c.id).length, c => A.catFlows(c.id).length],
      fcol]
  };
  if (which === 'activities') {
    const nfl = (a: Any) => A.liveFlows().filter((f: Any) => f.activity === a.id).length;
    return {
      rows: DB.activities.filter((a: Any) => !q || [a.id, a.name, a.purpose, a.owner, a.lawfulBasis].join(' ').toLowerCase().indexOf(q) >= 0),
      cols: [idcol,
        ['name', 'Activity', '', a => a.name, a => <><b>{a.name}</b>{sub(a.purpose || '')}</>],
        ['role', 'Role', 'nw', a => a.role, a => a.role || ''],
        ['basis', 'Lawful basis', '', a => a.lawfulBasis || '~', a => a.lawfulBasis ? a.lawfulBasis : muted('None')],
        ['owner', 'Owner', '', a => a.owner || '~', a => a.owner ? a.owner : bad('None')],
        ['dpia', 'DPIA', 'nw', a => a.dpia || '~', a => a.dpia || 'Not recorded'],
        ['fl', 'Flows', 'r', nfl, nfl],
        fcol]
    };
  }
  return {
    rows: DB.vendors.filter(A.vendorPass),
    cols: [idcol,
      ['name', 'Vendor', '', v => v.name, v => <><b>{v.name}</b>{sub(v.type || '')}</>],
      ['tier', 'Holds', 'nw', v => tierVal(A.vendorRoll(v.id).tier), v => <TierLabel t={A.vendorRoll(v.id).tier} />],
      ['jur', 'Jurisdiction', 'nw', v => v.jurisdiction || '~', v => v.jurisdiction || ''],
      ['dpa', 'DPA', 'nw', v => v.dpa, v => <AgreeTag v={v.dpa} />],
      ['baa', 'BAA', 'nw', v => v.baa, v => A.vendorRoll(v.id).flags.phi ? <AgreeTag v={v.baa} f="baa" /> : muted(v.baa || '')],
      ['as', 'Assessed', 'nw', v => v.lastAssessed || '~', v => { const S = A.assessment(v.id); return <>{v.lastAssessed ? A.fmtD(v.lastAssessed) : muted('Never')}{sub(S.state, S.state === 'Overdue' || S.state === 'Never assessed' ? 'bad' : 'mono-muted')}</>; }],
      ['sys', 'Systems', 'r', v => A.vendorSystems(v.id).length, v => A.vendorSystems(v.id).length],
      fcol]
  };
}

export function RegTable({ which }: { which: string }) {
  const { rows, cols } = useRegTable(which);
  return <SortTable k={'reg-' + which} cols={cols} rows={rows} rowAttrs={r => ({ id: r.id })} />;
}

export function RegisterSheet() {
  const { A, st, redraw, openForm, print } = useAA();
  const T = REG_TABS.filter(t => t[0] === st.reg)[0] || REG_TABS[0];
  return (
    <div className="page" style={{ maxWidth: 'none' }}>
      <SheetHead n="02" title="Register" lede="Every record behind the map. Click a row to open its file; Edit in the file changes it. Filters at the top apply here too." />
      {print ? null : <div className="subtabs">{REG_TABS.map(t => <button key={t[0]} className={'btn' + (t[0] === T[0] ? ' on' : '')} type="button" onClick={() => { st.reg = t[0]; redraw(); }}>{t[1]} <span className="mono-muted">{A.DB[t[0]].length}</span></button>)}
        <span className="tabsp" /><Btn cls="pri" onClick={() => openForm(T[2], null)}>+ {A.KIND_NAME[T[2]]}</Btn></div>}
      <div className="fig"><RegTable which={T[0]} /></div>
    </div>);
}

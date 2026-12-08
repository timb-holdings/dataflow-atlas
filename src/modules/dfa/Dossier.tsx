// The Data Flow Atlas's file panel (web/js/04-dossier.js), in React.
import { Fragment, type ReactNode } from 'react';
import { RecordsDossier } from './RecordsSheets';
import { AccLine, AgreeTag, Btn, Go, Kv, Lnk, Pill, Sec, SevTag, TierChip, TierLabel, YnTag, useAA, type Any } from './ui';

export function Dossier() {
  const { A, st } = useAA();
  if (!A.kindOf(st.sel)) return <EmptyDossier />;
  return <DossierBody id={st.sel} />;
}

function EmptyDossier() {
  const { A } = useAA();
  const K = A.kpiData();
  return (
    <div className="empty"><h3>Select anything on the sheet</h3>
      <p>Its file opens here: what data it holds, where that data came from, where it goes next, and what is missing.</p>
      <ol><li><b>Trace</b> on the map follows one data category or one group of data subjects through every system.</li>
        <li><Go view="vendors">Sheet 06</Go> holds a data file for each vendor, ready to export into a GRC system.</li>
        <li><Go view="ropa">Sheet 04</Go> is the record of processing, built from the flows.</li>
        <li><Go view="records">Sheet 08</Go> holds the retention schedule, legal holds and disposition log; <Go view="dsars">Sheet 09</Go> the data subject requests.</li>
        <li>Use <b>+ Add</b> for systems, flows, categories, activities and vendors, or <b>Import CSV</b>.</li></ol>
      <p className="rule-note">{A.plural(K.F.length, 'open finding') + (K.acc ? ', ' + K.acc + ' accepted' : '') + ' on this register. ' + (A.DB.meta.note || '')}</p>
    </div>);
}

function Head({ id, kindText, pills }: { id: string; kindText: string; pills: ReactNode[] }) {
  const { A, openForm, print, spine, openSpine } = useAA();
  const sp = spine(id);
  return (
    <div className="hd">
      <div className="kind"><span>{kindText} · {id}</span><span>
        {print ? null : <>{sp ? <Btn cls="sm" tip="Open the record this maps to in the spine" onClick={() => openSpine(sp)}>Spine</Btn> : null}{' '}
          <Btn cls="sm" onClick={() => openForm(A.kindOf(id), id)}>Edit</Btn></>}</span></div>
      <h3>{A.nameOf(id)}</h3>
      <div className="pills">{pills.filter(Boolean).map((p, i) => <Fragment key={i}>{p}</Fragment>)}</div>
    </div>);
}

const muted = (t: string) => <span className="mono-muted">{t}</span>;
const bad = (t: string) => <span className="bad">{t}</span>;

export function CatList({ ids, empty, planned }: { ids: string[]; empty?: string; planned?: string[] }) {
  const { A } = useAA();
  if (!ids.length) return <p className="mono-muted">{empty || 'None'}</p>;
  const pl = planned || [];
  return <div className="lst">{ids.map(c => { const C = A.cat(c); return <div className="li" key={c}><TierChip t={A.catTier(C)} /> <Lnk id={c} /> <span>{C ? C.name : ''}{pl.indexOf(c) >= 0 ? <> <em className="mono-muted">planned</em></> : null}</span></div>; })}</div>;
}
export function SysList({ ids, empty }: { ids: string[]; empty?: string }) {
  const { A } = useAA();
  if (!ids.length) return <p className="mono-muted">{empty || 'None'}</p>;
  return <div className="lst">{ids.map(s => { const S = A.sys(s); return <div className="li" key={s}><TierChip t={A.sysTier(s)} /> <Lnk id={s} /> <span>{(S ? S.name : '') + (S && S.jurisdiction ? ' · ' + S.jurisdiction : '')}</span></div>; })}</div>;
}
export function FlowLines({ list, dir }: { list: Any[]; dir: 'in' | 'out' }) {
  const { A } = useAA();
  if (!list.length) return <p className="mono-muted">None</p>;
  return <div className="lst">{list.map(f => {
    const other = dir === 'in' ? f.from : f.to, X = A.transfer(f);
    return <div className="li" key={f.id}><TierChip t={A.flowTier(f)} /> <Lnk id={f.id} /> <span>{(dir === 'in' ? 'from ' : 'to ') + A.nameOf(other) + ': ' + A.trunc(A.catNames(f), 40)}{A.crossBorder(f) ? <> · <b className={X.ok === false ? 'bad' : ''}>{X.from + '›' + X.to}</b></> : null}</span></div>;
  })}</div>;
}
export function FindingsBlock({ id }: { id: string }) {
  const { A, print } = useAA();
  const f = A.findings().filter((x: Any) => x.id === id);
  if (!f.length) return null;
  return <>{f.map((x: Any) => (
    <div key={x.key} className={'fnd' + (x.accLive ? ' accd' : '')}><SevTag s={x.sev} /> <b>{x.title}</b>
      {x.detail ? <div className="evl">{x.detail}</div> : null}{print ? null : <AccLine f={x} />}</div>))}</>;
}
export function JurLabel({ j }: { j: string }) {
  const { A } = useAA();
  const J = A.jur(j);
  if (!j) return muted('Not recorded');
  return <>{j}{J ? <> {J.name}{J.restricted ? <> {muted('restricts transfers')}</> : null}</> : <> {bad('not in Settings')}</>}</>;
}

/** dossierHTML */
export function DossierBody({ id }: { id: string }) {
  const { A, go, select, openForm, exportDialog, x } = useAA();
  const k = A.kindOf(id), o = A.anyObj(id);
  const out: ReactNode[] = [];
  const Add = ({ kind, pre, pri, children }: { kind: string; pre?: string; pri?: boolean; children: ReactNode }) => <Btn cls={'sm' + (pri ? ' pri' : '')} onClick={() => openForm(kind, null, pre)}>{children}</Btn>;
  if (k === 'sys') {
    const t = A.sysTier(id), V = A.vendor(o.vendor), G = A.graph(), R = A.retention(id), T = t ? A.tierOf(t) : null;
    out.push(<Head key="h" id={id} kindText="System" pills={[<Pill key="t"><TierLabel t={t} /></Pill>, <Pill key="ty">{o.type}</Pill>, o.jurisdiction ? <Pill key="j">{o.jurisdiction}</Pill> : null, V ? <Pill key="v">{V.name}</Pill> : null]} />);
    out.push(<section key="acts"><div className="acts" style={{ margin: 0 }}><Add kind="flow" pre={'from:' + id}>+ Flow out of it</Add><Add kind="flow" pre={'to:' + id}>+ Flow into it</Add></div></section>);
    out.push(<Sec key="d" title="Details"><Kv rows={[['Owner', o.owner ? o.owner : bad('None')], ['Vendor', V ? <Lnk id={V.id} text={V.id + ' ' + V.name} /> : ''], ['Jurisdiction', <JurLabel j={o.jurisdiction} />], ['Hosting', o.hosting || ''], ['Description', o.description || ''], ['Notes', o.notes || '']]} /></Sec>);
    if (A.storesData(o)) out.push(<Sec key="p" title="Protection"><Kv rows={[['At rest', <><YnTag v={o.encryptRest} need="rest" />{T ? <> {muted(T.rest.toLowerCase() + ' for ' + t)}</> : null}</>],
      ['Retention', <>{A.months(o.retentionMonths)}{R.over.length ? <> {bad('longer than policy for ' + R.over.join(', '))}</> : null}</>]]} /></Sec>);
    out.push(<Sec key="hold" title="Holds" n={String(A.held(id).length)}><CatList ids={A.held(id)} empty="No data mapped yet" planned={A.heldPlanned(id)} /></Sec>);
    out.push(<Sec key="in" title="Receives" n={String((G.inn[id] || []).length)}><FlowLines list={G.inn[id] || []} dir="in" /></Sec>);
    out.push(<Sec key="out" title="Sends" n={String((G.out[id] || []).length)}><FlowLines list={G.out[id] || []} dir="out" /></Sec>);
    const U = Object.keys(A.upstream(id)), D = Object.keys(A.downstream(id));
    out.push(<Sec key="lin" title="Lineage"><p>Data reaches it from {A.plural(U.length, 'system')} and goes on to {A.plural(D.length, 'system')}. Select it on the map to see the chain.</p></Sec>);
  } else if (k === 'flow') {
    const ft = A.flowTier(o), X = A.transfer(o), Ac = A.act(o.activity), a = A.sys(o.from), b = A.sys(o.to);
    const sel = (sid: string) => (e: React.MouseEvent) => { e.stopPropagation(); select(sid); };
    out.push(<Head key="h" id={id} kindText="Flow" pills={[<Pill key="t"><TierLabel t={ft} /></Pill>, <Pill key="s">{o.status || 'Active'}</Pill>, A.crossBorder(o) ? <Pill key="x" cls={X.ok === false ? 'warn' : ''}>{X.from + ' to ' + X.to}</Pill> : null]} />);
    out.push(<Sec key="r" title="Route"><div className="lin"><span className="c" data-sel={o.from} onClick={sel(o.from)}>{o.from + ' ' + (a ? a.name : 'unknown')}</span><span className="ar">→</span><span className="c" data-sel={o.to} onClick={sel(o.to)}>{o.to + ' ' + (b ? b.name : 'unknown')}</span></div></Sec>);
    out.push(<Sec key="c" title="Carries" n={String((o.categories || []).length)}><CatList ids={o.categories || []} empty="No categories" /></Sec>);
    out.push(<Sec key="pb" title="Purpose and basis"><Kv rows={[['Activity', Ac ? <Lnk id={Ac.id} text={Ac.id + ' ' + Ac.name} /> : muted('Not linked')],
      ['Purpose', A.effPurpose(o) ? <>{A.effPurpose(o)}{o.purpose ? null : <> {muted('from the activity')}</>}</> : bad('None')],
      ['Lawful basis', A.effBasis(o) ? <>{A.effBasis(o)}{o.lawfulBasis ? null : <> {muted('from the activity')}</>}</> : bad('None')]]} /></Sec>);
    out.push(<Sec key="tr" title="Transport"><Kv rows={[['Method', o.method || ''], ['Frequency', o.frequency || ''], ['Volume', o.volume != null ? Number(o.volume).toLocaleString('en-US') + ' records a month' : ''], ['In transit', <YnTag v={o.encryptTransit} />],
      ['Transfer', <><span className={X.ok === false ? 'bad' : ''}>{X.state}</span>{o.mechanism ? <> {muted(o.mechanism)}</> : null}
        {X.requiredBy.length ? <div className="mono-muted">{A.joinList(X.requiredBy) + ' transfer rules apply' + (X.onward ? ', from earlier in the data\'s journey' : '')}</div> : null}
        {X.why ? <div className="bad">{X.why}</div> : null}</>], ['Notes', o.notes || '']]} /></Sec>);
  } else if (k === 'cat') {
    const ct = A.catTier(o), hs = A.catHolders(id);
    const trace = (e: React.MouseEvent) => { e.preventDefault(); A.st.trace = id; A.st.sel = null; go('map'); };
    out.push(<Head key="h" id={id} kindText="Data category" pills={[<Pill key="t"><TierLabel t={ct} /></Pill>, <Pill key="c">{o.class || 'No class'}</Pill>, o.class && A.classOf(o) !== o.class ? <Pill key="b">{'behaves like ' + A.classOf(o)}</Pill> : null]} />);
    out.push(<Sec key="d" title="Details"><Kv rows={[['Subjects', (o.subjects || []).length ? o.subjects.join(', ') : muted('None recorded')], ['Retention policy', A.months(o.retentionMonths)], ['Regimes', o.regimes || ''], ['Description', o.description || '']]} />
      <p style={{ marginTop: 6 }}><a className="lnk" data-trace={id} onClick={trace}>Trace it on the map</a></p></Sec>);
    out.push(<Sec key="h2" title="Held in" n={String(hs.length)}><div className="lst">{hs.map((s: string) => {
      const S = A.sys(s), over = S.retentionMonths != null && o.retentionMonths != null && S.retentionMonths > o.retentionMonths;
      return <div className="li" key={s}><TierChip t={A.sysTier(s)} /> <Lnk id={s} /> <span>{S.name + ' · ' + A.months(S.retentionMonths)}{over ? <> <b className="bad">over</b></> : null}</span></div>;
    })}</div></Sec>);
    out.push(<Sec key="f" title="Flows" n={String(A.catFlows(id).length)}><FlowLines list={A.catFlows(id)} dir="out" /></Sec>);
  } else if (k === 'act') {
    const fs = A.liveFlows().filter((f: Any) => f.activity === id);
    const cs = A.uniq([].concat(...fs.map((f: Any) => f.categories || []))).filter(A.cat).sort();
    const vs = A.uniq(fs.map((f: Any) => A.vendorOfSys(f.to)).filter(Boolean)).sort();
    out.push(<Head key="h" id={id} kindText="Processing activity" pills={[<Pill key="t"><TierLabel t={A.bestTier(fs.map(A.flowTier))} /></Pill>, o.role ? <Pill key="r">{o.role}</Pill> : null,
      o.dpia ? <Pill key="d" cls={o.dpia === 'Done' || o.dpia === 'Not needed' ? 'ok' : 'warn'}>{'DPIA ' + o.dpia.toLowerCase()}</Pill> : null]} />);
    out.push(<Sec key="d" title="Details"><Kv rows={[['Purpose', o.purpose || ''], ['Lawful basis', o.lawfulBasis || ''], ['Owner', o.owner ? o.owner : bad('None')], ['DPIA', (o.dpia || 'Not recorded') + (o.dpiaDate ? ' · ' + A.fmtD(o.dpiaDate) : '')],
      ['Retention', o.retention || ''], ['Security measures', o.securityMeasures ? o.securityMeasures : muted('Not described')], ['Notes', o.notes || '']]} /></Sec>);
    out.push(<Sec key="c" title="Data" n={String(cs.length)}><CatList ids={cs} /></Sec>);
    out.push(<Sec key="r" title="Recipients" n={String(vs.length)}>{vs.length ? <div className="lst">{vs.map((v: string) => <div className="li" key={v}><TierChip t={A.vendorRoll(v).tier} /> <Lnk id={v} /> <span>{A.vendor(v).name}</span></div>)}</div> : <p className="mono-muted">No vendors</p>}</Sec>);
    out.push(<Sec key="f" title="Flows" n={String(fs.length)}><FlowLines list={fs} dir="out" /></Sec>);
  } else if (k === 'vendor') {
    const VF = A.vendorFile(id), RR = A.vendorRoll(id), Asm = A.assessment(id);
    out.push(<Head key="h" id={id} kindText="Vendor" pills={[<Pill key="t"><TierLabel t={RR.tier} /></Pill>, <Pill key="ty">{o.type || ''}</Pill>, o.jurisdiction ? <Pill key="j">{o.jurisdiction}</Pill> : null,
      VF.data.health ? <Pill key="phi" cls="warn">PHI</Pill> : null, VF.data.paymentCard ? <Pill key="pci" cls="warn">PCI</Pill> : null, VF.data.specialCategory ? <Pill key="sc" cls="warn">Special category</Pill> : null]} />);
    out.push(<section key="acts"><div className="acts" style={{ margin: 0 }}>
      <Btn cls="sm pri" onClick={() => x.vfile(id)}>Open vendor data file</Btn><Btn cls="sm" onClick={() => exportDialog(id)}>Export</Btn>
      <Add kind="sys" pre={'vendor:' + id + ';type:Processor;jurisdiction:' + (o.jurisdiction || '')}>+ System it runs</Add></div></section>);
    out.push(<Sec key="ag" title="Agreements"><Kv rows={[
      ['DPA', <><AgreeTag v={o.dpa} />{o.dpaDate ? ' · ' + A.fmtD(o.dpaDate) : ''}{VF.contract.dpaRequired ? null : <> {muted('not required by policy')}</>}</>],
      ['BAA', VF.contract.baaRequired ? <AgreeTag v={o.baa} f="baa" /> : muted(o.baa || 'Not needed')],
      ['Breach notice', o.breachNoticeHours != null ? o.breachNoticeHours + ' hours' : ''],
      ['Sub-processors', o.subprocessorNotice ? 'Notice required' : muted('No notice clause')],
      ['Certifications', <>{o.certifications || ''}{o.dpfCertified ? <> <span className="pill">DPF certified</span></> : null}</>]]} /></Sec>);
    out.push(<Sec key="as" title="Assessment"><Kv rows={[['Last', o.lastAssessed ? A.fmtD(o.lastAssessed) : muted('Never')],
      ['Status', <><span className={Asm.state === 'Overdue' || Asm.state === 'Never assessed' ? 'bad' : Asm.state === 'Due soon' ? 'warnc' : ''}>{Asm.state}</span>{Asm.due ? ' · due ' + A.fmtD(Asm.due) : ''}</>],
      ['Risk rating', o.riskRating || ''], ['Owner', o.owner || '']]} /></Sec>);
    out.push(<Sec key="sy" title="Systems" n={String(RR.systems.length)}><SysList ids={RR.systems} /></Sec>);
    out.push(<Sec key="dh" title="Data it holds" n={String(RR.cats.length)}><CatList ids={RR.cats} empty="None" planned={RR.planned} /></Sec>);
    out.push(<Sec key="rc" title="Receives" n={String(RR.inbound.length)}><FlowLines list={RR.inbound} dir="in" /></Sec>);
    out.push(<Sec key="po" title="Passes on" n={String(RR.onward.length)}><FlowLines list={RR.onward} dir="out" /></Sec>);
    if (RR.chain.length) out.push(<Sec key="ch" title="Onward chain" n={String(RR.chain.length)}><div className="lst">{RR.chain.map((c: Any) =>
      <div className="li" key={c.id}><span className="hop">{c.hops}</span> <Lnk id={c.id} /> <span>{A.vendor(c.id).name + ' · ' + (A.vendor(c.id).jurisdiction || '')}</span></div>)}</div>
      <p className="rule-note">Number: vendor hops away. 1 is a direct sub-processor or recipient; 2 or more is a fourth party.</p></Sec>);
  }
  out.push(<RecordsDossier key="rx" id={id} Head={Head} />);
  const nf = A.findingsFor(id).length;
  if (A.findings().some((f: Any) => f.id === id)) out.push(<Sec key="fd" title="Findings" n={String(nf)}><FindingsBlock id={id} /></Sec>);
  return <div className="dz">{out}</div>;
}

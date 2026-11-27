// The vendor data file (web/js/11-report.js vendorFileHTML), in React. One function
// in the atlas (vendorFile) builds the content; this draws it, on Sheet 06 and in
// every report.
import type { ReactNode } from 'react';
import { AgreeTag, Kv, SevTag, TierChip, TierLabel, Tiles, YnTag, useAA, type Any } from './ui';

const muted = (t: ReactNode) => <span className="mono-muted">{t}</span>;
const sub = (t: ReactNode, cls = 'mono-muted') => <div className={cls}>{t}</div>;

export function VendorFile({ vid }: { vid: string }) {
  const { A, select, print } = useAA();
  const F = A.vendorFile(vid), d = F.data, c = F.contract, As = F.assessment;
  const flag = (b: boolean, t: string) => b ? <><span className="pill warn">{t}</span> </> : null;
  const row = (id: string, cls = '') => ({ className: 'row' + cls, 'data-sel': print ? undefined : id, onClick: print ? undefined : () => select(id) });
  const flowTab = (list: Any[], dir: 'in' | 'out') => list.length ? (
    <table className="t"><thead><tr><th>Flow</th><th>{dir === 'in' ? 'From' : 'To'}</th><th>Data</th><th>Tier</th><th>Purpose and basis</th><th>Method</th><th>In transit</th><th>Transfer</th></tr></thead>
      <tbody>{list.map((f: Any) => {
        const o = dir === 'in' ? f.from : f.to;
        return <tr key={f.id} {...row(f.id)}>
          <td className="nw">{f.id}{f.status !== 'Active' ? sub(f.status) : null}</td>
          <td>{o.id + ' ' + o.name}{sub([(A.vendor(o.vendor) || {}).name, o.jurisdiction].filter(Boolean).join(' · '))}</td>
          <td>{f.categories.map((x: Any) => x.name).join(', ')}</td>
          <td><TierChip t={f.tier} /></td>
          <td>{f.purpose ? f.purpose : <span className="bad">No purpose</span>}{sub(f.lawfulBasis || 'No lawful basis', f.lawfulBasis ? 'mono-muted' : 'bad')}</td>
          <td>{f.method}{sub(f.frequency)}</td>
          <td><YnTag v={f.encryptedInTransit} /></td>
          <td>{f.crossBorder ? <><span className={A.transfer(A.anyObj(f.id)).ok === false ? 'bad' : ''}>{f.from.jurisdiction + '›' + f.to.jurisdiction}</span>{sub(f.transferStatus + (f.onwardTransfer ? ', onward' : ''))}</> : muted(f.transferStatus)}</td>
        </tr>;
      })}</tbody></table>) : <p className="mono-muted">None.</p>;
  const jurText = F.vendor.jurisdiction + (F.vendor.jurisdictionName ? ' ' + F.vendor.jurisdictionName : '');
  return (
    <div className="vf">
      <div className="vfh">
        <div><div className="sn">VENDOR DATA FILE · {F.vendor.id}</div><h1>{F.vendor.name}</h1>
          <p className="mono-muted">{[F.vendor.type, F.vendor.jurisdiction && jurText, F.vendor.relationshipOwner && 'owner ' + F.vendor.relationshipOwner].filter(Boolean).join(' · ')}</p></div>
        <div className="vfs"><TierLabel t={d.highestTier} />
          <div>{flag(d.health, 'PHI')}{flag(d.paymentCard, 'PCI')}{flag(d.specialCategory, 'Special category')}{flag(d.children, 'Children')}{flag(d.credentials, 'Credentials')}</div>
          <div className="mono-muted">{A.plural(F.summary.openFindings, 'open finding') + (F.summary.worstSeverity ? ', worst ' + F.summary.worstSeverity.toLowerCase() : '')}</div></div>
      </div>
      <Tiles list={[['Categories', d.categories.length, false, ''], ['Data subjects', d.subjects.length, false, A.trunc(d.subjects.join(', '), 28)],
        ['Flows in', F.flowsIn.length, false, d.volumePerMonth ? Number(d.volumePerMonth).toLocaleString('en-US') + ' records a month' : ''],
        ['Passed on', F.flowsOut.length, false, A.plural(F.subprocessors.length, 'onward vendor')],
        ['DPA', c.dpa || 'None', c.dpaRequired && c.dpa !== 'Signed', c.dpaRequired ? 'required' : 'not required'],
        ['BAA', c.baaRequired ? c.baa || 'None' : 'n/a', c.baaRequired && c.baa !== 'Signed', c.baaRequired ? 'health data' : ''],
        ['Assessment', As.status, As.status === 'Overdue' || As.status === 'Never assessed', As.nextDue ? 'due ' + A.fmtD(As.nextDue) : '']]} />
      <div className="pair">
        <div className="fig"><h2><b>1</b>Vendor</h2><Kv rows={[['Type', F.vendor.type], ['Jurisdiction', jurText], ['Owner', F.vendor.relationshipOwner], ['Contact', F.vendor.contact],
          ['Certifications', F.vendor.certifications.join('; ') + (F.vendor.dpfCertified ? ' · DPF certified' : '')], ['Risk rating', F.vendor.riskRating], ['Notes', F.vendor.notes]]} /></div>
        <div className="fig"><h2><b>2</b>Agreements and assessment</h2><Kv rows={[
          ['DPA', <><AgreeTag v={c.dpa} />{c.dpaSigned ? ' · signed ' + A.fmtD(c.dpaSigned) : ''}{c.dpaRequired ? null : <> {muted('not required by policy')}</>}</>],
          ['BAA', c.baaRequired ? <AgreeTag v={c.baa} f="baa" /> : muted(c.baa || 'Not needed')],
          ['Breach notice', c.breachNoticeHours != null ? c.breachNoticeHours + ' hours' : muted('Not recorded')],
          ['Sub-processors', c.subprocessorNoticeRequired ? 'Notice required' : muted('No notice clause recorded')],
          ['Last assessed', As.lastAssessed ? A.fmtD(As.lastAssessed) : muted('Never')], ['Next due', As.nextDue ? A.fmtD(As.nextDue) : ''], ['Status', As.status]]} /></div>
      </div>
      <div className="fig"><h2><b>3</b>Data it receives and holds</h2>
        {d.categories.length ? <table className="t"><thead><tr><th>Category</th><th>Class</th><th>Tier</th><th>Subjects</th><th>Retention policy</th></tr></thead>
          <tbody>{d.categories.map((x: Any) => <tr key={x.id} {...row(x.id)}><td>{x.id + ' ' + x.name}{x.planned ? <> <em className="mono-muted">planned, not yet held</em></> : null}</td><td>{x.class}</td><td><TierChip t={x.tier} /> {x.tier}</td><td>{x.subjects.join(', ')}</td><td>{A.months(x.retentionPolicyMonths)}</td></tr>)}</tbody></table>
          : <p className="mono-muted">No data mapped to this vendor.</p>}
        <p className="cap" style={{ marginTop: 6 }}>{d.purposes.length ? <><b>Purposes:</b> {d.purposes.join('; ')}. </> : null}{d.lawfulBases.length ? <><b>Lawful bases:</b> {d.lawfulBases.join('; ')}. </> : null}
          {d.activities.length ? <><b>Activities:</b> {d.activities.map((x: Any) => x.id + ' ' + x.name).join('; ')}.</> : null}</p></div>
      <div className="fig"><h2><b>4</b>Systems it runs for the organisation</h2>
        {F.systems.length ? <table className="t"><thead><tr><th>System</th><th>Type</th><th>Jurisdiction</th><th>At rest</th><th>Retention</th><th>Owner</th></tr></thead>
          <tbody>{F.systems.map((s: Any) => <tr key={s.id} {...row(s.id)}><td>{s.id + ' ' + s.name}</td><td>{s.type}</td><td>{s.jurisdiction}</td><td><YnTag v={s.encryptedAtRest} need="rest" /></td><td>{A.months(s.retentionMonths)}</td><td>{s.owner}</td></tr>)}</tbody></table>
          : <p className="mono-muted">None linked.</p>}</div>
      <div className="fig"><h2><b>5</b>Flows in</h2>{flowTab(F.flowsIn, 'in')}</div>
      <div className="fig"><h2><b>6</b>Passed on</h2>{flowTab(F.flowsOut, 'out')}{F.flowsInternal.length ? <p className="mono-muted">Also {A.plural(F.flowsInternal.length, 'flow')} between this vendor's own systems.</p> : null}</div>
      <div className="fig"><h2><b>7</b>Onward chain</h2>
        {F.subprocessors.length ? <table className="t"><thead><tr><th>Vendor</th><th>Position</th><th>Jurisdiction</th><th>DPA</th><th>BAA</th><th>Shares</th></tr></thead>
          <tbody>{F.subprocessors.map((x: Any) => <tr key={x.id} {...row(x.id)}><td>{x.id + ' ' + x.name}{sub(x.type)}</td><td>{x.hops === 1 ? 'Direct' : 'Fourth party · ' + x.hops + ' hops'}</td><td>{x.jurisdiction}</td><td><AgreeTag v={x.dpa} /></td><td>{x.baa}</td>
            <td>{x.categories.map((cc: string) => A.cat(cc) ? A.cat(cc).name : cc).join(', ')}</td></tr>)}</tbody></table>
          : <p className="mono-muted">This vendor passes no data to other vendors.</p>}
        {F.transfers.crossBorder ? <p className="cap" style={{ marginTop: 6 }}><b>Transfers:</b> to {F.transfers.destinations.join(', ')}{F.transfers.mechanisms.length ? ' under ' + F.transfers.mechanisms.join(', ') : ''}.
          {F.transfers.gaps.length ? <> <span className="bad">Gaps: {F.transfers.gaps.join(', ')}.</span></> : null}</p> : null}</div>
      <div className="fig"><h2><b>8</b>Findings</h2>
        {F.findings.length ? <table className="t"><thead><tr><th>Ref</th><th>Severity</th><th>Item</th><th>Finding</th><th>Status</th></tr></thead>
          <tbody>{F.findings.map((f: Any) => <tr key={f.ref + f.item} {...row(f.item, f.status === 'Accepted' ? ' off' : '')}><td className="nw mono-muted">{f.ref}</td><td><SevTag s={f.severity} /></td><td className="nw">{f.item}</td>
            <td><b>{f.title}</b>{f.detail ? <div className="evl">{f.detail}</div> : null}</td><td className="nw">{f.status}{f.acceptedBy ? sub(f.acceptedBy + ', ' + A.fmtD(f.reviewBy)) : null}</td></tr>)}</tbody></table>
          : <p className="good">No findings.</p>}</div>
      <p className="rule-note">Generated {A.fmtD(F.generated)} from {F.organisation}, register revision {F.revision}. Worked out from the register by fixed rules; the same register always gives the same file. Schema {F.schema}.</p>
    </div>);
}

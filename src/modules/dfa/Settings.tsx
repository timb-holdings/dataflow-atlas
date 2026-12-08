// Sheet S, the Data Flow Atlas's settings (web/js/09-settings.js), in React.
import { useRef, useState } from 'react';
import { Fld, Sel } from '../app/Forms';
import { SheetHead, Tab, TierChip, useAA, type Any } from './ui';

let rowKey = 0;

export function SettingsSheet() {
  const { A, changed } = useAA();
  const { DB } = A, m = DB.meta;
  const form = useRef<HTMLFormElement>(null);
  const [jur, setJur] = useState<{ k: number; j: Any }[]>(() => DB.jurisdictions.map((j: Any) => ({ k: rowKey++, j })));
  const [subj, setSubj] = useState<{ k: number; u: string }[]>(() => DB.subjects.map((u: string) => ({ k: rowKey++, u })));
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const CV = A.customValues(), AL = DB.meta.aliases || {}, rows: Any[] = [];
  Object.keys(A.SEM).forEach(f => {
    const seen: Record<string, 1> = {};
    Object.keys(CV[f]).concat(Object.keys(AL[f] || {})).forEach(v => { if (seen[v] || A.SEM[f].list.indexOf(v) >= 0) return; seen[v] = 1; rows.push({ f, v, n: CV[f][v] || 0, m: (AL[f] || {})[v] || '' }); });
  });
  const jUses = (id: string) => DB.systems.filter((s: Any) => s.jurisdiction === id).length + DB.vendors.filter((v: Any) => v.jurisdiction === id).length;
  const uUses = (u: string) => DB.categories.filter((c: Any) => (c.subjects || []).indexOf(u) >= 0).length;

  const apply = (e: React.FormEvent) => {
    e.preventDefault();
    const el = form.current!, v = A.formVals(el), err: string[] = [];
    const val = (r: Element, s: string) => (r.querySelector(s) as HTMLInputElement).value;
    const chk = (r: Element, s: string) => (r.querySelector(s) as HTMLInputElement).checked;
    ['title', 'org', 'preparedBy', 'note', 'controllerName', 'controllerContact', 'dpoName', 'dpoContact', 'euRepresentative'].forEach(k => { m[k] = (v[k] || '').trim(); });
    A.THRESHOLDS.forEach((x: Any) => { const n = A.num(v[x[0]]); if (n == null || n < 0) err.push(x[1] + ' must be a number of zero or more.'); else m[x[0]] = n; });
    A.TIER_ORDER.forEach((t: string) => {
      const T = m.tiers[t];
      T.name = (v['t_' + t + '_name'] || t).trim();
      ['weight', 'assessMonths'].forEach(k => { const n = A.num(v['t_' + t + '_' + k]); if (n == null || n < 0) err.push(t + ' ' + k + ' must be a number.'); else T[k] = n; });
      T.transit = v['t_' + t + '_transit']; T.rest = v['t_' + t + '_rest']; T.dpa = v['t_' + t + '_dpa'];
    });
    const subs: string[] = [], uRen: Record<string, string> = {}, uDel: Record<string, 1> = {}, seenU: Record<string, 1> = {};
    Array.from(el.querySelectorAll('#utab .urow')).forEach(r => {
      const o = r.getAttribute('data-orig') || '', n = val(r, '.uname').trim(), del = chk(r, '.udel');
      if (del) { if (o) uDel[o] = 1; return; } if (!n) { if (o) err.push('Group "' + o + '" needs a name, or tick Remove.'); return; }
      if (seenU[n.toLowerCase()]) { err.push('Group ' + n + ' is listed twice.'); return; } seenU[n.toLowerCase()] = 1; subs.push(n); if (o && o !== n) uRen[o] = n;
    });
    const js: Any[] = [], jRen: Record<string, string> = {}, jDel: Record<string, 1> = {}, seenJ: Record<string, 1> = {};
    Array.from(el.querySelectorAll('#jtab .jrow')).forEach(r => {
      const o = r.getAttribute('data-orig') || '', id = A.normId(val(r, '.jid')), del = chk(r, '.jdel');
      if (del) { if (o) jDel[o] = 1; return; } if (!id) { if (o || val(r, '.jname').trim()) err.push('Every jurisdiction needs an ID, or tick Remove.'); return; }
      if (!A.ID_RE.test(id)) { err.push('Jurisdiction ID ' + id + ' uses characters IDs cannot use.'); return; }
      if (seenJ[id]) { err.push('Jurisdiction ' + id + ' is listed twice.'); return; } seenJ[id] = 1;
      js.push({ id, name: val(r, '.jname').trim() || id, regime: val(r, '.jreg').trim(), restricted: chk(r, '.jres'), adequate: A.splitIds(val(r, '.jadq')).map(A.normId) }); if (o && o !== id) jRen[o] = id;
    });
    if (err.length) { setMsg({ ok: false, t: err.join(' ') }); return; }
    js.forEach(j => { j.adequate = A.uniq(j.adequate.map((a: string) => jRen[a] || a).filter((a: string) => !jDel[a] && a !== j.id)); });
    DB.categories.forEach((c: Any) => { c.subjects = A.uniq((c.subjects || []).map((s: string) => uRen[s] || s).filter((s: string) => !uDel[s])); });
    DB.systems.concat(DB.vendors).forEach((o: Any) => { if (jRen[o.jurisdiction]) o.jurisdiction = jRen[o.jurisdiction]; else if (jDel[o.jurisdiction]) o.jurisdiction = ''; });
    DB.subjects = subs; DB.jurisdictions = js;
    const al: Record<string, Record<string, string>> = {};
    Array.from(el.querySelectorAll('#atab .arow')).forEach(r => { const f = r.getAttribute('data-f')!, x = r.getAttribute('data-v')!, mm = (r.querySelector('.amap') as HTMLSelectElement).value; if (mm) (al[f] = al[f] || {})[x] = mm; });
    DB.meta.aliases = al;
    setJur(js.map(j => ({ k: rowKey++, j }))); setSubj(subs.map(u => ({ k: rowKey++, u })));
    changed();
    setMsg({ ok: true, t: 'Applied. Save from the bar to keep it.' });
  };
  const defaults = () => { A.THRESHOLDS.forEach((x: Any) => { DB.meta[x[0]] = A.DEF_META[x[0]]; }); DB.meta.tiers = A.clone(A.DEF_TIERS); changed(); };
  const num = (name: string, v: Any, step = 'any', label?: string) => <input name={name} type="number" step={step} min="0" aria-label={label} defaultValue={v == null ? '' : v} />;
  const txt = (name: string, v: Any, label?: string) => <input name={name} type="text" aria-label={label} defaultValue={v == null ? '' : v} />;
  const stamp = JSON.stringify(m);

  return (
    <div className="page">
      <SheetHead n="S" title="Settings" lede="Everything the analyses use that is a judgement rather than a fact: tier policy, the transfer rules for each jurisdiction and the thresholds behind each finding. Changes apply as unsaved edits; save from the bar to keep them." />
      <form id="setf" ref={form} onSubmit={apply} key={stamp}>
        <div className="fig"><Tab n="S.1" title="Title block" />
          <div className="fg sfg">
            <Fld label="Title" wide={2}>{txt('title', m.title)}</Fld>
            <Fld label="Client" wide={2}>{txt('org', m.org)}</Fld>
            <Fld label="Prepared by" wide={2}>{txt('preparedBy', m.preparedBy)}</Fld>
            <Fld label="Note shown in the empty file panel" wide={2}>{txt('note', m.note)}</Fld>
          </div>
          <p className="rule-note" style={{ marginTop: 10 }}>For the record of processing (Article 30): who the controller is and how to reach them.</p>
          <div className="fg sfg">
            <Fld label="Controller" wide={2} hint="blank uses the client name">{txt('controllerName', m.controllerName || '')}</Fld>
            <Fld label="Controller contact" wide={2}>{txt('controllerContact', m.controllerContact || '')}</Fld>
            <Fld label="DPO" wide={2}>{txt('dpoName', m.dpoName || '')}</Fld>
            <Fld label="DPO contact" wide={2}>{txt('dpoContact', m.dpoContact || '')}</Fld>
            <Fld label="EU or UK representative" wide={4} hint="where the GDPR needs one">{txt('euRepresentative', m.euRepresentative || '')}</Fld>
          </div></div>
        <div className="fig"><Tab n="S.2" title="Tier policy" cap="What each data tier needs. A flow takes the tier of the most sensitive category it carries; a system or vendor takes the tier of the most sensitive data it holds. Weight orders the vendor and system views. Assessment cadence 0 means no assessment is required." />
          <table className="t opol"><thead><tr><th>Tier</th><th>Name</th><th>Weight</th><th>Encryption in transit</th><th>Encryption at rest</th><th>DPA</th><th>Assess every, months</th></tr></thead>
            <tbody>{A.TIER_ORDER.map((t: string) => {
              const T = m.tiers[t];
              return <tr key={t}><td><TierChip t={t} /> {t}</td><td>{txt('t_' + t + '_name', T.name, 'Tier ' + t + ' name')}</td><td>{num('t_' + t + '_weight', T.weight, 'any', 'Tier ' + t + ' weight')}</td>
                <td><Sel name={'t_' + t + '_transit'} opts={A.NEED} val={T.transit} label={'Tier ' + t + ' encryption in transit'} /></td><td><Sel name={'t_' + t + '_rest'} opts={A.NEED} val={T.rest} label={'Tier ' + t + ' encryption at rest'} /></td>
                <td><Sel name={'t_' + t + '_dpa'} opts={['Required', 'Not required']} val={T.dpa} label={'Tier ' + t + ' DPA'} /></td><td>{num('t_' + t + '_assessMonths', T.assessMonths, '1', 'Tier ' + t + ' assess every, months')}</td></tr>;
            })}</tbody></table>
          <p className="rule-note">Classes and the tier each starts in: {A.CLASS_DEF.map((c: Any) => c[0] + ' ' + c[1]).join(' · ')}. A category can override its tier.</p></div>
        <div className="fig"><Tab n="S.3" title="Thresholds" />
          <div className="fg sfg">{A.THRESHOLDS.map((x: Any) => <Fld key={x[0]} label={x[1]} hint={x[2]}>{num(x[0], m[x[0]])}</Fld>)}</div></div>
        <div className="fig"><Tab n="S.4" title="Jurisdictions" cap="Where systems and vendors sit. Tick Restricts for a jurisdiction whose law needs a mechanism before personal data leaves it, and list the destinations it treats as adequate (IDs, separated by commas). Changing an ID carries through to every system and vendor." />
          <table className="t units" id="jtab"><thead><tr><th>ID</th><th>Name</th><th>Regime</th><th>Restricts</th><th>Adequate destinations</th><th className="r">Used</th><th>Remove</th></tr></thead>
            <tbody>{jur.map(({ k, j }) => { const n = j.id ? jUses(j.id) : 0; return (
              <tr key={k} className="jrow" data-orig={j.id}><td><input type="text" className="jid" defaultValue={j.id} aria-label="Jurisdiction ID" style={{ maxWidth: 80 }} /></td>
                <td><input type="text" className="jname" defaultValue={j.name} aria-label="Name" /></td><td><input type="text" className="jreg" defaultValue={j.regime || ''} aria-label="Regime" /></td>
                <td><label className="ck"><input type="checkbox" className="jres" defaultChecked={!!j.restricted} /> Yes</label></td>
                <td><input type="text" className="jadq" defaultValue={(j.adequate || []).join(', ')} aria-label="Adequate destinations" /></td><td className="r">{n}</td>
                <td><label className="ck"><input type="checkbox" className="jdel" /> {n ? 'Remove, clear from ' + n : 'Remove'}</label></td></tr>); })}</tbody></table>
          <div className="acts"><button className="btn sm" type="button" id="jadd" onClick={() => setJur(l => l.concat({ k: rowKey++, j: { id: '', name: '', regime: '', restricted: false, adequate: [] } }))}>+ Jurisdiction</button></div></div>
        <div className="fig"><Tab n="S.5" title="Data subject groups" cap="Renaming a group renames it on every category; removing one in use clears it from those categories." />
          <table className="t units" id="utab"><thead><tr><th>Group</th><th className="r">Categories</th><th>Remove</th></tr></thead>
            <tbody>{subj.map(({ k, u }) => { const n = u ? uUses(u) : 0; return (
              <tr key={k} className="urow" data-orig={u}><td><input type="text" className="uname" defaultValue={u} aria-label="Group name" /></td><td className="r">{n}</td>
                <td><label className="ck"><input type="checkbox" className="udel" /> {n ? 'Remove, clear from ' + n : 'Remove'}</label></td></tr>); })}</tbody></table>
          <div className="acts"><button className="btn sm" type="button" id="uadd" onClick={() => setSubj(l => l.concat({ k: rowKey++, u: '' }))}>+ Group</button></div></div>
        <div className="fig"><Tab n="S.6" title="Your own values" cap="Every list accepts values of your own. Where a value feeds a check, say which built-in value it behaves like; until you do, the cautious default in brackets applies. Values used only for display (hosting, method, frequency, lawful basis, vendor type, role) need nothing here." />
          {rows.length ? <table className="t units" id="atab"><thead><tr><th>Field</th><th>Your value</th><th className="r">Used on</th><th>Behaves like</th></tr></thead>
            <tbody>{rows.map(r => <tr key={r.f + ':' + r.v} className="arow" data-f={r.f} data-v={r.v}><td>{A.SEM[r.f].label}</td><td><b>{r.v}</b></td><td className="r">{r.n}</td>
              <td><Sel name="al" className="amap" opts={[['', 'Not set (' + A.SEM[r.f].def + ')']].concat(A.SEM[r.f].list.map((x: string) => [x, x]))} val={r.m} label={A.SEM[r.f].label + ' ' + r.v + ', behaves like'} /></td></tr>)}</tbody></table>
            : <p className="mono-muted">None yet. Type your own value in any form or CSV and it appears here.</p>}</div>
        <div className="ferr" id="serr">{msg ? (msg.ok ? <span className="good">{msg.t}</span> : msg.t) : null}</div>
        <div className="acts"><button className="btn pri" type="submit">Apply settings</button><button className="btn" type="button" id="sdef" onClick={defaults}>Restore default policy and thresholds</button></div>
      </form>
    </div>);
}

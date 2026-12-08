// The Data Flow Atlas's entry forms (web/js/05-forms.js), in React. The atlas's
// own FIELDS drive add, edit and validation; the accept-risk form is the kit's.
import { useRef, useState } from 'react';
import { Fld, Modal, Sel } from '../app/Forms';
import { Combo, Multi, RefSel } from '../kit/forms';
import { useAA, type Any } from './ui';
export { AcceptForm } from '../app/Forms';

export function RecordForm({ kind, id, pre, close }: { kind: string; id: string | null; pre?: string; close(): void }) {
  const { A, st, changed } = useAA();
  const form = useRef<HTMLFormElement>(null);
  const [err, setErr] = useState('');
  const [armed, setArmed] = useState(false);
  const { DB } = A;
  const list = DB[A.KIND_LIST[kind]], o = id ? A.byId(list, id) : null, isNew = !o;
  const [v] = useState(() => {
    const x = o ? A.clone(o) : Object.assign({ id: A.nextId(list, A.KIND_PREFIX[kind][0], A.KIND_PREFIX[kind][1]) }, A.clone(A.NEW_DEFAULTS[kind]));
    if (isNew && pre) String(pre).split(';').forEach(p => { const kv = p.split(':'); if (kv.length === 2) x[kv[0]] = kv[1]; });
    return x;
  });
  const del = () => {
    const refs = A.referencesTo(id);
    if (!armed) {
      setArmed(true);
      setErr(refs.length ? (kind === 'sys' ? 'Also removes ' + A.plural(refs.length, 'flow') + ' in or out of it: ' : 'Also clears it from ' + A.plural(refs.length, 'record') + ': ') + refs.slice(0, 8).join(', ') + (refs.length > 8 ? '…' : '') + '.' : 'Removes it from the register. You can discard before saving.');
      return;
    }
    A.removeRecord(kind, id); close(); if (st.sel === id) st.sel = null; changed();
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const fv = A.formVals(form.current), errs: string[] = [];
    const nid = o ? o.id : A.normId(fv.id);
    if (!nid) errs.push('ID is required.');
    else if (!o && !A.ID_RE.test(nid)) errs.push('IDs use letters, digits, dots, hyphens and underscores, for example SY-10.');
    if (!o && nid && A.kindOf(nid)) errs.push('ID ' + nid + ' is already in use.');
    if (kind !== 'flow' && !(fv.name || '').trim()) errs.push('Name is required.');
    const rec = o ? A.clone(o) : {};
    A.FIELDS[kind].forEach((f: Any) => {
      const k = f[0], t = f[2], x = f[3] || {}; if (k === 'id') return;
      const val = fv[k];
      if (t === 'num') { if (val === '' || val == null) rec[k] = null; else if (isNaN(+val)) errs.push(f[1] + ' must be a number.'); else if (+val < 0) errs.push(f[1] + ' cannot be negative.'); else rec[k] = +val; }
      else if (t === 'bool') rec[k] = !!val;
      else if (t === 'multi') rec[k] = val || [];
      else if (t === 'combo') { const cv = (val == null ? '' : String(val)).trim(); rec[k] = cv ? A.canon(cv, x.opts) : ((A.NEW_DEFAULTS[kind] || {})[k] || ''); }
      else rec[k] = (val == null ? '' : String(val)).trim();
    });
    if (kind === 'flow') {
      if (!rec.from || !rec.to) errs.push('Choose where the flow starts and ends.');
      else if (rec.from === rec.to) errs.push('A flow needs two different systems.');
      if (!rec.categories.length) errs.push('Tick at least one data category.');
    }
    if (A.rxCheck) errs.push(...A.rxCheck(kind, rec));
    if (errs.length) { setErr(errs.join(' ')); return; }
    rec.id = nid; delete rec.stub;
    if (o) { const i = list.indexOf(A.byId(list, o.id)); list[i] = rec; } else list.push(rec);
    close(); A.DB = A.normalise(A.DB); st.sel = nid; changed();
  };
  const fields = A.FIELDS[kind].map((f: Any) => {
    const k = f[0], lab = f[1], t = f[2], x = f[3] || {}, val = v[k];
    const af = k === 'name';
    if (t === 'id') return <Fld key={k} label={lab} hint={isNew ? 'upper case; fixed once added' : ''}><input name="id" type="text" defaultValue={val == null ? '' : val} readOnly={!isNew} autoCapitalize={isNew ? 'characters' : undefined} spellCheck={isNew ? false : undefined} /></Fld>;
    if (t === 'text') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint}><input name={k} type="text" defaultValue={val == null ? '' : val} required={!!x.req} autoFocus={af} /></Fld>;
    if (t === 'num') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint}><input name={k} type="number" step="any" min="0" defaultValue={val == null ? '' : val} /></Fld>;
    if (t === 'date') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint}><input name={k} type="date" defaultValue={val == null ? '' : val} /></Fld>;
    if (t === 'sel') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint}><Sel name={k} opts={x.opts} val={val == null ? '' : val} /></Fld>;
    if (t === 'combo') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint || (A.SEM[k] ? 'or type your own' : 'pick or type')}><Combo kind={kind} k={k} opts={x.opts} val={val} /></Fld>;
    if (t === 'ref') return <RefSel key={k} name={k} opts={x.opts()} val={val} label={lab} hint={x.hint} wide={x.wide} />;
    if (t === 'bool') return <label key={k} className="fl"><span>{lab}{x.hint ? <> <em>{x.hint}</em></> : null}</span><span className="ck"><input type="checkbox" data-bool="1" name={k} defaultChecked={!!val} /> Yes</span></label>;
    if (t === 'area') return <Fld key={k} label={lab} wide={x.wide} hint={x.hint}><textarea name={k} rows={2} defaultValue={val || ''} /></Fld>;
    if (t === 'multi') return <Multi key={k} name={k} label={lab} items={x.items()} cur={val || []} none={'None defined yet. ' + (k === 'subjects' ? 'Add subject groups in Settings.' : 'Add data categories first.')} />;
    return null;
  });
  return (
    <Modal>
      <div className="mhd"><span className="sn">{(isNew ? 'NEW ' : 'EDIT ') + A.KIND_NAME[kind].toUpperCase()}</span><h3>{isNew ? 'Add ' + A.KIND_NAME[kind].toLowerCase() : v.id + ' ' + A.nameOf(v.id)}</h3></div>
      <form id="frm" autoComplete="off" ref={form} onSubmit={submit}>
        <div className="fg">{fields}</div>
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts">
          {isNew ? null : <button className="btn danger" type="button" id="fdel" onClick={del}>{armed ? 'Confirm delete' : 'Delete'}</button>}
          <span className="tabsp" /><button className="btn" type="button" id="fcan" onClick={close}>Cancel</button><button className="btn pri" type="submit">{isNew ? 'Add' : 'Apply'}</button>
        </div>
      </form>
    </Modal>);
}

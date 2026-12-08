// The Data Flow Atlas's exports (web/js/11-report.js), in React: the full report,
// vendor data files in every format, the vendor pack, and the register CSVs and JSON.
import { useRef, useState, type ReactElement } from 'react';
import { api } from '../../api';
import { fonts, renderOff } from '../app/Report';
import { Fld, Modal, Sel } from '../app/Forms';
import { ATLAS_CSS } from './atlas.css.generated';
import { FindingsSheet, ProtectSheet, RopaSheet, SubjectsSheet, TransfersSheet, VendorsSheet } from './Analysis';
import { MapSVG } from './MapSheet';
import { DsarSheet, RecordsSheet } from './RecordsSheets';
import { REG_TABS, RegTable } from './Register';
import { VendorFile } from './VendorFile';
import { SevTag, Tab, Tiles, useAA, type Any, type Ctx } from './ui';

export const REPORT_SECTIONS: [string, string, boolean][] = [
  ['summary', 'Executive summary', true], ['map', 'Fig. 1 Data flow map', true], ['transfers', 'Transfers', true], ['ropa', 'Record of processing', true], ['protect', 'Protection and retention', true],
  ['vendors', 'Vendors', true], ['subjects', 'Subjects', false], ['records', 'Retention and disposition', true], ['dsars', 'Data subject requests', true], ['findings', 'Findings', true], ['register', 'Register tables', true], ['vfiles', 'Vendor data files', true], ['history', 'Revision history', true]];
const SHEETS: Record<string, () => ReactElement> = {
  transfers: () => <TransfersSheet />, ropa: () => <RopaSheet />, protect: () => <ProtectSheet />, vendors: () => <VendorsSheet />, subjects: () => <SubjectsSheet />, records: () => <RecordsSheet />, dsars: () => <DsarSheet />, findings: () => <FindingsSheet />
};

function Cover({ opts, scopeText, draft }: { opts: Any; scopeText: string; draft: boolean }) {
  const { A } = useAA();
  const m = A.DB.meta;
  return (
    <div className="rtb">
      <div className="rt"><div className="lbl">Report · {opts.forOrg || m.org}</div><div className="ttl">{m.title || A.APP_NAME} <i>where personal data goes</i></div><div>{scopeText}</div></div>
      <div><div className="lbl">Revision</div><div className="v">{m.revision}{draft ? ' draft' : ''}</div></div>
      <div><div className="lbl">Dated</div><div className="v">{A.fmtD(m.updated)}</div></div>
      <div><div className="lbl">Prepared by</div><div className="v">{m.preparedBy}</div></div>
      <div><div className="lbl">Marking</div><div className="v">{opts.mark || 'None'}</div></div>
    </div>);
}

function Summary({ opts, scopeText, draft }: { opts: Any; scopeText: string; draft: boolean }) {
  const { A } = useAA();
  const { DB } = A;
  const K = A.kpiData(), F = A.activeFindings(), nAcc = A.findings().length - F.length;
  const top = F.filter((f: Any) => f.sev === 'Critical' || f.sev === 'High').slice(0, 12);
  const cg = K.cg.map((v: string) => v + ' ' + A.nameOf(v) + ': ' + F.filter((f: Any) => f.id === v && ['dpa', 'baa', 'dsa', 'dpa-nr'].indexOf(f.code) >= 0).map((f: Any) => f.title.toLowerCase()).join('; '));
  return (
    <section className="rcover">
      <Cover opts={opts} scopeText={scopeText} draft={draft} />
      <Tiles list={[['Systems', DB.systems.length, false, ''], ['Flows', K.LF.length, false, K.p1.length + ' carry P1'], ['Vendors', DB.vendors.length, false, ''], ['Cross-border', K.xb.length, K.xg.length > 0, A.plural(K.xg.length, 'gap')],
        ['Contract gaps', K.cg.length, K.cg.length > 0, 'vendors'], ['Basis gaps', K.bg.length, K.bg.length > 0, 'flows'], ['Findings', K.ch.length, K.ch.length > 0, 'critical or high']]} />
      <div className="rsum">
        <div><h2><b>1</b>Highest-severity findings</h2>
          <ol className="kf">{top.map((f: Any) => <li key={f.key}><SevTag s={f.sev} /> <b>{f.id ? f.id + ' ' + A.nameOf(f.id) : 'Register'}</b>: {f.title}. <span className="mono-muted">{f.detail}</span></li>)}</ol>
          {F.length > top.length || nAcc ? <p className="mono-muted">{A.plural(F.length, 'open finding') + (nAcc ? ' and ' + nAcc + ' accepted' : '')}; the full list is in the Findings section.</p> : null}</div>
        <div><h2><b>2</b>Transfers without a valid mechanism</h2>
          {K.xg.length ? <ul className="kf">{K.xg.map((f: Any) => { const x = A.transfer(f); return <li key={f.id}><b>{f.id}</b> {A.nameOf(f.from) + ' to ' + A.nameOf(f.to) + ', ' + x.from + ' to ' + x.to + ': ' + x.state.toLowerCase()}</li>; })}</ul>
            : <p>None. Every restricted transfer mapped has a mechanism or an adequate destination.</p>}
          <h2 style={{ marginTop: 12 }}><b>3</b>Vendors short of the agreements policy needs</h2>
          {cg.length ? <ul className="kf">{cg.map((g: string) => <li key={g}>{g}</li>)}</ul> : <p>None found.</p>}
          <h2 style={{ marginTop: 12 }}><b>4</b>Method</h2>
          <p>Every figure is worked out from the register by fixed rules. A flow takes the tier of the most sensitive data it carries; a system or vendor the tier of the most sensitive data it holds. Transfers follow the jurisdiction rules in Settings. Severity follows the tier. The same register always gives the same report.</p></div>
      </div>
    </section>);
}

async function shell(A: Any, title: string, mark: string, body: string[], gen: Date) {
  return '<!DOCTYPE html>\n<html lang="en-GB" data-plate="paper">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>' + title + '</title>\n' + (await fonts()) + '\n<style>' + ATLAS_CSS + A.REPORT_CSS + '</style>\n</head>\n<body class="report">\n' +
    '<div class="screen-note">Print or save as PDF from your browser (Cmd+P or Ctrl+P). Landscape and background graphics are set for you.</div>' +
    body.map(b => b.replace(/^<section class="(rsec|rcover[^"]*)">/, x => x + '<div class="rfoot"><span>' + title + '</span><span>' + mark + '</span><span>Generated ' + A.esc(A.fmtDate(gen)) + '</span></div>')).join('\n') + '\n</body>\n</html>\n';
}
const strip = (h: string) => h.replace(/ data-sel="[^"]*"/g, '');

export async function buildVendorReport(ctx: Ctx, vids: string[], opts: Any) {
  const { A } = ctx, gen = new Date(), draft = A.isDirty();
  const title = A.esc((opts.forOrg || A.DB.meta.org) + ' · vendor data file' + (vids.length === 1 ? ' · ' + vids[0] + ' ' + A.vendor(vids[0]).name : 's') + ' · Rev. ' + A.DB.meta.revision + (draft ? ' draft' : ''));
  const body = vids.map((id, i) => '<section class="' + (i ? 'rsec' : 'rcover slim') + '">' + (i ? '' : renderOff(ctx, <Cover opts={opts} scopeText={vids.length === 1 ? 'Vendor data file' : A.plural(vids.length, 'vendor data file')} draft={draft} />)) + strip(renderOff(ctx, <VendorFile vid={id} />)) + '</section>');
  return shell(A, title, A.esc(opts.mark || ''), body, gen);
}

export async function buildReport(ctx: Ctx, opts: Any) {
  const { A, st } = ctx;
  const keep = { q: st.q, subj: st.subj, tier: st.tier, type: st.type, jur: st.jur, flag: st.flag, sel: st.sel, sort: st.sort, reg: st.reg, fsev: st.fsev, fcat: st.fcat, trace: st.trace, iso: st.iso, zoom: st.zoom, allSubj: st.allSubj, shut: st.shut, open: st.open };
  if (opts.scope !== 'filter') { st.q = ''; st.subj = ''; st.tier = ''; st.type = ''; st.jur = ''; st.flag = false; }
  st.sel = null; st.sort = {}; st.fsev = ''; st.fcat = ''; st.trace = ''; st.iso = false; st.zoom = 1; st.allSubj = true; st.shut = {}; st.open = {};
  const body: string[] = [], draft = A.isDirty(), gen = new Date(), esc = A.esc;
  const off = (el: ReactElement) => renderOff(ctx, el);
  A.bust();
  try {
    const scopeText = opts.scope === 'filter' ? 'Filtered view: ' + [st.subj && ('subjects ' + st.subj), st.tier && ('tier ' + st.tier), st.type && ('type ' + st.type), st.jur && ('jurisdiction ' + st.jur), st.flag && 'critical and high findings only', st.q && ('search “' + st.q + '”')].filter(Boolean).join(', ') : 'Whole register';
    if (opts.sections.indexOf('summary') >= 0) body.push(off(<Summary opts={opts} scopeText={scopeText} draft={draft} />));
    else body.push(off(<section className="rcover slim"><Cover opts={opts} scopeText={scopeText} draft={draft} /></section>));
    REPORT_SECTIONS.forEach(s => {
      if (opts.sections.indexOf(s[0]) < 0) return;
      if (s[0] === 'map') body.push('<section class="rsec"><div class="page"><div class="sheethd"><div class="sn">SHEET 01</div><h1>Data flow map</h1><p>Where personal data enters on the left, the systems that keep it, the processors that receive it and who they pass it to. Each line is one flow toward its receiver.</p></div>' + off(<MapSVG hostW={1420} hostH={0} />) + '</div></section>');
      else if (SHEETS[s[0]]) body.push('<section class="rsec">' + off(SHEETS[s[0]]()) + '</section>');
      else if (s[0] === 'register') body.push('<section class="rsec"><div class="page"><div class="sheethd"><div class="sn">SHEET 02</div><h1>Register</h1></div>' + REG_TABS.map((r, i) => '<div class="fig">' + off(<><Tab n={'2.' + (i + 1)} title={r[1]} /><RegTable which={r[0]} /></>) + '</div>').join('') + '</div></section>');
      else if (s[0] === 'vfiles') {
        const tv = (t: string) => { const i = A.TIER_ORDER.indexOf(t); return i < 0 ? 9 : i; };
        const vs = A.DB.vendors.filter((v: Any) => A.personal(A.vendorRoll(v.id).tier) && A.vendorPass(v)).sort((a: Any, b: Any) => tv(A.vendorRoll(a.id).tier) - tv(A.vendorRoll(b.id).tier) || a.id.localeCompare(b.id));
        vs.forEach((v: Any, i: number) => body.push('<section class="rsec">' + (i ? '' : '<div class="sheethd"><div class="sn">APPENDIX A</div><h1>Vendor data files</h1><p>One file per vendor holding personal data, most sensitive first.</p></div>') + strip(off(<VendorFile vid={v.id} />)) + '</section>'));
      } else if (s[0] === 'history') {
        const H = (ctx.history || []).slice(0, 25);
        body.push('<section class="rsec"><div class="page"><div class="sheethd"><div class="sn">APPENDIX B</div><h1>Revision history</h1><p>The ' + A.plural(H.length, 'most recent revision') + ', newest first.</p></div>' +
          (H.length ? H.map((r: Any) => '<div class="rev"><div class="revh"><b>Rev. ' + esc(r.rev) + '</b> · ' + esc(A.fmtD(String(r.date).slice(0, 10))) + (r.by ? ' · ' + esc(r.by) : '') + (r.note ? ' · <i>' + esc(r.note) + '</i>' : '') + ' <span class="mono-muted">' + A.plural(r.total || 0, 'change') + '</span></div>' +
            ((r.changes || []).length ? '<ul class="chg">' + r.changes.slice(0, 30).map((c: string) => '<li>' + esc(c) + '</li>').join('') + '</ul>' : '') + '</div>').join('') : '<p class="mono-muted">No revisions recorded.</p>') +
          (draft ? '<h2 style="margin-top:14px"><b>DRAFT</b>Changes not yet saved</h2><ul class="chg">' + A.diffLines(A.BASE, A.DB).map((l: Any) => '<li class="c-' + l.t + '">' + esc(l.text) + '</li>').join('') + '</ul>' : '') + '</div></section>');
      }
    });
  } finally { Object.assign(st, keep); A.bust(); }
  const title = esc((opts.forOrg || A.DB.meta.org) + ' · ' + A.APP_NAME + ' · Rev. ' + A.DB.meta.revision + (draft ? ' draft' : ''));
  return shell(A, title, esc(opts.mark || ''), body, gen);
}

export function ExportDialog({ close, vendor }: { close(): void; vendor?: string }) {
  const ctx = useAA();
  const { A, st, desktop, saveFile, flash } = ctx;
  const form = useRef<HTMLFormElement>(null);
  const first = vendor ? (desktop ? (vendor === '*' ? 'vpack' : 'vf-pdf') : 'vf-html') : (desktop ? 'pdf' : 'html');
  const [fmt, setFmt] = useState(first);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const EXPORTS: [string, [string, string, string?][]][] = [
    ['Report', [['pdf', 'Full report: PDF', 'desk'], ['html', 'Full report: print-ready HTML']]],
    ['Vendor data files (for a GRC system)', [['vf-pdf', 'Vendor data file: PDF', 'desk'], ['vf-html', 'Vendor data file: print-ready HTML'], ['vf-fields', 'Vendor data file: field and value CSV'], ['vf-json', 'Vendor data file: JSON'],
      ['vendors', 'Vendor register: one row per vendor, CSV'], ['vendor-flows', 'Vendor flows: one row per vendor and flow, CSV'], ['vendor-findings', 'Vendor findings: CSV'], ['vpack', 'Vendor pack: every vendor file and CSV into a folder', 'desk']]],
    ['Registers', [['ropa', 'Record of processing: CSV'], ['schedule', 'Retention schedule: CSV'], ['holds', 'Legal holds: CSV'], ['dispositions', 'Disposition log: CSV'], ['dsars', 'Data subject requests: CSV'], ['flows', 'Flows with endpoints, flattened: CSV'], ['findings', 'Findings: CSV'], ['sys', 'Systems: CSV'], ['cat', 'Data categories: CSV'], ['act', 'Processing activities: CSV'], ['vendor', 'Vendors (as entered): CSV'], ['json', 'Whole register: JSON (loads back into the atlas)']]]];
  const NOTES: Record<string, string> = {
    'vf-fields': 'Three columns of fields and values per vendor (Vendor ID, Vendor, Section, Field, Value): import it into any GRC record, or attach it as evidence. Every vendor gives one long sheet.',
    'vf-json': 'Schema ' + A.VENDOR_FILE_SCHEMA + ': the same content as the report, one object per vendor.', vendors: 'One row per vendor with every field flattened, lists separated by semicolons.',
    'vendor-flows': "One row per flow into, out of or within a vendor's systems.",
    vpack: 'Writes a folder holding, for each vendor, its report, JSON and field and value CSV, plus the vendor register, flows and findings CSVs and a README describing every file.'
  };
  const rep = fmt === 'html' || fmt === 'pdf', vf = /^vf-/.test(fmt);
  const vendorPack = async (opts: Any) => {
    const vids: string[] = A.DB.vendors.map((v: Any) => v.id), files: Any[] = [], stem = A.fileStem() + '-vendor-pack';
    for (const id of vids) {
      const base = id + ' ' + A.slug(A.vendor(id).name), page = await buildVendorReport(ctx, [id], opts);
      files.push({ name: base + '.html', content: page, pdf: false }, { name: base + '.pdf', content: page, pdf: true });
      files.push({ name: base + '.json', content: JSON.stringify(A.vendorFile(id), null, 1), pdf: false });
      files.push({ name: base + '-fields.csv', content: A.vendorFieldsCSV([id]), pdf: false });
    }
    files.push({ name: 'vendors.csv', content: A.vendorsCSV(), pdf: false }, { name: 'vendor-flows.csv', content: A.vendorFlowsCSV(), pdf: false }, { name: 'vendor-findings.csv', content: A.vendorFindingsCSV(), pdf: false },
      { name: 'vendor-fields.csv', content: A.vendorFieldsCSV(vids), pdf: false }, { name: 'README.txt', content: A.packReadme(vids), pdf: false });
    flash('Writing the vendor pack…');
    try { const p = await api().ExportFolder!(stem, files); flash(p ? 'Vendor pack written to ' + p + '.' : 'Export cancelled.', p ? 'ok' : 'err'); } catch (e) { flash('Vendor pack failed: ' + e, 'err'); }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const v = A.formVals(form.current), name = A.fileStem(), vids: string[] = v.vendor === '*' ? A.DB.vendors.map((x: Any) => x.id) : [v.vendor];
    const opts = { scope: v.scope, sections: v.sec || [], mark: (v.mark || '').trim(), forOrg: (v['for'] || '').trim() };
    let ids: Record<string, 1> | null = null;
    if (v.scope === 'filter') { ids = {}; A.DB.systems.forEach((s: Any) => { if (A.nodePass(s.id)) ids![s.id] = 1; }); }
    let out: { name: string; text: string; pdf?: boolean; html?: boolean };
    try {
      if (['sys', 'cat', 'act', 'vendor'].indexOf(v.fmt) >= 0) out = { name: name + '-' + A.CSV_KIND_NAME[v.fmt] + '.csv', text: A.kindCSV(v.fmt, v.fmt === 'sys' ? ids : null) };
      else if (v.fmt === 'flows') out = { name: name + '-flows.csv', text: A.flowsDetailCSV(v.scope === 'filter' ? A.liveFlows().filter(A.flowPass) : null) };
      else if (v.fmt === 'findings') out = { name: name + '-findings.csv', text: A.findingsCSV() };
      else if (v.fmt === 'ropa') out = { name: name + '-record-of-processing.csv', text: A.ropaCSV() };
      else if (['schedule', 'holds', 'dispositions', 'dsars'].indexOf(v.fmt) >= 0) out = { name: name + '-' + ({ schedule: 'retention-schedule', holds: 'legal-holds', dispositions: 'disposition-log', dsars: 'subject-requests' } as Record<string, string>)[v.fmt] + '.csv', text: A.rxCSV(v.fmt) };
      else if (v.fmt === 'json') out = { name: name + '.json', text: JSON.stringify(A.DB, null, 1) };
      else if (v.fmt === 'vendors') out = { name: name + '-vendors.csv', text: A.vendorsCSV() };
      else if (v.fmt === 'vendor-flows') out = { name: name + '-vendor-flows.csv', text: A.vendorFlowsCSV() };
      else if (v.fmt === 'vendor-findings') out = { name: name + '-vendor-findings.csv', text: A.vendorFindingsCSV() };
      else if (v.fmt === 'vf-fields') out = { name: A.vfStem(vids, name) + '-fields.csv', text: A.vendorFieldsCSV(vids) };
      else if (v.fmt === 'vf-json') out = { name: A.vfStem(vids, name) + '.json', text: JSON.stringify(vids.length === 1 ? A.vendorFile(vids[0]) : { schema: A.VENDOR_FILE_SCHEMA + '-set', organisation: A.DB.meta.org, revision: A.DB.meta.revision, generated: A.isoToday(), vendors: vids.map(A.vendorFile) }, null, 1) };
      else if (v.fmt === 'vf-html' || v.fmt === 'vf-pdf') { setBusy(true); out = { name: A.vfStem(vids, name) + (v.fmt === 'vf-pdf' ? '.pdf' : '.html'), text: await buildVendorReport(ctx, vids, opts), pdf: v.fmt === 'vf-pdf', html: v.fmt !== 'vf-pdf' }; }
      else if (v.fmt === 'vpack') { close(); vendorPack(opts); return; }
      else {
        if (!opts.sections.length) { setErr('Pick at least one section.'); return; }
        setBusy(true);
        out = { name: name + '-report.' + (v.fmt === 'pdf' ? 'pdf' : 'html'), text: await buildReport(ctx, opts), pdf: v.fmt === 'pdf', html: v.fmt !== 'pdf' };
      }
    } catch (er) { setBusy(false); setErr('Could not build the export: ' + ((er as Error)?.message || er)); return; }
    try {
      if (out.pdf) flash('Building the PDF…');
      const p = await saveFile(out.name, out.text, { html: out.html, pdf: out.pdf });
      setBusy(false);
      if (!p) { setErr('Export cancelled.'); return; }
      close(); flash(desktop ? (out.pdf ? 'Saved ' + p + '.' : 'Exported to ' + p + (out.html ? '. Opened in your browser: print to save as PDF.' : '.')) : 'Exported ' + p + '.', 'ok');
    } catch (er) { setBusy(false); setErr(out.pdf ? 'PDF failed: ' + er + '. Choose the HTML report instead and print it from your browser.' : 'Export failed: ' + er); }
  };
  return (
    <Modal>
      <div className="mhd"><span className="sn">EXPORT</span><h3>Export from {A.DB.meta.org}, rev. {A.DB.meta.revision}</h3></div>
      <form id="exf" ref={form} onSubmit={submit}>
        <div className="fg">
          <Fld label="Format" wide={2}><select name="fmt" value={fmt} onChange={e => setFmt(e.target.value)}>{EXPORTS.map(g => <optgroup key={g[0]} label={g[0]}>{g[1].filter(o => o[2] !== 'desk' || desktop).map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</optgroup>)}</select></Fld>
          <label className="fl w2" style={{ display: rep || fmt === 'sys' || fmt === 'flows' ? '' : 'none' }}><span>Scope</span><Sel name="scope" opts={[['all', 'Whole register'], ['filter', 'Current filter only' + (A.filtersOn() ? '' : ' (no filter set)')]]} val="all" /></label>
          <label className="fl w2" style={{ display: vf ? '' : 'none' }}><span>Vendor</span><Sel name="vendor" opts={[['*', 'Every vendor']].concat(A.DB.vendors.map((v: Any) => [v.id, v.id + ' ' + v.name]))} val={vendor || st.vsel || '*'} /></label>
          <div className="fl wide" id="exsec" style={{ display: rep ? '' : 'none' }}><span>Report sections</span>
            <div className="cks">{REPORT_SECTIONS.map(s => <label key={s[0]} className="ck"><input type="checkbox" name="sec" value={s[0]} defaultChecked={s[2]} /> <span>{s[1]}</span></label>)}</div></div>
          <Fld label="Classification marking" wide={2} hint="printed on every page"><input name="mark" type="text" defaultValue="Confidential" /></Fld>
          <Fld label="Prepared for" wide={2}><input name="for" type="text" defaultValue={A.DB.meta.org || ''} /></Fld>
        </div>
        <p className="rule-note" id="exnote">{NOTES[fmt] || ''}</p>
        {A.isDirty() ? <p className="bad">You have unsaved changes. The export includes them and is labelled as a draft of rev. {Number(A.BASE.meta.revision) + 1}.</p> : null}
        <div className="ferr" id="ferr">{err}</div>
        <div className="macts"><span className="tabsp" /><button className="btn" type="button" onClick={close}>Cancel</button><button className="btn pri" type="submit" disabled={busy}>{busy ? 'Working…' : 'Export'}</button></div>
      </form>
    </Modal>);
}

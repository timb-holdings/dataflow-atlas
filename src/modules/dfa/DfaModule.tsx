// The Data Flow Atlas inside The Atlas Series: its own sheets, in React, drawn one
// for one from web/js in the atlas. The atlas's engine and the pure parts of its
// sheets run unchanged (atlas.generated.js), with the shared atlas kit.
import { createDfaAtlas } from './atlas.generated';
import { extendRecords } from './records';
import { DsarSheet, RecordsSheet } from './RecordsSheets';
import './atlas.generated.css';
import { FindingsSheet, ProtectSheet, RopaSheet, SubjectsSheet, TransfersSheet, VendorsSheet } from './Analysis';
import { Dossier } from './Dossier';
import { AcceptForm, RecordForm } from './Forms';
import { ImportDialog } from './Import';
import { MapSheet } from './MapSheet';
import { RegisterSheet } from './Register';
import { ExportDialog } from './Report';
import { SettingsSheet } from './Settings';
import { DataSheet, RevisionsSheet } from './Store';
import { Shell, type AtlasConfig, type ShellProps } from '../kit/Shell';
import { useAA, type Any } from './ui';

function Filters({ set }: { set(k: string, v: Any): void }) {
  const { A, st } = useAA();
  const DB = A.DB;
  const sel = (id: string, k: string, label: string, opts: [string, string][]) =>
    <label>{label} <select id={id} value={st[k]} onChange={e => set(k, e.target.value)}><option value="">All</option>{opts.map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select></label>;
  return <>
    {sel('fsubj', 'subj', 'Subjects', DB.subjects.map((u: string) => [u, u]))}
    {sel('ftier', 'tier', 'Tier', A.TIER_ORDER.map((t: string) => [t, t + ' · ' + A.tierOf(t).name]))}
    {sel('ftype', 'type', 'Type', A.uniq(A.NODE_TYPES.concat(DB.systems.map((s: Any) => s.type).filter(Boolean))).map((c: string) => [c, c]))}
    {sel('fjur', 'jur', 'Jurisdiction', DB.jurisdictions.map((j: Any) => [j.id, j.id + ' · ' + j.name]))}
  </>;
}

export const dfaAtlas: AtlasConfig = {
  id: 'dfa', dom: 'dfa', create: (r: unknown) => extendRecords(createDfaAtlas(r)), plateKey: 'dfatlas.plate',
  views: [['map', '01', 'Map'], ['register', '02', 'Register'], ['transfers', '03', 'Transfers'], ['ropa', '04', 'RoPA'], ['protect', '05', 'Protection'],
    ['vendors', '06', 'Vendors'], ['subjects', '07', 'Subjects'], ['records', '08', 'Retention'], ['dsars', '09', 'Requests'], ['findings', '10', 'Findings'], ['revisions', '11', 'Revisions'], ['settings', 'S', 'Settings'], ['data', 'A', 'Data']],
  lbl: 'Client', sub: 'where personal data goes',
  kpis: A => {
    const K = A.kpiData(), DB = A.DB;
    return [
      ['systems', 'Systems', DB.systems.length, A.plural(DB.vendors.length, 'vendor'), false, 'Open the systems register'],
      ['flows', 'Flows', K.LF.length, K.p1.length + ' carry P1', false, 'Open the flow register'],
      ['xfer', 'Cross-border', K.xb.length, A.plural(K.xg.length, 'gap'), K.xg.length > 0, 'Flows that cross a border; gaps are restricted transfers with no valid mechanism'],
      ['contracts', 'Contract gaps', K.cg.length, 'DPA, BAA or sharing', K.cg.length > 0, 'Vendors receiving personal data without the agreement policy needs'],
      ['basis', 'Basis gaps', K.bg.length, 'flows', K.bg.length > 0, 'Personal data flows with no lawful basis on the flow or its activity'],
      ['findings', 'Crit./high findings', K.ch.length, 'of ' + K.F.length + ' open', K.ch.length > 0, 'Critical and high open findings, of all open findings' + (K.acc ? '; ' + K.acc + ' more accepted' : '')]];
  },
  kpi: (A, k) => {
    if (k === 'systems') A.st.reg = 'systems'; if (k === 'flows') A.st.reg = 'flows'; if (k === 'findings') A.st.fsev = '';
    return ({ systems: 'register', flows: 'register', xfer: 'transfers', contracts: 'vendors', basis: 'ropa', findings: 'findings' } as Record<string, string>)[k] || 'register';
  },
  clearFilters: st => { st.q = ''; st.subj = ''; st.tier = ''; st.type = ''; st.jur = ''; st.flag = false; },
  Filters,
  count: A => {
    const DB = A.DB, LF = A.liveFlows(), n = DB.systems.length;
    if (!A.filtersOn()) return A.plural(n, 'system') + ', ' + A.plural(LF.length, 'flow') + ', ' + A.plural(DB.vendors.length, 'vendor');
    const v = DB.systems.filter((s: Any) => A.nodePass(s.id)).length, fl = LF.filter(A.flowPass).length;
    return v + ' of ' + A.plural(n, 'system') + ', ' + fl + ' of ' + A.plural(LF.length, 'flow') + ' shown';
  },
  addKinds: [['sys', 'System'], ['flow', 'Flow'], ['cat', 'Data category'], ['act', 'Processing activity'], ['vendor', 'Vendor'], ['rs', 'Retention series'], ['lh', 'Legal hold'], ['ds', 'Disposition'], ['dsr', 'Rights request']],
  importLabel: 'Import CSV', findHint: 'ID, name, data, owner',
  sheets: { map: MapSheet, register: RegisterSheet, transfers: TransfersSheet, ropa: RopaSheet, protect: ProtectSheet, vendors: VendorsSheet, subjects: SubjectsSheet, records: RecordsSheet, dsars: DsarSheet,
    findings: FindingsSheet, revisions: RevisionsSheet, settings: SettingsSheet, data: DataSheet },
  sheetKey: (A, v) => v === 'settings' ? A.DB.jurisdictions.map((j: Any) => j.id).join('|') + '/' + A.DB.subjects.join('|') : v,
  extras: (A, go) => ({ vfile: (vid: string) => { A.st.vsel = vid; go('vendors'); setTimeout(() => document.getElementById('vfile')?.scrollIntoView(), 0); } }),
  Dossier, RecordForm, AcceptForm, ImportDialog, ExportDialog
};

export function DfaModule(p: ShellProps) { return <Shell cfg={dfaAtlas} {...p} />; }

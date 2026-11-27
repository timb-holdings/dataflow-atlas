// Sheet A and Sheet 09 of the Data Flow Atlas (web/js/08-store.js): the kit's
// data editor and revisions, with this atlas's schema and sheet number.
import { DataSheet as KitData, RevisionsSheet as KitRevisions } from '../app/Store';
import { useAA } from './ui';

function Schema() {
  const { A } = useAA();
  const j = (l: string[]) => l.join(', ');
  return (
    <dl>
      <dt>meta</dt><dd><code>title</code>, <code>org</code>, <code>preparedBy</code>, <code>note</code>, thresholds (<code>dpaReviewMonths</code>, <code>breachNoticeMaxHours</code>, <code>vendorConcentrationPct</code>, <code>assessWarnDays</code>) and <code>tiers</code> {'{P1..P4: name, weight, transit, rest, dpa (' + j(A.NEED) + '), assessMonths}'}.</dd>
      <dt>subjects[]</dt><dd>Data subject groups, as text.</dd>
      <dt>jurisdictions[]</dt><dd><code>id</code>, <code>name</code>, <code>regime</code>, <code>restricted</code> (true when data leaving needs a mechanism), <code>adequate[]</code> (destinations that need none).</dd>
      <dt>systems[]</dt><dd><code>id</code>, <code>name</code>, <code>type</code> ({j(A.NODE_TYPES)}), <code>vendor</code>, <code>jurisdiction</code>, <code>hosting</code>, <code>owner</code>, <code>encryptRest</code> ({j(A.YNU)}), <code>retentionMonths</code>, <code>description</code>, <code>notes</code>.</dd>
      <dt>flows[]</dt><dd><code>id</code>, <code>name</code>, <code>from</code>, <code>to</code> (system IDs), <code>categories[]</code>, <code>activity</code>, <code>status</code> ({j(A.FLOW_STATUS)}), <code>purpose</code>, <code>lawfulBasis</code>, <code>method</code>, <code>frequency</code>, <code>encryptTransit</code>, <code>mechanism</code> ({j(A.MECHS)}), <code>volume</code> (records a month), <code>notes</code>.</dd>
      <dt>categories[]</dt><dd><code>id</code>, <code>name</code>, <code>class</code> ({j(A.CLASSES)}), <code>tier</code> (optional override), <code>subjects[]</code>, <code>retentionMonths</code>, <code>regimes</code>, <code>description</code>.</dd>
      <dt>activities[]</dt><dd><code>id</code>, <code>name</code>, <code>role</code>, <code>purpose</code>, <code>lawfulBasis</code>, <code>owner</code>, <code>dpia</code> ({j(A.DPIA)}), <code>dpiaDate</code>, <code>retention</code>, <code>notes</code>.</dd>
      <dt>vendors[]</dt><dd><code>id</code>, <code>name</code>, <code>type</code> ({j(A.VENDOR_TYPES)}), <code>jurisdiction</code>, <code>owner</code>, <code>contact</code>, <code>dpa</code> and <code>baa</code> ({j(A.AGREEMENT)}), <code>dpaDate</code>, <code>breachNoticeHours</code>, <code>subprocessorNotice</code>, <code>lastAssessed</code>, <code>riskRating</code>, <code>certifications</code>, <code>notes</code>.</dd>
      <dt>acceptances[]</dt><dd><code>key</code> (finding key), <code>id</code>, <code>title</code>, <code>sev</code>, <code>owner</code>, <code>reason</code>, <code>expires</code>, <code>date</code>. Written by Accept risk on Sheet 08.</dd>
      <dt>Lists</dt><dd>Every list takes your own values as well as the ones shown. Where a value drives a check (class, system type, mechanism, DPA, BAA, encryption), set what it behaves like in Settings; <code>meta.aliases</code> holds that mapping.</dd>
      <dt>Dates</dt><dd>YYYY-MM-DD.</dd>
    </dl>);
}

export function DataSheet() {
  const { A } = useAA();
  return <KitData schema={<Schema />} summary={D => A.plural((D.systems || []).length, 'system') + ', ' + A.plural((D.vendors || []).length, 'vendor') + ', ' + A.plural((D.flows || []).length, 'flow') + ', ' + A.plural((D.activities || []).length, 'processing activity', 'processing activities')} />;
}
export const RevisionsSheet = () => <KitRevisions n="09" />;

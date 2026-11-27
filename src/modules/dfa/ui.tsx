// The Data Flow Atlas's own small renderers (web/js/02-shell.js), with the kit's shared ones.
import { Lnk, useAA } from '../kit/ui';
export * from '../kit/ui';

export function TierChip({ t, inh }: { t: string | null | undefined; inh?: boolean }) {
  const { A } = useAA();
  const k = A.TIER_ORDER.indexOf(t) >= 0 ? (t as string) : 'X';
  return <span className={'tb-chip t-' + k + (inh ? ' inh' : '')} aria-hidden="true">{k === 'X' ? '?' : k.slice(1)}</span>;
}
export function TierLabel({ t }: { t: string | null | undefined }) {
  const { A } = useAA();
  const T = t ? A.tierOf(t) : null;
  return <span className="tierlab"><TierChip t={t} />{T ? t + ' ' + T.name : 'No data'}</span>;
}
/** ynTag: an encryption answer, coloured by what it behaves like */
export function YnTag({ v, need }: { v: string | null | undefined; need?: string }) {
  const { A } = useAA();
  const s = A.sem(need === 'rest' ? 'encryptRest' : 'encryptTransit', v);
  const cls = s === 'Yes' || s === 'N/A' ? 'good' : s === 'No' ? 'bad' : 'mono-muted';
  return <span className={cls}>{v || 'Unknown'}</span>;
}
/** agreeTag: a DPA, BAA or sharing agreement status */
export function AgreeTag({ v, f }: { v: string | null | undefined; f?: string }) {
  const { A } = useAA();
  const s = A.sem(f || 'dpa', v);
  const cls = s === 'Signed' ? 'good' : s === 'Not required' ? 'mono-muted' : s === 'In negotiation' ? 'warnc' : 'bad';
  return <span className={cls}>{v || 'None'}</span>;
}
/** a system, vendor or other record by its label */
export function LnkL({ id }: { id: string }) {
  const { A } = useAA();
  return <Lnk id={id} text={A.label(id)} />;
}

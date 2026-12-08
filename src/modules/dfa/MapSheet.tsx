// Sheet 01, the data flow map (web/js/03-map.js), in React. The layout is the
// original's line for line: sources, internal systems and stores, processors,
// then sub-processors and third parties, grouped by jurisdiction in the outer
// columns; flows as lines between boxes, routed through gutters and free channels
// when they skip a column; folding, tracing, and the focus that lights a lineage.
import { FitText } from '../kit/FitText';
import { Fragment, useRef, type ReactNode } from 'react';
import { useAA, type Any } from './ui';

const COLS: [string, string, string[]][] = [['A', 'SOURCES', ['Source']], ['B', 'INTERNAL SYSTEMS AND STORES', ['Internal system', 'Data store']], ['C', 'PROCESSORS', ['Processor']], ['D', 'SUB-PROCESSORS, THIRD PARTIES', ['Sub-processor', 'Third party']]];
const MAPAUTO = 60;

function Glyph({ type, x, y }: { type: string; x: number; y: number }) {
  const g = { fill: 'none', stroke: 'var(--g2)', strokeWidth: 1 } as const;
  const X = (v: number) => x + v, Y = (v: number) => y + v;
  switch (type) {
    case 'Source': return <><circle {...g} cx={X(15)} cy={Y(12)} r={3.5} /><path {...g} d={`M${X(8)} ${Y(23)}c0-5 3-7 7-7s7 2 7 7`} /></>;
    case 'Internal system': return <><rect {...g} x={X(7)} y={Y(9)} width={16} height={11} /><path {...g} d={`M${X(11)} ${Y(23)}h8M${X(15)} ${Y(20)}v3`} /></>;
    case 'Data store': return <path {...g} d={`M${X(9)} ${Y(10)}v12M${X(9)} ${Y(10)}a6 2.2 0 0 0 12 0a6 2.2 0 0 0 -12 0M${X(21)} ${Y(10)}v12a6 2.2 0 0 1 -12 0M${X(9)} ${Y(16)}a6 2.2 0 0 0 12 0`} />;
    case 'Processor': return <><path {...g} d={`M${X(10)} ${Y(20)}h11a3.5 3.5 0 0 0 -.5-7a5 5 0 0 0 -9.5-1a4 4 0 0 0 -1 8z`} /><path {...g} d={`M${X(13)} ${Y(23)}h6`} /></>;
    case 'Sub-processor': return <><path {...g} d={`M${X(9)} ${Y(18)}h9a3 3 0 0 0 -.5-6a4 4 0 0 0 -7.5-1a3 3 0 0 0 -1 7z`} /><path {...g} d={`M${X(14)} ${Y(22)}h9a3 3 0 0 0 0-6`} strokeDasharray="2 1.5" /></>;
    case 'Third party': return <><rect {...g} x={X(8)} y={Y(9)} width={14} height={14} /><path {...g} d={`M${X(11)} ${Y(16)}h8M${X(16)} ${Y(13)}l3 3l-3 3`} /></>;
    default: return <rect {...g} x={X(9)} y={Y(10)} width={12} height={12} />;
  }
}

function colOf(A: Any, s: Any) { const t = A.typeOf(s); for (let i = 0; i < COLS.length; i++) if (COLS[i][2].indexOf(t) >= 0) return i; return 1; }
const grpKey = (c: number, k: string) => c + ':' + k;

/** a point on a path given as a list of points, at fraction t of its length */
function pathPoint(pts: number[][], t: number) {
  const L: number[] = []; let tot = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
  let want = tot * t;
  for (let j = 0; j < L.length; j++) {
    if (want <= L[j] || j === L.length - 1) { const f = L[j] ? Math.min(1, want / L[j]) : 0; return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]; }
    want -= L[j];
  }
  return pts[0];
}
function cubicPts(x1: number, y1: number, cx1: number, cy1: number, cx2: number, cy2: number, x2: number, y2: number) {
  const o: number[][] = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, u = 1 - t; o.push([u * u * u * x1 + 3 * u * u * t * cx1 + 3 * u * t * t * cx2 + t * t * t * x2, u * u * u * y1 + 3 * u * u * t * cy1 + 3 * u * t * t * cy2 + t * t * t * y2]); }
  return o;
}
/** an orthogonal path with rounded corners through the given points */
function roundPath(pts: number[][], r: number) {
  let d = 'M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = pts[i - 1], b = pts[i + 1];
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), rr = Math.min(r, la / 2, lb / 2);
    const p1 = [p[0] + (a[0] - p[0]) / (la || 1) * rr, p[1] + (a[1] - p[1]) / (la || 1) * rr], p2 = [p[0] + (b[0] - p[0]) / (lb || 1) * rr, p[1] + (b[1] - p[1]) / (lb || 1) * rr];
    d += 'L' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + 'Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ' ' + p2[1].toFixed(1);
  }
  const e = pts[pts.length - 1]; return d + 'L' + e[0].toFixed(1) + ' ' + e[1].toFixed(1);
}

/** the original RENDER.map's layout, without the drawing */
export function mapLayout(A: Any, hostW: number, hostH: number) {
  const { st, DB } = A;
  const M = A.mapModel(), show = M.show;
  const W = Math.max(1240, hostW || 1240);
  const P = 26, top = 108, cw = [214, 226, 226, 226], nh = 44, gap = 10;
  const inner = W - 2 * P - 56, gx = (inner - A.sum(cw)) / 3;
  const xs = [P + 28]; for (let c = 1; c < 4; c++) xs.push(Math.round(xs[c - 1] + cw[c - 1] + gx));
  const groups: Any[][] = [[], [], [], []];
  const shown = DB.systems.filter((s: Any) => show[s.id]), total = shown.length;
  [0, 2, 3].forEach(col => {
    const js = A.uniq(DB.jurisdictions.map((j: Any) => j.id).concat(shown.map((s: Any) => s.jurisdiction || '')));
    js.forEach((j: string) => {
      const l = shown.filter((s: Any) => colOf(A, s) === col && (s.jurisdiction || '') === j).map((s: Any) => s.id);
      if (l.length) { const J = A.jur(j); groups[col].push({ key: j, label: (j ? j + ' · ' + (J ? J.name : 'unknown jurisdiction') : 'NO JURISDICTION').toUpperCase(), ids: l }); }
    });
  });
  ['Internal system', 'Data store'].forEach(t => {
    const l = shown.filter((s: Any) => colOf(A, s) === 1 && A.typeOf(s) === t).map((s: Any) => s.id);
    if (l.length) groups[1].push({ key: t, label: t === 'Data store' ? 'DATA STORES' : 'INTERNAL SYSTEMS', ids: l });
  });
  const isShut = (gk: string, n: number) => st.shut[gk] ? true : st.open[gk] ? false : total > MAPAUTO && n > 8;
  const rep: Record<string, string> = {}, grpInfo: Record<string, Any> = {};
  groups.forEach((gs, c) => gs.forEach(g => {
    g.gk = grpKey(c, g.key); g.n = g.ids.length; g.shut = isShut(g.gk, g.n);
    if (g.shut) { const pid = 'grp:' + g.gk; g.members = g.ids; g.ids = [pid]; g.members.forEach((id: string) => { rep[id] = pid; }); grpInfo[pid] = g; }
  }));
  A.MAPREP = rep;
  const R = (id: string) => rep[id] || id;
  const byPair: Record<string, Any> = {}, edges: Any[] = [];
  M.flows.forEach((f: Any) => {
    const a = R(f.from), b = R(f.to); if (a === b) return; const k = a + '>' + b; let e = byPair[k];
    if (!e) { e = byPair[k] = { a, b, flows: [], agg: !!(grpInfo[a] || grpInfo[b]) }; edges.push(e); } e.flows.push(f);
  });
  const adj: Record<string, string[]> = {};
  edges.forEach(e => { (adj[e.a] = adj[e.a] || []).push(e.b); (adj[e.b] = adj[e.b] || []).push(e.a); });
  let pos: Record<string, Any> = {};
  function place(col: number, order: boolean) {
    let y = top;
    groups[col].forEach(g => {
      if (order && g.ids.length > 1) g.ids = g.ids.map((id: string, i: number) => { const ys = (adj[id] || []).filter(o => pos[o] && o !== id).map(o => pos[o].y); return { id, i, b: ys.length ? A.sum(ys) / ys.length : 1e9 + i }; })
        .sort((a: Any, b: Any) => a.b - b.b || a.i - b.i).map((o: Any) => o.id);
      g.y0 = y; y += 19;
      g.ids.forEach((id: string) => { pos[id] = { x: xs[col], y, w: cw[col], h: nh, col }; y += nh + gap; });
      g.y1 = y - gap; y += 18;
    });
    return y;
  }
  place(0, false); place(1, true); place(2, true); place(3, true);
  pos = {};
  const bottoms = [place(0, true), place(1, true), place(2, true), place(3, true)];
  const maxY = Math.max(...bottoms);
  const legendH = 92, H = Math.max(maxY + legendH + 60, hostH || 600);
  const ports: Record<string, Any[]> = {};
  const addPort = (n: string, side: string, other: string, e: Any, end: number) => { const k = n + '|' + side; (ports[k] = ports[k] || []).push({ o: other, e, end }); };
  edges.forEach(e => {
    const ca = pos[e.a].col, cb = pos[e.b].col;
    if (cb > ca) { addPort(e.a, 'R', e.b, e, 1); addPort(e.b, 'L', e.a, e, 2); }
    else if (cb < ca) { addPort(e.a, 'L', e.b, e, 1); addPort(e.b, 'R', e.a, e, 2); }
    else { addPort(e.a, 'R', e.b, e, 1); addPort(e.b, 'R', e.a, e, 2); e.same = true; }
  });
  Object.keys(ports).forEach(k => {
    const cut = k.lastIndexOf('|'), nid = k.slice(0, cut), side = k.slice(cut + 1), n = pos[nid], list = ports[k];
    list.sort((p, q) => (pos[p.o].y - pos[q.o].y) || p.e.flows[0].id.localeCompare(q.e.flows[0].id));
    list.forEach((p, i) => { const yy = n.y + n.h * (i + 1) / (list.length + 1), xx = side === 'R' ? n.x + n.w : n.x; if (p.end === 1) { p.e.x1 = xx; p.e.y1 = yy; } else { p.e.x2 = xx; p.e.y2 = yy; } });
  });
  // free horizontal channels in each column, so a line that skips a column passes between boxes, not under them
  const occ: number[][][] = [[], [], [], []]; Object.keys(pos).forEach(id => { occ[pos[id].col].push([pos[id].y, pos[id].y + pos[id].h]); });
  const chans = occ.map(list => {
    list.sort((a, b) => a[0] - b[0]);
    const out = [[top - 30, list.length ? list[0][0] : top + 40]];
    for (let i = 1; i < list.length; i++) out.push([list[i - 1][1], list[i][0]]);
    out.push([list.length ? list[list.length - 1][1] : top, maxY + 20]);
    return out.map(g => ({ a: g[0], b: g[1], n: 0 }));
  });
  const channel = (col: number, want: number) => {
    let best: Any = null;
    chans[col].forEach(g => { const mid = Math.max(g.a + 3, Math.min(g.b - 3, want)), d = Math.abs(mid - want) + g.n * 4; if (!best || d < best.d) best = { g, d, mid }; });
    const g = best.g, room = g.b - g.a, off = room >= 12 ? ((g.n % 3) - 1) * 3 : 0; g.n++;
    return Math.max(g.a + 2, Math.min(g.b - 2, best.mid + off));
  };
  const gut: number[] = []; for (let i = 0; i < 3; i++) gut.push(xs[i] + cw[i] + gx / 2);
  const gutN = [0, 0, 0];
  const gutterX = (i: number) => { const o = ((gutN[i]++) % 7 - 3) * 3; return gut[i] + o; };
  edges.forEach(e => {
    const ca = pos[e.a].col, cb = pos[e.b].col;
    if (e.same) { const off = Math.min(70, 22 + Math.abs(e.y2 - e.y1) * .18); e.d = 'M' + e.x1 + ' ' + e.y1 + 'C' + (e.x1 + off) + ' ' + e.y1 + ' ' + (e.x2 + off) + ' ' + e.y2 + ' ' + e.x2 + ' ' + e.y2; e.pts = cubicPts(e.x1, e.y1, e.x1 + off, e.y1, e.x2 + off, e.y2, e.x2, e.y2); return; }
    if (Math.abs(cb - ca) === 1) { const dx = Math.max(30, Math.abs(e.x2 - e.x1) * .5), sg = e.x2 > e.x1 ? 1 : -1; e.d = 'M' + e.x1 + ' ' + e.y1 + 'C' + (e.x1 + sg * dx) + ' ' + e.y1 + ' ' + (e.x2 - sg * dx) + ' ' + e.y2 + ' ' + e.x2 + ' ' + e.y2; e.pts = cubicPts(e.x1, e.y1, e.x1 + sg * dx, e.y1, e.x2 - sg * dx, e.y2, e.x2, e.y2); return; }
    const step = cb > ca ? 1 : -1, pts = [[e.x1, e.y1]], n = Math.abs(cb - ca); let y = e.y1;
    for (let k = 1; k < n; k++) { const col = ca + step * k, gi = step > 0 ? col - 1 : col, want = e.y1 + (e.y2 - e.y1) * k / n, gxk = gutterX(gi); pts.push([gxk, y]); y = channel(col, want); pts.push([gxk, y]); }
    const gl = gutterX(step > 0 ? cb - 1 : cb); pts.push([gl, y]); pts.push([gl, e.y2]); pts.push([e.x2, e.y2]);
    e.pts = pts; e.d = roundPath(pts, 6);
  });
  // labels for cross-border lines go where they collide with nothing already placed
  const placed = Object.keys(pos).map(id => { const q = pos[id]; return [q.x, q.y, q.x + q.w, q.y + q.h]; });
  const spot = (pts: number[][]) => {
    const tries = [.5, .42, .58, .34, .66, .26, .74, .2, .8];
    for (let i = 0; i < tries.length; i++) { const p = pathPoint(pts, tries[i]), r = [p[0] - 18, p[1] - 8, p[0] + 18, p[1] + 7]; if (!placed.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) { placed.push(r); return p; } }
    return null;
  };
  // on a busy map only transfers with a gap get a label
  const xbCount = edges.filter(e => e.flows.some(A.crossBorder)).length, labelAll = xbCount <= 30;
  edges.forEach(e => {
    const fs = e.flows;
    e.xb = fs.some(A.crossBorder);
    e.bad = fs.some((f: Any) => A.transfer(f).ok === false);
    if (e.xb && (labelAll || e.bad)) e.mark = spot(e.pts);
  });
  return { W, H, P, top, xs, cw, groups, pos, edges, grpInfo, rep, legendH };
}

/** applyFocus: what the selection, or the trace, lights up */
function focus(A: Any, rep: Record<string, string>, pos: Record<string, Any>) {
  const { st } = A, id = st.sel, k = A.kindOf(id), R = (x: string) => rep[x] || x;
  const litN: Record<string, 1> = {}, litF: Record<string, 1> = {}; let me: string | null = null;
  if (id && k === 'sys' && pos[R(id)]) {
    me = R(id); litN[me] = 1;
    if (st.hl === 'direct') A.flowsOf(id).forEach((f: Any) => { litF[f.id] = 1; litN[R(f.from)] = 1; litN[R(f.to)] = 1; });
    else {
      const U = A.upstream(id), D = A.downstream(id);
      Object.keys(U).forEach(x => { litN[R(x)] = 1; }); Object.keys(D).forEach(x => { litN[R(x)] = 1; });
      A.liveFlows().forEach((f: Any) => { if ((U[f.from] && (U[f.to] || f.to === id)) || (D[f.to] && (D[f.from] || f.from === id))) litF[f.id] = 1; });
    }
  } else if (id && k === 'flow') { const f = A.anyObj(id); litF[id] = 1; litN[R(f.from)] = 1; litN[R(f.to)] = 1; }
  else if (id && k === 'vendor') { const V = A.vendorRoll(id); V.systems.forEach((x: string) => { litN[R(x)] = 1; }); V.inbound.concat(V.onward, V.internal).forEach((f: Any) => { litF[f.id] = 1; litN[R(f.from)] = 1; litN[R(f.to)] = 1; }); }
  else if (id && k === 'cat') { A.catFlows(id).forEach((f: Any) => { litF[f.id] = 1; }); A.catHolders(id).forEach((x: string) => { litN[R(x)] = 1; }); }
  else if (id && k === 'act') { A.liveFlows().forEach((f: Any) => { if (f.activity === id) { litF[f.id] = 1; litN[R(f.from)] = 1; litN[R(f.to)] = 1; } }); }
  else if (st.trace) {
    const cs = st.trace.indexOf('subj:') === 0 ? A.subjectCats(st.trace.slice(5)) : [st.trace];
    cs.forEach((c: string) => { A.catFlows(c).forEach((f: Any) => { litF[f.id] = 1; }); A.catHolders(c).forEach((x: string) => { litN[R(x)] = 1; }); });
  }
  if (!Object.keys(litN).length && !Object.keys(litF).length) return null;
  return { litN, litF, me, id };
}

function nodeTip(A: Any, id: string) {
  const o = A.sys(id), t = A.sysTier(id), esc = A.esc, G = A.graph(), lines = ['<b>' + esc(A.label(id)) + '</b>'];
  lines.push(esc(o.type) + (o.jurisdiction ? ' · ' + esc(o.jurisdiction) : '') + (A.vendor(o.vendor) ? ' · ' + esc(A.vendor(o.vendor).name) : ''));
  lines.push(t ? 'Holds ' + t + ' ' + esc(A.tierOf(t).name.toLowerCase()) + ' data, ' + A.plural(A.held(id).length, 'category', 'categories') : 'Holds no mapped data');
  lines.push('Receives from ' + A.plural((G.inn[id] || []).length, 'flow') + ', sends ' + A.plural((G.out[id] || []).length, 'flow'));
  const f = A.findingsFor(id); if (f.length) lines.push(A.plural(f.length, 'open finding') + ', worst ' + f[0].sev.toLowerCase());
  return lines.join('<br>');
}
function flowTip(A: Any, fid: string) {
  const f = A.anyObj(fid), esc = A.esc; if (!f) return '';
  const X = A.transfer(f), lines = ['<b>' + esc(f.id + ' ' + A.flowName(f)) + '</b>', esc(A.catNames(f) || 'No categories')];
  lines.push(esc([f.method, f.frequency, A.effBasis(f)].filter(Boolean).join(' · ')));
  if (A.crossBorder(f)) lines.push(esc(X.from + ' to ' + X.to + ': ' + X.state));
  const fs = A.findingsFor(fid); if (fs.length) lines.push(A.plural(fs.length, 'open finding') + ', worst ' + fs[0].sev.toLowerCase());
  return lines.join('<br>');
}

/** the map as an SVG element; the report draws it too */
export function MapSVG({ hostW, hostH, layout }: { hostW: number; hostH: number; layout?: ReturnType<typeof mapLayout> }) {
  const { A, st, select, redraw, print } = useAA();
  const { DB } = A;
  const L = layout ?? mapLayout(A, hostW, hostH);
  const { W, H, P, top, xs, cw, groups, pos, edges, grpInfo, rep, legendH } = L;
  const F = print ? null : focus(A, rep, pos);
  const z = st.zoom || 1;
  const toggle = (g: Any) => { delete st.open[g.gk]; delete st.shut[g.gk]; if (g.shut) st.open[g.gk] = 1; else st.shut[g.gk] = 1; redraw(); };
  const onKey = (f: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } };
  const zones: ReactNode[] = [];
  const nz = Math.max(4, Math.round(W / 220)), letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (let i = 0; i < nz; i++) {
    const zx = 10 + (W - 20) * (i + .5) / nz;
    zones.push(<Fragment key={'zx' + i}><text className="zone" x={zx} y={P - 8} textAnchor="middle">{i + 1}</text><text className="zone" x={zx} y={H - P + 17} textAnchor="middle">{i + 1}</text></Fragment>);
    if (i > 0) { const tx = 10 + (W - 20) * i / nz; zones.push(<Fragment key={'tx' + i}><line x1={tx} y1={10} x2={tx} y2={P - 6} stroke="var(--rule)" /><line x1={tx} y1={H - P + 6} x2={tx} y2={H - 10} stroke="var(--rule)" /></Fragment>); }
  }
  const nzy = Math.max(3, Math.round(H / 240));
  for (let j = 0; j < nzy; j++) {
    const zy = 10 + (H - 20) * (j + .5) / nzy, ch = letters[j % letters.length];
    zones.push(<Fragment key={'zy' + j}><text className="zone" x={P - 12} y={zy + 3} textAnchor="middle">{ch}</text><text className="zone" x={W - P + 12} y={zy + 3} textAnchor="middle">{ch}</text></Fragment>);
    if (j > 0) { const ty = 10 + (H - 20) * j / nzy; zones.push(<Fragment key={'ty' + j}><line x1={10} y1={ty} x2={P - 6} y2={ty} stroke="var(--rule)" /><line x1={W - P + 6} y1={ty} x2={W - 10} y2={ty} stroke="var(--rule)" /></Fragment>); }
  }
  const ly = H - P - legendH + 4, lx = P + 20, lw = Math.min(W - 2 * P - 40, 1140), ex = lx + 10 + 4 * 150;
  const tipN = (id: string) => (e: React.SyntheticEvent<Element>) => e.currentTarget.setAttribute('data-tip', nodeTip(A, id));
  const tipF = (id: string) => (e: React.SyntheticEvent<Element>) => e.currentTarget.setAttribute('data-tip', flowTip(A, id));

  return (
    <svg className={'sch' + (F ? ' focus' : '')} id="sch" xmlns="http://www.w3.org/2000/svg" width={Math.round(W * z)} height={Math.round(H * z)} viewBox={`0 0 ${W} ${H}`}
      role="group" aria-label="Map of systems and the personal data flowing between them">
      <defs><pattern id="g1" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" fill="none" stroke="var(--grid)" strokeWidth="1" /></pattern>
        <pattern id="g2" width="50" height="50" patternUnits="userSpaceOnUse"><rect width="50" height="50" fill="url(#g1)" /><path d="M50 0H0V50" fill="none" stroke="var(--grid2)" strokeWidth="1" /></pattern>
        <marker id="arw" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" fill="context-stroke" /></marker></defs>
      <rect className="bg" x={0} y={0} width={W} height={H} fill="url(#g2)" />
      <rect className="sheet-border" x={10.5} y={10.5} width={W - 21} height={H - 21} /><rect className="sheet-inner" x={P - 6 + .5} y={P - 6 + .5} width={W - 2 * P + 12} height={H - 2 * P + 12} />
      {zones}
      {COLS.map((h, c) => {
        const n = A.sum(groups[c].map((g: Any) => g.n));
        return <Fragment key={h[0]}><text className="colhead" x={xs[c]} y={top - 34}><tspan className="k">{h[0]}</tspan> {h[1]} ({n})</text><line className="colrule" x1={xs[c]} y1={top - 26} x2={xs[c] + cw[c]} y2={top - 26} /></Fragment>;
      })}
      {groups.map((gs, c) => gs.map((g: Any) => {
        const gx2 = xs[c] - 12;
        return (
          <g className="grp" key={g.gk}>
            <FitText x={xs[c]} y={g.y0 + 11} w={cw[c]} data-grp={g.gk} tabIndex={print ? undefined : 0} role="button" aria-expanded={!g.shut}
              data-tip={A.esc((g.shut ? 'Open ' : 'Fold ') + g.label.toLowerCase())}
              onClick={e => { e.stopPropagation(); toggle(g); }} onKeyDown={onKey(() => toggle(g))} text={(g.shut ? '▸ ' : '▾ ') + g.label} tail={' · ' + g.n} />
            <line x1={gx2} y1={g.y0 + 17} x2={gx2} y2={g.y1} /><line x1={gx2} y1={g.y0 + 17} x2={gx2 + 5} y2={g.y0 + 17} /><line x1={gx2} y1={g.y1} x2={gx2 + 5} y2={g.y1} />
          </g>);
      }))}
      {edges.map((e: Any, i: number) => {
        const fs = e.flows, one = fs.length === 1 ? fs[0] : null, t = A.bestTier(fs.map(A.flowTier)) || 'X';
        const gapE = fs.some((f: Any) => A.transfer(f).ok === false || A.findingsFor(f.id).some((x: Any) => x.sev === 'Critical' || x.sev === 'High'));
        const plan = fs.every((f: Any) => A.sem0(f.status) === 'Planned');
        const cls = 'edge e-' + t + (e.xb ? ' xb' : '') + (gapE ? ' risk' : '') + (plan ? ' plan' : '') + (e.agg ? ' agg' : '');
        const ids = fs.map((f: Any) => f.id), idS = ids.join(' ');
        const lab = one ? one.id + ' ' + A.flowName(one) + ', ' + (t === 'X' ? 'no data' : t) : fs.length + ' flows, ' + t;
        const fc = F ? (ids.some((x: string) => F.litF[x]) ? ' lit' : '') + (ids.indexOf(F.id) >= 0 ? ' sel' : '') : '';
        let mk: ReactNode = null;
        if (e.mark) {
          const X = one ? A.transfer(one) : null, txt = one ? X.from + '›' + X.to : '×' + fs.filter(A.crossBorder).length;
          mk = <g className={'xbm' + (e.bad ? ' bad' : '')} transform={`translate(${e.mark[0].toFixed(1)} ${e.mark[1].toFixed(1)})`}><rect x={-17} y={-7} width={34} height={13} rx={2} /><text y={3} textAnchor="middle">{txt}</text></g>;
        }
        return (
          <g key={i} className={'fl' + fc} data-f={idS} data-a={e.a} data-b={e.b}>
            <path className={cls} d={e.d} markerEnd="url(#arw)" />
            {one ? <path className="hit" d={e.d} data-sel={one.id} data-ftip={one.id} tabIndex={print ? undefined : 0} role="button" aria-label={lab}
              onMouseOver={print ? undefined : tipF(one.id)} onFocus={print ? undefined : tipF(one.id)}
              onClick={ev => { ev.stopPropagation(); select(one.id); }} onKeyDown={onKey(() => select(one.id))} />
              : <path className="hit agg" d={e.d} data-tip={A.esc(fs.length + ' flows: ' + A.trunc(idS, 120) + '. Open the group to see them.')} />}
            {mk}
          </g>);
      })}
      {Object.keys(pos).map(id => {
        const q = pos[id], x = q.x, y = q.y, w = q.w, h = q.h, g = grpInfo[id];
        const fc = F ? (F.litN[id] ? ' lit' : '') + (id === F.me ? ' sel' : '') : '';
        if (g) {
          const ms = g.members, wt = A.bestTier(ms.map(A.sysTier)), nf = A.sum(ms.map((m: string) => A.findingsFor(m).length));
          return (
            <g key={id} className={'node grpbox' + fc} data-node={id} data-grp={g.gk} tabIndex={print ? undefined : 0} role="button"
              aria-label={'Open ' + g.label.toLowerCase() + ', ' + ms.length + ' systems'} data-tip={A.esc(ms.length + ' systems. Click to open the group.')}
              onClick={e => { e.stopPropagation(); toggle(g); }} onKeyDown={onKey(() => toggle(g))}>
              <rect className="nb" x={x} y={y} width={w} height={h} /><rect className="nb2" x={x + 3} y={y + 3} width={w} height={h} />
              <rect x={x} y={y} width={4} height={h} className={'tb-' + (wt || 'X')} />
              <FitText className="nid" x={x + 12} y={y + 15} w={w - 20} text={g.label} /><text className="nname" x={x + 12} y={y + 29}>▸ {ms.length} systems</text>
              <text className="nsub" x={x + 12} y={y + 41}>{nf ? A.plural(nf, 'open finding') : ''}</text>
              {wt ? <text className={'tagP tg-' + wt} x={x + w - 7} y={y + h - 6} textAnchor="end">{wt}</text> : null}
            </g>);
        }
        const o = A.sys(id), t = A.sysTier(id), k = t || 'X';
        const fs = A.findingsFor(id), worst = fs.length ? fs[0].sev : null, free = !A.flowsOf(id).length, V = A.vendor(o.vendor);
        const sub = V ? V.name : (o.owner || o.hosting || '');
        return (
          <g key={id} className={'node' + (free ? ' free' : '') + fc} data-node={id} data-sel={id} tabIndex={print ? undefined : 0} role="button"
            aria-label={A.label(id) + (t ? ', holds ' + t + ' data' : '')}
            onMouseOver={print ? undefined : tipN(id)} onFocus={print ? undefined : tipN(id)}
            onClick={e => { e.stopPropagation(); select(id); }} onKeyDown={onKey(() => select(id))}>
            <rect className="nb" x={x} y={y} width={w} height={h} />
            <rect x={x} y={y} width={4} height={h} className={'tb-' + k} />
            <Glyph type={A.typeOf(o)} x={x + 3} y={y + 5} />
            <FitText className="nid" x={x + 34} y={y + 14} w={w - 42 - (worst ? 22 : 0)} text={id + (o.jurisdiction ? ' · ' + o.jurisdiction : '') + ' · ' + String(o.type === 'Internal system' ? 'Internal' : o.type || '').toUpperCase()} />
            <FitText className="nname" x={x + 34} y={y + 27} w={w - 42} text={o.name} />
            <FitText className="nsub" x={x + 34} y={y + 39} w={w - 42 - (t ? 50 : 0)} text={sub} />
            {t ? <text className={'tagP tg-' + t} x={x + w - 7} y={y + h - 6} textAnchor="end">{t + ' · ' + A.held(id).length}</text> : null}
            {worst ? <text className={'fsev fsev-' + worst} x={x + w - 7} y={y + 14} textAnchor="end">{fs.length}</text> : null}
          </g>);
      })}
      <g className="legend">
        <rect className="box" x={lx} y={ly} width={lw} height={legendH - 14} />
        <text className="lh" x={lx + 10} y={ly + 16}>LEGEND</text>
        {A.TIER_ORDER.map((t: string, i: number) => { const X = lx + 10 + i * 150; return <Fragment key={t}><path className={'edge e-' + t} d={`M${X} ${ly + 30}h26`} /><text x={X + 32} y={ly + 34}>{t + ' ' + A.trunc(A.tierOf(t).name, 16)}</text></Fragment>; })}
        <path className="edge e-P3 xb" d={`M${ex} ${ly + 30}h26`} /><text x={ex + 32} y={ly + 34}>Crosses a border</text>
        <path className="edge e-P3 risk" d={`M${ex + 150} ${ly + 30}h26`} /><text x={ex + 182} y={ly + 34}>Transfer gap or critical finding</text>
        <text x={lx + 10} y={ly + 54}>Each line is one flow, arrow toward the receiver. Line weight and colour show the most sensitive data it carries (P1 heaviest, P4 dotted). US›IN marks a transfer between jurisdictions.</text>
        <text x={lx + 10} y={ly + 70}>Bar and tag on a box: most sensitive data held, and how many categories. Number at top right: open findings. Faint line: planned flow. Stacked box: a folded group.</text>
      </g>
      <text className="figcap" x={W - P - 6} y={H - P - 2} textAnchor="end">FIG. 1.1</text><FitText className="figcap t" x={W - P - 70} y={H - P - 2} textAnchor="end" w={Math.max(120, lw - 80)} text={DB.meta.org + ' · data flow map'} />
    </svg>);
}

/** Sheet 01: the map bar, then the map. The view scrolls; drag the background to pan. */
export function MapSheet({ view }: { view: React.RefObject<HTMLDivElement> }) {
  const { A, st, redraw } = useAA();
  const { DB } = A;
  const hostW = view.current?.clientWidth || 1240, hostH = view.current?.clientHeight || 600;
  const L = mapLayout(A, hostW, hostH);
  const drag = useRef<{ x: number; y: number; l: number; t: number } | null>(null);
  const z = st.zoom || 1;
  const zoom = (k: string) => {
    let n = st.zoom || 1;
    n = k === 'in' ? n * 1.25 : k === 'out' ? n / 1.25 : k === 'fit' ? Math.min(1, (hostW - 8) / L.W) : 1;
    st.zoom = Math.max(0.25, Math.min(2.5, n)); redraw();
  };
  const all = (open: boolean) => { st.open = {}; st.shut = {}; L.groups.forEach(gs => gs.forEach((g: Any) => { if (open) st.open[g.gk] = 1; else st.shut[g.gk] = 1; })); redraw(); };
  const shutN = A.sum(L.groups.map(gs => gs.filter((g: Any) => g.shut).length));
  const trOpts: [string, string][] = [['', 'Nothing traced'] as [string, string]]
    .concat(DB.categories.filter((c: Any) => A.catFlows(c.id).length).map((c: Any) => [c.id, c.id + ' ' + c.name]))
    .concat(DB.subjects.map((x: string) => ['subj:' + x, 'Subjects: ' + x]));
  const down = (e: React.MouseEvent) => {
    const t = e.target as Element;
    if (e.button !== 0 || t.closest('.node,.hit,[data-grp]') || !t.closest('svg')) return;
    const host = view.current; if (!host) return;
    drag.current = { x: e.clientX, y: e.clientY, l: host.scrollLeft, t: host.scrollTop };
    const svg = t.closest('svg'); svg?.classList.add('panning'); e.preventDefault();
    const move = (m: MouseEvent) => { const d = drag.current; if (!d || !host) return; host.scrollLeft = d.l - (m.clientX - d.x); host.scrollTop = d.t - (m.clientY - d.y); };
    const up = () => { drag.current = null; svg?.classList.remove('panning'); window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
    window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
  };
  return (
    <div onMouseDown={down}>
      <div className="scn mapbar">
        <label>Highlight <span className="seg">
          <button type="button" aria-pressed={st.hl === 'lineage'} onClick={() => { st.hl = 'lineage'; redraw(); }}>Where it comes from and goes</button>
          <button type="button" aria-pressed={st.hl === 'direct'} onClick={() => { st.hl = 'direct'; redraw(); }}>Direct flows only</button>
        </span></label>
        <label>Trace <select id="mtrace" className="sm" value={st.trace} onChange={e => { st.trace = e.target.value; redraw(); }}>
          {trOpts.map(o => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select></label>
        <label className="chk"><input type="checkbox" id="miso" checked={!!st.iso} onChange={e => { st.iso = e.target.checked; redraw(); }} /> Only the selected lineage</label>
        <span className="seg" role="group" aria-label="Zoom">
          <button type="button" aria-label="Zoom out" onClick={() => zoom('out')}>−</button><button type="button" onClick={() => zoom('fit')}>Fit</button>
          <button type="button" onClick={() => zoom('1')}>{Math.round(z * 100)}%</button><button type="button" aria-label="Zoom in" onClick={() => zoom('in')}>+</button>
        </span>
        <span className="seg"><button type="button" onClick={() => all(true)}>Open all groups</button><button type="button" onClick={() => all(false)}>Fold all</button></span>
        <span className="mono-muted">{(shutN ? A.plural(shutN, 'group') + ' folded. ' : '') + 'Click a box or a line to open its file (Tab reaches both); drag the background to pan; Esc clears.'}</span>
      </div>
      <MapSVG hostW={hostW} hostH={hostH} layout={L} />
    </div>);
}

/**
 * Nifty 100 Atlas: turns a user's own Upstox responses into the figures the widget shows.
 * Pure functions only, no network or React, so the maths can be checked on its own.
 *
 * Fair value = what investors usually paid for each rupee of profit. For every month we divide
 * the price by earnings per share (full years, joined up to the last twelve months); the middle
 * half of those ratios, times today's earnings, is the fair range.
 */
export type Verdict = 'cheap' | 'fair' | 'dear' | 'hard';
export type Period = { period: string; value?: number | null };

export interface CompanyMeta {
  t: string;          // our ticker
  isin: string;
  n: string;          // full name
  sn: string;         // short name for small tiles
  gp: string;         // industry group on the map
  type: string;
  about: string;
  note?: string;
  nx?: 1;             // Nifty Next 50
  hard?: 1;           // profit history can't judge the price; `note` says why
  since?: string;     // first month to compare with, YYYY-MM
  shares?: number;    // crore shares, where profit and EPS lines don't line up
  drop?: string[];    // full-year EPS to leave out (one-off gains or losses)
  scale?: Record<string, number>; // multiply a full-year EPS: splits and bonuses, or a one-off taken out
  ttm?: 'q' | 'k';    // last-12-month EPS from quarterly profit (q) or from the P/E (k)
  ttmAdj?: [string, number]; // one-off in this quarter: multiply last-12-month EPS while the quarter still counts
}

export interface RawCompany {
  iy: any;            // income-statement, yearly, fs=true
  iq: any;            // income-statement, quarterly
  kr: any;            // key-ratios
  px: [string, number][]; // month, close
}

export interface Stock extends CompanyMeta {
  price: number | null;
  v: Verdict;
  size: number;       // value in lakh crore rupees
  pe: number | null;
  peu: number | null;
  roe: number | null;
  gap: number | null;
  g: number | null;
  y1: number | null;
  lo: number | null;
  mid: number | null;
  hi: number | null;
  px: [string, number][];
  band: [string, number, number, number][];
  sales: [string, number][];
  profit: [string, number][];
  ready: boolean;     // there's a price history to show
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** months since year 0, for "Mar 2026" or "2026-03" */
export const monthNo = (s: string): number =>
  /^\d{4}-\d{2}/.test(s)
    ? Number(s.slice(0, 4)) * 12 + Number(s.slice(5, 7)) - 1
    : Number(s.slice(-4)) * 12 + MON.indexOf(s.slice(0, 3));
export const monthKey = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : null;
};
const line = (d: any, test: (name: string) => boolean): Period[] =>
  (d?.full_statement ?? []).find((r: any) => test(String(r?.particular ?? '')))?.history ?? [];
const cat = (d: any, name: string): Period[] =>
  (d?.income_statement ?? []).find((r: any) => r?.category === name)?.history ?? [];
const oldToNew = (p: Period[]): [string, number][] =>
  p
    .filter((x) => x?.value != null && /^[A-Z][a-z]{2} \d{4}$/.test(x.period))
    .map((x) => [x.period, Number(x.value)] as [string, number])
    .sort((a, b) => monthNo(a[0]) - monthNo(b[0]));

/** quartiles by linear interpolation (same as Python's statistics.quantiles, inclusive) */
export function quartiles(a: number[]): [number, number, number] {
  const s = [...a].sort((x, y) => x - y);
  const at = (q: number) => {
    const i = q * (s.length - 1);
    const f = Math.floor(i);
    return s[f] + (s[Math.min(f + 1, s.length - 1)] - s[f]) * (i - f);
  };
  return [at(0.25), at(0.5), at(0.75)];
}

/** results reach investors about two months after a period ends */
const LAG = 2;

export function buildStock(m: CompanyMeta, raw: RawCompany | undefined, live: number | null, today = new Date()): Stock {
  const out: Stock = {
    ...m, price: live, v: 'hard', size: 0.5, pe: null, peu: null, roe: null, gap: null, g: null, y1: null,
    lo: null, mid: null, hi: null, px: [], band: [], sales: [], profit: [], ready: false,
  };
  if (!raw) return out;
  const now = monthKey(today);
  const hist = raw.px.filter((p) => p[0] < now && p[1] > 0);
  const price = live ?? raw.px.filter((p) => p[1] > 0).at(-1)?.[1] ?? null;
  out.price = price;
  out.px = price ? [...hist, [now, price]] : hist;
  // price this day last year, read off between the month-ends either side of it
  const was = new Map(hist);
  const ago = (m: number) => was.get(monthKey(new Date(today.getFullYear() - 1, today.getMonth() - m, 1)));
  const [a1, a0] = [ago(1), ago(0)];
  if (price && a1 && a0) out.y1 = (price / (a1 + ((a0 - a1) * today.getDate()) / 31) - 1) * 100;

  const ratios: Record<string, number | null> = {};
  for (const r of Array.isArray(raw.kr) ? raw.kr : []) ratios[r?.name] = num(r?.company_value);
  out.roe = ratios['ROE'] ?? null;
  out.pe = ratios['P/E'] ?? null;
  out.sales = oldToNew(cat(raw.iy, 'revenue')).slice(-4);
  out.profit = oldToNew(cat(raw.iy, 'net_profit')).slice(-4);
  out.ready = out.px.length > 1;

  const eps = oldToNew(line(raw.iy, (n) => n.includes('EPS'))).slice(-4);
  const pat = new Map(oldToNew(line(raw.iy, (n) => n === 'Profit After Tax')));
  const quarters = oldToNew(cat(raw.iq, 'net_profit')).slice(-4);
  const last = eps.at(-1);
  const lastPat = last && pat.get(last[0]);
  const implied = last && lastPat && last[1] ? lastPat / last[1] : null; // crore shares behind the latest EPS
  let shares = m.shares ?? implied;
  const qSum = quarters.length === 4 ? quarters.reduce((a, q) => a + q[1], 0) : null;
  const fromQ = qSum != null && implied ? qSum / implied : null;
  const refPrice = raw.px.filter((p) => p[1] > 0).at(-1)?.[1] ?? price;
  const fromK = refPrice && out.pe && out.pe > 0 ? refPrice / out.pe : null;

  // A split or bonus after the last annual report: the price has moved to the new share count, EPS hasn't.
  let since = 1;
  if (fromQ && fromK && fromQ / fromK > 1.8 && !m.ttm) since = Math.round((fromQ / fromK) * 2) / 2;
  if (shares && !m.shares) shares *= since;
  if (shares && price) out.size = (shares * price) / 1e5;
  else if (price && out.pe && qSum && qSum > 0) out.size = (out.pe * qSum) / 1e5;
  if (m.hard || !price || eps.length < 2 || !implied) return out;

  const q = fromQ != null ? fromQ / since : null;
  const agree = q != null && fromK != null && Math.abs(q / fromK - 1) <= 0.1;
  const pick = m.ttm === 'q' ? q : m.ttm === 'k' ? fromK : agree ? fromK : q ?? fromK;
  const oneOff = m.ttmAdj && quarters.some((x) => x[0] === m.ttmAdj![0]) ? m.ttmAdj[1] : 1;
  const ttm = pick != null ? pick * oneOff : null;
  if (ttm == null || ttm <= 0) return out;

  const knots: [number, number][] = [];
  for (const [p, e] of eps) {
    if (m.drop?.includes(p)) continue;
    let v: number;
    if (m.scale) v = e * (m.scale[p] ?? 1);
    else {
      // a split or bonus between annual reports shows up as a jump in the implied share count
      const y = pat.get(p);
      const jump = y && e ? implied / (y / e) : 1;
      v = (jump > 1.4 && jump < 20 ? e / (Math.round(jump * 2) / 2) : e) / since;
    }
    if (v > 0) knots.push([monthNo(p) + LAG, v]);
  }
  if (quarters.length === 4) {
    const k = monthNo(quarters[3][0]) + LAG;
    if (knots.length && k > knots.at(-1)![0]) knots.push([k, ttm]);
    else if (knots.length) knots[knots.length - 1][1] = ttm;
  } else return out;
  if (knots.length < 2) return out;

  const at = (i: number): number => {
    if (i >= knots.at(-1)![0]) return knots.at(-1)![1];
    if (i <= knots[0][0]) return knots[0][1];
    const j = knots.findIndex((k) => k[0] >= i);
    const [a, b] = [knots[j - 1], knots[j]];
    return a[1] + ((b[1] - a[1]) * (i - a[0])) / (b[0] - a[0]);
  };
  const from = Math.max(knots[0][0], m.since ? monthNo(m.since) : 0);
  const months = out.px.filter((p) => monthNo(p[0]) >= from);
  if (months.length < 12) return out;
  const pes = months.map(([k, p]) => p / at(monthNo(k)));
  const [lo, md, hi] = quartiles(pes);
  const cur = pes.at(-1)!;
  if (!(hi > lo)) return out;
  out.band = months.map(([k]) => {
    const e = at(monthNo(k));
    return [k, e * lo, e * md, e * hi];
  });
  const b = out.band.at(-1)!;
  [out.lo, out.mid, out.hi] = [b[1], b[2], b[3]];
  out.pe = cur;
  out.peu = md;
  out.gap = (price / b[2] - 1) * 100;
  const first = m.since ? knots.filter((k) => k[0] <= from).at(-1) ?? knots[0] : knots[0];
  const span = knots.at(-1)![0] - first[0];
  out.g = span >= 12 ? ((knots.at(-1)![1] / first[1]) ** (12 / span) - 1) * 100 : null;
  const z = (cur - lo) / (hi - lo);
  out.v = z < -0.1 ? 'cheap' : z > 1.1 ? 'dear' : 'fair';
  return out;
}

/** squarified treemap: boxes stay close to square */
export interface Box<T> { item: T; x: number; y: number; w: number; h: number }
export function squares<T>(items: { item: T; w: number }[], x: number, y: number, w: number, h: number): Box<T>[] {
  const out: Box<T>[] = [];
  const total = items.reduce((a, b) => a + b.w, 0);
  if (!(total > 0) || w <= 0 || h <= 0) return out;
  let rest = [...items].sort((a, b) => b.w - a.w).map((i) => ({ ...i, a: (i.w / total) * w * h }));
  while (rest.length) {
    const side = Math.min(w, h);
    let n = 0;
    let best = Infinity;
    while (n < rest.length) {
      const row = rest.slice(0, n + 1);
      const s = row.reduce((a, b) => a + b.a, 0);
      const worst = Math.max(...row.map((i) => Math.max((side * side * i.a) / (s * s), (s * s) / (side * side * i.a))));
      if (worst > best) break;
      best = worst;
      n++;
    }
    n = Math.max(1, n);
    const row = rest.slice(0, n);
    const thick = row.reduce((a, b) => a + b.a, 0) / side;
    let p = 0;
    for (const i of row) {
      const len = i.a / thick;
      out.push(w >= h ? { item: i.item, x, y: y + p, w: thick, h: len } : { item: i.item, x: x + p, y, w: len, h: thick });
      p += len;
    }
    if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
    rest = rest.slice(n);
  }
  return out;
}

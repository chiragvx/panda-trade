import type React from 'react';
import { COLOR } from '../../ds';
import { monthNo, type Stock, type Verdict } from './engine';

export const VERDICT: Record<Verdict, string> = { cheap: 'Looks cheap', fair: 'Fairly priced', dear: 'Looks expensive', hard: 'Can’t tell' };
export const verdictColor: Record<Verdict, string> = { cheap: COLOR.semantic.up, fair: COLOR.text.primary, dear: COLOR.semantic.down, hard: COLOR.text.secondary };
export const GROUPS = ['Banks', 'Other finance', 'Energy', 'Technology', 'Shopping', 'Vehicles', 'Healthcare', 'Building', 'Metals', 'Machinery', 'Defence', 'Transport', 'Others'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const pct = (v: number | null | undefined, d = 0, sign = true) => {
  if (v == null || !Number.isFinite(v)) return '–';
  const s = Math.abs(v).toFixed(d);
  return `${Number(s) === 0 || (v > 0 && !sign) ? '' : v > 0 ? '+' : '−'}${s}%`;
};
export const rs = (v: number | null | undefined) => (v == null ? '–' : `₹${Math.round(v).toLocaleString('en-IN')}`);
export const monthLabel = (k: string) => `${MONTHS[Number(k.slice(5, 7)) - 1]} ${k.slice(0, 4)}`;

/** one thing the map can be coloured by */
export interface Lens {
  label: string;
  short: string;
  steps: [number, number, number];
  ends: [string, string];
  invert?: boolean;   // a high number is the red end
  oneWay?: boolean;   // no red end
  time?: boolean;     // can be seen at an earlier month
  value: (o: Stock, month: string | null) => number | null;
}
export const priceAt = (o: Stock, month: string | null, back = 0): number | null => {
  if (!o.px.length) return null;
  const want = monthNo(month ?? o.px[o.px.length - 1][0]) - back;
  return o.px.find((p) => monthNo(p[0]) === want)?.[1] ?? null;
};
const change = (now: number | null, was: number | null) => (now && was ? (now / was - 1) * 100 : null);

export const LENSES: Record<string, Lens> = {
  gap: {
    label: 'Price vs fair value', short: 'vs fair value', steps: [5, 10, 20], ends: ['Cheaper', 'More expensive'], invert: true, time: true,
    value: (o, m) => (m ? change(priceAt(o, m), o.band.find((b) => b[0] === m)?.[2] ?? null) : o.gap),
  },
  y1: { label: '1 year', short: '1 year', steps: [3, 15, 30], ends: ['Fell', 'Rose'], time: true, value: (o, m) => (m ? change(priceAt(o, m), priceAt(o, m, 12)) : o.y1) },
  m1: { label: 'Month so far', short: 'This month', steps: [1, 3, 6], ends: ['Fell', 'Rose'], value: (o) => change(priceAt(o, null), priceAt(o, null, 1)) },
  y5: {
    label: '5 years', short: '5 years, per year', steps: [3, 10, 20], ends: ['Fell', 'Rose'],
    value: (o) => { const a = priceAt(o, null, 60); const b = priceAt(o, null); return a && b ? ((b / a) ** 0.2 - 1) * 100 : null; },
  },
  g: { label: 'Profit growth', short: 'Profit growth, per year', steps: [3, 10, 20], ends: ['Shrinking', 'Growing'], value: (o) => o.g },
  roe: { label: 'Return on money', short: 'Return on owners’ money', steps: [8, 14, 20], ends: ['Lower', 'Higher'], oneWay: true, value: (o) => o.roe },
};

// Pale steps keep the theme's own text colour; the strongest one switches to the text colour the
// theme guarantees readable on a solid green or red.
const STRENGTH = [0, 16, 32, 100];
export const swatch = (good: boolean, n: number): React.CSSProperties => ({
  background: n === 0
    ? `color-mix(in srgb, ${COLOR.text.primary} 7%, ${COLOR.bg.canvas})`
    : `color-mix(in srgb, ${good ? COLOR.semantic.up : COLOR.semantic.down} ${STRENGTH[n]}%, ${COLOR.bg.canvas})`,
  color: n === 3 ? (good ? COLOR.text.onUp : COLOR.text.onDown) : COLOR.text.primary,
});
export function heat(l: Lens, v: number | null): React.CSSProperties {
  if (v == null || !Number.isFinite(v)) {
    return { background: `repeating-linear-gradient(135deg, ${COLOR.bg.canvas} 0 5px, color-mix(in srgb, ${COLOR.text.primary} 9%, ${COLOR.bg.canvas}) 5px 10px)`, color: COLOR.text.primary };
  }
  const size = l.oneWay ? v : Math.abs(v);
  const n = size < l.steps[0] ? 0 : size < l.steps[1] ? 1 : size < l.steps[2] ? 2 : 3;
  return swatch(!!l.oneWay || (l.invert ? v < 0 : v > 0), n);
}

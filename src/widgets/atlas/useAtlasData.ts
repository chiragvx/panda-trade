import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { COMPANIES } from './companies';
import { buildStock, monthKey, type CompanyMeta, type RawCompany, type Stock } from './engine';

// Own fetch path rather than services/upstoxApi on purpose: a 401 there signs the user out, and an
// account without access to company financials must not lose its trading session over this widget.
const API = 'https://api.upstox.com/v2';
const GAP_MS = 260;               // about 230 calls a minute; Upstox allows 500, the rest stays free for trading
const DAY = 86_400_000;
const FRESH = { px: DAY, iy: 7 * DAY, iq: 2 * DAY, kr: DAY };
type Part = keyof typeof FRESH;
const PARTS: Part[] = ['px', 'iy', 'iq', 'kr'];
const STANDALONE = new Set(['POWERINDIA', 'IRFC', 'ENRIN']); // file no consolidated accounts
const LIVE_MS = 60_000;

interface AtlasState {
  raw: Record<string, RawCompany>;
  live: Record<string, number>;
  done: number;
  failed: number;
  loading: boolean;
  noAccess: boolean;   // Upstox refused the financials for this login
  noPrices: boolean;   // Upstox refused the prices
  loadedFor: string | null;
}
const empty: AtlasState = { raw: {}, live: {}, done: 0, failed: 0, loading: false, noAccess: false, noPrices: false, loadedFor: null };
const useAtlasStore = create<AtlasState>(() => ({ ...empty }));

// ── browser cache, so reopening the atlas doesn't ask Upstox for everything again ──
let dbPromise: Promise<IDBDatabase | null> | null = null;
const db = () =>
  (dbPromise ??= new Promise((resolve) => {
    try {
      const req = indexedDB.open('panda-atlas', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('parts');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  }));
const cacheGet = async (key: string): Promise<{ ts: number; data: any } | null> => {
  const d = await db();
  if (!d) return null;
  return new Promise((resolve) => {
    try {
      const r = d.transaction('parts').objectStore('parts').get(key);
      r.onsuccess = () => resolve(r.result ?? null);
      r.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
};
const cachePut = async (key: string, data: any) => {
  const d = await db();
  try {
    d?.transaction('parts', 'readwrite').objectStore('parts').put({ ts: Date.now(), data }, key);
  } catch { /* storage full or blocked: the atlas still works, it just refetches */ }
};

// ── network ──
class HttpError extends Error {
  status: number;
  constructor(status: number) {
    super(`Upstox replied ${status}`);
    this.status = status;
  }
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
let nextSlot = 0;
async function get(path: string, token: string, signal: AbortSignal): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    const now = Date.now();
    const at = Math.max(now, nextSlot);
    nextSlot = at + GAP_MS;
    if (at > now) await wait(at - now);
    if (signal.aborted) throw new DOMException('stopped', 'AbortError');
    try {
      const res = await fetch(`${API}/${path}`, {
        signal,
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Api-Version': '2.0' },
      });
      if (res.ok) return (await res.json())?.data;
      throw new HttpError(res.status);
    } catch (e: any) {
      if (e?.name === 'AbortError') throw e;
      const status = e instanceof HttpError ? e.status : 0;
      const worthRetrying = status === 0 || status === 429 || status === 423 || status >= 500;
      if (!worthRetrying || attempt >= 2) throw e;
      if (status === 429) nextSlot = Math.max(nextSlot, Date.now() + 8000);
      await wait(1500 * (attempt + 1));
    }
  }
}

const ymd = (d: Date) => `${monthKey(d)}-${String(d.getDate()).padStart(2, '0')}`;
function pathFor(c: CompanyMeta, part: Part): string {
  const type = STANDALONE.has(c.t) ? 'standalone' : 'consolidated';
  if (part === 'iy') return `fundamentals/${c.isin}/income-statement?type=${type}&time_period=yearly&fs=true`;
  if (part === 'iq') return `fundamentals/${c.isin}/income-statement?type=${type}&time_period=quarterly`;
  if (part === 'kr') return `fundamentals/${c.isin}/key-ratios`;
  const to = new Date();
  const from = new Date(to.getFullYear() - 6, to.getMonth(), 1);
  return `historical-candle/${encodeURIComponent(`NSE_EQ|${c.isin}`)}/month/${ymd(to)}/${ymd(from)}`;
}
/** keep only what the atlas reads; null when the reply isn't usable */
function trim(part: Part, d: any): any {
  if (part === 'px') {
    const rows = (Array.isArray(d?.candles) ? d.candles : [])
      .map((x: any) => [String(x?.[0]).slice(0, 7), Number(x?.[4])] as [string, number])
      .filter((x: [string, number]) => /^\d{4}-\d{2}$/.test(x[0]) && x[1] > 0)
      .sort((a: [string, number], b: [string, number]) => (a[0] < b[0] ? -1 : 1));
    return rows.length ? rows : null;
  }
  if (part === 'kr') return Array.isArray(d) ? d.map((x: any) => ({ name: x?.name, company_value: x?.company_value })) : null;
  if (!Array.isArray(d?.income_statement)) return null;
  return {
    income_statement: d.income_statement.filter((x: any) => x?.category === 'revenue' || x?.category === 'net_profit'),
    full_statement: (Array.isArray(d.full_statement) ? d.full_statement : []).filter(
      (x: any) => x?.particular === 'Profit After Tax' || String(x?.particular ?? '').includes('EPS')
    ),
  };
}

let running: AbortController | null = null;
async function load(token: string) {
  running?.abort();
  const ctl = (running = new AbortController());
  const { signal } = ctl;
  // A different login starts clean; the same one keeps what it already has.
  const { loadedFor, raw, live } = useAtlasStore.getState();
  const same = loadedFor === token;
  useAtlasStore.setState({ ...empty, raw: same ? raw : {}, live: same ? live : {}, loading: true, loadedFor: token });

  const refused = { px: 0, fin: 0 };
  const one = async (c: CompanyMeta) => {
    let bad = false;
    const got = await Promise.all(
      PARTS.map(async (part) => {
        const key = `${c.isin}:${part}`;
        const hit = await cacheGet(key);
        if (hit && Date.now() - hit.ts < FRESH[part]) return hit.data;
        const group = part === 'px' ? 'px' : 'fin';
        if (refused[group] >= 4) { bad = true; return hit?.data ?? null; }
        try {
          const data = trim(part, await get(pathFor(c, part), token, signal));
          refused[group] = 0;
          if (data) cachePut(key, data);
          else bad = true;
          return data ?? hit?.data ?? null;
        } catch (e: any) {
          if (e?.name === 'AbortError') throw e;
          bad = true;
          if (e instanceof HttpError && (e.status === 401 || e.status === 403)) {
            refused[group]++;
            if (refused[group] >= 4 && !signal.aborted) useAtlasStore.setState(group === 'px' ? { noPrices: true } : { noAccess: true });
          }
          return hit?.data ?? null; // older figures beat none
        }
      })
    );
    if (signal.aborted) return;
    const [px, iy, iq, kr] = got;
    useAtlasStore.setState((s) => ({
      raw: px || iy || kr ? { ...s.raw, [c.t]: { px: px ?? [], iy, iq, kr } } : s.raw,
      done: s.done + 1,
      failed: s.failed + (bad ? 1 : 0),
    }));
  };

  const queue = [...COMPANIES];
  try {
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let c = queue.shift(); c && !signal.aborted; c = queue.shift()) await one(c);
    }));
  } catch { /* stopped because the widget closed or the login changed */ }
  if (running === ctl) {
    running = null;
    useAtlasStore.setState({ loading: false });
  }
}

async function refreshLive(token: string, signal: AbortSignal) {
  const keys = COMPANIES.map((c) => `NSE_EQ|${c.isin}`).join(',');
  const d = await get(`market-quote/ltp?instrument_key=${encodeURIComponent(keys)}`, token, signal);
  const live: Record<string, number> = {};
  for (const q of Object.values<any>(d ?? {})) {
    const isin = String(q?.instrument_token ?? '').split('|')[1];
    if (isin && Number(q?.last_price) > 0) live[isin] = Number(q.last_price);
  }
  if (!signal.aborted && Object.keys(live).length) useAtlasStore.setState({ live });
}

export function useAtlasData() {
  const token = useUpstoxStore((s) => s.accessToken);
  const status = useUpstoxStore((s) => s.status);
  const state = useAtlasStore();
  const connected = status === 'connected' && !!token;

  useEffect(() => {
    if (!connected || !token) return;
    const s = useAtlasStore.getState();
    if (s.loadedFor !== token || (!s.loading && s.done < COMPANIES.length)) load(token);
    const ctl = new AbortController();
    const tick = () => {
      if (document.visibilityState === 'visible') refreshLive(token, ctl.signal).catch(() => { /* keep the last prices */ });
    };
    tick();
    const timer = setInterval(tick, LIVE_MS);
    return () => {
      clearInterval(timer);
      ctl.abort();
      if (running) {
        running.abort();
        running = null;
        useAtlasStore.setState({ loading: false });
      }
    };
  }, [connected, token]);

  const { raw, live } = state;
  const stocks = useMemo<Stock[]>(() => COMPANIES.map((c) => cachedStock(c, raw[c.t], live[c.isin] ?? null)), [raw, live]);
  return { ...state, connected, expired: status === 'expired', stocks, total: COMPANIES.length, retry: () => { if (token) load(token); } };
}

// When only one company's data or price changes, reuse the sums already done for the rest.
const memo = new Map<string, { raw: RawCompany | undefined; live: number | null; day: string; out: Stock }>();
function cachedStock(c: CompanyMeta, raw: RawCompany | undefined, live: number | null): Stock {
  const day = new Date().toDateString();
  const hit = memo.get(c.t);
  if (hit && hit.raw === raw && hit.live === live && hit.day === day) return hit.out;
  const out = buildStock(c, raw, live);
  memo.set(c.t, { raw, live, day, out });
  return out;
}

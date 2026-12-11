import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Map as MapIcon } from 'lucide-react';
import { Button, COLOR, EmptyState, SegmentedControl, Select, WidgetShell } from '../../ds';
import { monthNo, type Verdict } from './engine';
import { GROUPS, LENSES, VERDICT, heat, monthLabel, swatch, type Lens } from './lenses';
import { useAtlasData } from './useAtlasData';
import { Company, HeatMap, Quadrant, Scorecard, soft, text, useSize, well } from './views';

const Key: React.FC<{ lens: Lens }> = ({ lens }) => {
  const low = !!lens.invert; // is the left end the green one?
  const steps: [boolean, number][] = lens.oneWay
    ? [[true, 0], [true, 1], [true, 2], [true, 3]]
    : [[low, 3], [low, 2], [low, 1], [true, 0], [!low, 1], [!low, 2], [!low, 3]];
  return (
    <div style={{ ...text, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <span>{lens.ends[0]}</span>
      <span style={{ display: 'flex', border: `1px solid ${COLOR.bg.border}` }}>
        {steps.map(([good, n], i) => <span key={i} style={{ ...swatch(good, n), width: 18, height: 10 }} />)}
      </span>
      <span>{lens.ends[1]}</span>
      <span style={{ ...heat(lens, null), width: 18, height: 10, border: `1px solid ${COLOR.bg.border}`, marginLeft: 8 }} />
      <span>No figure</span>
    </div>
  );
};

const centred: React.CSSProperties = { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, ...well };
const SCOPES = ['all', 'n50', 'nx', ...GROUPS];

const AtlasWidget: React.FC = () => {
  const navigate = useNavigate();
  const data = useAtlasData();
  const { stocks, connected, expired, loading, done, total, failed, noAccess, noPrices } = data;
  const [ref, { w }] = useSize<HTMLDivElement>();
  const [view, setView] = useState('map');
  const [lensKey, setLens] = useState('gap');
  const [scope, setScope] = useState('all');
  const [only, setOnly] = useState<Verdict | 'all'>('all');
  const [back, setBack] = useState(0); // months before today
  const [co, setCo] = useState<string | null>(null);

  // Without company financials there is no fair value to colour by, so show returns instead.
  const shownLens = noAccess && lensKey === 'gap' && !stocks.some((o) => o.gap != null) ? 'y1' : lensKey;
  const lens = LENSES[shownLens];
  const scoped = useMemo(
    () => stocks.filter((o) => o.ready && (scope === 'all' || (scope === 'n50' ? !o.nx : scope === 'nx' ? !!o.nx : o.gp === scope))),
    [stocks, scope]
  );
  const list = useMemo(() => (only === 'all' ? scoped : scoped.filter((o) => o.v === only)), [scoped, only]);
  const now = new Date();
  const span = Math.max(1, Math.min(42, now.getFullYear() * 12 + now.getMonth() - monthNo('2023-06')));
  const past = lens.time && back > 0 ? new Date(now.getFullYear(), now.getMonth() - back, 1) : null;
  const month = past ? `${past.getFullYear()}-${String(past.getMonth() + 1).padStart(2, '0')}` : null;
  const selected = connected && co ? stocks.find((o) => o.t === co) ?? null : null;
  const narrow = w > 0 && w < 720;
  const any = stocks.some((o) => o.ready);
  const pick = (t: string) => setCo((c) => (c === t ? null : t));

  let body: React.ReactNode;
  if (!connected) {
    body = (
      <div style={centred}>
        <EmptyState
          icon={<MapIcon size={28} />}
          message={expired ? 'Your Upstox login has expired' : 'See all 100 Nifty companies on one map'}
          subMessage={expired ? 'Sign in again to load the atlas.' : 'Sign in with Upstox to load prices and company financials.'}
          style={{ flex: 'none', padding: 12 }}
        />
        <Button variant="primary" size="sm" onClick={() => navigate('/api')}>{expired ? 'Sign in again' : 'Connect Upstox'}</Button>
      </div>
    );
  } else if (!any && loading) {
    body = (
      <div style={centred}>
        <EmptyState icon={<MapIcon size={28} />} message="Loading 100 companies" subMessage="The first load takes about two minutes. After that it’s saved in this browser." style={{ flex: 'none' }} />
      </div>
    );
  } else if (!any) {
    body = (
      <div style={centred}>
        <EmptyState icon={<MapIcon size={28} />} message="Couldn’t load the atlas" subMessage={noAccess ? 'Upstox didn’t allow this login to read company financials.' : 'Upstox didn’t answer. Try again in a minute.'} style={{ flex: 'none', padding: 12 }} />
        <Button variant="filled" onClick={data.retry}>Try again</Button>
      </div>
    );
  } else if (!list.length) {
    body = <div style={centred}><EmptyState message="No companies match" style={{ flex: 'none' }} /></div>;
  } else if (view === 'map') {
    body = <HeatMap list={list} lens={lens} month={month} selected={co} onPick={pick} />;
  } else if (view === 'quadrant') {
    body = <Quadrant list={list} selected={co} onPick={pick} />;
  } else {
    body = <Scorecard list={list} selected={co} onPick={pick} />;
  }

  const count = (v: Verdict) => scoped.filter((o) => o.v === v).length;
  return (
    <WidgetShell variant="surface">
      <div ref={ref} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {connected && any && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center', padding: 6 }}>
            <SegmentedControl value={view} onChange={setView} options={[{ label: 'Map', value: 'map' }, { label: 'Quadrant', value: 'quadrant' }, { label: 'Scorecard', value: 'score' }]} />
            {view === 'map' && (
              <div style={{ width: 178 }}>
                <Select selectSize="sm" aria-label="Colour by" value={shownLens} onChange={(e) => setLens(e.target.value)}>
                  {Object.entries(LENSES).map(([k, l]) => <option key={k} value={k}>{l.label}</option>)}
                </Select>
              </div>
            )}
            <div style={{ width: 142 }}>
              <Select selectSize="sm" aria-label="Companies" value={scope} onChange={(e) => setScope(e.target.value)}>
                {SCOPES.map((s) => <option key={s} value={s}>{s === 'all' ? 'All 100' : s === 'n50' ? 'Nifty 50' : s === 'nx' ? 'Nifty Next 50' : s}</option>)}
              </Select>
            </div>
            <div style={{ width: 188 }}>
              <Select selectSize="sm" aria-label="Verdict" value={only} onChange={(e) => setOnly(e.target.value as Verdict | 'all')}>
                <option value="all">{`Any verdict (${scoped.length})`}</option>
                {(Object.keys(VERDICT) as Verdict[]).map((v) => <option key={v} value={v}>{`${VERDICT[v]} (${count(v)})`}</option>)}
              </Select>
            </div>
            <span style={{ ...soft, marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
              {loading ? `Loading ${done} of ${total}` : failed > 0 ? <>{failed} incomplete <Button size="xs" variant="filled" onClick={data.retry}>Try again</Button></> : null}
            </span>
          </div>
        )}
        {connected && any && (noAccess || noPrices) && (
          <div style={{ ...text, ...well, margin: '0 6px 6px', padding: '4px 8px' }}>
            Upstox didn’t allow this login to read {noAccess ? 'company financials' : 'prices'}, so some figures are missing or old.
          </div>
        )}
        <div style={{ flex: 1, minHeight: 0, display: 'flex', gap: 6, padding: connected && any ? '0 6px' : 6, position: 'relative' }}>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>{body}</div>
          {selected && (
            <div style={narrow ? { position: 'absolute', inset: 0, zIndex: 10, overflowY: 'auto', background: COLOR.bg.surface } : { width: 320, flexShrink: 0, overflowY: 'auto', background: COLOR.bg.surface, border: `1px solid ${COLOR.bg.border}` }}>
              <Company key={selected.t} o={selected} onClose={() => setCo(null)} />
            </div>
          )}
        </div>
        {connected && any && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 18px', alignItems: 'center', padding: 6 }}>
            {view === 'map' && <Key lens={lens} />}
            {view === 'map' && lens.time && (
              <label style={{ ...text, display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="range" min={0} max={span} value={span - back} aria-label="Month" onChange={(e) => setBack(span - Number(e.target.value))} style={{ width: 150, accentColor: COLOR.semantic.info }} />
                <span style={{ minWidth: 64 }}>{month ? monthLabel(month) : 'Today'}</span>
              </label>
            )}
            <span style={{ ...soft, marginLeft: 'auto' }}>Fair value is a guide from past prices and profits, not advice.</span>
          </div>
        )}
      </div>
    </WidgetShell>
  );
};

export default AtlasWidget;

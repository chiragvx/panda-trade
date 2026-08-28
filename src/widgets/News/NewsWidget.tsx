import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Frame, ScrollView } from 'react95';
import { useSelectionStore } from '../../store/useStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { COLOR, Text, Badge, Button, Change, WidgetShell, EmptyState, Toolbar } from '../../ds';
import { Filter, Zap, TrendingUp, X, Newspaper } from 'lucide-react';
import { WidgetSymbolSearch } from '../../components/WidgetSearch/WidgetSymbolSearch';

interface NewsItem {
  id: string;
  headline: string;
  body: string;
  source: string;
  time: string;
  tickers: string[];
  category: 'RESULTS' | 'REGULATORY' | 'MANAGEMENT' | 'MACRO' | 'RATING';
  sentiment: 'positive' | 'negative' | 'neutral';
}

const CATEGORY_BADGE_VARIANT: Record<NewsItem['category'], 'info' | 'warning' | 'down'> = {
  RESULTS: 'info',
  REGULATORY: 'info',
  MANAGEMENT: 'info',
  MACRO: 'warning',
  RATING: 'down',
};

const toCategory = (value: unknown): NewsItem['category'] => {
  const str = String(value || '').toUpperCase();
  if (str === 'RESULTS' || str === 'REGULATORY' || str === 'MANAGEMENT' || str === 'MACRO' || str === 'RATING') return str;
  return 'MACRO';
};

const toSentiment = (value: unknown): NewsItem['sentiment'] => {
  const str = String(value || '').toLowerCase();
  if (str === 'positive' || str === 'negative' || str === 'neutral') return str;
  return 'neutral';
};

const normaliseNews = (payload: any): NewsItem[] => {
  const raw = Array.isArray(payload) ? payload : Array.isArray(payload?.data) ? payload.data : [];
  return raw.map((item: any, idx: number) => ({
    id: String(item.id || item.uuid || `${idx}`),
    headline: String(item.headline || item.title || '').trim(),
    body: String(item.body || item.summary || '').trim(),
    source: String(item.source || 'UNKNOWN').trim(),
    time: String(item.time || item.publishedAt || '--'),
    tickers: Array.isArray(item.tickers) ? item.tickers.map((t: any) => String(t).toUpperCase()) : [],
    category: toCategory(item.category),
    sentiment: toSentiment(item.sentiment),
  })).filter((item: NewsItem) => item.headline.length > 0);
};

export const NewsWidget: React.FC = () => {
  const { selectedSymbol: globalSymbol } = useSelectionStore();
  const [localSymbol, setLocalSymbol] = useState<any>(null);
  const activeSymbol = localSymbol || globalSymbol;
  const { prices } = useUpstoxStore();

  const [expanded, setExpanded] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'ALL' | 'LINKED'>('LINKED');

  const allNews = useMemo<NewsItem[]>(() => [], []);

  const filteredNews = useMemo(() => {
    if (filterMode === 'LINKED' && activeSymbol) {
      return allNews.filter((n) => n.tickers.includes(activeSymbol.ticker));
    }
    return allNews;
  }, [allNews, filterMode, activeSymbol]);

  // Kept for parity with the pre-migration widget; not currently surfaced in the UI.
  const newsVelocity = useMemo(() => {
    if (filteredNews.length >= 8) return 'HIGH';
    if (filteredNews.length >= 3) return 'STABLE';
    return 'LOW';
  }, [filteredNews.length]);

  const niftyPct = Number(prices['NSE_INDEX|Nifty 50']?.pChange ?? 0);
  const sensexPct = Number(prices['BSE_INDEX|SENSEX']?.pChange ?? 0);

  return (
    <WidgetShell>
      <Toolbar>
        <Toolbar.Left>
          <Text variant="label" size="xs" color="primary">NEWS_FEED</Text>
          <Button
            variant={filterMode === 'LINKED' ? 'accent' : 'ghost'}
            size="xs"
            onClick={() => setFilterMode(filterMode === 'ALL' ? 'LINKED' : 'ALL')}
          >
            {filterMode === 'LINKED' ? <Zap size={10} style={{ marginRight: 4 }} /> : <Filter size={10} style={{ marginRight: 4 }} />}
            {filterMode === 'LINKED' ? `Linked: ${activeSymbol?.ticker || 'None'}` : 'All Stories'}
          </Button>
        </Toolbar.Left>
        <Toolbar.Right>
          <div style={{ width: '170px', flexShrink: 0 }}>
            <WidgetSymbolSearch onSelect={(res) => setLocalSymbol({ ticker: res.ticker })} placeholder="SEARCH..." />
          </div>
          {localSymbol && (
            <Button variant="ghost" size="xs" onClick={() => setLocalSymbol(null)} title="Clear symbol filter">
              <X size={12} />
            </Button>
          )}
        </Toolbar.Right>
      </Toolbar>

      <ScrollView shadow style={{ flex: 1, minHeight: 0, margin: '6px' }}>
        {filteredNews.length === 0 && (
          <EmptyState
            icon={<Newspaper size={28} />}
            message="No news data available"
            subMessage={filterMode === 'LINKED' ? 'Switch to All Stories or pick a different symbol.' : undefined}
          />
        )}
        {filteredNews.map((item) => {
          const isExp = expanded === item.id;
          const sentimentColor = item.sentiment === 'positive' ? COLOR.semantic.up : item.sentiment === 'negative' ? COLOR.semantic.down : COLOR.text.muted;
          return (
            <div
              key={item.id}
              onClick={() => setExpanded(isExp ? null : item.id)}
              style={{
                borderBottom: `1px solid ${COLOR.bg.border}`,
                borderLeft: `3px solid ${sentimentColor}`,
                cursor: 'pointer',
                background: isExp ? COLOR.bg.elevated : 'transparent',
                transition: 'background 80ms linear',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', padding: '8px', gap: '10px' }}>
                <Text size="xs" color="muted" weight="bold" style={{ width: '42px', flexShrink: 0 }}>{item.time}</Text>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                    <Text
                      family="sans"
                      size="sm"
                      weight={isExp ? 'black' : 'regular'}
                      color={isExp ? 'primary' : 'secondary'}
                      preserveCase
                      style={{ lineHeight: 1.3 }}
                    >
                      {item.headline}
                    </Text>
                    <Badge label={item.category} variant={CATEGORY_BADGE_VARIANT[item.category]} />
                  </div>

                  {!isExp && item.tickers.length > 0 && (
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {item.tickers.map((t) => <Badge key={t} label={`$${t}`} variant="info" />)}
                    </div>
                  )}
                </div>
              </div>

              {isExp && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} style={{ padding: '0 8px 12px 60px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <Text as="p" family="sans" size="sm" color="secondary" preserveCase style={{ margin: 0, lineHeight: 1.5, maxWidth: '500px' }}>
                    {item.body || 'No article body provided.'}
                  </Text>

                  <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <Text variant="label" size="xs">Mentions</Text>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {item.tickers.length === 0 ? (
                          <Text size="xs" color="muted" weight="bold" family="sans">None</Text>
                        ) : (
                          item.tickers.map((t) => <Badge key={t} label={t} variant="info" />)
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px' }}>
                    <Text size="xs" color="muted" weight="bold" family="sans">Source: {item.source}</Text>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <Button size="xs" variant="outline">RESEARCH_REPORT</Button>
                      <Button size="xs" variant="outline">ALERT</Button>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          );
        })}
      </ScrollView>

      <Frame variant="status" style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '2px 8px', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <TrendingUp size={10} color={niftyPct >= 0 ? COLOR.semantic.up : COLOR.semantic.down} />
          <Text size="xs" color="muted" weight="bold" family="sans">Nifty</Text>
          <Change value={niftyPct} format="percent" size="xs" weight="bold" />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <TrendingUp size={10} color={sensexPct >= 0 ? COLOR.semantic.up : COLOR.semantic.down} />
          <Text size="xs" color="muted" weight="bold" family="sans">Sensex</Text>
          <Change value={sensexPct} format="percent" size="xs" weight="bold" />
        </div>
      </Frame>
    </WidgetShell>
  );
};

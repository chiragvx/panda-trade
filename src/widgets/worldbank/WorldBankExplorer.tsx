import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, BarChart2, Globe, AlertCircle, Calendar, X, Plus } from 'lucide-react';
import { Frame, GroupBox, Hourglass, MenuList, MenuListItem, ScrollView, Button as R95Button } from 'react95';
import { COLOR, TYPE, BORDER, SPACE, Text, WidgetShell, SegmentedControl, EmptyState, Select, Tag, Input, Divider } from '../../ds';
import { fetchIndicatorData, WorldBankDataPoint, searchIndicators, IndicatorMeta, fetchAllEntities } from '../../services/worldBankApi';
import { IndicatorChart } from './components/IndicatorChart';
import { DataTable } from './components/DataTable';

const DEFAULT_DATABASE = 'WB_WDI';
const PRESETS = [
  { group: 'GROWTH & OUTPUT', items: [
    { id: 'WB_WDI_NY_GDP_MKTP_KD_ZG', name: 'GDP Growth (Annual %)' },
    { id: 'WB_WDI_NY_GDP_PCAP_CD', name: 'GDP per Capita (Current US$)' },
    { id: 'WB_WDI_NE_GDI_FTOT_ZS', name: 'Gross Capital Formation (% of GDP)' },
  ]},
  { group: 'MONETARY & PRICES', items: [
    { id: 'WB_WDI_FP_CPI_TOTL_ZG', name: 'Inflation (Consumer Prices %)' },
    { id: 'WB_WDI_FR_INR_RINR', name: 'Real Interest Rate (%)' },
    { id: 'WB_WDI_FM_LBL_BMNY_GD_ZS', name: 'Broad Money (% of GDP)' },
  ]},
  { group: 'FISCAL & DEBT', items: [
    { id: 'WB_WDI_GC_DOD_TOTL_GD_ZS', name: 'Central Govt Debt (% of GDP)' },
    { id: 'WB_WDI_GC_TAX_TOTL_GD_ZS', name: 'Tax Revenue (% of GDP)' },
    { id: 'WB_WDI_BN_CAB_XOKA_GD_ZS', name: 'Current Account Balance (% of GDP)' },
  ]},
];

const MAJOR_ECONOMIES = [
  { group: 'GLOBAL & BLOCS', items: [
    { code: 'WLD', name: 'World' },
    { code: 'G7', name: 'G7 Members' },
    { code: 'G20', name: 'G20 Members' },
    { code: 'EUU', name: 'European Union' },
  ]},
  { group: 'MAJOR ECONOMIES', items: [
    { code: 'USA', name: 'United States' },
    { code: 'CHN', name: 'China' },
    { code: 'IND', name: 'India' },
    { code: 'JPN', name: 'Japan' },
  ]},
];

const RELEVANT_YEARS = Array.from({ length: 45 }, (_, i) => (2024 - i).toString());

const WorldBankExplorer: React.FC = () => {
    const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
    const [activeIndicator, setActiveIndicator] = useState<{ id: string; name: string }>(PRESETS[0].items[0]);
    const [activeRegions, setActiveRegions] = useState<string[]>(['IND', 'CHN']);

    const [fromYear, setFromYear] = useState('1990');
    const [toYear, setToYear] = useState('2024');

    const [data, setData] = useState<WorldBankDataPoint[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Search/Entity states
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<IndicatorMeta[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [showSearchDrop, setShowSearchDrop] = useState(false);

    const [allEntities, setAllEntities] = useState<{ id: string; name: string }[]>([]);
    const [entitySearch, setEntitySearch] = useState('');
    const [showEntityDrop, setShowEntityDrop] = useState(false);

    useEffect(() => {
        fetchAllEntities().then(setAllEntities);
    }, []);

    const toggleRegion = (code: string) => {
        setActiveRegions(prev => {
            if (prev.includes(code)) {
                if (prev.length === 1) return prev;
                return prev.filter(c => c !== code);
            }
            if (prev.length >= 6) return prev;
            return [...prev, code];
        });
    };

    const loadData = useCallback(async () => {
        if (activeRegions.length === 0) return;
        setLoading(true);
        setError(null);
        try {
            const res = await fetchIndicatorData(DEFAULT_DATABASE, activeIndicator.id, activeRegions.join(','), fromYear, toYear);
            setData(res.value || []);
        } catch (err: any) {
            setError(err.message || 'Failed to fetch Data360 API.');
            setData([]);
        } finally {
            setLoading(false);
        }
    }, [activeIndicator, activeRegions, fromYear, toYear]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    useEffect(() => {
        if (searchQuery.length < 3) {
            setSearchResults([]);
            setShowSearchDrop(false);
            return;
        }

        const timer = setTimeout(async () => {
            setIsSearching(true);
            try {
                const results = await searchIndicators(searchQuery, 10);
                setSearchResults(results || []);
                setShowSearchDrop(true);
            } catch (err) {
                console.error(err);
            } finally {
                setIsSearching(false);
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [searchQuery]);

    const filteredEntities = useMemo(() => {
        if (!entitySearch) return [];
        return allEntities
            .filter(e => e.name.toLowerCase().includes(entitySearch.toLowerCase()) || e.id.toLowerCase().includes(entitySearch.toLowerCase()))
            .slice(0, 10);
    }, [allEntities, entitySearch]);

    return (
        <WidgetShell>
            <WidgetShell.Toolbar>
                <WidgetShell.Toolbar.Left>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Globe size={14} color={COLOR.semantic.info} />
                        <Text size="xs" weight="black" style={{ letterSpacing: TYPE.letterSpacing.caps }}>Compare economies</Text>
                    </div>
                </WidgetShell.Toolbar.Left>
                <WidgetShell.Toolbar.Right>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginRight: '8px' }}>
                        <Calendar size={12} color={COLOR.text.muted} />
                        <Select
                            selectSize="sm"
                            value={fromYear}
                            onChange={(e) => setFromYear(e.target.value)}
                            style={{ width: '70px' }}
                        >
                            {RELEVANT_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                        </Select>
                        <Text size="xs" color="muted">—</Text>
                        <Select
                            selectSize="sm"
                            value={toYear}
                            onChange={(e) => setToYear(e.target.value)}
                            style={{ width: '70px' }}
                        >
                            {RELEVANT_YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                        </Select>
                    </div>
                    <Divider orientation="vertical" length="16px" style={{ marginRight: '8px' }} />
                    <SegmentedControl
                        options={[{ label: 'CHART', value: 'chart' }, { label: 'TABLE', value: 'table' }]}
                        value={viewMode}
                        onChange={(v) => setViewMode(v as 'chart' | 'table')}
                    />
                </WidgetShell.Toolbar.Right>
            </WidgetShell.Toolbar>

            <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
                {/* Sidebar */}
                <div style={{ width: 'min(300px, 40%)', flexShrink: 0, borderRight: BORDER.standard, display: 'flex', flexDirection: 'column', background: COLOR.bg.surface, minHeight: 0 }}>
                    <div style={{ padding: SPACE[3], borderBottom: BORDER.standard }}>
                        <div style={{ position: 'relative' }}>
                            <Input
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                onFocus={() => { if (searchResults.length > 0) setShowSearchDrop(true); }}
                                onBlur={() => setTimeout(() => setShowSearchDrop(false), 200)}
                                placeholder="Search measures"
                                inputSize="sm"
                                rightEl={isSearching ? <Hourglass size={12} /> : <Search size={12} />}
                            />

                            {showSearchDrop && (searchResults || []).length > 0 && (
                                <MenuList
                                    fullWidth
                                    style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '2px', maxHeight: '300px', overflowY: 'auto', zIndex: 10 }}
                                >
                                    {searchResults.map(res => (
                                        <MenuListItem
                                            key={res.series_description.idno}
                                            size="sm"
                                            onClick={() => {
                                                setActiveIndicator({ id: res.series_description.idno, name: res.series_description.name });
                                                setSearchQuery('');
                                                setShowSearchDrop(false);
                                            }}
                                            style={{ height: 'auto', flexDirection: 'column', alignItems: 'flex-start', gap: '2px', padding: '6px 8px' }}
                                        >
                                            <Text size="xs" weight="black" family="sans" block style={{ color: 'inherit' }}>{res.series_description.name}</Text>
                                            <Text family="mono" size="xs" style={{ color: 'inherit', opacity: 0.7 }}>{res.series_description.idno}</Text>
                                        </MenuListItem>
                                    ))}
                                </MenuList>
                            )}
                        </div>
                    </div>

                    {/* Sunken scrollable well for the filter groups below — react95 ScrollView
                        already supplies the inset bevel + native scrollbar chrome (hard rule 2:
                        its own bevel/background is left untouched, only flex layout added). */}
                    <ScrollView style={{ flex: 1, minHeight: 0 }}>
                    <div style={{ padding: SPACE[2] }}>
                        <GroupBox label="Indicator Presets" style={{ marginBottom: SPACE[4] }}>
                            {PRESETS.map(group => (
                                <div key={group.group} style={{ marginBottom: SPACE[3] }}>
                                    <Text variant="label" size="xs" style={{ display: 'block', marginBottom: '6px' }}>{group.group}</Text>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                        {group.items.map(p => {
                                            const isActive = activeIndicator.id === p.id;
                                            return (
                                                <R95Button
                                                    key={p.id}
                                                    variant="thin"
                                                    active={isActive}
                                                    fullWidth
                                                    size="sm"
                                                    onClick={() => setActiveIndicator(p)}
                                                    style={{
                                                        justifyContent: 'flex-start',
                                                        textAlign: 'left',
                                                        fontSize: TYPE.size.xs,
                                                        fontWeight: isActive ? TYPE.weight.black : TYPE.weight.regular,
                                                        color: isActive ? COLOR.semantic.info : COLOR.text.secondary,
                                                    }}
                                                >
                                                    {p.name}
                                                </R95Button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}
                        </GroupBox>

                        <GroupBox label="Compare Entities">
                            {/* Entity Search field */}
                            <div style={{ position: 'relative', marginBottom: SPACE[4] }}>
                                <Input
                                    value={entitySearch}
                                    onChange={e => { setEntitySearch(e.target.value); setShowEntityDrop(true); }}
                                    placeholder="Add Country/Region..."
                                    inputSize="sm"
                                    rightEl={<Plus size={12} />}
                                />
                                {showEntityDrop && filteredEntities.length > 0 && (
                                    <MenuList fullWidth style={{ position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '2px', maxHeight: '200px', overflowY: 'auto', zIndex: 10 }}>
                                        {filteredEntities.map(e => (
                                            <MenuListItem
                                                key={e.id}
                                                size="sm"
                                                onClick={() => { toggleRegion(e.id); setEntitySearch(''); setShowEntityDrop(false); }}
                                                style={{ height: 'auto', flexDirection: 'column', alignItems: 'flex-start', gap: '2px', padding: '6px 8px' }}
                                            >
                                                <Text size="xs" weight="bold" family="sans" block style={{ color: 'inherit' }}>{e.name}</Text>
                                                <Text family="mono" size="xs" style={{ color: 'inherit', opacity: 0.7, fontSize: '9px' }}>{e.id}</Text>
                                            </MenuListItem>
                                        ))}
                                    </MenuList>
                                )}
                            </div>

                            {/* Active Comparisons list */}
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: SPACE[4] }}>
                                {activeRegions.map(code => (
                                    <Frame
                                        key={code}
                                        variant="status"
                                        style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '2px 6px' }}
                                    >
                                        <Text family="mono" size="xs" weight="bold">{code}</Text>
                                        {activeRegions.length > 1 && (
                                            <X size={10} style={{ cursor: 'pointer', color: COLOR.text.muted }}
                                               onClick={() => toggleRegion(code)} />
                                        )}
                                    </Frame>
                                ))}
                            </div>

                            {/* Presets for Regions */}
                            <div>
                                {MAJOR_ECONOMIES.map(group => (
                                    <div key={group.group} style={{ marginBottom: SPACE[3] }}>
                                        <Text variant="label" size="xs" style={{ display: 'block', marginBottom: '8px' }}>{group.group}</Text>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' }}>
                                            {group.items.map(e => {
                                                const isActive = activeRegions.includes(e.code);
                                                return (
                                                    <Tag
                                                        key={e.code}
                                                        label={e.code}
                                                        variant={isActive ? 'info' : 'muted'}
                                                        style={{
                                                            height: '24px', justifyContent: 'center', cursor: 'pointer',
                                                            opacity: isActive ? 1 : 0.6
                                                        }}
                                                        onClick={() => toggleRegion(e.code)}
                                                    />
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </GroupBox>
                    </div>
                    </ScrollView>
                </div>

                {/* Main Content Area */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', position: 'relative' }}>

                    {/* Visualizer Header */}
                    <div style={{ padding: `${SPACE[4]} ${SPACE[5]}`, borderBottom: BORDER.standard, background: COLOR.bg.surface, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                             <div style={{ width: '4px', height: '32px', background: COLOR.semantic.info }} />
                             <div>
                                <Text variant="heading" block style={{ letterSpacing: '-0.02em' }}>{activeIndicator.name}</Text>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                                    <Text size="xs" color="muted" weight="bold" style={{ letterSpacing: '0.05em' }}>
                                        {activeRegions.map(c => allEntities.find(e => e.id === c)?.name || c).join(' VS ')}
                                    </Text>
                                    <span style={{ fontSize: '10px', opacity: 0.3 }}>|</span>
                                    <Text size="xs" color="muted" family="mono">{fromYear} — {toYear}</Text>
                                </div>
                             </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            {loading && <Hourglass size={16} />}
                        </div>
                    </div>

                    {/* Data View */}
                    <div style={{ flex: 1, padding: viewMode === 'chart' ? SPACE[5] : 0, overflow: 'hidden' }}>
                        {error ? (
                            <EmptyState icon={<AlertCircle size={48} strokeWidth={1} color={COLOR.semantic.down} />} message="Couldn't load" subMessage={error} />
                        ) : loading && data.length === 0 ? (
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                                <Hourglass size={32} />
                            </div>
                        ) : data.length === 0 && !loading ? (
                            <EmptyState icon={<BarChart2 size={48} strokeWidth={1} />} message="No data" subMessage="No historical data found for the selected entity and indicator." />
                        ) : viewMode === 'chart' ? (
                            <IndicatorChart data={data} chartType="area" />
                        ) : (
                            <DataTable data={data} />
                        )}
                    </div>
                </div>
            </div>
        </WidgetShell>
    );
};

export default WorldBankExplorer;

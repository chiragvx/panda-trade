import React, { useState, useEffect, useMemo } from 'react';
import { COLOR, DataTable, Text, Badge, Input, Select, Button, EmptyState, Toolbar } from '../../ds';
import { GroupBox, Hourglass } from 'react95';
import { Calendar, Search, RefreshCw, Globe } from 'lucide-react';
import { WidgetShell } from '../../ds/components/WidgetShell';
import { SegmentedControl } from '../../ds/components/SegmentedControl';
import { useSettingsStore } from '../../store/useSettingsStore';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

interface EconomicEvent {
    id: string;
    title: string;
    country: string;
    date: string; // ISO
    impact: 'HIGH' | 'MEDIUM' | 'LOW';
    actual: string | null;
    forecast: string | null;
    previous: string | null;
    unit: string;
}

const IMPACT_COLORS = {
    HIGH: COLOR.semantic.down,
    MEDIUM: COLOR.semantic.warning,
    LOW: COLOR.semantic.info
};

export const EconomicCalendar: React.FC = () => {
    const { rapidApiKey } = useSettingsStore();
    const navigate = useNavigate();
    const [events, setEvents] = useState<EconomicEvent[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState('upcoming');
    const [search, setSearch] = useState('');
    const [minImpact, setMinImpact] = useState<'ALL' | 'MEDIUM' | 'HIGH'>('ALL');

    const fetchCalendar = async () => {
        if (!rapidApiKey) {
            setEvents([]);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const response = await axios.get('/api/macro/events', {
                headers: {
                    'X-RapidAPI-Key': rapidApiKey,
                    'X-RapidAPI-Host': 'ultimate-economic-calendar.p.rapidapi.com'
                },
                params: {
                    limit: 50,
                    order: 'asc'
                }
            });

            if (response.data && Array.isArray(response.data)) {
                setEvents(response.data.map((e: any) => ({
                    id: e.id || Math.random().toString(),
                    title: e.event || e.title,
                    country: e.country,
                    date: e.date,
                    impact: (e.impact || 'LOW').toUpperCase() as any,
                    actual: e.actual,
                    forecast: e.forecast,
                    previous: e.previous,
                    unit: e.unit || ''
                })));
            }
        } catch (err) {
            setError('Couldn\'t load the calendar');
            setEvents([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCalendar();
    }, [rapidApiKey]);

    const filteredEvents = useMemo(() => {
        return events.filter(e => {
            const matchesSearch = e.title.toLowerCase().includes(search.toLowerCase()) ||
                                 e.country.toLowerCase().includes(search.toLowerCase());
            const matchesImpact = minImpact === 'ALL' ||
                                 (minImpact === 'MEDIUM' && (e.impact === 'MEDIUM' || e.impact === 'HIGH')) ||
                                 (minImpact === 'HIGH' && e.impact === 'HIGH');

            const eventDate = new Date(e.date);
            const now = new Date();
            const isUpcoming = eventDate >= now;

            if (activeTab === 'upcoming') return isUpcoming && matchesSearch && matchesImpact;
            if (activeTab === 'past') return !isUpcoming && matchesSearch && matchesImpact;
            if (activeTab === 'high') return e.impact === 'HIGH' && matchesSearch && matchesImpact;

            return matchesSearch && matchesImpact;
        });
    }, [events, search, minImpact, activeTab]);

    const columns = useMemo(() => [
        {
            key: 'date',
            label: 'Time/Region',
            width: 90,
            align: 'center' as const,
            render: (_: any, event: EconomicEvent) => <TimeRegionCell event={event} />,
        },
        {
            key: 'title',
            label: 'Event',
            align: 'left' as const,
            render: (_: any, event: EconomicEvent) => <EventCell event={event} />,
        },
        {
            key: 'actual',
            label: 'Actual',
            width: 68,
            align: 'center' as const,
            render: (_: any, event: EconomicEvent) => <ValueBox value={event.actual} unit={event.unit} isBold />,
        },
        {
            key: 'forecast',
            label: 'Forecast',
            width: 68,
            align: 'center' as const,
            render: (_: any, event: EconomicEvent) => <ValueBox value={event.forecast} unit={event.unit} color="muted" />,
        },
        {
            key: 'previous',
            label: 'Previous',
            width: 68,
            align: 'center' as const,
            render: (_: any, event: EconomicEvent) => <ValueBox value={event.previous} unit={event.unit} color="muted" />,
        },
    ], []);

    return (
        <WidgetShell>
            <WidgetShell.Toolbar>
                <Toolbar.Left>
                    <Calendar size={14} color={COLOR.semantic.info} />
                    <Text variant="label" size="xs" color="primary">Economic calendar</Text>
                    {loading && <Hourglass size={12} />}
                </Toolbar.Left>
                <Toolbar.Right>
                    <Button variant="ghost" size="xs" onClick={fetchCalendar} title="Refresh">
                        <RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
                    </Button>
                </Toolbar.Right>
            </WidgetShell.Toolbar>

            <GroupBox label="Filters" style={{ margin: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <Search size={12} color={COLOR.text.muted} style={{ position: 'absolute', left: '10px', zIndex: 1 }} />
                        <Input
                            placeholder="Search regions or events..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{ paddingLeft: '30px' }}
                        />
                    </div>
                    <Select
                        value={minImpact}
                        onChange={(e) => setMinImpact(e.target.value as any)}
                        selectSize="md"
                        style={{ width: '150px', flexShrink: 0 }}
                    >
                        <option value="ALL">All Impact</option>
                        <option value="MEDIUM">Med+ Impact</option>
                        <option value="HIGH">Critical Only</option>
                    </Select>
                </div>
                <SegmentedControl
                    options={[
                        { label: 'Upcoming', value: 'upcoming' },
                        { label: 'Historical', value: 'past' },
                        { label: 'Critical', value: 'high' }
                    ]}
                    value={activeTab}
                    onChange={(v) => setActiveTab(v as any)}
                />
            </GroupBox>

            {filteredEvents.length === 0 ? (
                !rapidApiKey ? (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingBottom: 24 }}>
                        <EmptyState style={{ flex: 'none' }} icon={<Globe size={32} />} message="Calendar not connected" subMessage="Add a RapidAPI key to see upcoming economic events." />
                        <Button variant="primary" onClick={() => navigate('/api')}>Connect</Button>
                    </div>
                ) : error ? (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', paddingBottom: 24 }}>
                        <EmptyState style={{ flex: 'none' }} icon={<Globe size={32} />} message={error} subMessage="Check your RapidAPI key, or try again." />
                        <Button variant="primary" onClick={fetchCalendar}>Try again</Button>
                    </div>
                ) : (
                    <EmptyState icon={<Globe size={32} />} message={loading ? 'Loading…' : 'No events'} subMessage={loading ? undefined : 'Try another search, impact or tab.'} />
                )
            ) : (
                <DataTable
                    data={filteredEvents}
                    columns={columns}
                    rowHeight="relaxed"
                    getRowStyle={() => ({ height: 'auto', lineHeight: 'normal' })}
                    style={{ background: COLOR.bg.canvas }}
                />
            )}

            <style>{`
                @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
            `}</style>
        </WidgetShell>
    );
};

const TimeRegionCell: React.FC<{ event: EconomicEvent }> = ({ event }) => {
    const d = new Date(event.date);
    const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric' });

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '6px 0' }}>
            <Text size="xs" weight="black" color="primary">{timeStr}</Text>
            <Text size="xs" color="muted" weight="bold">{dateStr}</Text>
            <Text size="xs" color="info" weight="black" family="sans" style={{ marginTop: '2px' }}>{event.country}</Text>
        </div>
    );
};

const EventCell: React.FC<{ event: EconomicEvent }> = ({ event }) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 0' }}>
        <div style={{ width: '4px', height: '16px', background: IMPACT_COLORS[event.impact], flexShrink: 0 }} />
        <Text size="xs" weight="bold" color="primary" family="sans" style={{ lineHeight: '1.4' }}>{event.title}</Text>
    </div>
);

const ValueBox: React.FC<{ value: string | null; unit: string; isBold?: boolean; color?: 'primary' | 'muted' }> = ({ value, unit, isBold, color = 'primary' }) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '6px 0' }}>
        <Text
            size="xs"
            weight={isBold ? "black" : "bold"}
            color={value ? (color as any) : "muted"}
        >
            {value || '--'}
        </Text>
        {value && <Text size="xs" color="muted" weight="bold" style={{ opacity: 0.5, fontSize: '8px' }}>{unit}</Text>}
    </div>
);

export const MacroNews = EconomicCalendar;

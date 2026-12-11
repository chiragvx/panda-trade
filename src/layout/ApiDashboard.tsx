import React, { useMemo, useState } from 'react';
import { Activity, Globe, Plane, Plus, Server, Settings2, Trash2, X, Zap } from 'lucide-react';
import { Button, Frame, GroupBox } from 'react95';
import { useNavigate } from 'react-router-dom';
import { useUpstoxStore } from '../store/useUpstoxStore';
import { useSettingsStore } from '../store/useSettingsStore';
import {
  BrandLockup,
  COLOR,
  EmptyState,
  MetricWrapper,
  ModalShell,
  OverlayShell,
  SPACE,
  StatusWrapper,
  Tag,
  Text,
  Toolbar,
} from '../ds';
import { ApiConfigModal } from '../components/ApiConfigModal';

interface ConnectionMeta {
  id: string;
  type: 'BROKER' | 'DATA_FEED' | 'GENERIC';
  provider: string;
  displayName: string;
  description: string;
  icon: React.ReactNode;
  status: 'connected' | 'disconnected' | 'pending';
  lastActivity: string;
}

export const ApiDashboard: React.FC = () => {
  const { status: upstoxStatus, apiKey: upstoxKey } = useUpstoxStore();
  const {
    aisStreamApiKey,
    nasaApiKey,
    rapidApiKey,
    flightAwareApiKey,
    setAisStreamApiKey,
    setRapidApiKey,
    setFlightAwareApiKey,
    enabledConnections,
    removeConnection,
  } = useSettingsStore();

  const navigate = useNavigate();
  const [activeModal, setActiveModal] = useState<'UPSTOX' | 'AISSTREAM' | 'NASA' | 'FLIGHTAWARE' | 'RAPIDAPI' | 'SELECT' | null>(null);

  const masterConnections: ConnectionMeta[] = useMemo(
    () => [
      {
        id: 'upstox-01',
        type: 'BROKER',
        provider: 'UPSTOX',
        displayName: 'Upstox',
        description: 'Live prices, your portfolio and orders.',
        icon: <Zap size={18} />,
        status: upstoxStatus === 'connected' ? 'connected' : upstoxKey ? 'pending' : 'disconnected',
        lastActivity: '',
      },
      {
        id: 'nasa-01',
        type: 'DATA_FEED',
        provider: 'NASA',
        displayName: 'NASA fire data',
        description: 'Fires seen from space, for the Thermal Fire Map.',
        icon: <Activity size={18} />,
        status: nasaApiKey ? 'connected' : 'disconnected',
        lastActivity: '',
      },
      {
        id: 'flightaware-01',
        type: 'DATA_FEED',
        provider: 'FLIGHTAWARE',
        displayName: 'FlightAware',
        description: 'Live flights, for Air Traffic.',
        icon: <Plane size={18} />,
        status: flightAwareApiKey ? 'connected' : 'disconnected',
        lastActivity: '',
      },
      {
        id: 'rapidapi-01',
        type: 'DATA_FEED',
        provider: 'RAPIDAPI',
        displayName: 'RapidAPI',
        description: 'Upcoming economic events, for the Economic Calendar.',
        icon: <Globe size={18} />,
        status: rapidApiKey ? 'connected' : 'disconnected',
        lastActivity: '',
      },
    ],
    [upstoxStatus, upstoxKey, aisStreamApiKey, nasaApiKey, flightAwareApiKey, rapidApiKey]
  );

  const connections = useMemo(() => masterConnections, [masterConnections]);

  const handleDelete = (id: string, provider: string) => {
    if (provider === 'UPSTOX') return;

    if (provider === 'AISSTREAM') {
      setAisStreamApiKey('');
    } else if (provider === 'NASA') {
      useSettingsStore.getState().setNasaApiKey('');
    } else if (provider === 'FLIGHTAWARE') {
      setFlightAwareApiKey('');
    } else if (provider === 'RAPIDAPI') {
      setRapidApiKey('');
    }
  };

  const providerOptions = [
    { id: 'UPSTOX', title: 'Upstox', desc: 'Live prices, your portfolio and orders.', icon: <Zap size={18} /> },
    { id: 'NASA', title: 'NASA fire data', desc: 'Fires seen from space, for the Thermal Fire Map.', icon: <Activity size={18} /> },
    { id: 'FLIGHTAWARE', title: 'FlightAware', desc: 'Live flights, for Air Traffic.', icon: <Plane size={18} /> },
    { id: 'RAPIDAPI', title: 'RapidAPI', desc: 'Upcoming economic events, for the Economic Calendar.', icon: <Globe size={18} /> },
  ];

  return (
    <div style={{ height: '100%', width: '100%', background: COLOR.bg.base, display: 'flex', flexDirection: 'column' }}>
      <Toolbar style={{ padding: SPACE[6], height: 'auto', minHeight: 'auto' }}>
        <Toolbar.Left>
          <BrandLockup
            icon={<Server size={14} />}
            title="Connections"
            subtitle="Upstox and other data"
          />
        </Toolbar.Left>
        <Toolbar.Right>
          <Button onClick={() => navigate('/app')}>Back to terminal</Button>
          <Button primary onClick={() => setActiveModal('SELECT')} style={{ marginLeft: SPACE[2] }}>
            <Plus size={12} style={{ marginRight: '6px' }} />
            Connect
          </Button>
        </Toolbar.Right>
      </Toolbar>

      <div style={{ flex: 1, overflowY: 'auto', padding: SPACE[4] }} className="custom-scrollbar">
        {connections.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <EmptyState
              icon={<Server size={48} />}
              message="Nothing connected"
              subMessage="Connect Upstox to see live prices and your portfolio."
            />
            <Button primary onClick={() => setActiveModal('SELECT')}>
              Connect
            </Button>
          </div>
        ) : (
          <GroupBox
            label="Your connections"
            style={{ width: '100%', maxWidth: '56rem', margin: `${SPACE[2]} auto`, display: 'flex', flexDirection: 'column', gap: SPACE[3] }}
          >
            <Text size="xs" color="muted" style={{ fontFamily: 'inherit' }}>
              Only Upstox is needed. The rest are optional extras.
            </Text>
            <div style={{ display: 'flex', flexDirection: 'column', gap: SPACE[2] }}>
              {connections.map((conn) => (
                <ConnectionCard
                  key={conn.id}
                  conn={conn}
                  onConfig={() => setActiveModal(conn.provider as any)}
                  onDelete={() => handleDelete(conn.id, conn.provider)}
                  onLogout={() => useUpstoxStore.getState().logout()}
                />
              ))}
            </div>
          </GroupBox>
        )}
      </div>

      {activeModal && (
        <OverlayShell onClick={() => setActiveModal(null)}>
          <div onClick={(e) => e.stopPropagation()}>
            {activeModal === 'SELECT' && (
              <ModalShell
                title="Add a connection"
                icon={<Server size={12} />}
                width="min(32rem, 94vw)"
                height="auto"
                footer={
                  <div style={{ width: '100%', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
                    <Button onClick={() => setActiveModal(null)}>Close</Button>
                  </div>
                }
                actions={
                  <Button square size="sm" onClick={() => setActiveModal(null)} title="Close">
                    <X size={14} />
                  </Button>
                }
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', height: '100%', gap: SPACE[4] }}>
                  <GroupBox label="Available" style={{ display: 'flex', flexDirection: 'column', minWidth: 0, minHeight: 0 }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: SPACE[2], overflowY: 'auto', minHeight: 0 }} className="custom-scrollbar">
                      {providerOptions.map((p) => (
                        <Button
                          key={p.id}
                          fullWidth
                          onClick={() => setActiveModal(p.id as any)}
                          style={{ height: 'auto', padding: SPACE[3], justifyContent: 'flex-start' }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[3], width: '100%', textAlign: 'left' }}>
                            <div style={{ width: '2rem', height: '2rem', border: `1px solid ${COLOR.bg.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: COLOR.semantic.info, flexShrink: 0 }}>
                              {p.icon}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <Text weight="bold" color="primary" style={{ fontFamily: 'inherit' }} block>
                                {p.title}
                              </Text>
                              <Text size="xs" color="muted" style={{ fontFamily: 'inherit' }} block>
                                {p.desc}
                              </Text>
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </GroupBox>
                </div>
              </ModalShell>
            )}
            {activeModal === 'UPSTOX' && <ApiConfigModal provider="UPSTOX" onClose={() => setActiveModal(null)} />}
            {activeModal === 'NASA' && <ApiConfigModal provider="NASA" onClose={() => setActiveModal(null)} />}
            {activeModal === 'FLIGHTAWARE' && <ApiConfigModal provider="FLIGHTAWARE" onClose={() => setActiveModal(null)} />}
            {activeModal === 'RAPIDAPI' && <ApiConfigModal provider="RAPIDAPI" onClose={() => setActiveModal(null)} />}
          </div>
        </OverlayShell>
      )}
    </div>
  );
};

const ConnectionCard: React.FC<{
  conn: ConnectionMeta;
  onConfig: () => void;
  onDelete: () => void;
  onLogout: () => void;
}> = ({ conn, onConfig, onDelete, onLogout }) => {
  const tagVariant = conn.status === 'connected' ? 'up' : conn.status === 'pending' ? 'warning' : 'muted';

  return (
    <Frame variant="window" style={{ display: 'flex', alignItems: 'center', gap: SPACE[4], padding: SPACE[4] }}>
      <div
        style={{
          width: '2.5rem',
          height: '2.5rem',
          background: COLOR.bg.elevated,
          border: `1px solid ${COLOR.bg.border}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: conn.status === 'connected' ? COLOR.semantic.info : COLOR.text.muted,
          flexShrink: 0,
        }}
      >
        {conn.icon}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: SPACE[2], marginBottom: SPACE[1], flexWrap: 'wrap' }}>
          <Text weight="bold" color="primary" style={{ fontFamily: 'inherit' }}>
            {conn.displayName}
          </Text>
          <Tag label={conn.status === 'connected' ? 'Connected' : conn.status === 'pending' ? 'Log in again' : 'Not connected'} variant={tagVariant} style={{ fontFamily: 'inherit' }} />
        </div>
        <Text size="xs" color="muted" style={{ fontFamily: 'inherit' }}>
          {conn.description}
        </Text>
      </div>


      <div style={{ display: 'flex', gap: SPACE[2], borderLeft: `1px solid ${COLOR.bg.border}`, paddingLeft: SPACE[4], marginLeft: SPACE[2] }}>
        <Button square size="sm" onClick={onConfig} title="Set up" style={{ width: 'auto', padding: '0 10px' }}>
          {conn.status === 'connected' ? 'Change' : conn.status === 'pending' ? 'Log in' : 'Set up'}
        </Button>
        {conn.provider === 'UPSTOX' && conn.status === 'connected' && (
          <Button size="sm" onClick={onLogout}>Log out</Button>
        )}
        {conn.provider !== 'UPSTOX' && conn.status === 'connected' && (
          <Button
            square
            size="sm"
            title="Remove"
            onClick={() => {
              if (window.confirm(`Remove your ${conn.displayName} key?`)) {
                onDelete();
              }
            }}
          >
            <Trash2 size={14} style={{ color: COLOR.semantic.down }} />
          </Button>
        )}
      </div>
    </Frame>
  );
};

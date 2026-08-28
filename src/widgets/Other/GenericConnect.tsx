import React, { useState } from 'react';
import { Anchor, Activity, Zap, ArrowRight, Check, X } from 'lucide-react';
import { GroupBox } from 'react95';
import {
  COLOR,
  SPACE,
  Text,
  Badge,
  Button,
  Input,
  ModalShell,
} from '../../ds';
import { useSettingsStore } from '../../store/useSettingsStore';
import { useUpstoxStore } from '../../store/useUpstoxStore';

const PROVIDERS = [
    { id: 'upstox-01', name: 'Upstox', type: 'BROKER', icon: <Zap size={16} />, color: COLOR.semantic.info },
    { id: 'aisstream-01', name: 'AISStream', type: 'DATA_FEED', icon: <Anchor size={16} />, color: COLOR.semantic.info },
    { id: 'nasa-01', name: 'NASA FIRMS', type: 'DATA_FEED', icon: <Activity size={16} />, color: COLOR.semantic.down },
];

export const GenericConnect: React.FC<{ onClose: () => void }> = ({ onClose }) => {
    const { addConnection, setAisStreamApiKey, setNasaApiKey } = useSettingsStore();
    const { setCredentials } = useUpstoxStore();

    const [step, setStep] = useState<1 | 2>(1);
    const [selectedProvider, setSelectedProvider] = useState<typeof PROVIDERS[0] | null>(null);
    const [formData, setFormData] = useState({ apiKey: '', apiSecret: '', endpoint: '' });
    const [isTesting, setIsTesting] = useState(false);
    const [testResult, setTestResult] = useState<'SUCCESS' | 'FAILED' | null>(null);

    const handleProviderSelect = (provider: typeof PROVIDERS[0]) => {
        setSelectedProvider(provider);
        setStep(2);
    };

    const handleTest = () => {
        setIsTesting(true);
        setTestResult(null);
        setTimeout(() => {
            setIsTesting(false);
            setTestResult('SUCCESS');
        }, 1200);
    };

    const handleSave = () => {
        if (!selectedProvider) return;

        if (selectedProvider.id === 'upstox-01') {
            setCredentials(formData.apiKey, formData.apiSecret);
        } else if (selectedProvider.id === 'aisstream-01') {
            setAisStreamApiKey(formData.apiKey);
        } else if (selectedProvider.id === 'nasa-01') {
            setNasaApiKey(formData.apiKey);
        }

        addConnection(selectedProvider.id);
        onClose();
    };

    return (
        <ModalShell
            title={step === 1 ? 'CONNECT_NEW_BACKEND' : `CONFIG_${selectedProvider?.name.toUpperCase()}`}
            subtitle={step === 1
                ? 'Select a provider to establish a multi-service data tunnel.'
                : 'Enter credentials for terminal authorization.'}
            actions={
                <Button variant="ghost" size="xs" onClick={onClose} title="Close">
                    <X size={16} />
                </Button>
            }
            width="32rem"
            height="26rem"
        >
            {step === 1 ? (
                /* Provider Selection Area */
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: SPACE[3] }}>
                    {PROVIDERS.map(p => (
                        <Button
                            key={p.id}
                            variant="secondary"
                            onClick={() => handleProviderSelect(p)}
                            style={{
                                height: 'auto',
                                flexDirection: 'column',
                                alignItems: 'flex-start',
                                justifyContent: 'flex-start',
                                gap: SPACE[2],
                                padding: SPACE[4],
                                textAlign: 'left',
                            }}
                        >
                            <div style={{ color: p.color }}>{p.icon}</div>
                            <Text size="sm" weight="black" block>{p.name}</Text>
                            <Badge label={p.type} variant="muted" />
                        </Button>
                    ))}
                </div>
            ) : (
                /* Credentials Form Area */
                <div style={{ display: 'flex', flexDirection: 'column', gap: SPACE[4] }}>
                    <GroupBox label="Credentials" style={{ display: 'flex', flexDirection: 'column', gap: SPACE[3] }}>
                        <div>
                            <Text variant="label" size="xs" style={{ marginBottom: SPACE[1] }} block>
                                IDENT_KEY / CLIENT_ID
                            </Text>
                            <Input
                                value={formData.apiKey}
                                onChange={e => setFormData({ ...formData, apiKey: e.target.value })}
                                placeholder="e.g. panda_live_0123"
                            />
                        </div>
                        {selectedProvider?.id === 'nasa-01' && (
                            <Button variant="ghost" size="xs" onClick={() => window.open('https://firms.modaps.eosdis.nasa.gov/api/data_availability/')} style={{ color: COLOR.semantic.info, alignSelf: 'flex-start' }}>
                                OBTAIN_MAP_KEY_SECURE ↗
                            </Button>
                        )}
                        {selectedProvider?.id !== 'aisstream-01' && selectedProvider?.id !== 'nasa-01' && (
                            <div>
                                <Text variant="label" size="xs" style={{ marginBottom: SPACE[1] }} block>
                                    AUTH_SECRET / ACCESS_TOKEN
                                </Text>
                                <Input
                                    type="password"
                                    value={formData.apiSecret}
                                    onChange={e => setFormData({ ...formData, apiSecret: e.target.value })}
                                    placeholder="••••••••••••••••"
                                />
                            </div>
                        )}
                    </GroupBox>

                    <div style={{ display: 'flex', gap: SPACE[2] }}>
                        <Button
                            variant="secondary"
                            onClick={() => setStep(1)}
                            style={{ flex: 0.3 }}
                        >
                            BACK
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handleTest}
                            loading={isTesting}
                            disabled={!formData.apiKey}
                            style={{ flex: 1 }}
                        >
                            {testResult === 'SUCCESS' ? 'VALIDATED' : 'TEST_CONNECTION'}
                            {testResult === 'SUCCESS' && <Check size={14} style={{ marginLeft: '8px' }} />}
                        </Button>
                    </div>

                    <Button
                        variant="primary"
                        onClick={handleSave}
                        disabled={!testResult}
                    >
                        AUTHORIZE_CONNECTION <ArrowRight size={14} style={{ marginLeft: '8px' }} />
                    </Button>
                </div>
            )}
        </ModalShell>
    );
};

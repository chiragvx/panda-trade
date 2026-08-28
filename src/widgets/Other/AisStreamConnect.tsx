import React, { useState } from 'react';
import { useSettingsStore } from '../../store/useSettingsStore';
import { Key, Anchor } from 'lucide-react';
import { GroupBox } from 'react95';
import { COLOR, SPACE, Text, Input, Button, StatusBanner } from '../../ds';

export const AisStreamConnect: React.FC = () => {
    const { aisStreamApiKey, setAisStreamApiKey, addConnection } = useSettingsStore();
    const [tempKey, setTempKey] = useState(aisStreamApiKey);
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = () => {
        setIsSaving(true);
        setAisStreamApiKey(tempKey);
        addConnection('aisstream-01');
        setTimeout(() => setIsSaving(false), 800);
    };

    return (
        <div style={{ padding: SPACE[4], display: 'flex', flexDirection: 'column', gap: SPACE[4] }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Anchor size={20} color={COLOR.semantic.info} />
                <div>
                    <Text as="h3" variant="heading" size="md" block>AISSTREAM_PROTOCOL</Text>
                    <Text size="xs" color="muted" weight="bold" family="sans" block>Required for live-stream marine tracking data.</Text>
                </div>
            </div>

            <GroupBox
                label={
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Key size={12} /> AISStream API Key
                    </span>
                }
            >
                <div style={{ display: 'flex', gap: '8px' }}>
                    <Input
                        type="password"
                        value={tempKey}
                        onChange={(e) => setTempKey(e.target.value)}
                        placeholder="Paste your API key here..."
                        style={{ flex: 1 }}
                    />
                    <Button variant="primary" size="sm" onClick={handleSave} disabled={isSaving} loading={isSaving}>
                        {isSaving ? 'Updating' : 'Save'}
                    </Button>
                </div>
            </GroupBox>

            {aisStreamApiKey && (
                <StatusBanner variant="success" message="API_KEY_STORAGE_ACTIVE" />
            )}
        </div>
    );
};

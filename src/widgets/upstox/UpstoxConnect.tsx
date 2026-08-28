import React, { useState } from 'react';
import { useUpstoxStore } from '../../store/useUpstoxStore';
import { ShieldCheck, ShieldAlert, Key, Globe, LogIn, ExternalLink, Lock } from 'lucide-react';
import { GroupBox, Frame } from 'react95';
import { COLOR, TYPE, SPACE, WidgetShell, Button, Input, FormField } from '../../ds';

const UpstoxConnect: React.FC = () => {
    const { apiKey, apiSecret, accessToken, status, isSandbox, setCredentials, logout, toggleSandbox } = useUpstoxStore();
    const [tempKey, setTempKey] = useState(apiKey);
    const [tempSecret, setTempSecret] = useState(apiSecret);
    const [redirectUrl, setRedirectUrl] = useState('https://panda-trade-nine.vercel.app/callback');
    const [isSaving, setIsSaving] = useState(false);

    const handleSave = () => {
        setIsSaving(true);
        setCredentials(tempKey, tempSecret);
        setTimeout(() => setIsSaving(false), 800);
    };

    const handleLogin = () => {
        if (!apiKey) {
            alert('Please save API Key first');
            return;
        }
        const authUrl = `https://api.upstox.com/v2/login/authorization/dialog?response_type=code&client_id=${apiKey}&redirect_uri=${encodeURIComponent(redirectUrl)}`;
        window.location.href = authUrl;
    };

    const statusMap = {
        'connected': { color: COLOR.semantic.up, icon: ShieldCheck, label: 'CONNECTED' },
        'disconnected': { color: COLOR.semantic.down, icon: ShieldAlert, label: 'DISCONNECTED' },
        'expired': { color: COLOR.semantic.warning, icon: ShieldAlert, label: 'SESSION EXPIRED' },
    };

    const config = statusMap[status];

    return (
        <WidgetShell style={{ padding: SPACE[4], gap: SPACE[4], overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: SPACE[2], marginBottom: SPACE[4] }}>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, letterSpacing: TYPE.letterSpacing.caps, marginBottom: '2px' }}>Broker Configuration</span>
                    <h2 style={{ fontSize: TYPE.size.xl, fontWeight: TYPE.weight.bold, color: COLOR.text.primary, margin: 0 }}>Upstox Terminal Bridge</h2>
                </div>
                <Frame variant="status" style={{ display: 'flex', alignItems: 'center', gap: SPACE[2], padding: '4px 12px' }}>
                    <config.icon size={12} color={config.color} />
                    <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.bold, color: config.color, letterSpacing: TYPE.letterSpacing.caps }}>
                        {config.label}
                    </span>
                </Frame>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: SPACE[4], flex: 1, minHeight: 0 }}>
                {/* Credentials */}
                <GroupBox label="Credentials" style={{ display: 'flex', flexDirection: 'column', gap: SPACE[3] }}>
                    <FormField label={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Key size={12} /> API Key</span>}>
                        <Input value={tempKey} onChange={(e) => setTempKey(e.target.value)} placeholder="Client ID / API Key" />
                    </FormField>

                    <FormField label={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Lock size={12} /> API Secret</span>}>
                        <Input type="password" value={tempSecret} onChange={(e) => setTempSecret(e.target.value)} placeholder="••••••••••••••••" />
                    </FormField>

                    <FormField label={<span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Globe size={12} /> Redirect URL</span>}>
                        <Input value={redirectUrl} onChange={(e) => setRedirectUrl(e.target.value)} style={{ color: COLOR.text.muted, fontSize: TYPE.size.xs }} />
                    </FormField>

                    <Button variant="filled" disabled={isSaving} onClick={handleSave} style={{ width: '100%', marginTop: SPACE[1] }}>
                        {isSaving ? 'Updating...' : 'Store Credentials'}
                    </Button>
                </GroupBox>

                {/* Session Control */}
                <GroupBox label="Session Control" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: SPACE[3] }}>
                    <Frame variant="field" style={{ width: 48, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', color: COLOR.semantic.info }}>
                        <LogIn size={24} />
                    </Frame>

                    <div>
                        <div style={{ fontSize: TYPE.size.sm, fontWeight: TYPE.weight.bold, color: COLOR.text.primary, marginBottom: SPACE[1] }}>Session Management</div>
                        <p style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted, lineHeight: '1.5', margin: 0, maxWidth: '240px' }}>
                            Auth required every 24h as per SEBI regulations. Ensure API Key is saved before connecting.
                        </p>
                    </div>

                    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: SPACE[2] }}>
                        <Button variant="accent" onClick={handleLogin} style={{ width: '100%' }}>
                            Initiate Auth <ExternalLink size={14} style={{ marginLeft: 8 }} />
                        </Button>

                        <Button
                            variant={isSandbox ? 'primary' : 'secondary'}
                            onClick={() => toggleSandbox(!isSandbox)}
                            style={{ width: '100%', color: isSandbox ? COLOR.semantic.warning : undefined }}
                        >
                            {isSandbox ? 'Sandbox Active' : 'Switch to Sandbox'}
                        </Button>

                        {accessToken && (
                            <Button variant="danger" size="sm" onClick={logout} style={{ width: '100%', marginTop: SPACE[2] }}>
                                Terminate Connection
                            </Button>
                        )}
                    </div>
                </GroupBox>
            </div>

            <Frame variant="status" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: SPACE[2], padding: '4px 8px', marginTop: SPACE[4] }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: SPACE[2], color: COLOR.text.muted, fontSize: TYPE.size.xs }}>
                    <Lock size={10} color={COLOR.semantic.up} /> Secure Local Data Store
                </span>
                <a
                    href="https://account.upstox.com/developer/apps"
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: COLOR.semantic.info, textDecoration: 'none', fontWeight: TYPE.weight.bold, fontSize: TYPE.size.xs, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                    API Dashboard <ExternalLink size={10} />
                </a>
            </Frame>
        </WidgetShell>
    );
};

export default UpstoxConnect;

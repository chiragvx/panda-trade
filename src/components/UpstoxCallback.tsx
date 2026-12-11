import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useUpstoxStore } from '../store/useUpstoxStore';
import { upstoxApi } from '../services/upstoxApi';
import { ShieldCheck, ServerCrash, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Window, WindowHeader, WindowContent, Button, Hourglass, Frame } from 'react95';
import { COLOR, TYPE, SPACE } from '../ds';

const UpstoxCallback: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { apiKey, apiSecret, setToken } = useUpstoxStore();
    const [status, setStatus] = useState<'exchanging' | 'success' | 'error'>('exchanging');
    const [errorMsg, setErrorMsg] = useState('');
    const [debugInfo, setDebugInfo] = useState<{ uri: string; port: string } | null>(null);

    useEffect(() => {
        const urlParams = new URLSearchParams(location.search);
        const code = urlParams.get('code');

        if (code && apiKey && apiSecret) {
            handleExchange(code);
        } else {
            setStatus('error');
            setErrorMsg("Upstox didn't send a login code, or your API key isn't saved in this browser. Enter your key and secret, then log in again.");
        }
    }, [location]);

    const handleExchange = async (code: string) => {
        try {
            // Smooth reveal
            await new Promise(r => setTimeout(r, 1000));

            // CRITICAL: The redirect_uri must EXACTLY match the one sent to the authorize endpoint
            // and the one registered in the Upstox developer dashboard.
            const redirectUri = window.location.origin + window.location.pathname;
            setDebugInfo({ uri: redirectUri, port: window.location.port });

            const data = await upstoxApi.exchangeCodeForToken(code, apiKey, apiSecret, redirectUri);

            if (data.access_token) {
                setToken(data.access_token, Number(data.expires_in || 86400));
                setStatus('success');
                setTimeout(() => navigate('/app'), 2000);
            } else {
                throw new Error(data.message || "Upstox didn't accept the API key and secret");
            }
        } catch (err: any) {
            console.error('[Upstox] HANDSHAKE_FAULT:', err.response?.data || err.message);
            setStatus('error');

            const rawError = err.response?.data?.errors?.[0]?.message || err.response?.data?.message || err.message;
            setErrorMsg(rawError === 'invalid_grant' ? 'This login link has expired or was already used. Log in again.' : rawError);
        }
    };

    return (
        <div
            style={{
                height: '100vh',
                width: '100vw',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: SPACE[6],
                background: COLOR.bg.base,
            }}
        >
            <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ width: '100%', maxWidth: '26rem' }}
            >
                <Window style={{ width: '100%' }}>
                    <WindowHeader active style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span>Upstox Account Connection</span>
                        {status === 'error' && (
                            <Button square size="sm" onClick={() => navigate('/api')} title="Close">
                                <span style={{ fontWeight: 'bold', lineHeight: 1 }}>&times;</span>
                            </Button>
                        )}
                    </WindowHeader>
                    <WindowContent>
                        <AnimatePresence mode="wait">
                            {status === 'exchanging' && (
                                <motion.div
                                    key="exchanging"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: SPACE[4], padding: `${SPACE[4]} 0` }}
                                >
                                    <Hourglass size={32} />
                                    <div style={{ textAlign: 'center' }}>
                                        <div style={{ fontSize: TYPE.size.md, fontWeight: TYPE.weight.bold, color: COLOR.text.primary, marginBottom: SPACE[1] }}>
                                            Connecting…
                                        </div>
                                        <div style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted }}>
                                            Logging you in to Upstox
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {status === 'success' && (
                                <motion.div
                                    key="success"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: SPACE[4], padding: `${SPACE[4]} 0` }}
                                >
                                    <ShieldCheck size={32} color={COLOR.semantic.up} />
                                    <div style={{ textAlign: 'center' }}>
                                        <div style={{ fontSize: TYPE.size.md, fontWeight: TYPE.weight.bold, color: COLOR.semantic.up, marginBottom: SPACE[1] }}>
                                            Connected
                                        </div>
                                        <div style={{ fontSize: TYPE.size.xs, color: COLOR.text.muted }}>
                                            Opening your terminal…
                                        </div>
                                    </div>
                                </motion.div>
                            )}

                            {status === 'error' && (
                                <motion.div
                                    key="error"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: SPACE[3], padding: `${SPACE[2]} 0`, width: '100%' }}
                                >
                                    <ServerCrash size={32} color={COLOR.semantic.down} />
                                    <div style={{ fontSize: TYPE.size.md, fontWeight: TYPE.weight.bold, color: COLOR.semantic.down }}>
                                        Couldn't connect
                                    </div>

                                    <Frame variant="field" style={{ width: '100%', padding: SPACE[2], boxSizing: 'border-box' }}>
                                        <div style={{ fontSize: TYPE.size.xs, color: COLOR.text.secondary, wordBreak: 'break-word' }}>
                                            {errorMsg}
                                        </div>
                                    </Frame>


                                    <Button onClick={() => navigate('/api')} style={{ marginTop: SPACE[1] }}>
                                        Back to connections
                                    </Button>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </WindowContent>
                </Window>

            </motion.div>
        </div>
    );
};

export default UpstoxCallback;

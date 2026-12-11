import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Window, WindowHeader, WindowContent, Button, Frame } from 'react95';
import { COLOR } from '../ds/tokens';
import { ShieldAlert, X } from 'lucide-react';

export const DisclaimerModal: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const hasSeen = sessionStorage.getItem('panda_disclaimer_seen');
        if (!hasSeen) {
            setIsOpen(true);
        }
    }, []);

    const handleDismiss = () => {
        sessionStorage.setItem('panda_disclaimer_seen', 'true');
        setIsOpen(false);
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div exit={{ opacity: 0, pointerEvents: 'none' }} style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 20000,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(0, 0, 0, 0.6)',
                }}>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.9, y: 20 }}
                        transition={{ duration: 0.2, ease: 'easeOut' }}
                        style={{ width: '30rem', maxWidth: '92vw' }}
                    >
                        <Window shadow style={{ width: '100%', display: 'flex', flexDirection: 'column' }}>
                            <WindowHeader active style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <ShieldAlert size={14} />
                                    <span>Terminal Disclosure</span>
                                </span>
                                <Button square size="sm" onClick={handleDismiss} aria-label="Close">
                                    <X size={12} />
                                </Button>
                            </WindowHeader>

                            {/* Hazard strip marquee */}
                            <div style={{ width: '100%', height: '18px', overflow: 'hidden', position: 'relative', flexShrink: 0 }}>
                                <motion.div
                                    animate={{ x: [0, -56.57] }}
                                    transition={{ repeat: Infinity, duration: 1.5, ease: 'linear' }}
                                    style={{
                                        width: 'calc(100% + 60px)',
                                        height: '100%',
                                        background: `repeating-linear-gradient(45deg, ${COLOR.semantic.warning}, ${COLOR.semantic.warning} 20px, ${COLOR.bg.surface} 20px, ${COLOR.bg.surface} 40px)`,
                                    }}
                                />
                            </div>

                            <WindowContent style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                                <Frame
                                    variant="field"
                                    style={{
                                        width: '48px',
                                        height: '48px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        margin: '4px auto 20px auto',
                                    }}
                                >
                                    <ShieldAlert size={24} color={COLOR.semantic.down} />
                                </Frame>

                                <p style={{
                                    fontSize: '13px',
                                    lineHeight: '1.6',
                                    color: COLOR.text.primary,
                                    marginBottom: '24px',
                                }}>
                                    This is not a real trading platform.{' '}
                                    <span style={{ color: COLOR.semantic.down, fontWeight: 'bold' }}>
                                        Panda Trade is a vibe-coded experiment
                                    </span>{' '}
                                    — it is not regulated, not audited, and not verified by any security firm.
                                    Treat it accordingly.{' '}
                                    <span style={{ textDecoration: 'underline' }}>
                                        If you don't understand what that means, close this tab.
                                    </span>{' '}
                                    You have been warned.
                                </p>

                                <Button primary fullWidth onClick={handleDismiss} style={{ height: '2.25rem', fontWeight: 'bold' }}>
                                    I Understand
                                </Button>
                            </WindowContent>
                        </Window>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

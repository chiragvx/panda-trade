import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Model } from 'flexlayout-react';
import { TopBar } from './components/TopBar/TopBar';
import { LayoutManager } from './LayoutManager';
import { DisclaimerModal } from './components/DisclaimerModal';
import { ToastContainer } from './components/ToastContainer';
import { CommandPalette } from './components/CommandPalette/CommandPalette';
import { ContextMenu } from './ds/components/ContextMenu';
import { DisplayPropertiesModal } from './components/DisplayPropertiesModal';
import { ConditionalOrderModal } from './components/OrderEntry/ConditionalOrderModal';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Routes, Route, useNavigate } from 'react-router-dom';
import UpstoxCallback from './components/UpstoxCallback';
import LandingPage from './layout/LandingPage';
import { DesignSystemShowcase } from './layout/DesignSystemShowcase';
import { useUpstoxStore } from './store/useUpstoxStore';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useUpstoxBridge } from './hooks/useUpstoxBridge';
import { Analytics } from '@vercel/analytics/react';
import { DVDEasterEgg } from './components/EasterEgg/DVDVideo';
import { ShieldAlert, X } from 'lucide-react';
import { TYPE, COLOR } from './ds/tokens';
import { ActionWrapper, Text } from './ds';
import { Frame, Button as R95Button } from 'react95';
import { motion, AnimatePresence } from 'framer-motion';
import { loadSavedModel, openWidget } from './workspace';
import { ApiPage } from './layout/ApiPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 2,
    },
  },
});

interface WorkspaceShellProps {
  model: Model;
  status: string;
  apiKey: string;
  apiSecret: string;
  isOnline: boolean;
  dismissedNetworkMsg: boolean;
  setDismissedNetworkMsg: React.Dispatch<React.SetStateAction<boolean>>;
  navigate: ReturnType<typeof useNavigate>;
  isTransitioning: boolean;
  isIdle: boolean;
  children: React.ReactNode;
}

const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  model,
  status,
  apiKey,
  apiSecret,
  isOnline,
  dismissedNetworkMsg,
  setDismissedNetworkMsg,
  navigate,
  isTransitioning,
  isIdle,
  children,
}) => (
  <div className="h-screen w-screen overflow-hidden flex flex-col">
    <AnimatePresence>
      {(!isOnline && !dismissedNetworkMsg) && (
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          style={{
            position: 'fixed',
            top: '100px',
            right: '24px',
            zIndex: 10002,
            pointerEvents: 'none',
          }}
        >
          <Frame variant="window" shadow style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 20px' }}>
            <div style={{ width: '8px', height: '8px', background: COLOR.semantic.down, flexShrink: 0 }} />
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <Text size="xs" weight="bold" color="primary">You're offline</Text>
              <Text size="xs" weight="bold" color="down">Prices won't update until you reconnect.</Text>
            </div>
            <ActionWrapper
              onClick={() => setDismissedNetworkMsg(true)}
              style={{ marginLeft: '8px', pointerEvents: 'auto' }}
              title="Dismiss"
              aria-label="Dismiss network warning"
            >
              <X size={12} />
            </ActionWrapper>
          </Frame>
        </motion.div>
      )}
    </AnimatePresence>

    {status !== 'connected' && (() => {
      const missingKeys = !apiKey || !apiSecret;
      const statusColor = missingKeys ? COLOR.semantic.warning : COLOR.semantic.down;
      return (
        // A broker-disconnected banner needs to read as urgent even though the Frame's
        // own chrome can't be recolored (hard rule 2). A plain colored stripe alongside
        // the unmodified Frame — same technique ToastContainer uses for severity —
        // carries that urgency without touching react95's own bevel/background.
        <div style={{ width: '100%', zIndex: 10001, position: 'relative' }}>
          <div style={{ height: '4px', background: statusColor }} />
          <Frame
            variant="status"
            style={{
              width: '100%',
              minHeight: '34px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '12px',
              boxSizing: 'border-box',
            }}
          >
            <ShieldAlert size={14} color={statusColor} />
            <span style={{ fontSize: TYPE.size.xs, fontWeight: TYPE.weight.black, color: statusColor, letterSpacing: TYPE.letterSpacing.caps }}>
              {missingKeys ? 'Connect Upstox to see live prices and your portfolio' : 'Your Upstox login has ended'}
            </span>
            <R95Button size="sm" onClick={() => navigate('/api')}>
              {missingKeys ? 'Connect' : 'Reconnect'}
            </R95Button>
          </Frame>
        </div>
      );
    })()}

    <TopBar model={model} />

    <main className={`flex-1 flex flex-col overflow-hidden transition-opacity duration-150 ${isTransitioning ? 'opacity-0' : 'opacity-100'}`}>
      {children}
    </main>

    <DisclaimerModal />
    <ContextMenu />
    <ToastContainer />
    <CommandPalette />
    <DisplayPropertiesModal />
    <ConditionalOrderModal />

    {isIdle && <DVDEasterEgg />}
    <div className="fixed top-0 left-0 w-full h-[1px] bg-border z-[10000] pointer-events-none opacity-20" />
  </div>
);

const App: React.FC = () => {
  const { status, apiKey, apiSecret } = useUpstoxStore();
  const [dismissedNetworkMsg, setDismissedNetworkMsg] = useState(false);
  const [isOnline, setIsOnline] = useState(window.navigator.onLine);
  const navigate = useNavigate();

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (isOnline) setDismissedNetworkMsg(false);
  }, [isOnline]);

  const [isIdle, setIsIdle] = useState(false);
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);

  const resetIdleTimer = useCallback(() => {
    setIsIdle(false);
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);

    idleTimerRef.current = setTimeout(() => {
      setIsIdle(true);
    }, 15 * 60_000);
  }, []);

  useEffect(() => {
    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart'];
    events.forEach((evt) => window.addEventListener(evt, resetIdleTimer));
    resetIdleTimer();

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [resetIdleTimer]);

  useKeyboardShortcuts();
  useUpstoxBridge();

  const [model] = useState<Model>(loadSavedModel);

  useEffect(() => {
    // Right-click belongs to the terminal's own menus, except where people need copy and paste.
    const handleGlobalContextMenu = (e: MouseEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest?.('input, textarea, [contenteditable="true"], a') || window.getSelection()?.toString()) return;
      e.preventDefault();
    };
    window.addEventListener('contextmenu', handleGlobalContextMenu);
    return () => window.removeEventListener('contextmenu', handleGlobalContextMenu);
  }, []);

  // One way to open a widget from anywhere: it shows the tab if it's already open, else adds it
  // to the main panel. Widgets and stores outside the React tree reach it through window.
  useEffect(() => {
    const open = (id: string, _name?: string, tabsetId?: string) => {
      openWidget(model, id, tabsetId);
      if (window.location.pathname !== '/app') navigate('/app');
    };
    Object.assign(window as any, { flexLayoutModel: model, targetWidget: open, addNodeToLayout: open });
  }, [model, navigate]);

  return (
    <QueryClientProvider client={queryClient}>
      <div className="flex flex-col min-h-screen w-screen bg-bg-base selection:bg-accent-info/30 selection:text-text-primary">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/callback" element={<UpstoxCallback />} />
          <Route
            path="/api"
            element={
              <WorkspaceShell
                model={model}
                status={status}
                apiKey={apiKey}
                apiSecret={apiSecret}
                isOnline={isOnline}
                dismissedNetworkMsg={dismissedNetworkMsg}
                setDismissedNetworkMsg={setDismissedNetworkMsg}
                navigate={navigate}
                isTransitioning={false}
                isIdle={isIdle}
              >
                <ApiPage integrated />
              </WorkspaceShell>
            }
          />
          <Route path="/design-system" element={<DesignSystemShowcase />} />
          <Route
            path="/app"
            element={
              <WorkspaceShell
                model={model}
                status={status}
                apiKey={apiKey}
                apiSecret={apiSecret}
                isOnline={isOnline}
                dismissedNetworkMsg={dismissedNetworkMsg}
                setDismissedNetworkMsg={setDismissedNetworkMsg}
                navigate={navigate}
                isTransitioning={false}
                isIdle={isIdle}
              >
                <LayoutManager model={model} />
              </WorkspaceShell>
            }
          />
        </Routes>
        <Analytics />
      </div>
    </QueryClientProvider>
  );
};

export default App;

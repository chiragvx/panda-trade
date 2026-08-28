import React from 'react';
import { WifiOff } from 'lucide-react';
import { Frame } from 'react95';
import { COLOR, TYPE, SPACE } from '../ds/tokens';
import { useUpstoxStore } from '../store/useUpstoxStore';

interface WidgetStateWrapperProps {
  children: React.ReactNode;
  id: string; // widget id
}

export const WidgetStateWrapper: React.FC<WidgetStateWrapperProps> = ({ children, id }) => {
  const { status, accessToken } = useUpstoxStore();
  const [isOnline, setIsOnline] = React.useState(window.navigator.onLine);

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // 1. No Connection Logic (Universal)
  // These specific widgets are "Local Games" or "Static" and don't need a connection
  const isLocalWidget = ['snake', 'minesweeper', 'wordle', 'news'].includes(id);
  
  // Show error ONLY if truly offline (no internet)
  const isDisconnected = !isLocalWidget && !isOnline;

  if (isDisconnected) {
    return (
      <div style={{
        height: '100%',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: COLOR.bg.surface,
        gap: SPACE[4],
        padding: SPACE[6],
        textAlign: 'center'
      }}>
        <Frame variant="field" style={{
          width: '3rem',
          height: '3rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: COLOR.semantic.danger,
          flexShrink: 0,
        }}>
          <WifiOff size={24} />
        </Frame>
        <div>
          <div style={{
            fontSize: TYPE.size.xs,
            fontWeight: TYPE.weight.black,
            color: COLOR.text.primary,
            letterSpacing: TYPE.letterSpacing.caps,
            marginBottom: '4px',
          }}>
            Connection Lost
          </div>
          <div style={{
            fontSize: TYPE.size.xs,
            color: COLOR.text.muted,
            lineHeight: '1.4',
            maxWidth: '220px',
            fontWeight: TYPE.weight.bold
          }}>
            Broker session terminated. Reconnect to resume live sync.
          </div>
        </div>
      </div>
    );
  }

  // Note: "No Data" state (State 2) is handled inside individual widgets 
  // because the wrapper doesn't know the data status of arbitrary children.
  // However, for "Partial Data" (State 3), the wrapper does nothing as requested.

  return <>{children}</>;
};

import React from 'react';
import { X } from 'lucide-react';
import { Button, Frame, Window, WindowContent, WindowHeader } from 'react95';
import { ApiDashboard } from './ApiDashboard';
import { SoupShader } from './SoupShader';
import { COLOR } from '../ds';

interface ApiPageProps {
  integrated?: boolean;
}

export const ApiPage: React.FC<ApiPageProps> = ({ integrated = false }) => {
  return (
    <div
      style={{
        minHeight: integrated ? '100%' : '100vh',
        height: integrated ? '100%' : 'auto',
        width: '100%',
        display: 'flex',
        overflow: 'hidden',
        background: COLOR.bg.base,
      }}
    >
      {/* Left: Three.js "Soup" shader panel, dressed as a Win95 viewport window */}
      <div className="hidden xl:flex" style={{ width: '40%', flexShrink: 0, position: 'relative', padding: '10px', boxSizing: 'border-box' }}>
        <Window shadow style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <WindowHeader style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>Soup Visualizer.exe</span>
            <Button square size="sm" disabled title="Display only">
              <X size={12} />
            </Button>
          </WindowHeader>
          <WindowContent style={{ flex: 1, minHeight: 0, padding: '8px', display: 'flex' }}>
            <Frame variant="field" style={{ flex: 1, minWidth: 0, display: 'flex', padding: 0, overflow: 'hidden' }}>
              <SoupShader style={{ width: '100%', height: '100%', display: 'block' }} />
            </Frame>
          </WindowContent>
        </Window>
      </div>

      {/* Divider */}
      <div style={{ width: '1px', background: COLOR.bg.border, flexShrink: 0 }} />

      {/* Right: API dashboard */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <ApiDashboard />
      </div>
    </div>
  );
};

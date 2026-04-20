import React from 'react';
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
      {/* Left: Three.js "Soup" shader panel */}
      <div style={{ width: '45%', flexShrink: 0, position: 'relative' }}>
        <SoupShader style={{ width: '100%', height: '100%', display: 'block' }} />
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

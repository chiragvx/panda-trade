import React from 'react';
import { COLOR, TYPE } from '../tokens';

interface EmptyStateProps {
  icon?: React.ReactNode;
  message: string;
  subMessage?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  message,
  subMessage,
  className,
  style
}) => {
  return (
    <div
      className={className}
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px',
        textAlign: 'center',
        background: 'transparent',
        ...style
      }}
    >
      {icon && (
        <div style={{
          marginBottom: '16px',
          color: COLOR.text.muted,
          opacity: 0.3
        }}>
          {icon}
        </div>
      )}
      {/* Chrome text, not tabular data — inherits ms_sans_serif from <body>
          instead of hardcoding a fontFamily (hard rule 4). */}
      <div style={{
        fontSize: TYPE.size.md,
        fontWeight: TYPE.weight.bold,
        color: COLOR.text.primary,
      }}>
        {message}
      </div>
      {subMessage && (
        <div style={{
          marginTop: '8px',
          fontSize: TYPE.size.sm,
          color: COLOR.text.muted,
          maxWidth: '280px',
        }}>
          {subMessage}
        </div>
      )}
    </div>
  );
};

import React from 'react';
import { ErrorBoundary } from './ErrorBoundary';

interface WidgetStateWrapperProps {
  children: React.ReactNode;
  id: string; // widget id
}

// Losing the network doesn't hide a widget: what it already shows is still worth reading, and
// the app-wide notice says it isn't updating.
export const WidgetStateWrapper: React.FC<WidgetStateWrapperProps> = ({ children }) => (
  <ErrorBoundary>{children}</ErrorBoundary>
);

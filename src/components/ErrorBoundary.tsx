import React from 'react';
import { Button } from 'react95';
import { EmptyState } from '../ds/components/EmptyState';
import { COLOR } from '../ds/tokens';

/** Keeps one broken widget from blanking the whole terminal. */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('Widget crashed:', error);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    // After a new release, an open tab can ask for a file that no longer exists.
    const stale = /dynamically imported module|Importing a module script/i.test(error.message);
    return (
      <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: COLOR.bg.canvas }}>
        <EmptyState
          style={{ flex: 'none' }}
          message={stale ? 'Panda Trade was updated' : 'This panel stopped working'}
          subMessage={stale ? 'Reload to get the new version.' : 'The rest of the terminal is fine.'}
        />
        <Button onClick={() => (stale ? window.location.reload() : this.setState({ error: null }))}>
          {stale ? 'Reload' : 'Try again'}
        </Button>
      </div>
    );
  }
}

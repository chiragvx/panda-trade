import React, { useEffect, useRef } from 'react';
import { Window, WindowHeader, WindowContent, Button, GroupBox, ScrollView } from 'react95';
import { X } from 'lucide-react';
import { useDisplayPropertiesStore } from '../store/useDisplayPropertiesStore';
import { useSettingsStore } from '../store/useSettingsStore';
import { THEME_OPTIONS, getTheme } from '../react95/themes';
import { SPACE } from '../ds/tokens';

// A Win95 "Display Properties > Appearance" style dialog — pick any of react95's
// ~60 unmodified themes and it applies instantly app-wide (see src/react95/theme.tsx).
export const DisplayPropertiesModal: React.FC = () => {
  const isOpen = useDisplayPropertiesStore((s) => s.isOpen);
  const close = useDisplayPropertiesStore((s) => s.close);
  const themeName = useSettingsStore((s) => s.react95ThemeName);
  const setThemeName = useSettingsStore((s) => s.setReact95ThemeName);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  // Matches CommandPalette/ConditionalOrderModal's convention: move focus into the dialog on
  // open (there's no text input here, so the close button is the sane first stop) and let
  // Escape close it — this dialog previously did neither, unlike every other modal in the app.
  useEffect(() => {
    if (!isOpen) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, close]);

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 20000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,0.35)',
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <Window style={{ width: '38rem', maxWidth: '92vw', display: 'flex', flexDirection: 'column' }}>
        <WindowHeader style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>Display Properties</span>
          <Button ref={closeBtnRef} square size="sm" onClick={close} aria-label="Close">
            <X size={12} />
          </Button>
        </WindowHeader>
        <WindowContent>
          <GroupBox label="Appearance">
            <p style={{ marginTop: 0 }}>
              Choose a color scheme. Every option is an unmodified react95 theme — pick one and the whole app re-skins immediately.
            </p>
            <ScrollView style={{ height: '20rem' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(9rem, 1fr))',
                  gap: SPACE[3],
                  padding: SPACE[2],
                }}
              >
                {THEME_OPTIONS.map(({ name, label }) => {
                  const t = getTheme(name);
                  const active = name === themeName;
                  return (
                    <Button
                      key={name}
                      variant="thin"
                      active={active}
                      onClick={() => setThemeName(name)}
                      style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', padding: SPACE[1], height: 'auto' }}
                      title={label}
                    >
                      <div
                        style={{
                          height: '3.25rem',
                          background: t.desktopBackground,
                          padding: '6px',
                          display: 'flex',
                          alignItems: 'flex-end',
                        }}
                      >
                        <div style={{ width: '100%', border: `1px solid ${t.borderDarkest}` }}>
                          <div style={{ height: '8px', background: t.headerBackground }} />
                          <div style={{ height: '14px', background: t.material }} />
                        </div>
                      </div>
                      <span
                        style={{
                          fontSize: '0.7rem',
                          padding: '4px 2px 0',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {label}
                      </span>
                    </Button>
                  );
                })}
              </div>
            </ScrollView>
          </GroupBox>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: SPACE[2], marginTop: SPACE[3] }}>
            <Button onClick={close}>OK</Button>
          </div>
        </WindowContent>
      </Window>
    </div>
  );
};

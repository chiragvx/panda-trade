import React, { useEffect, useRef, useState } from 'react';
import { MenuList, MenuListItem } from 'react95';
import { useContextMenuStore, ContextMenuOption } from '../../store/useContextMenuStore';
import { COLOR, SPACE, TYPE, Z } from '../../ds/tokens';
import { humanizeLabel } from '../textFormat';

const getColor = (variant?: ContextMenuOption['variant']) => {
  if (variant === 'danger') return COLOR.semantic.down;
  if (variant === 'success') return COLOR.semantic.up;
  if (variant === 'primary') return COLOR.semantic.info;
  if (variant === 'info') return COLOR.semantic.info;
  if (variant === 'muted') return COLOR.text.muted;
  return COLOR.text.primary;
};

export const ContextMenu: React.FC = () => {
  const { isOpen, x, y, options, closeContextMenu } = useContextMenuStore();
  const menuRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        closeContextMenu();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeContextMenu();
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeContextMenu]);

  if (!isOpen) return null;

  return (
    <MenuList
      ref={menuRef}
      style={{
        position: 'fixed',
        left: x,
        top: y,
        zIndex: Z.modalTop,
        minWidth: '160px',
      }}
    >
      {options.map((opt: ContextMenuOption, idx: number) => (
        <ContextMenuRow key={idx} opt={opt} onSelect={() => { opt.onClick(); closeContextMenu(); }} />
      ))}
    </MenuList>
  );
};

// react95's MenuListItem hover CSS (`:hover { color: theme.materialTextInvert; background:
// theme.hoverBackground }`) lives on the <li> itself — but a *child* element with its own inline
// `color` blocks CSS inheritance from ever reaching it (inline styles always win over an
// ancestor's :hover rule), leaving hover-state text stuck at its rest color. Since rest color
// here is semantic (danger/success/etc, not just a neutral default), we can't fix this by simply
// deleting the inline color and letting it inherit — we track hover explicitly and swap to
// interactive.selectedText, which is verified per-theme to contrast against hoverBackground.
const ContextMenuRow: React.FC<{ opt: ContextMenuOption; onSelect: () => void }> = ({ opt, onSelect }) => {
  const [hovered, setHovered] = useState(false);
  return (
    <MenuListItem
      size="sm"
      onClick={onSelect}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: SPACE[2],
          width: '100%',
          color: hovered ? COLOR.interactive.selectedText : getColor(opt.variant),
          fontSize: TYPE.size.xs,
        }}
      >
        {opt.icon}
        {humanizeLabel(opt.label)}
      </div>
    </MenuListItem>
  );
};

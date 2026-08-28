import React, { useState, useRef, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Tooltip as R95Tooltip, Frame } from 'react95';
import { SPACE, TYPE, Z } from '../tokens';
import { humanizeLabel } from '../textFormat';

interface TooltipProps {
  children: React.ReactNode;
  // react95's own Tooltip only accepts a plain string (`text`). Widened from
  // `string` to `React.ReactNode` here defensively — string content routes
  // through the real react95 Tooltip, anything else falls back to a small
  // portal-rendered popup below instead of crashing.
  content: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
}

export const Tooltip: React.FC<TooltipProps> = ({
  children,
  content,
  position = 'bottom',
  delay = 0.12,
}) => {
  if (typeof content === 'string') {
    return (
      <R95Tooltip text={humanizeLabel(content)} position={position} enterDelay={delay * 1000}>
        {children}
      </R95Tooltip>
    );
  }

  return (
    <RichTooltip content={content} position={position} delay={delay}>
      {children}
    </RichTooltip>
  );
};

// Fallback for non-string content that react95's Tooltip cannot render. Same
// viewport-clamped portal positioning as before, but the popup chrome is a
// react95 Frame (sunken "field" well) instead of a hand-rolled border/box.
const RichTooltip: React.FC<{
  children: React.ReactNode;
  content: React.ReactNode;
  position: 'top' | 'bottom' | 'left' | 'right';
  delay: number;
}> = ({ children, content, position, delay }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const timeoutId = useRef<NodeJS.Timeout | null>(null);

  const updateCoords = () => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    const margin = 8;
    let t = 0, l = 0;

    if (position === 'bottom') {
      t = rect.bottom + scrollY + margin;
      l = rect.left + scrollX + rect.width / 2;
    } else if (position === 'top') {
      t = rect.top + scrollY - margin;
      l = rect.left + scrollX + rect.width / 2;
    } else if (position === 'left') {
      t = rect.top + scrollY + rect.height / 2;
      l = rect.left + scrollX - margin;
    } else if (position === 'right') {
      t = rect.top + scrollY + rect.height / 2;
      l = rect.right + scrollX + margin;
    }

    setCoords({ top: t, left: l });
  };

  useLayoutEffect(() => {
    if (isVisible && tooltipRef.current) {
      const tooltipRect = tooltipRef.current.getBoundingClientRect();
      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;

      let newTop = coords.top;
      let newLeft = coords.left;

      if (position === 'top' || position === 'bottom') {
        newLeft -= tooltipRect.width / 2;
        if (position === 'top') newTop -= tooltipRect.height;
      } else {
        newTop -= tooltipRect.height / 2;
        if (position === 'left') newLeft -= tooltipRect.width;
      }

      const buffer = 10;
      newLeft = Math.max(buffer, Math.min(viewportW - tooltipRect.width - buffer, newLeft));
      newTop = Math.max(buffer, Math.min(viewportH - tooltipRect.height - buffer, newTop));

      tooltipRef.current.style.top = `${newTop}px`;
      tooltipRef.current.style.left = `${newLeft}px`;
    }
  }, [isVisible, coords]);

  const show = () => {
    updateCoords();
    timeoutId.current = setTimeout(() => setIsVisible(true), delay * 1000);
  };

  const hide = () => {
    if (timeoutId.current) clearTimeout(timeoutId.current);
    setIsVisible(false);
  };

  return (
    <div
      ref={containerRef}
      style={{ display: 'inline-flex' }}
      onMouseEnter={show}
      onMouseLeave={hide}
    >
      {children}
      {createPortal(
        <AnimatePresence>
          {isVisible && (
            <motion.div
              ref={tooltipRef}
              initial={{ opacity: 0, y: -2 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -2 }}
              transition={{ duration: 0.12, ease: 'linear' }}
              style={{
                position: 'fixed',
                top: -9999,
                left: -9999,
                zIndex: Z.tooltip,
                pointerEvents: 'none',
              }}
            >
              <Frame
                variant="field"
                style={{
                  padding: `${SPACE[1]} ${SPACE[2]}`,
                  whiteSpace: 'nowrap',
                  fontSize: TYPE.size.xs,
                }}
              >
                {content}
              </Frame>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
};

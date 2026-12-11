import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Info, BarChart3, Trash2 } from 'lucide-react';
import { Button, Frame, Separator } from 'react95';
import { COLOR, SPACE, Z } from '../tokens';

interface HoverActionsProps {
  isVisible: boolean;
  onBuy?: () => void;
  onSell?: () => void;
  onInfo?: () => void;
  onChart?: () => void;
  onDelete?: () => void;
  extraActions?: React.ReactNode;
  position?: 'sticky' | 'absolute';
  className?: string;
  style?: React.CSSProperties;
}

export const HoverActions: React.FC<HoverActionsProps> = ({
  isVisible,
  onBuy,
  onSell,
  onInfo,
  onChart,
  onDelete,
  extraActions,
  position = 'absolute',
  className,
  style,
}) => {
  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, x: 5 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 5 }}
          transition={{ duration: 0.1 }}
          className={className}
          style={{
            position: position as any,
            right: 0,
            top: 0,
            bottom: 0,
            zIndex: Z.overlay,
            ...style,
          }}
        >
          {/* Frame variant="status" gives the flat Win95 strip bevel + face color
              from the theme instead of hand-rolling a background/border (hard
              rule: prefer Frame over hand-rolled CSS for bevels react95 covers). */}
          <Frame
            variant="status"
            style={{
              display: 'flex',
              alignItems: 'center',
              height: '100%',
              padding: `0 ${SPACE[1]}`,
              gap: SPACE[1],
            }}
          >
            {onInfo && (
              <Button
                square
                size="sm"
                onClick={(e) => { e.stopPropagation(); onInfo(); }}
                title="Details"
                style={{ color: COLOR.text.muted }}
              >
                <Info size={14} strokeWidth={1.75} />
              </Button>
            )}

            {onChart && (
              <Button
                square
                size="sm"
                onClick={(e) => { e.stopPropagation(); onChart(); }}
                title="Chart"
                style={{ color: COLOR.text.muted }}
              >
                <BarChart3 size={14} strokeWidth={1.75} />
              </Button>
            )}

            {extraActions && (
              <div style={{ display: 'flex', alignItems: 'center', height: '100%', gap: SPACE[1] }}>
                {extraActions}
              </div>
            )}

            {(onBuy || onSell) && <Separator orientation="vertical" size="1.25rem" />}

            {onBuy && (
              <Button
                square
                size="sm"
                onClick={(e) => { e.stopPropagation(); onBuy(); }}
                title="Buy"
                style={{ color: COLOR.semantic.up, fontWeight: 700 }}
              >
                B
              </Button>
            )}

            {onSell && (
              <Button
                square
                size="sm"
                onClick={(e) => { e.stopPropagation(); onSell(); }}
                title="Sell"
                style={{ color: COLOR.semantic.down, fontWeight: 700 }}
              >
                S
              </Button>
            )}

            {onDelete && (
              <Button
                square
                size="sm"
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                title="Remove"
                style={{ color: COLOR.semantic.down }}
              >
                <Trash2 size={14} strokeWidth={1.75} />
              </Button>
            )}
          </Frame>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

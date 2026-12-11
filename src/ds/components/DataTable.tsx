import React from 'react';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { TableHead, TableHeadCell, TableBody, TableRow, TableDataCell } from 'react95';
import { COLOR, TYPE, BORDER, ROW_HEIGHT } from '../tokens';
import { humanizeLabel } from '../textFormat';

interface Column<T> {
  key: string;
  label: string;
  width?: number;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  /** Row buttons: takes no width, so it never covers the figures until it shows something. */
  overlay?: boolean;
  render?: (value: any, item: T, index: number) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  onRowClick?: (item: T, index: number) => void;
  onRowContextMenu?: (e: React.MouseEvent, item: T, index: number) => void;
  onRowMouseEnter?: (item: T, index: number) => void;
  onRowMouseLeave?: (item: T, index: number) => void;
  getRowStyle?: (item: T, index: number) => React.CSSProperties | undefined;
  sortCol?: string | null;
  sortDir?: 'asc' | 'desc';
  onSort?: (col: string) => void;
  rowHeight?: keyof typeof ROW_HEIGHT;
  stickyHeader?: boolean;
  stickyFirstColumn?: boolean;
  stickyLastColumn?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * DataTable — composes react95's Table primitives. TableHeadCell already
 * carries the Win95 header-button bevel (raised edge + pressed state) and
 * its own opaque `material` background; TableBody already paints the sunken
 * white `canvas` field behind every row; TableRow already supplies the
 * native list-hover swap (blue background / inverted text). None of that
 * chrome is hand-rolled here — this file only adds layout (sizing, sticky
 * positioning, grid divider lines) on top via style props.
 *
 * The outer <table> intentionally stays a plain element rather than
 * react95's own <Table> wrapper: that wrapper bundles a purely decorative,
 * non-scrolling bordered frame (it renders no overflow/scroll container of
 * its own), which is incompatible with the sticky header/column behavior
 * nearly every call site of this component relies on. Keeping our own
 * scrolling container here preserves that behavior exactly.
 */
export const DataTable = <T extends Record<string, any>>({
  data,
  columns,
  onRowClick,
  onRowContextMenu,
  onRowMouseEnter,
  onRowMouseLeave,
  getRowStyle,
  sortCol,
  sortDir,
  onSort,
  rowHeight = 'compact',
  stickyHeader = true,
  stickyFirstColumn = false,
  stickyLastColumn = false,
  className,
  style
}: DataTableProps<T>) => {
  const [hoveredRow, setHoveredRow] = React.useState<number | null>(null);

  return (
    <div className={className} style={{ width: '100%', overflow: 'auto', flex: 1, ...style }}>
      <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: 0, textAlign: 'left', minWidth: 'max-content' }}>
        <TableHead style={{ position: stickyHeader ? 'sticky' : 'static', top: 0, zIndex: 20 }}>
          <TableRow style={{ height: ROW_HEIGHT.header, lineHeight: ROW_HEIGHT.header }}>
            {columns.map((col, idx) => {
              const isActive = sortCol === col.key;
              const isStickyFirst = idx === 0 && stickyFirstColumn;
              const isStickyLast = idx === columns.length - 1 && stickyLastColumn;
              return (
                <TableHeadCell
                  key={col.key}
                  sort={col.sortable ? (isActive ? sortDir ?? null : null) : undefined}
                  onClick={col.sortable ? () => onSort?.(col.key) : undefined}
                  tabIndex={col.sortable ? 0 : undefined}
                  onKeyDown={col.sortable ? (e: React.KeyboardEvent) => {
                    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSort?.(col.key); }
                  } : undefined}
                  aria-sort={col.sortable ? (isActive ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
                  style={{
                    fontSize: TYPE.size.xs,
                    fontWeight: TYPE.weight.bold,
                    color: isActive ? COLOR.text.primary : COLOR.text.muted,
                    letterSpacing: TYPE.letterSpacing.caps,
                    cursor: col.sortable ? 'pointer' : 'default',
                    textAlign: col.align || 'left',
                    width: col.overlay ? 0 : col.width,
                    minWidth: col.overlay ? 0 : col.width,
                    ...(col.overlay && { padding: 0, borderLeft: 'none', borderRight: 'none' }),
                    userSelect: 'none',
                    position: (isStickyFirst || isStickyLast) ? 'sticky' : 'static',
                    left: isStickyFirst ? 0 : 'auto',
                    right: isStickyLast ? 0 : 'auto',
                    zIndex: (isStickyFirst || isStickyLast) ? 30 : 20,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: col.align === 'right' ? 'flex-end' : col.align === 'center' ? 'center' : 'flex-start', gap: '4px' }}>
                    {col.align === 'right' && isActive && (sortDir === 'asc' ? <ChevronUp size={10} /> : <ChevronDown size={10} />)}
                    <span>{humanizeLabel(col.label)}</span>
                    {(col.align !== 'right' || !col.align) && isActive && (sortDir === 'asc' ? <ChevronUp size={10} /> : <ChevronDown size={10} />)}
                  </div>
                </TableHeadCell>
              );
            })}
          </TableRow>
        </TableHead>
        <TableBody>
          {data.map((item, rowIdx) => {
            const customStyle = getRowStyle?.(item, rowIdx);
            const isHovered = hoveredRow === rowIdx;
            return (
              <TableRow
                key={rowIdx}
                onClick={() => onRowClick?.(item, rowIdx)}
                onKeyDown={onRowClick ? (e: React.KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onRowClick(item, rowIdx); }
                } : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                role={onRowClick ? 'button' : undefined}
                onMouseEnter={() => { setHoveredRow(rowIdx); onRowMouseEnter?.(item, rowIdx); }}
                onMouseLeave={() => { setHoveredRow(null); onRowMouseLeave?.(item, rowIdx); }}
                onContextMenu={(e) => onRowContextMenu?.(e, item, rowIdx)}
                style={{
                  height: ROW_HEIGHT[rowHeight],
                  lineHeight: ROW_HEIGHT[rowHeight],
                  cursor: onRowClick ? 'pointer' : 'default',
                  // A row with its own background (getRowStyle) needs an explicit
                  // text color too: without one, react95's native `:hover`
                  // background→blue swap would still fire (inline style only
                  // pins `background`, not `color`) and flip text white on top
                  // of what is usually a pale, near-transparent custom tint.
                  color: customStyle?.background || isHovered ? COLOR.text.primary : undefined,
                  background: isHovered ? COLOR.bg.surface : undefined,
                  ...customStyle,
                }}
              >
                {columns.map((col, colIdx) => {
                  const isStickyFirst = colIdx === 0 && stickyFirstColumn;
                  const isStickyLast = colIdx === columns.length - 1 && stickyLastColumn;
                  const isSticky = isStickyFirst || isStickyLast;
                  // Sticky columns need their own opaque background (TableDataCell
                  // has none by default) purely so the same row's other columns
                  // don't visually bleed through as the table pans horizontally
                  // underneath them. Mirror whatever the row itself is currently
                  // showing — an explicit getRowStyle background wins (and persists
                  // through hover, same as the row), otherwise fall back to the
                  // react95 hover blue or the plain canvas white TableBody already
                  // paints everywhere else. Text color is left alone here — it
                  // inherits from the row (see above) so it stays correct in both
                  // states without duplicating that logic per cell.
                  const stickyBg = (customStyle?.background as string | undefined)
                    ?? (isHovered ? COLOR.bg.surface : COLOR.bg.canvas);

                  return (
                    <TableDataCell
                      key={col.key}
                      style={{
                        fontSize: TYPE.size.sm,
                        fontFamily: TYPE.family.mono,
                        fontWeight: TYPE.weight.medium,
                        textAlign: col.align || 'left',
                        borderRight: isStickyLast ? 'none' : BORDER.standard,
                        borderBottom: customStyle?.borderBottom || BORDER.standard,
                        borderTop: customStyle?.borderTop || 'none',
                        width: col.width,
                        minWidth: col.width,
                        position: isSticky ? 'sticky' : 'static',
                        left: isStickyFirst ? 0 : 'auto',
                        right: isStickyLast ? 1 : 'auto',
                        zIndex: isSticky ? 10 : 1,
                        background: isSticky && !col.overlay ? stickyBg : 'transparent',
                        ...(col.overlay && { width: 0, minWidth: 0, padding: 0, position: 'sticky', right: 0, zIndex: 12, borderRight: 'none' }),
                      }}
                    >
                      {col.render ? col.render(item[col.key], item, rowIdx) : item[col.key]}
                    </TableDataCell>
                  );
                })}
              </TableRow>
            );
          })}
        </TableBody>
      </table>
    </div>
  );
};

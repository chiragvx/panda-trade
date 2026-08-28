import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Bomb, Clock, Flag, PartyPopper, Shield, Skull, Smile } from 'lucide-react';
import { Button as R95Button, Frame } from 'react95';
import { COLOR, SPACE, Text, TYPE } from '../../ds';

const GRID_SIZE = 9;
const MINE_COUNT = 10;
// Matches react95 Button's `size="sm"` block size so hidden-cell Buttons and
// revealed-cell Frames line up exactly on the same grid.
const CELL_SIZE = 28;

// Classic Minesweeper digit colors — purely decorative game flavor, unrelated
// to (and never overriding) the app's financial up/down color semantics.
const NUMBER_COLOR: Record<number, string> = {
  1: COLOR.semantic.info,
  2: COLOR.semantic.up,
  3: COLOR.semantic.down,
  4: '#000080',
  5: '#800000',
  6: '#008080',
  7: '#000000',
  8: '#808080',
};

interface Cell {
  isMine: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  neighborCount: number;
}

const createEmptyGrid = (): Cell[][] =>
  Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => ({
      isMine: false,
      isRevealed: false,
      isFlagged: false,
      neighborCount: 0,
    }))
  );

const cloneGrid = (grid: Cell[][]) => grid.map((row) => row.map((cell) => ({ ...cell })));

const populateMines = (safeX: number, safeY: number) => {
  const grid = createEmptyGrid();
  let placed = 0;

  while (placed < MINE_COUNT) {
    const x = Math.floor(Math.random() * GRID_SIZE);
    const y = Math.floor(Math.random() * GRID_SIZE);
    if ((x === safeX && y === safeY) || grid[x][y].isMine) continue;
    grid[x][y].isMine = true;
    placed += 1;
  }

  for (let x = 0; x < GRID_SIZE; x += 1) {
    for (let y = 0; y < GRID_SIZE; y += 1) {
      if (grid[x][y].isMine) continue;
      let count = 0;
      for (let dx = -1; dx <= 1; dx += 1) {
        for (let dy = -1; dy <= 1; dy += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE && grid[nx][ny].isMine) {
            count += 1;
          }
        }
      }
      grid[x][y].neighborCount = count;
    }
  }

  return grid;
};

export const Minesweeper: React.FC = () => {
  const [grid, setGrid] = useState<Cell[][]>(createEmptyGrid);
  const [gameOver, setGameOver] = useState(false);
  const [win, setWin] = useState(false);
  const [isFlagMode, setIsFlagMode] = useState(false);
  const [isBoardReady, setIsBoardReady] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const flagsRemaining = useMemo(
    () => MINE_COUNT - grid.flat().filter((cell) => cell.isFlagged).length,
    [grid]
  );

  const resetGame = useCallback(() => {
    setGrid(createEmptyGrid());
    setGameOver(false);
    setWin(false);
    setIsFlagMode(false);
    setIsBoardReady(false);
    setElapsed(0);
  }, []);

  useEffect(() => {
    resetGame();
  }, [resetGame]);

  // Classic Minesweeper elapsed-time counter: ticks once the first cell is
  // revealed, stops on win/loss. Purely local game-flavor state — no live
  // data wiring involved.
  useEffect(() => {
    if (!isBoardReady || gameOver) return;
    const id = window.setInterval(() => setElapsed((s) => Math.min(999, s + 1)), 1000);
    return () => window.clearInterval(id);
  }, [isBoardReady, gameOver]);

  const checkWin = useCallback((nextGrid: Cell[][]) => {
    const hiddenNonMines = nextGrid.flat().filter((cell) => !cell.isMine && !cell.isRevealed).length;
    if (hiddenNonMines === 0) {
      setWin(true);
      setGameOver(true);
    }
  }, []);

  const revealFrom = useCallback((baseGrid: Cell[][], startX: number, startY: number) => {
    const nextGrid = cloneGrid(baseGrid);
    const queue: Array<[number, number]> = [[startX, startY]];

    while (queue.length > 0) {
      const [x, y] = queue.shift()!;
      if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) continue;

      const cell = nextGrid[x][y];
      if (cell.isRevealed || cell.isFlagged) continue;
      cell.isRevealed = true;

      if (cell.neighborCount === 0 && !cell.isMine) {
        for (let dx = -1; dx <= 1; dx += 1) {
          for (let dy = -1; dy <= 1; dy += 1) {
            if (dx !== 0 || dy !== 0) {
              queue.push([x + dx, y + dy]);
            }
          }
        }
      }
    }

    return nextGrid;
  }, []);

  const revealCell = useCallback((x: number, y: number) => {
    if (gameOver || win) return;

    let workingGrid = grid;
    if (!isBoardReady) {
      workingGrid = populateMines(x, y);
      setIsBoardReady(true);
    }

    const target = workingGrid[x][y];
    if (target.isRevealed || target.isFlagged) return;

    if (target.isMine) {
      const revealed = cloneGrid(workingGrid).map((row) => row.map((cell) => ({
        ...cell,
        isRevealed: cell.isRevealed || cell.isMine,
      })));
      setGrid(revealed);
      setGameOver(true);
      return;
    }

    const revealed = revealFrom(workingGrid, x, y);
    setGrid(revealed);
    checkWin(revealed);
  }, [checkWin, gameOver, grid, isBoardReady, revealFrom, win]);

  const toggleFlag = useCallback((x: number, y: number) => {
    if (gameOver || win) return;
    const nextGrid = cloneGrid(grid);
    const cell = nextGrid[x][y];
    if (cell.isRevealed) return;
    if (!cell.isFlagged && flagsRemaining <= 0) return;
    cell.isFlagged = !cell.isFlagged;
    setGrid(nextGrid);
  }, [flagsRemaining, gameOver, grid, win]);

  const handleCellClick = (x: number, y: number) => {
    if (isFlagMode) toggleFlag(x, y);
    else revealCell(x, y);
  };

  const handleContextMenu = (e: React.MouseEvent, x: number, y: number) => {
    e.preventDefault();
    toggleFlag(x, y);
  };

  const FaceIcon = gameOver ? (win ? PartyPopper : Skull) : Smile;

  return (
    <div
      style={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: SPACE[4],
        padding: SPACE[4],
        background: COLOR.bg.base,
        userSelect: 'none',
      }}
    >
      <Frame variant="window" style={{ display: 'flex', flexDirection: 'column', gap: SPACE[3], padding: SPACE[3], width: '100%', maxWidth: '21rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: SPACE[2] }}>
          <Frame variant="field" style={{ display: 'flex', alignItems: 'center', gap: SPACE[1], padding: `${SPACE[1]} ${SPACE[2]}`, justifySelf: 'start' }}>
            <Flag size={12} color={COLOR.semantic.down} strokeWidth={2} />
            <span style={{ fontFamily: TYPE.family.mono, fontSize: TYPE.size.sm, fontWeight: 700, color: COLOR.semantic.down }}>
              {String(Math.max(0, flagsRemaining)).padStart(2, '0')}
            </span>
          </Frame>

          <R95Button square size="md" onClick={resetGame} title="New game">
            <FaceIcon size={16} strokeWidth={2} />
          </R95Button>

          <Frame variant="field" style={{ display: 'flex', alignItems: 'center', gap: SPACE[1], padding: `${SPACE[1]} ${SPACE[2]}`, justifySelf: 'end' }}>
            <Clock size={12} color={COLOR.text.secondary} strokeWidth={2} />
            <span style={{ fontFamily: TYPE.family.mono, fontSize: TYPE.size.sm, fontWeight: 700, color: COLOR.text.primary }}>
              {String(elapsed).padStart(3, '0')}
            </span>
          </Frame>
        </div>

        <R95Button variant="thin" fullWidth active={isFlagMode} onClick={() => setIsFlagMode((prev) => !prev)}>
          <Shield size={12} style={{ marginRight: SPACE[2] }} />
          {isFlagMode ? 'Flag mode' : 'Reveal mode'}
        </R95Button>

        <Frame
          variant="field"
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${GRID_SIZE}, ${CELL_SIZE}px)`,
            gap: '2px',
            padding: SPACE[2],
            justifySelf: 'center',
          }}
        >
          {grid.map((row, x) =>
            row.map((cell, y) => {
              if (cell.isRevealed) {
                return (
                  <Frame
                    key={`${x}-${y}`}
                    variant="field"
                    style={{ width: CELL_SIZE, height: CELL_SIZE, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
                  >
                    {cell.isMine ? (
                      <Bomb size={14} color={COLOR.semantic.down} strokeWidth={2} />
                    ) : cell.neighborCount > 0 ? (
                      <span
                        style={{
                          fontFamily: TYPE.family.mono,
                          fontSize: TYPE.size.sm,
                          fontWeight: 700,
                          color: NUMBER_COLOR[cell.neighborCount] ?? COLOR.text.secondary,
                        }}
                      >
                        {cell.neighborCount}
                      </span>
                    ) : null}
                  </Frame>
                );
              }

              return (
                <R95Button
                  key={`${x}-${y}`}
                  square
                  size="sm"
                  disabled={gameOver}
                  onClick={() => handleCellClick(x, y)}
                  onContextMenu={(e) => handleContextMenu(e, x, y)}
                  style={{ padding: 0 }}
                >
                  {cell.isFlagged ? <Flag size={12} color={COLOR.semantic.down} strokeWidth={2} /> : null}
                </R95Button>
              );
            })
          )}
        </Frame>
      </Frame>

      {gameOver && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: SPACE[2], textAlign: 'center' }}>
          <Text size="md" color={win ? 'up' : 'down'} weight="bold">
            {win ? 'Board cleared' : 'Mine triggered'}
          </Text>
          <Text size="xs" color="muted" weight="bold">
            {win ? 'Every safe cell is open.' : 'Reset and try a cleaner route.'}
          </Text>
        </div>
      )}

      <Frame variant="status" style={{ width: '100%', maxWidth: '21rem', padding: `${SPACE[1]} ${SPACE[2]}` }}>
        <Text size="xs" color="muted" weight="bold" style={{ textAlign: 'center', letterSpacing: TYPE.letterSpacing.wide, display: 'block' }}>
          Click to reveal. Right click or switch modes to place flags.
        </Text>
      </Frame>
    </div>
  );
};

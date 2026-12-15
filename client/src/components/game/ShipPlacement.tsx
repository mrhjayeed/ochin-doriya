import { useEffect, useMemo, useState, type DragEvent, type MouseEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  RotateCw,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { useSound } from '../../context/SoundContext';
import { getColLabel } from '../../domain/gridUtils';
import {
  generateRandomPlacements,
  getShipCells,
  isPlacementValid,
  SHIP_ORDER,
  SHIP_TYPES,
} from '../../domain/shipUtils';
import { useDeadlineTimer } from '../../hooks/useDeadlineTimer';
import type { PlacedShip, ShipDirection, ShipType } from '../../types/game';
import { ShipHullSvg } from '../ships/ShipHullSvg';

export function ShipPlacement() {
  const {
    gridSize,
    shipConfig,
    placeShips,
    myBoard,
    opponentReady,
    opponentName,
    placementDeadline,
  } = useGame();
  const { playSFX } = useSound();

  const [placedShips, setPlacedShips] = useState<PlacedShip[]>([]);
  const [selectedShipType, setSelectedShipType] = useState<ShipType | null>(null);
  const [rotation, setRotation] = useState<ShipDirection>('h');
  const [hoveredCell, setHoveredCell] = useState<{ row: number; col: number } | null>(null);
  const [draggingType, setDraggingType] = useState<ShipType | null>(null);

  const timeLeft = useDeadlineTimer(placementDeadline);
  const isLocked = myBoard !== null;
  const renderedShips = isLocked && myBoard ? myBoard : placedShips;

  const totalRequiredCounts = useMemo(() => {
    const counts: Record<ShipType, number> = {
      carrier: 0,
      battleship: 0,
      cruiser: 0,
      submarine: 0,
      destroyer: 0,
    };
    if (!shipConfig) return counts;
    for (const type of SHIP_ORDER) {
      counts[type] = Number(shipConfig[type] ?? 0);
    }
    return counts;
  }, [shipConfig]);

  const remainingCounts = useMemo(() => {
    const placed: Record<ShipType, number> = {
      carrier: 0,
      battleship: 0,
      cruiser: 0,
      submarine: 0,
      destroyer: 0,
    };
    for (const ship of renderedShips) {
      placed[ship.type] += 1;
    }
    const remaining: Record<ShipType, number> = {
      carrier: Math.max(0, totalRequiredCounts.carrier - placed.carrier),
      battleship: Math.max(0, totalRequiredCounts.battleship - placed.battleship),
      cruiser: Math.max(0, totalRequiredCounts.cruiser - placed.cruiser),
      submarine: Math.max(0, totalRequiredCounts.submarine - placed.submarine),
      destroyer: Math.max(0, totalRequiredCounts.destroyer - placed.destroyer),
    };
    return remaining;
  }, [renderedShips, totalRequiredCounts]);

  const totalShipsRequired = useMemo(
    () => SHIP_ORDER.reduce((sum, type) => sum + totalRequiredCounts[type], 0),
    [totalRequiredCounts],
  );

  const availableTypes = useMemo(
    () => SHIP_ORDER.filter((type) => remainingCounts[type] > 0),
    [remainingCounts],
  );

  const resolvedSelectedShipType =
    selectedShipType && remainingCounts[selectedShipType] > 0
      ? selectedShipType
      : (availableTypes[0] ?? null);

  // Hotkey R for rotate
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isLocked) return;
      if (e.key === 'r' || e.key === 'R') {
        setRotation((prev) => (prev === 'h' ? 'v' : 'h'));
        playSFX('rotate');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isLocked, playSFX]);

  const activeShipType = draggingType ?? resolvedSelectedShipType;

  const previewCells = useMemo(() => {
    if (!activeShipType || !hoveredCell || isLocked) return [];
    return getShipCells({
      x: hoveredCell.col,
      y: hoveredCell.row,
      size: SHIP_TYPES[activeShipType].size,
      direction: rotation,
    });
  }, [activeShipType, hoveredCell, rotation, isLocked]);

  const previewValid = useMemo(
    () => isPlacementValid(previewCells, placedShips, gridSize),
    [previewCells, placedShips, gridSize],
  );

  const previewCellSet = useMemo(
    () => new Set(previewCells.map((c) => `${c.y},${c.x}`)),
    [previewCells],
  );

  const placeShipAt = (type: ShipType, row: number, col: number) => {
    if (isLocked || remainingCounts[type] <= 0) return;
    const size = SHIP_TYPES[type].size;
    const candidateCells = getShipCells({ x: col, y: row, size, direction: rotation });
    if (!isPlacementValid(candidateCells, placedShips, gridSize)) return;

    setPlacedShips((prev) => [...prev, { type, x: col, y: row, size, direction: rotation }]);
    playSFX('place');
  };

  const handleCellClick = (row: number, col: number) => {
    if (isLocked) return;

    // Click existing ship to pick it back up
    const existingIdx = placedShips.findIndex((ship) =>
      getShipCells(ship).some((c) => c.y === row && c.x === col),
    );
    if (existingIdx !== -1) {
      const removed = placedShips[existingIdx];
      setPlacedShips((prev) => prev.filter((_, idx) => idx !== existingIdx));
      setSelectedShipType(removed.type);
      setRotation(removed.direction);
      playSFX('rotate');
      return;
    }

    if (resolvedSelectedShipType) {
      placeShipAt(resolvedSelectedShipType, row, col);
    }
  };

  const handleRightClick = (e: MouseEvent) => {
    e.preventDefault();
    if (isLocked) return;
    setRotation((prev) => (prev === 'h' ? 'v' : 'h'));
    playSFX('rotate');
  };

  const handleDragStartShip = (e: DragEvent, type: ShipType) => {
    if (isLocked) return;
    setDraggingType(type);
    setSelectedShipType(type);
    e.dataTransfer.setData('text/plain', type);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleCellDragOver = (e: DragEvent, row: number, col: number) => {
    if (isLocked) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (!hoveredCell || hoveredCell.row !== row || hoveredCell.col !== col) {
      setHoveredCell({ row, col });
    }
  };

  const handleCellDrop = (e: DragEvent, row: number, col: number) => {
    e.preventDefault();
    const droppedType = (e.dataTransfer.getData('text/plain') as ShipType) || draggingType;
    if (droppedType && droppedType in SHIP_TYPES) {
      placeShipAt(droppedType, row, col);
    }
    setDraggingType(null);
    setHoveredCell(null);
  };

  const handleAutoPlace = () => {
    if (isLocked || !shipConfig) return;
    const generated = generateRandomPlacements(gridSize, shipConfig);
    setPlacedShips(generated);
    playSFX('place');
  };

  const handleReset = () => {
    if (isLocked) return;
    setPlacedShips([]);
    playSFX('rotate');
  };

  const handleConfirm = () => {
    if (isLocked || renderedShips.length !== totalShipsRequired) return;
    placeShips(renderedShips);
    playSFX('turn');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Dock: Ship Selection & Controls */}
      <aside className="lg:col-span-4 chart-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brass/80 block">
              Deployment Phase
            </span>
            <h2 className="font-display text-2xl font-bold text-mist">Chart Your Fleet</h2>
            {opponentName && (
              <p className="text-xs text-slate-muted mt-0.5">
                Facing <span className="text-mist font-semibold">{opponentName}</span>
                {opponentReady && (
                  <span className="ml-2 text-sonar font-mono text-[10px] uppercase">· Ready</span>
                )}
              </p>
            )}
          </div>

          {timeLeft !== null && (
            <div
              className={`px-2.5 py-1 rounded-lg border font-mono text-xs font-bold flex items-center gap-1.5 ${
                timeLeft <= 15
                  ? 'bg-flare/15 border-flare/40 text-flare animate-pulse'
                  : 'bg-abyss/80 border-sonar/30 text-sonar'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{timeLeft}s</span>
            </div>
          )}
        </div>

        {/* Orientation Toggle */}
        <div className="flex items-center justify-between bg-abyss/70 border border-slate-muted/15 rounded-xl px-3.5 py-2.5">
          <span className="font-mono text-[11px] uppercase tracking-wider text-slate-muted">
            Axis
          </span>
          <button
            type="button"
            onClick={() => {
              setRotation((r) => (r === 'h' ? 'v' : 'h'));
              playSFX('rotate');
            }}
            disabled={isLocked}
            className="px-3 py-1.5 rounded-lg bg-trench border border-brass/30 hover:border-brass/60 text-brass-light font-mono text-xs font-bold flex items-center gap-2 cursor-pointer transition-all disabled:opacity-40"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{rotation === 'h' ? 'Horizontal' : 'Vertical'}</span>
            <kbd className="px-1.5 py-0.5 text-[10px] rounded bg-abyss border border-brass/20 text-mist">
              R
            </kbd>
          </button>
        </div>

        {/* Docked Ships */}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brass-light">
              Vessels in Dock
            </span>
            <span className="font-mono text-[10px] text-slate-muted">
              {renderedShips.length}/{totalShipsRequired} Placed
            </span>
          </div>

          {availableTypes.length === 0 ? (
            <div className="p-4 rounded-xl bg-victory/10 border border-victory/30 text-center space-y-1">
              <CheckCircle2 className="w-5 h-5 text-victory mx-auto" />
              <p className="text-xs font-semibold text-victory">
                {isLocked
                  ? 'Coordinates locked — awaiting enemy fleet.'
                  : 'All vessels positioned. Confirm to commence combat.'}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {availableTypes.map((type) => {
                const meta = SHIP_TYPES[type];
                const isSelected = resolvedSelectedShipType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    draggable={!isLocked}
                    onDragStart={(e) => handleDragStartShip(e, type)}
                    onDragEnd={() => setDraggingType(null)}
                    onClick={() => setSelectedShipType(type)}
                    disabled={isLocked}
                    className={`w-full p-3 rounded-xl border flex items-center justify-between gap-3 text-left cursor-grab active:cursor-grabbing transition-all ${
                      isSelected
                        ? 'border-sonar bg-sonar/10 shadow-[0_0_16px_rgba(45,212,191,0.12)]'
                        : 'border-slate-muted/15 bg-abyss/55 hover:border-brass/35'
                    } disabled:opacity-40`}
                  >
                    <div className="min-w-0">
                      <span className="text-sm font-bold text-mist block">{meta.name}</span>
                      <span className="font-mono text-[10px] text-slate-muted">
                        {meta.callsign} · {meta.size} cells
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="h-5" style={{ width: `${meta.size * 14}px` }}>
                        <ShipHullSvg type={type} direction="h" />
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-trench border border-brass/25 font-mono text-xs font-bold text-brass-light">
                        ×{remainingCounts[type]}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Utility Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleAutoPlace}
            disabled={isLocked}
            className="py-2.5 px-3 rounded-xl bg-trench border border-sonar/30 hover:bg-sonar/10 text-sonar font-bold text-xs uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Auto-Chart</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            disabled={isLocked || placedShips.length === 0}
            className="py-2.5 px-3 rounded-xl bg-abyss/70 border border-flare/25 hover:bg-flare/10 text-flare font-bold text-xs uppercase tracking-wider cursor-pointer transition-all flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={placedShips.length !== totalShipsRequired || isLocked}
          className="w-full py-3.5 rounded-xl bg-gradient-to-r from-brass-dim via-brass to-brass-light text-abyss font-extrabold text-xs uppercase tracking-widest shadow-lg hover:brightness-110 cursor-pointer transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isLocked ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Awaiting Opposition...</span>
            </>
          ) : (
            <span>Lock Coordinates & Sail</span>
          )}
        </button>
      </aside>

      {/* Right Canvas: Sea Chart */}
      <div className="lg:col-span-8 flex justify-center">
        <div
          onContextMenu={handleRightClick}
          className="w-full max-w-[560px] chart-panel rounded-2xl p-4 sm:p-6 relative overflow-hidden"
        >
          {isLocked && (
            <div className="absolute inset-0 bg-abyss/75 backdrop-blur-[2px] z-30 flex flex-col items-center justify-center p-6 text-center">
              <Loader2 className="w-10 h-10 text-sonar animate-spin mb-3" />
              <h3 className="font-display text-2xl font-bold text-mist">Formation Locked</h3>
              <p className="text-xs text-slate-muted max-w-xs mt-1">
                Your fleet is positioned across the chart. Battle begins as soon as the rival admiral
                confirms deployment.
              </p>
            </div>
          )}

          {/* Column Labels */}
          <div className="flex pl-7 mb-1.5 select-none">
            <div
              className="grid flex-1"
              style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: gridSize }).map((_, idx) => (
                <div
                  key={idx}
                  className="text-center font-mono text-[10px] sm:text-xs font-bold text-brass/70"
                >
                  {getColLabel(idx)}
                </div>
              ))}
            </div>
          </div>

          <div className="flex select-none">
            {/* Row Labels */}
            <div
              className="w-7 pr-1.5 grid"
              style={{ gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: gridSize }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-end font-mono text-[10px] sm:text-xs font-bold text-brass/70"
                >
                  {idx + 1}
                </div>
              ))}
            </div>

            {/* Interactive Chart Grid + Connected SVG Ship Overlay */}
            <div
              className="relative flex-1 aspect-square bg-abyss/85 border border-brass/30 rounded-lg overflow-hidden"
              onMouseLeave={() => setHoveredCell(null)}
            >
              <div
                className="grid w-full h-full"
                style={{
                  gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
                  gridTemplateRows: `repeat(${gridSize}, minmax(0, 1fr))`,
                }}
              >
                {Array.from({ length: gridSize * gridSize }).map((_, flatIdx) => {
                  const row = Math.floor(flatIdx / gridSize);
                  const col = flatIdx % gridSize;
                  const isPreview = previewCellSet.has(`${row},${col}`);

                  return (
                    <div
                      key={flatIdx}
                      onMouseEnter={() => setHoveredCell({ row, col })}
                      onClick={() => handleCellClick(row, col)}
                      onDragOver={(e) => handleCellDragOver(e, row, col)}
                      onDrop={(e) => handleCellDrop(e, row, col)}
                      className={`border border-sea-line/45 transition-colors cursor-pointer ${
                        isPreview
                          ? previewValid
                            ? 'bg-sonar/30 border-sonar/70'
                            : 'bg-flare/30 border-flare/70'
                          : 'hover:bg-trench/60'
                      }`}
                    />
                  );
                })}
              </div>

              {/* Connected SVG Warship Hulls */}
              <div className="pointer-events-none absolute inset-0 z-10">
                {renderedShips.map((ship, idx) => (
                  <div
                    key={`${ship.type}-${ship.x}-${ship.y}-${idx}`}
                    className="absolute p-[3px]"
                    style={{
                      left: `${(ship.x / gridSize) * 100}%`,
                      top: `${(ship.y / gridSize) * 100}%`,
                      width: `${((ship.direction === 'h' ? ship.size : 1) / gridSize) * 100}%`,
                      height: `${((ship.direction === 'v' ? ship.size : 1) / gridSize) * 100}%`,
                    }}
                  >
                    <ShipHullSvg type={ship.type} direction={ship.direction} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-4 text-center font-mono text-[11px] text-slate-muted">
            Click or drag vessels onto the chart · Click a placed ship to recall · Press{' '}
            <span className="text-brass-light">R</span> or right-click to rotate
          </p>
        </div>
      </div>
    </div>
  );
}

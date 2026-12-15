import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bot,
  Flame,
  Globe,
  Lock,
  Minus,
  Plus,
  Repeat,
  Users,
  X,
} from 'lucide-react';
import { getFleetCoverage, SHIP_ORDER, SHIP_PRESETS, SHIP_TYPES } from '../../domain/shipUtils';
import type { AIDifficulty, GridSize, ShipConfig, ShipType, TurnRule } from '../../types/game';
import type { CreateGamePayload } from '../../types/socket';

interface CreateGameModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (payload: CreateGamePayload) => void;
}

const AI_RANKS: { id: AIDifficulty; label: string; desc: string }[] = [
  { id: 'easy', label: 'Ensign', desc: 'Random salvos' },
  { id: 'medium', label: 'Captain', desc: 'Hunt & line-track' },
  { id: 'hard', label: 'Admiral', desc: 'Probability heatmap' },
];

export function CreateGameModal({ isOpen, onClose, onCreate }: CreateGameModalProps) {
  const [gridSize, setGridSize] = useState<GridSize>(10);
  const [gameMode, setGameMode] = useState<'multiplayer' | 'ai'>('multiplayer');
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [isPrivate, setIsPrivate] = useState(false);
  const [turnRule, setTurnRule] = useState<TurnRule>('streak');
  const [presetType, setPresetType] = useState<'classic' | 'mini' | 'mega' | 'custom'>('classic');
  const [ships, setShips] = useState<ShipConfig>({ ...SHIP_PRESETS.classic });
  const [sessionName, setSessionName] = useState('');

  const handleSelectPreset = (preset: 'classic' | 'mini' | 'mega' | 'custom') => {
    setPresetType(preset);
    if (preset !== 'custom') {
      setShips({ ...SHIP_PRESETS[preset] });
    }
  };

  const coverage = getFleetCoverage(ships, gridSize);
  const totalShips = SHIP_ORDER.reduce((sum, type) => sum + ships[type], 0);
  const canLaunch = totalShips > 0 && coverage <= 50;

  const handleAdjustShip = (type: ShipType, delta: number) => {
    setPresetType('custom');
    setShips((prev) => ({
      ...prev,
      [type]: Math.max(0, Math.min(5, prev[type] + delta)),
    }));
  };

  const handleLaunch = () => {
    if (!canLaunch) return;
    onCreate({
      config: { gridSize, ships },
      sessionName: sessionName.trim() || undefined,
      isAiGame: gameMode === 'ai',
      aiDifficulty: gameMode === 'ai' ? aiDifficulty : undefined,
      isPrivate: gameMode === 'multiplayer' ? isPrivate : false,
      turnRule,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-abyss/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ scale: 0.96, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.96, opacity: 0, y: 12 }}
            className="relative w-full max-w-2xl chart-panel rounded-2xl overflow-hidden z-10 max-h-[90vh] flex flex-col"
          >
            {/* Header */}
            <div className="px-6 py-5 border-b border-brass/20 flex items-center justify-between bg-deep/70">
              <div>
                <h2 className="font-display text-2xl font-bold text-mist tracking-wide">
                  Chart New Voyage
                </h2>
                <p className="text-xs text-slate-muted">
                  Configure sea dimensions, engagement rules, and fleet composition
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-trench text-slate-muted hover:text-mist cursor-pointer transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 pb-8 overflow-y-auto flex-1 space-y-6 custom-scrollbar">
              {/* Engagement Mode */}
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-[0.2em] text-brass-light mb-2.5">
                  Engagement Mode
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setGameMode('multiplayer')}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all flex items-center gap-3 ${
                      gameMode === 'multiplayer'
                        ? 'border-sonar bg-sonar/10 text-mist'
                        : 'border-slate-muted/20 bg-abyss/50 text-slate-muted hover:border-brass/35'
                    }`}
                  >
                    <Users className={`w-5 h-5 ${gameMode === 'multiplayer' ? 'text-sonar' : ''}`} />
                    <div>
                      <span className="text-sm font-bold block">Multiplayer PvP</span>
                      <span className="text-[11px] text-slate-muted">Ranked · Public or Private</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGameMode('ai')}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all flex items-center gap-3 ${
                      gameMode === 'ai'
                        ? 'border-sonar bg-sonar/10 text-mist'
                        : 'border-slate-muted/20 bg-abyss/50 text-slate-muted hover:border-brass/35'
                    }`}
                  >
                    <Bot className={`w-5 h-5 ${gameMode === 'ai' ? 'text-sonar' : ''}`} />
                    <div>
                      <span className="text-sm font-bold block">Solo vs AI</span>
                      <span className="text-[11px] text-slate-muted">Practice · Instant start</span>
                    </div>
                  </button>
                </div>
              </div>

              {/* Multiplayer Name + Visibility */}
              {gameMode === 'multiplayer' ? (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-7">
                    <label
                      htmlFor="voyage-title-input"
                      className="block font-mono text-[11px] uppercase tracking-[0.2em] text-brass-light mb-2"
                    >
                      Voyage Title
                    </label>
                    <input
                      id="voyage-title-input"
                      name="sessionName"
                      type="text"
                      value={sessionName}
                      onChange={(e) => setSessionName(e.target.value)}
                      placeholder="e.g. Bay of Bengal Watch"
                      maxLength={40}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-abyss/80 border border-brass/25 text-sm text-mist placeholder-slate-muted/50 focus:outline-none focus:border-sonar"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block font-mono text-[11px] uppercase tracking-[0.2em] text-brass-light mb-2">
                      Harbor Visibility
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setIsPrivate(false)}
                        className={`py-2.5 px-2 rounded-xl border text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
                          !isPrivate
                            ? 'border-brass bg-brass/15 text-brass-light'
                            : 'border-slate-muted/20 bg-abyss/50 text-slate-muted'
                        }`}
                      >
                        <Globe className="w-3.5 h-3.5" />
                        Public
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsPrivate(true)}
                        className={`py-2.5 px-2 rounded-xl border text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
                          isPrivate
                            ? 'border-brass bg-brass/15 text-brass-light'
                            : 'border-slate-muted/20 bg-abyss/50 text-slate-muted'
                        }`}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Private
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-[0.2em] text-brass-light mb-2.5">
                    AI Tactician Rank
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {AI_RANKS.map((rank) => (
                      <button
                        key={rank.id}
                        type="button"
                        onClick={() => setAiDifficulty(rank.id)}
                        className={`p-3 rounded-xl border text-center cursor-pointer transition-all ${
                          aiDifficulty === rank.id
                            ? 'border-brass bg-brass/15 text-brass-light'
                            : 'border-slate-muted/20 bg-abyss/50 text-slate-muted hover:border-brass/35'
                        }`}
                      >
                        <span className="text-sm font-bold block">{rank.label}</span>
                        <span className="text-[10px] text-slate-muted block mt-0.5">{rank.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Grid Dimensions & Turn Rule */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-[0.2em] text-brass-light mb-2">
                    Sea Chart Dimensions
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {([8, 10, 12] as const).map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setGridSize(size)}
                        className={`py-2.5 rounded-xl border font-mono text-xs font-bold cursor-pointer transition-all ${
                          gridSize === size
                            ? 'border-sonar bg-sonar/15 text-sonar'
                            : 'border-slate-muted/20 bg-abyss/50 text-slate-muted hover:border-brass/35'
                        }`}
                      >
                        {size}×{size}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-[0.2em] text-brass-light mb-2">
                    Salvo Turn Rule
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setTurnRule('streak')}
                      className={`py-2.5 px-2 rounded-xl border text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
                        turnRule === 'streak'
                          ? 'border-brass bg-brass/15 text-brass-light'
                          : 'border-slate-muted/20 bg-abyss/50 text-slate-muted'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      Bonus on Hit
                    </button>
                    <button
                      type="button"
                      onClick={() => setTurnRule('alternating')}
                      className={`py-2.5 px-2 rounded-xl border text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5 transition-all ${
                        turnRule === 'alternating'
                          ? 'border-brass bg-brass/15 text-brass-light'
                          : 'border-slate-muted/20 bg-abyss/50 text-slate-muted'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      Alternating
                    </button>
                  </div>
                </div>
              </div>

              {/* Fleet Presets & Custom Steppers */}
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <label className="font-mono text-[11px] uppercase tracking-[0.2em] text-brass-light">
                    Fleet Composition
                  </label>
                  <div className="flex gap-1.5">
                    {(['classic', 'mini', 'mega', 'custom'] as const).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleSelectPreset(preset)}
                        className={`px-2.5 py-1 rounded-lg border font-mono text-[10px] uppercase tracking-wider cursor-pointer transition-all ${
                          presetType === preset
                            ? 'border-sonar bg-sonar/15 text-sonar font-bold'
                            : 'border-slate-muted/20 text-slate-muted hover:text-mist'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-abyss/60 border border-slate-muted/15 divide-y divide-slate-muted/10">
                  {SHIP_ORDER.map((type) => {
                    const meta = SHIP_TYPES[type];
                    return (
                      <div key={type} className="px-4 py-2.5 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-trench border border-brass/25 text-brass-light">
                            {meta.code}
                          </span>
                          <div>
                            <span className="text-sm font-semibold text-mist">{meta.name}</span>
                            <span className="text-xs text-slate-muted ml-2 font-mono">
                              {meta.size} cells
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleAdjustShip(type, -1)}
                            disabled={ships[type] <= 0}
                            className="w-7 h-7 rounded-lg bg-trench border border-slate-muted/20 hover:border-brass/40 text-mist flex items-center justify-center cursor-pointer disabled:opacity-30"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-5 text-center font-mono text-sm font-bold text-mist">
                            {ships[type]}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAdjustShip(type, 1)}
                            disabled={ships[type] >= 5}
                            className="w-7 h-7 rounded-lg bg-trench border border-slate-muted/20 hover:border-brass/40 text-mist flex items-center justify-center cursor-pointer disabled:opacity-30"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Fleet Density Summary */}
              <div className="p-4 rounded-xl bg-deep/80 border border-brass/20 flex items-center justify-between">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest text-slate-muted block">
                    Total Vessels
                  </span>
                  <span className="font-mono text-lg font-bold text-mist">
                    {totalShips} Warships
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-mono text-[10px] uppercase tracking-widest text-slate-muted block">
                    Chart Density (Max 50%)
                  </span>
                  <span
                    className={`font-mono text-lg font-bold ${
                      coverage > 50
                        ? 'text-flare'
                        : coverage > 35
                          ? 'text-brass-light'
                          : 'text-sonar'
                    }`}
                  >
                    {coverage}% Coverage
                  </span>
                </div>
              </div>

              {!canLaunch && (
                <div className="flex items-center gap-2.5 text-xs font-medium text-flare bg-flare/10 border border-flare/30 rounded-xl px-4 py-3">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    {totalShips === 0
                      ? 'Deploy at least one vessel to launch.'
                      : 'Fleet coverage exceeds 50% of the chart. Reduce ships or expand grid size.'}
                  </span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-brass/20 bg-deep/70 flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl border border-slate-muted/25 text-slate-muted hover:text-mist text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLaunch}
                disabled={!canLaunch}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brass-dim via-brass to-brass-light text-abyss font-extrabold text-xs uppercase tracking-wider shadow-lg hover:brightness-110 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {gameMode === 'ai' ? 'Deploy Against AI' : 'Open Voyage'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

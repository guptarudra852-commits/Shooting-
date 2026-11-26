import React from 'react';
import { Coins, Gem, Home, Play, RotateCcw, Settings, ShieldAlert, Trophy } from 'lucide-react';
import type { MatchSummary } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onOpenSettings,
  onReturnTitle,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090D]/75 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
    >
      <div className="w-full max-w-sm rounded-xl bg-[#111720] border border-[#D8C7AE]/25 p-6 shadow-2xl">
        <div className="text-xs font-medium text-[#C6B9A5]">OPERATION: BHARAT</div>
        <h2 className="font-display text-2xl font-bold text-[#F2EFE9] tracking-wide mt-0.5">
          Operation Paused
        </h2>
        <p className="text-xs text-[#A8A196] mt-1">
          Simulation halted. Adjust graphics, UE5 scalability, or touch layout without losing match progress.
        </p>

        <div className="flex flex-col gap-2.5 mt-6">
          <button
            type="button"
            onClick={onResume}
            className="w-full h-11 rounded-lg bg-[#E87A24] hover:bg-[#F18936] text-[#0B0F14] font-display font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Resume Match</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full h-11 rounded-lg bg-[#1A2330] hover:bg-[#222D3D] border border-[#D8C7AE]/20 text-[#F2EFE9] text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Settings className="w-4 h-4 text-[#E87A24]" aria-hidden="true" />
            <span>Graphics & Touch HUD Settings</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full h-11 rounded-lg bg-[#1A2330] hover:bg-[#222D3D] border border-[#D8C7AE]/20 text-[#F2EFE9] text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Restart Sector</span>
          </button>

          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full h-10 rounded-lg bg-transparent hover:bg-[#1A2330] text-[#B7B0A4] text-sm font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Return to Lobby</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface OutcomeModalProps {
  summary: MatchSummary;
  rewards: { coinsEarned: number; diamondsEarned: number } | null;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  summary,
  rewards,
  onPlayAgain,
  onReturnTitle,
}) => {
  const mins = Math.floor(summary.elapsedSec / 60);
  const secs = summary.elapsedSec % 60;
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090D]/80 px-4"
      role="dialog"
      aria-modal="true"
      aria-label={summary.victory ? 'Operation Victory' : 'Operation Defeat'}
    >
      <div className="w-full max-w-md rounded-xl bg-[#111720] border border-[#D8C7AE]/28 p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${
              summary.victory ? 'bg-[#2B9E6B]/20 text-[#2B9E6B]' : 'bg-[#D9463E]/20 text-[#D9463E]'
            }`}
          >
            {summary.victory ? <Trophy className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-[#F2EFE9]">
              {summary.victory ? 'Sector Secured' : 'Operation Failed'}
            </h2>
            <p className="text-xs text-[#C6B9A5]">{summary.reason}</p>
          </div>
        </div>

        {/* Frozen Mastery / Progress Metrics */}
        <div className="grid grid-cols-3 gap-2.5 mt-5">
          <div className="p-3 rounded-lg bg-[#17202C] border border-[#D8C7AE]/15">
            <div className="text-[10px] uppercase text-[#A8A196]">Eliminations</div>
            <div className="font-display text-xl font-bold text-[#F2EFE9] font-mono-tabular mt-0.5">
              {summary.eliminations}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#17202C] border border-[#D8C7AE]/15">
            <div className="text-[10px] uppercase text-[#A8A196]">Accuracy</div>
            <div className="font-display text-xl font-bold text-[#E87A24] font-mono-tabular mt-0.5">
              {summary.accuracyPct}%
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#17202C] border border-[#D8C7AE]/15">
            <div className="text-[10px] uppercase text-[#A8A196]">
              {summary.mode === 'survival' ? 'Wave' : 'Duration'}
            </div>
            <div className="font-display text-xl font-bold text-[#F2EFE9] font-mono-tabular mt-0.5">
              {summary.mode === 'survival' ? summary.waveReached : timeStr}
            </div>
          </div>
        </div>

        {/* Score & Match Rewards */}
        <div className="mt-3 p-3.5 rounded-lg bg-[#17202C] border border-[#D8C7AE]/15 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase text-[#A8A196]">Match Score / Best</div>
            <div className="font-mono-tabular text-sm font-bold text-[#F2EFE9] mt-0.5">
              {summary.score.toLocaleString()} / {summary.bestScore.toLocaleString()}
            </div>
          </div>
          {rewards && (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 font-mono-tabular text-xs font-semibold text-[#F2B84B]">
                <Coins className="w-3.5 h-3.5" aria-hidden="true" />+{rewards.coinsEarned}
              </div>
              <div className="flex items-center gap-1 font-mono-tabular text-xs font-semibold text-[#43BCCD]">
                <Gem className="w-3.5 h-3.5" aria-hidden="true" />+{rewards.diamondsEarned}
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-2.5 mt-6">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 h-11 rounded-lg bg-[#E87A24] hover:bg-[#F18936] text-[#0B0F14] font-display font-bold text-sm uppercase tracking-wider cursor-pointer transition-colors"
          >
            {summary.victory ? 'Deploy Again' : 'Try Again'}
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="px-4 h-11 rounded-lg bg-[#1A2330] hover:bg-[#222D3D] border border-[#D8C7AE]/20 text-[#F2EFE9] text-sm font-medium cursor-pointer transition-colors"
          >
            Lobby
          </button>
        </div>
      </div>
    </div>
  );
};

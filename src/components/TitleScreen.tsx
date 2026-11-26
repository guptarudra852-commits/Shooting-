import React from 'react';
import {
  Crosshair,
  Gem,
  MapPin,
  Settings,
  ShoppingBag,
  Users,
  Coins,
} from 'lucide-react';
import {
  MapId,
  OPERATOR_CHARACTERS,
  PlayerWalletState,
  REGIONAL_MAPS,
} from '../game/economyAndStore';
import type { GameModeId, GraphicsSettings } from '../game/types';

interface TitleScreenProps {
  mode: GameModeId;
  mapId: MapId;
  wallet: PlayerWalletState;
  squadCount: number;
  graphicsSettings: GraphicsSettings;
  onSelectMode: (mode: GameModeId) => void;
  onSelectMap: (mapId: MapId) => void;
  onDeploy: () => void;
  onOpenStore: () => void;
  onOpenArmory: () => void;
  onOpenSquad: () => void;
  onOpenSettings: () => void;
}

const MODES: Array<{ id: GameModeId; title: string; summary: string }> = [
  { id: 'tdm', title: 'Team Arena', summary: '4v4 Squad Elimination · First to 15' },
  { id: 'zone', title: 'Zone Control', summary: 'Capture & Hold Suryagarh Relay' },
  { id: 'survival', title: 'Solo Survival', summary: 'Escalating Hostile Wave Ops' },
];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  mode,
  mapId,
  wallet,
  squadCount,
  graphicsSettings,
  onSelectMode,
  onSelectMap,
  onDeploy,
  onOpenStore,
  onOpenArmory,
  onOpenSquad,
  onOpenSettings,
}) => {
  const activeOperator =
    OPERATOR_CHARACTERS.find((c) => c.id === wallet.equippedCharacter) ?? OPERATOR_CHARACTERS[0];

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between pointer-events-none">
      {/* Measured left-side directional scrim for crisp readability while keeping 65% of live 3D world open */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(96deg, rgba(9,13,18,0.86) 0%, rgba(9,13,18,0.52) 32%, rgba(9,13,18,0.04) 56%, rgba(9,13,18,0.12) 100%)',
        }}
      />

      {/* Top Perimeter Strip: Operator Identity + Currency Wallet + Quick Utility */}
      <div className="relative z-10 flex items-center justify-between gap-4 px-5 pt-4 sm:px-8 sm:pt-5 pointer-events-auto">
        <button
          type="button"
          onClick={onOpenStore}
          aria-label={`Equipped operator ${activeOperator.name}, open Store and Operators`}
          className="flex items-center gap-3 pr-4 pl-1.5 py-1.5 rounded-lg bg-[#111720]/90 border border-[#D8C7AE]/20 hover:border-[#E87A24]/60 transition-colors cursor-pointer"
        >
          <img
            src={activeOperator.portraitUrl}
            alt={activeOperator.name}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-md object-cover border border-[#D8C7AE]/25 bg-[#1B2330]"
          />
          <div className="text-left">
            <div className="font-display text-sm font-bold tracking-wide text-[#F2EFE9] leading-tight">
              {activeOperator.name}
            </div>
            <div className="text-[11px] text-[#C6B9A5] leading-tight mt-0.5">
              {activeOperator.callsign} · {activeOperator.role}
            </div>
          </div>
        </button>

        {/* Currency Wallet + Quick Access */}
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-4 px-3.5 py-2 rounded-lg bg-[#111720]/90 border border-[#D8C7AE]/18">
            <div className="flex items-center gap-1.5" title="Bharat Coins">
              <Coins className="w-4 h-4 text-[#F2B84B]" aria-hidden="true" />
              <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-[#F2EFE9]">
                {wallet.coins.toLocaleString()}
              </span>
            </div>
            <span className="text-[#D8C7AE]/25" aria-hidden="true">|</span>
            <div className="flex items-center gap-1.5" title="Diamonds">
              <Gem className="w-4 h-4 text-[#43BCCD]" aria-hidden="true" />
              <span className="font-mono-tabular text-xs sm:text-sm font-semibold text-[#F2EFE9]">
                {wallet.diamonds.toLocaleString()}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open Graphics, UE5 Architecture and Touch HUD Settings"
            className="min-w-[42px] min-h-[42px] px-3 rounded-lg bg-[#111720]/90 border border-[#D8C7AE]/20 hover:border-[#E87A24] text-[#E8E2D8] flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" aria-hidden="true" />
            <span className="hidden md:inline text-xs font-medium whitespace-nowrap">
              {graphicsSettings.preset.toUpperCase()} · {graphicsSettings.fpsCap} FPS
            </span>
          </button>
        </div>
      </div>

      {/* Main Left-Third Title Lockup & Mission Launch */}
      <div className="relative z-10 flex-1 flex items-center px-5 sm:px-8 lg:px-12 py-4">
        <div className="w-full max-w-[430px] flex flex-col gap-5 pointer-events-auto">
          {/* Custom Inline SVG Emblem & Title Lockup */}
          <div>
            <svg
              viewBox="0 0 420 96"
              className="w-full max-w-[390px] h-auto"
              role="img"
              aria-label="OPERATION: BHARAT"
            >
              {/* Tricolor geometric defense chevron crest */}
              <polygon points="0,12 22,12 14,32 0,32" fill="#E87A24" />
              <polygon points="0,36 13,36 7,52 0,52" fill="#F2EFE9" />
              <polygon points="0,56 6,56 0,72" fill="#2B9E6B" />
              <text
                x="30"
                y="26"
                fill="#D8C7AE"
                fontFamily="Chakra Petch, sans-serif"
                fontSize="13"
                fontWeight="600"
                letterSpacing="4.5"
              >
                TACTICAL MULTIPLAYER ACTION
              </text>
              <text
                x="28"
                y="62"
                fill="#F2EFE9"
                fontFamily="Chakra Petch, sans-serif"
                fontSize="36"
                fontWeight="700"
                letterSpacing="1.8"
              >
                OPERATION:
              </text>
              <text
                x="28"
                y="92"
                fill="#E87A24"
                fontFamily="Chakra Petch, sans-serif"
                fontSize="38"
                fontWeight="700"
                letterSpacing="4"
              >
                BHARAT
              </text>
            </svg>
          </div>

          {/* Regional Map Selector (from GDD Plan) */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#C6B9A5]">
              <MapPin className="w-3.5 h-3.5 text-[#E87A24]" aria-hidden="true" />
              <span>Deployment Sector</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {REGIONAL_MAPS.map((m) => {
                const active = mapId === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectMap(m.id)}
                    className={`px-3 py-2 rounded-lg text-left border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D2634] border-[#E87A24] text-[#F2EFE9]'
                        : 'bg-[#111720]/88 border-[#D8C7AE]/15 text-[#B7B0A4] hover:border-[#D8C7AE]/40'
                    }`}
                  >
                    <div className="font-mono-tabular text-[10px] text-[#E87A24]">{m.code}</div>
                    <div className="font-display text-xs sm:text-sm font-semibold truncate">{m.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mode Selector */}
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Game Mode">
            {MODES.map((m) => {
              const selected = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onSelectMode(m.id)}
                  className={`px-2.5 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#1D2634] border-[#E87A24] text-[#F2EFE9]'
                      : 'bg-[#111720]/88 border-[#D8C7AE]/15 text-[#B7B0A4] hover:border-[#D8C7AE]/40'
                  }`}
                >
                  <div className="font-display text-xs sm:text-sm font-bold whitespace-nowrap truncate">
                    {m.title}
                  </div>
                  <div className="text-[10px] text-[#A8A196] leading-snug mt-0.5 line-clamp-2">
                    {m.summary}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Primary Deploy CTA */}
          <button
            type="button"
            data-start="true"
            onClick={onDeploy}
            className="w-full h-13 px-6 rounded-lg bg-[#E87A24] hover:bg-[#F18936] active:scale-[0.99] text-[#0B0F14] font-display font-bold text-base tracking-wider uppercase flex items-center justify-center gap-2.5 shadow-lg transition-all cursor-pointer"
          >
            <span>Deploy to Sector</span>
          </button>

          {/* Compact Secondary Shell Destinations (3 buttons max) */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onOpenStore}
              className="min-h-[44px] px-3 py-2 rounded-lg bg-[#111720]/90 hover:bg-[#192230] border border-[#D8C7AE]/20 text-[#F2EFE9] text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#E87A24] shrink-0" aria-hidden="true" />
              <span>Store & Vault</span>
            </button>

            <button
              type="button"
              onClick={onOpenArmory}
              className="min-h-[44px] px-3 py-2 rounded-lg bg-[#111720]/90 hover:bg-[#192230] border border-[#D8C7AE]/20 text-[#F2EFE9] text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Crosshair className="w-3.5 h-3.5 text-[#D8C7AE] shrink-0" aria-hidden="true" />
              <span>Real Armory</span>
            </button>

            <button
              type="button"
              onClick={onOpenSquad}
              className="min-h-[44px] px-3 py-2 rounded-lg bg-[#111720]/90 hover:bg-[#192230] border border-[#D8C7AE]/20 text-[#F2EFE9] text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
            >
              <Users className="w-3.5 h-3.5 text-[#2B9E6B] shrink-0" aria-hidden="true" />
              <span>Squad ({squadCount}/4)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Flat Borderless Bottom Control Hint Strip */}
      <div className="relative z-10 px-5 pb-3.5 sm:px-8 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs text-[#D8C7AE]/80 hud-stroke">
        <div>
          WASD Move · Drag / Mouse Aim · Click Fire · Right-Click ADS · R Reload · V FPP/TPP · B Emote · 1-4 Weapons · P Pause
        </div>
        <div className="font-mono-tabular text-[#D8C7AE]/65">
          Press Enter to Deploy
        </div>
      </div>
    </div>
  );
};

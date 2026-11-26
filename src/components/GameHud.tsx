import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Pause,
  Smartphone,
  Smile,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ARENA_OBSTACLES, ARENA_PLAYABLE_RADIUS } from '../game/arenaPhysics';
import { EMOTE_CATALOG, EmoteId, OPERATOR_CHARACTERS, CharacterId } from '../game/economyAndStore';
import type { HudSnapshot, WeaponId } from '../game/types';
import { WEAPON_ORDER, WEAPON_SPECS } from '../game/weapons';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  touchEnabled: boolean;
  dynamicImmersionHud: boolean;
  equippedCharacter: CharacterId;
  unlockedEmotes: EmoteId[];
  onToggleCamera: () => void;
  onToggleTouch: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onSwitchWeapon: (weaponId: WeaponId) => void;
  onTriggerEmote: (emoteId: EmoteId) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  touchEnabled,
  dynamicImmersionHud,
  equippedCharacter,
  unlockedEmotes,
  onToggleCamera,
  onToggleTouch,
  onToggleMute,
  onPause,
  onSwitchWeapon,
  onTriggerEmote,
}) => {
  const [ghostHp, setGhostHp] = useState(hud.hp);
  const [emoteMenuOpen, setEmoteMenuOpen] = useState(false);
  const ghostTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (hud.hp < ghostHp) {
      if (ghostTimerRef.current) window.clearTimeout(ghostTimerRef.current);
      ghostTimerRef.current = window.setTimeout(() => setGhostHp(hud.hp), 340);
    } else {
      setGhostHp(hud.hp);
    }
    return () => {
      if (ghostTimerRef.current) window.clearTimeout(ghostTimerRef.current);
    };
  }, [hud.hp, ghostHp]);

  // Listen for B shortcut to toggle quick emote wheel
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyB' && document.body.dataset.state === 'playing') {
        setEmoteMenuOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const activeSpec = WEAPON_SPECS[hud.activeWeapon];
  const activeRuntime = hud.weapons[hud.activeWeapon];
  const activeChar = OPERATOR_CHARACTERS.find((c) => c.id === equippedCharacter) ?? OPERATOR_CHARACTERS[0];

  // Dynamic Cinematic Immersion HUD: dim non-essential clusters when out of combat
  const immersionOpacity = dynamicImmersionHud && !hud.combatActive ? 'opacity-45' : 'opacity-100';
  const lowHpRatio = Math.max(0, (35 - hud.hp) / 35);

  const mapSize = 112;
  const worldToMini = (val: number) => (val / (ARENA_PLAYABLE_RADIUS * 2.15)) * mapSize + mapSize / 2;

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none overflow-hidden">
      {/* Peripheral Critical Low-HP & Damage Impact Vignette */}
      {(lowHpRatio > 0 || hud.damageFlashAlpha > 0.02) && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-100"
          style={{
            boxShadow: `inset 0 0 ${Math.round(70 + lowHpRatio * 80)}px rgba(217, 70, 62, ${Math.min(0.68, lowHpRatio * 0.55 + hud.damageFlashAlpha * 0.48)})`,
          }}
        />
      )}

      {/* FPP Optical Visor Corner Framing vs TPP Clean Open Frame */}
      {hud.cameraMode === 'fpp' && (
        <svg
          className="fixed inset-0 w-full h-full pointer-events-none opacity-40"
          viewBox="0 0 1000 600"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M24,72 L24,24 L76,24" fill="none" stroke="#D8C7AE" strokeWidth="1.5" />
          <path d="M976,72 L976,24 L924,24" fill="none" stroke="#D8C7AE" strokeWidth="1.5" />
          <path d="M24,528 L24,576 L76,576" fill="none" stroke="#D8C7AE" strokeWidth="1.5" />
          <path d="M976,528 L976,576 L924,576" fill="none" stroke="#D8C7AE" strokeWidth="1.5" />
        </svg>
      )}

      {/* Sako TRG-42 High-Magnification Sniper Scope Overlay when ADS in FPP */}
      {hud.isAds && hud.activeWeapon === 'trg42' && hud.cameraMode === 'fpp' && (
        <div className="fixed inset-0 pointer-events-none flex items-center justify-center">
          <svg viewBox="0 0 400 400" className="w-[min(74vh,74vw)] h-[min(74vh,74vw)]" aria-hidden="true">
            <circle cx="200" cy="200" r="185" fill="none" stroke="#0B0F14" strokeWidth="26" />
            <circle cx="200" cy="200" r="172" fill="none" stroke="#43BCCD" strokeWidth="1" opacity="0.65" />
            <line x1="28" y1="200" x2="188" y2="200" stroke="#0B0F14" strokeWidth="1.5" />
            <line x1="212" y1="200" x2="372" y2="200" stroke="#0B0F14" strokeWidth="1.5" />
            <line x1="200" y1="28" x2="200" y2="188" stroke="#0B0F14" strokeWidth="1.5" />
            <line x1="200" y1="212" x2="200" y2="372" stroke="#0B0F14" strokeWidth="1.5" />
            <circle cx="200" cy="200" r="2.2" fill="#E87A24" />
          </svg>
        </div>
      )}

      {/* Exact (0,0) Center Adaptive Reticle + Near-Reticle Reload Arc + Hitmarker */}
      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center">
        <svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">
          {hud.cameraMode === 'fpp' ? (
            // FPP Precision Tactical Sight
            <g stroke={hud.isAds ? '#E87A24' : '#F2EFE9'} strokeWidth="1.8" strokeLinecap="round" opacity={hud.isAds ? 0.95 : 0.85}>
              <line x1="32" y1={hud.isAds ? 23 : 18} x2="32" y2={hud.isAds ? 28 : 26} />
              <line x1="32" y1={hud.isAds ? 36 : 38} x2="32" y2={hud.isAds ? 41 : 46} />
              <line x1={hud.isAds ? 23 : 18} y1="32" x2={hud.isAds ? 28 : 26} y2="32" />
              <line x1={hud.isAds ? 36 : 38} y1="32" x2={hud.isAds ? 41 : 46} y2="32" />
              <circle cx="32" cy="32" r="1.6" fill="#E87A24" stroke="none" />
            </g>
          ) : (
            // TPP Over-The-Shoulder Chevron Reticle
            <g stroke={hud.isAds ? '#E87A24' : '#F2EFE9'} strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.88">
              <path d="M22,26 L22,22 L26,22" />
              <path d="M42,26 L42,22 L38,22" />
              <path d="M22,38 L22,42 L26,42" />
              <path d="M42,38 L42,42 L38,42" />
              <circle cx="32" cy="32" r="1.8" fill="#E87A24" stroke="none" />
            </g>
          )}

          {/* Reload progress ring right around player gaze */}
          {activeRuntime.reloading && (
            <circle
              cx="32"
              cy="32"
              r="21"
              fill="none"
              stroke="#E87A24"
              strokeWidth="2.6"
              strokeDasharray={132}
              strokeDashoffset={132 * (1 - activeRuntime.reloadProgress)}
              transform="rotate(-90 32 32)"
            />
          )}

          {/* Hitmarker X confirmation */}
          {hud.hitMarkerAlpha > 0.05 && (
            <g
              stroke={hud.hitMarkerCrit ? '#F59E0B' : '#FFFFFF'}
              strokeWidth={hud.hitMarkerCrit ? '2.5' : '2'}
              opacity={hud.hitMarkerAlpha}
            >
              <line x1="23" y1="23" x2="28" y2="28" />
              <line x1="41" y1="23" x2="36" y2="28" />
              <line x1="23" y1="41" x2="28" y2="36" />
              <line x1="41" y1="41" x2="36" y2="36" />
            </g>
          )}
        </svg>
      </div>

      {/* Enemy Telegraph Warning Banner (sniper lock / heavy burst) */}
      {hud.telegraphWarning && (
        <div className="fixed left-1/2 top-[22%] -translate-x-1/2 px-4 py-1.5 rounded bg-[#D9463E]/90 text-[#FFF8F6] font-display text-xs font-bold tracking-wider uppercase hud-stroke">
          {hud.telegraphWarning}
        </div>
      )}

      {/* TOP-LEFT: Tactical Minimap (fades softly when out of combat in Immersion mode) */}
      <div className={`fixed top-3 left-3 sm:top-4 sm:left-4 transition-opacity duration-300 ${immersionOpacity}`}>
        <div
          className="relative rounded-lg bg-[#0D131B]/88 border border-[#D8C7AE]/22 overflow-hidden"
          style={{ width: mapSize, height: mapSize }}
          aria-label="Tactical Minimap"
        >
          <svg width={mapSize} height={mapSize} viewBox={`0 0 ${mapSize} ${mapSize}`}>
            {/* Subtle radar rings */}
            <circle cx={mapSize / 2} cy={mapSize / 2} r={mapSize * 0.45} fill="none" stroke="rgba(216,199,174,0.14)" strokeWidth="1" />
            <circle cx={mapSize / 2} cy={mapSize / 2} r={mapSize * 0.22} fill="none" stroke="rgba(216,199,174,0.1)" strokeWidth="1" />
            {/* Real arena obstacles */}
            {ARENA_OBSTACLES.map((ob) => {
              const rx = worldToMini(ob.x - ob.halfW);
              const ry = worldToMini(ob.z - ob.halfD);
              const rw = Math.max(2, (ob.halfW * 2 / (ARENA_PLAYABLE_RADIUS * 2.15)) * mapSize);
              const rh = Math.max(2, (ob.halfD * 2 / (ARENA_PLAYABLE_RADIUS * 2.15)) * mapSize);
              return (
                <rect
                  key={ob.id}
                  x={rx}
                  y={ry}
                  width={rw}
                  height={rh}
                  fill="rgba(216,199,174,0.28)"
                />
              );
            })}
            {/* Live actors */}
            {hud.blips.map((b) => {
              const bx = worldToMini(b.x);
              const by = worldToMini(b.z);
              if (b.kind === 'zone') {
                return (
                  <circle
                    key={b.id}
                    cx={bx}
                    cy={by}
                    r={9}
                    fill="none"
                    stroke={hud.zoneOwner === 'ally' ? '#2B9E6B' : hud.zoneOwner === 'enemy' ? '#D9463E' : '#E87A24'}
                    strokeWidth="1.5"
                    opacity="0.75"
                  />
                );
              }
              if (b.kind === 'player') {
                const deg = -((b.yaw ?? 0) * 180) / Math.PI;
                return (
                  <g key={b.id} transform={`translate(${bx}, ${by}) rotate(${deg})`}>
                    <polygon points="0,-5 3.6,4 0,2 -3.6,4" fill="#F2EFE9" />
                  </g>
                );
              }
              return (
                <circle
                  key={b.id}
                  cx={bx}
                  cy={by}
                  r={b.kind === 'ally' ? 2.8 : 3.1}
                  fill={b.kind === 'ally' ? '#2B9E6B' : '#EF4444'}
                />
              );
            })}
          </svg>
          <div className="absolute bottom-1 left-1.5 font-mono-tabular text-[9px] text-[#D8C7AE]/80">
            {hud.cameraMode.toUpperCase()} · SECTOR 04
          </div>
        </div>
      </div>

      {/* TOP-CENTER: Mode Scoreboard / Zone Control / Survival Wave */}
      <div className="fixed top-3 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
        <div className="flex items-center gap-3 px-4 py-1.5 rounded-lg bg-[#0D131B]/90 border border-[#D8C7AE]/20">
          {hud.mode === 'survival' ? (
            <>
              <div className="text-center">
                <div className="text-[9px] uppercase tracking-wider text-[#C6B9A5]">Wave</div>
                <div className="font-display font-bold text-lg text-[#E87A24] leading-none font-mono-tabular">
                  {hud.wave}
                </div>
              </div>
              <span className="text-[#D8C7AE]/25">|</span>
              <div className="text-center">
                <div className="text-[9px] uppercase tracking-wider text-[#C6B9A5]">Score</div>
                <div className="font-display font-bold text-lg text-[#F2EFE9] leading-none font-mono-tabular">
                  {hud.score}
                </div>
              </div>
              {hud.combo > 1 && (
                <>
                  <span className="text-[#D8C7AE]/25">|</span>
                  <div className="font-mono-tabular text-xs font-bold text-[#F59E0B]">
                    {hud.combo}x
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[10px] font-semibold text-[#2B9E6B]">GARUDA</span>
                <span className="font-display font-bold text-xl text-[#F2EFE9] font-mono-tabular leading-none">
                  {hud.allyScore}
                </span>
              </div>
              <div className="px-2 py-0.5 text-[10px] font-mono-tabular text-[#D8C7AE] border-x border-[#D8C7AE]/20">
                {hud.mode === 'zone' ? 'RELAY' : `TARGET ${hud.targetScore}`}
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="font-display font-bold text-xl text-[#EF4444] font-mono-tabular leading-none">
                  {hud.enemyScore}
                </span>
                <span className="text-[10px] font-semibold text-[#EF4444]">HOSTILE</span>
              </div>
            </>
          )}
        </div>

        {/* Zone Capture Meter */}
        {hud.mode === 'zone' && (
          <div className="w-44 h-1.5 rounded-full bg-[#111720]/90 overflow-hidden border border-[#D8C7AE]/20">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${Math.abs(hud.zoneProgress)}%`,
                backgroundColor: hud.zoneProgress >= 0 ? '#2B9E6B' : '#D9463E',
              }}
            />
          </div>
        )}
      </div>

      {/* TOP-RIGHT: Compact Square Utility Controls + Kill Feed */}
      <div className="fixed top-3 right-3 sm:top-4 sm:right-4 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCamera();
            }}
            aria-label={`Switch Camera Perspective (Current ${hud.cameraMode.toUpperCase()})`}
            title="Switch FPP / TPP (V)"
            className="h-9 px-2.5 rounded-md bg-[#0D131B]/90 hover:bg-[#192230] border border-[#D8C7AE]/22 text-[#F2EFE9] font-mono-tabular text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#E87A24]" aria-hidden="true" />
            <span>{hud.cameraMode.toUpperCase()}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              setEmoteMenuOpen((v) => !v);
            }}
            aria-label="Toggle 3D Emote Wheel"
            title="Emotes (B)"
            className={`w-9 h-9 rounded-md border flex items-center justify-center cursor-pointer ${
              emoteMenuOpen
                ? 'bg-[#E87A24] border-[#E87A24] text-[#0B0F14]'
                : 'bg-[#0D131B]/90 hover:bg-[#192230] border-[#D8C7AE]/22 text-[#F2EFE9]'
            }`}
          >
            <Smile className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleTouch();
            }}
            aria-label={touchEnabled ? 'Hide Mobile Touch Controls' : 'Show Mobile Touch Controls'}
            title="Toggle Mobile Touch Controls"
            className={`w-9 h-9 rounded-md border flex items-center justify-center cursor-pointer ${
              touchEnabled
                ? 'bg-[#1D2A3A] border-[#E87A24] text-[#E87A24]'
                : 'bg-[#0D131B]/90 hover:bg-[#192230] border-[#D8C7AE]/22 text-[#D8C7AE]'
            }`}
          >
            <Smartphone className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            title="Mute (M)"
            className="w-9 h-9 rounded-md bg-[#0D131B]/90 hover:bg-[#192230] border border-[#D8C7AE]/22 text-[#F2EFE9] flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#D9463E]" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause Game"
            title="Pause (P / Esc)"
            className="w-9 h-9 rounded-md bg-[#0D131B]/90 hover:bg-[#192230] border border-[#D8C7AE]/22 text-[#F2EFE9] flex items-center justify-center cursor-pointer"
          >
            <Pause className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Quick 3D Emote Strip when open */}
        {emoteMenuOpen && (
          <div className="pointer-events-auto flex flex-col gap-1 p-2 rounded-lg bg-[#0D131B]/95 border border-[#E87A24]/50 w-44">
            <div className="text-[10px] font-display font-bold text-[#E87A24] uppercase px-1">
              Perform 3D Emote
            </div>
            {EMOTE_CATALOG.filter((em) => unlockedEmotes.includes(em.id)).map((em) => (
              <button
                key={em.id}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTriggerEmote(em.id);
                  setEmoteMenuOpen(false);
                }}
                className="px-2 py-1.5 rounded text-left text-xs text-[#F2EFE9] hover:bg-[#E87A24] hover:text-[#0B0F14] font-medium transition-colors cursor-pointer"
              >
                {em.name}
              </button>
            ))}
          </div>
        )}

        {/* Compact Kill Feed */}
        {hud.killFeed.length > 0 && (
          <div className={`flex flex-col items-end gap-1 mt-1 transition-opacity duration-300 ${immersionOpacity}`}>
            {hud.killFeed.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="px-2.5 py-0.5 rounded bg-[#0D131B]/82 text-[11px] font-mono-tabular flex items-center gap-1.5 border border-[#D8C7AE]/12"
              >
                <span className={item.isPlayerKiller ? 'text-[#E87A24] font-semibold' : 'text-[#2B9E6B]'}>
                  {item.killer}
                </span>
                <span className="text-[#9E978B]">[{item.weaponCode}]</span>
                <span className="text-[#F2EFE9]">{item.victim}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* BOTTOM-LEFT: Armored Vitality Bar (docks cleanly beside minimap when touch controls active) */}
      <div
        className={`fixed transition-all duration-200 ${
          touchEnabled ? 'top-3 left-[132px]' : 'bottom-4 left-3 sm:bottom-5 sm:left-5'
        }`}
      >
        <div
          className={`flex items-center gap-2.5 rounded-lg bg-[#0D131B]/90 border border-[#D8C7AE]/20 ${
            touchEnabled ? 'px-2.5 py-1.5 min-w-[168px]' : 'px-3 py-2 min-w-[215px]'
          }`}
        >
          <img
            src={activeChar.portraitUrl}
            alt={activeChar.name}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded object-cover border border-[#D8C7AE]/25 shrink-0"
          />
          <div className="flex-1">
            <div className="flex items-baseline justify-between gap-2 mb-1">
              <span className="font-display text-[11px] font-bold text-[#D8C7AE] tracking-wide">
                {activeChar.callsign}
              </span>
              <span className="font-mono-tabular text-xs font-bold text-[#F2EFE9]">
                {hud.hp} <span className="text-[#6EA8FE] text-[10px]">+{hud.shield}</span>
              </span>
            </div>
            {/* Shield bar */}
            <div className="w-full h-1.5 rounded-sm bg-[#1B2330] overflow-hidden mb-1">
              <div
                className="h-full bg-[#43BCCD] transition-all duration-150"
                style={{ width: `${(hud.shield / hud.maxShield) * 100}%` }}
              />
            </div>
            {/* Health bar with delayed ghost damage trail */}
            <div className="relative w-full h-2 rounded-sm bg-[#1B2330] overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-[#E87A24]/60 transition-all duration-300"
                style={{ width: `${(ghostHp / hud.maxHp) * 100}%` }}
              />
              <div
                className="relative h-full transition-all duration-100"
                style={{
                  width: `${(hud.hp / hud.maxHp) * 100}%`,
                  backgroundColor: hud.hp <= 30 ? '#D9463E' : '#2B9E6B',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM-RIGHT: Real-World Weapon & Ballistics Readout (hidden when touch layout active since touch bar shows weapons) */}
      {!touchEnabled && (
        <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 flex flex-col items-end gap-2">
          <div className="px-4 py-2.5 rounded-lg bg-[#0D131B]/90 border border-[#D8C7AE]/22 flex items-center gap-4">
            <div className="text-right">
              <div className="font-display text-sm font-bold text-[#F2EFE9] leading-tight">
                {activeSpec.name}
              </div>
              <div className="text-[10px] text-[#C6B9A5]">
                {activeSpec.caliber} · {activeRuntime.reloading ? 'RELOADING' : hud.isAds ? 'ADS' : 'HIPFIRE'}
              </div>
            </div>
            <div className="flex items-baseline gap-1 font-mono-tabular">
              <span
                className={`text-2xl font-bold leading-none ${
                  activeRuntime.ammoInMag <= Math.ceil(activeSpec.magSize * 0.25) ? 'text-[#E87A24]' : 'text-[#F2EFE9]'
                }`}
              >
                {activeRuntime.ammoInMag}
              </span>
              <span className="text-xs text-[#9E978B]">/ {activeRuntime.reserveAmmo}</span>
            </div>
          </div>

          {/* 4-Slot Real Firearm Switcher */}
          <div className={`flex items-center gap-1.5 pointer-events-auto transition-opacity duration-300 ${immersionOpacity}`}>
            {WEAPON_ORDER.map((wId, idx) => {
              const spec = WEAPON_SPECS[wId];
              const isSelected = hud.activeWeapon === wId;
              return (
                <button
                  key={wId}
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSwitchWeapon(wId);
                  }}
                  className={`px-2.5 py-1.5 rounded border text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#1D2634] border-[#E87A24] text-[#F2EFE9]'
                      : 'bg-[#0D131B]/85 border-[#D8C7AE]/15 text-[#A8A196] hover:border-[#D8C7AE]/40'
                  }`}
                >
                  <div className="font-mono-tabular text-[10px] font-bold">
                    [{idx + 1}] {spec.code}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArmoryModal } from './components/ArmoryModal';
import { GameHud } from './components/GameHud';
import { MobileTouchControls } from './components/MobileTouchControls';
import { SettingsModal } from './components/SettingsModal';
import { SquadLobbyModal } from './components/SquadLobbyModal';
import { OutcomeModal, PauseModal } from './components/StatusModals';
import { StoreVaultModal } from './components/StoreVaultModal';
import { TitleScreen } from './components/TitleScreen';
import {
  awardMatchRewards,
  CharacterId,
  EmoteId,
  loadWallet,
  MapId,
  OPERATOR_CHARACTERS,
  PlayerWalletState,
  saveWallet,
} from './game/economyAndStore';
import { loadGraphicsSettings, saveGraphicsSettings } from './game/graphicsConfig';
import { soundEngine } from './game/sound';
import { ThreeGameEngine, TouchInputBridge } from './game/ThreeGameEngine';
import { loadTouchHudLayout, saveTouchHudLayout } from './game/touchLayout';
import type {
  FriendEntry,
  GameModeId,
  GamePhase,
  GraphicsSettings,
  HudSnapshot,
  MatchSummary,
  OperatorFinishId,
  TouchHudLayout,
  WeaponId,
} from './game/types';
import { createInitialWeaponStates } from './game/weapons';

const INITIAL_FRIENDS: FriendEntry[] = [
  { id: 'f1', callsign: 'Vikram-02', rank: 'Major', region: 'Mumbai-01', status: 'online', role: 'Assault', inSquad: true, ready: true },
  { id: 'f2', callsign: 'Rohan-03', rank: 'Captain', region: 'Delhi-NCR', status: 'online', role: 'Marksman', inSquad: true, ready: true },
  { id: 'f3', callsign: 'Aarav-09', rank: 'Lieutenant', region: 'Bengaluru', status: 'online', role: 'Heavy', inSquad: false, ready: true },
  { id: 'f4', callsign: 'Kabir-14', rank: 'Sergeant', region: 'Jaipur-04', status: 'in-match', role: 'Recon', inSquad: false, ready: false },
  { id: 'f5', callsign: 'Meera-05', rank: 'Captain', region: 'Pune-02', status: 'online', role: 'Assault', inSquad: false, ready: true },
];

const DEFAULT_HUD: HudSnapshot = {
  hp: 100,
  maxHp: 100,
  shield: 60,
  maxShield: 60,
  stamina: 100,
  isSprinting: false,
  isCrouching: false,
  isAds: false,
  cameraMode: 'tpp',
  activeWeapon: 'ak203',
  weapons: createInitialWeaponStates(),
  mode: 'tdm',
  allyScore: 0,
  enemyScore: 0,
  targetScore: 15,
  zoneProgress: 0,
  zoneOwner: 'neutral',
  wave: 1,
  combo: 0,
  score: 0,
  eliminations: 0,
  shotsFired: 0,
  shotsHit: 0,
  elapsedSec: 0,
  fpsEstimate: 60,
  hitMarkerAlpha: 0,
  hitMarkerCrit: false,
  damageFlashAlpha: 0,
  telegraphWarning: null,
  combatActive: true,
  playerX: 0,
  playerZ: 32,
  playerYaw: 0,
  blips: [],
  killFeed: [],
};

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'BH-';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ThreeGameEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [mode, setMode] = useState<GameModeId>('tdm');
  const [mapId, setMapId] = useState<MapId>('bharat_03_desert');
  const [selectedWeapon, setSelectedWeapon] = useState<WeaponId>('ak203');
  const [selectedFinish, setSelectedFinish] = useState<OperatorFinishId>('garuda_olive');
  const [graphics, setGraphics] = useState<GraphicsSettings>(() => loadGraphicsSettings());
  const [touchLayout, setTouchLayout] = useState<TouchHudLayout>(() => loadTouchHudLayout());
  const [wallet, setWallet] = useState<PlayerWalletState>(() => loadWallet());
  const [friends, setFriends] = useState<FriendEntry[]>(INITIAL_FRIENDS);
  const [roomCode, setRoomCode] = useState<string>('BH-74K9');
  const [muted, setMuted] = useState(false);

  const [hud, setHud] = useState<HudSnapshot>(DEFAULT_HUD);
  const [matchSummary, setMatchSummary] = useState<MatchSummary | null>(null);
  const [lastRewards, setLastRewards] = useState<{ coinsEarned: number; diamondsEarned: number } | null>(null);

  const [openDrawer, setOpenDrawer] = useState<'none' | 'settings' | 'store' | 'armory' | 'squad'>('none');

  // Detect coarse pointer / narrow viewport for Auto touch controls
  const [isTouchViewport, setIsTouchViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 920;
  });

  useEffect(() => {
    const checkViewport = () => {
      setIsTouchViewport(window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 920);
    };
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const showTouchControls =
    touchLayout.visibility === 'always' || (touchLayout.visibility === 'auto' && isTouchViewport);

  // Refs for stable callbacks inside single-mount ThreeGameEngine
  const walletRef = useRef(wallet);
  walletRef.current = wallet;

  // Mount Three.js WebGL Engine ONCE
  useEffect(() => {
    if (!canvasMountRef.current) return;

    const engine = new ThreeGameEngine(canvasMountRef.current, graphics, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onPhaseChange: (nextPhase) => setPhase(nextPhase),
      onMatchEnd: (summary) => {
        setMatchSummary(summary);
        const res = awardMatchRewards(walletRef.current, {
          victory: summary.victory,
          eliminations: summary.eliminations,
          score: summary.score,
        });
        setWallet(res.wallet);
        saveWallet(res.wallet);
        setLastRewards({ coinsEarned: res.coinsEarned, diamondsEarned: res.diamondsEarned });
      },
    });
    engineRef.current = engine;
    engine.setCharacter(walletRef.current.equippedCharacter);
    engine.setMapId(mapId);

    // Support ?autostart=1 for instant gameplay entry
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.startMatch('tdm');
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Intentionally mounted once so HUD state updates never recreate WebGLRenderer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global keyboard shortcuts for Title start (Enter/Space) & Mute (M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'KeyM') {
        setMuted((prev) => {
          const next = !prev;
          soundEngine.setMuted(next);
          return next;
        });
      }

      if (phase === 'title' && openDrawer === 'none' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        engineRef.current?.startMatch(mode);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, openDrawer, mode]);

  const handleDeploy = useCallback(() => {
    setOpenDrawer('none');
    setMatchSummary(null);
    setLastRewards(null);
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const squadNames = friends.filter((f) => f.inSquad).map((f) => f.callsign);
    engineRef.current?.setSquadNames(squadNames);
    engineRef.current?.startMatch(mode);
  }, [friends, mode]);

  const handleSelectMode = (nextMode: GameModeId) => {
    setMode(nextMode);
    engineRef.current?.setMode(nextMode);
  };

  const handleSelectMap = (nextMap: MapId) => {
    setMapId(nextMap);
    engineRef.current?.setMapId(nextMap);
  };

  const handleGraphicsChange = (next: GraphicsSettings) => {
    setGraphics(next);
    saveGraphicsSettings(next);
    engineRef.current?.setGraphicsSettings(next);
  };

  const handleTouchLayoutChange = (next: TouchHudLayout) => {
    setTouchLayout(next);
    saveTouchHudLayout(next);
  };

  const handleToggleTouchVisibility = () => {
    const nextVis = showTouchControls ? 'off' : 'always';
    handleTouchLayoutChange({ ...touchLayout, visibility: nextVis });
  };

  const handleWalletUpdate = (next: PlayerWalletState) => {
    setWallet(next);
    saveWallet(next);
  };

  const handleEquipCharacter = (charId: CharacterId) => {
    engineRef.current?.setCharacter(charId);
    const char = OPERATOR_CHARACTERS.find((c) => c.id === charId);
    if (char) {
      setSelectedFinish(char.defaultFinish);
      setSelectedWeapon(char.signatureWeapon);
      engineRef.current?.setStartingWeapon(char.signatureWeapon);
    }
  };

  const handleSelectWeapon = (wId: WeaponId) => {
    setSelectedWeapon(wId);
    engineRef.current?.setStartingWeapon(wId);
  };

  const handleSelectFinish = (fin: OperatorFinishId) => {
    setSelectedFinish(fin);
    engineRef.current?.setOperatorFinish(fin);
  };

  const handleToggleSquadInvite = (friendId: string) => {
    setFriends((prev) => {
      const next = prev.map((f) => (f.id === friendId ? { ...f, inSquad: !f.inSquad } : f));
      engineRef.current?.setSquadNames(next.filter((f) => f.inSquad).map((f) => f.callsign));
      return next;
    });
  };

  const handleAddFriend = (callsign: string) => {
    setFriends((prev) => [
      {
        id: `f_${Date.now()}`,
        callsign,
        rank: 'Specialist',
        region: 'India-West',
        status: 'online',
        role: 'Assault',
        inSquad: false,
        ready: true,
      },
      ...prev,
    ]);
  };

  const handleUpdateTouch = useCallback((patch: Partial<TouchInputBridge>) => {
    engineRef.current?.updateTouchInput(patch);
  }, []);

  const handleTouchLookDelta = useCallback((dx: number, dy: number) => {
    engineRef.current?.addTouchLookDelta(dx, dy);
  }, []);

  const handleTriggerEmote = useCallback((emoteId: EmoteId) => {
    engineRef.current?.triggerEmote(emoteId);
  }, []);

  const activeOperator =
    OPERATOR_CHARACTERS.find((c) => c.id === wallet.equippedCharacter) ?? OPERATOR_CHARACTERS[0];
  const squadCount = 1 + friends.filter((f) => f.inSquad).length;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0B0F14]">
      {/* Isolated WebGL Canvas Container — never re-mounted by HUD updates */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full" />

      {/* Title / Lobby Game Shell */}
      {phase === 'title' && (
        <TitleScreen
          mode={mode}
          mapId={mapId}
          wallet={wallet}
          squadCount={squadCount}
          graphicsSettings={graphics}
          onSelectMode={handleSelectMode}
          onSelectMap={handleSelectMap}
          onDeploy={handleDeploy}
          onOpenStore={() => setOpenDrawer('store')}
          onOpenArmory={() => setOpenDrawer('armory')}
          onOpenSquad={() => setOpenDrawer('squad')}
          onOpenSettings={() => setOpenDrawer('settings')}
        />
      )}

      {/* Active Gameplay HUD & Modular Mobile Touch Controls */}
      {phase === 'playing' && (
        <>
          <GameHud
            hud={hud}
            muted={muted}
            touchEnabled={showTouchControls}
            dynamicImmersionHud={touchLayout.dynamicImmersionHud}
            equippedCharacter={wallet.equippedCharacter}
            unlockedEmotes={wallet.unlockedEmotes}
            onToggleCamera={() => engineRef.current?.toggleCameraMode()}
            onToggleTouch={handleToggleTouchVisibility}
            onToggleMute={() => {
              const next = !muted;
              setMuted(next);
              soundEngine.setMuted(next);
            }}
            onPause={() => engineRef.current?.pauseMatch()}
            onSwitchWeapon={(wId) => engineRef.current?.switchWeapon(wId)}
            onTriggerEmote={handleTriggerEmote}
          />
          {showTouchControls && (
            <MobileTouchControls
              layout={touchLayout}
              hud={hud}
              onUpdateTouch={handleUpdateTouch}
              onLookDelta={handleTouchLookDelta}
              onToggleCamera={() => engineRef.current?.toggleCameraMode()}
              onSwitchWeapon={(wId) => engineRef.current?.switchWeapon(wId)}
            />
          )}
        </>
      )}

      {/* Pause Modal */}
      {phase === 'paused' && openDrawer === 'none' && (
        <PauseModal
          onResume={() => engineRef.current?.resumeMatch()}
          onRestart={handleDeploy}
          onOpenSettings={() => setOpenDrawer('settings')}
          onReturnTitle={() => engineRef.current?.returnToTitle()}
        />
      )}

      {/* Victory / Game Over Modal */}
      {phase === 'gameover' && matchSummary && (
        <OutcomeModal
          summary={matchSummary}
          rewards={lastRewards}
          onPlayAgain={handleDeploy}
          onReturnTitle={() => {
            setMatchSummary(null);
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {/* Shell Drawers: Settings, Store/Vault, Armory, Squad Lobby */}
      {openDrawer === 'settings' && (
        <SettingsModal
          graphics={graphics}
          touchLayout={touchLayout}
          onChangeGraphics={handleGraphicsChange}
          onChangeTouchLayout={handleTouchLayoutChange}
          onClose={() => setOpenDrawer('none')}
        />
      )}

      {openDrawer === 'store' && (
        <StoreVaultModal
          wallet={wallet}
          onUpdateWallet={handleWalletUpdate}
          onEquipCharacter={handleEquipCharacter}
          onPreviewEmote={handleTriggerEmote}
          onClose={() => setOpenDrawer('none')}
        />
      )}

      {openDrawer === 'armory' && (
        <ArmoryModal
          selectedWeapon={selectedWeapon}
          selectedFinish={selectedFinish}
          onSelectWeapon={handleSelectWeapon}
          onSelectFinish={handleSelectFinish}
          onClose={() => setOpenDrawer('none')}
        />
      )}

      {openDrawer === 'squad' && (
        <SquadLobbyModal
          leaderName={activeOperator.name}
          leaderCallsign={activeOperator.callsign}
          friends={friends}
          roomCode={roomCode}
          onToggleSquadInvite={handleToggleSquadInvite}
          onAddFriend={handleAddFriend}
          onGenerateRoomCode={() => setRoomCode(makeRoomCode())}
          onClose={() => setOpenDrawer('none')}
        />
      )}
    </div>
  );
}

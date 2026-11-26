export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type GameModeId = 'tdm' | 'zone' | 'survival';

export type CameraMode = 'tpp' | 'fpp';

export type WeaponId = 'ak203' | 'tavor' | 'benelli' | 'trg42';

export type OperatorFinishId = 'garuda_olive' | 'thar_sandstone' | 'night_basalt';

export type GraphicsPresetId = 'low' | 'medium' | 'high' | 'ultra' | 'custom';

export type ShadowQuality = 'off' | 'low' | 'medium' | 'high';

export type TextureResolution = 256 | 512 | 1024 | 2048;

export type FrameRateCap = 30 | 60 | 90;

export type AntiAliasingMode = 'off' | 'fxaa' | 'msaa2x' | 'taa';

export interface GraphicsSettings {
  preset: GraphicsPresetId;
  shadows: ShadowQuality;
  textureResolution: TextureResolution;
  fpsCap: FrameRateCap;
  antiAliasing: AntiAliasingMode;
  renderScale: number; // 0.65 | 0.8 | 0.9 | 1.0
  viewDistance: 'near' | 'medium' | 'far' | 'epic';
}

export interface UE5CVarEntry {
  cvar: string;
  value: string;
  category: 'Shadows' | 'Textures' | 'Frame Pacing' | 'Anti-Aliasing' | 'Scaling';
  purpose: string;
}

export interface AndroidPerformanceEstimate {
  targetTier: string;
  exampleSoC: string;
  estimatedVramMb: number;
  drawCallBudget: number;
  thermalProfile: 'Cool' | 'Balanced' | 'Warm' | 'High Load';
  frameBudgetMs: number;
}

export type TouchControlId =
  | 'joystick'
  | 'fire'
  | 'leftFire'
  | 'ads'
  | 'reload'
  | 'jump'
  | 'crouch'
  | 'camera'
  | 'weapons';

export type TouchPresetId = 'thumb2' | 'claw3' | 'claw4';

export type TouchVisibilityMode = 'auto' | 'always' | 'off';

export interface TouchControlConfig {
  id: TouchControlId;
  label: string;
  xPct: number; // 0-100 from left
  yPct: number; // 0-100 from top
  scale: number; // 0.7 - 1.4
  opacity: number; // 0.3 - 1.0
  visible: boolean;
}

export interface TouchHudLayout {
  preset: TouchPresetId;
  visibility: TouchVisibilityMode;
  dynamicImmersionHud: boolean;
  cameraSensitivity: number; // 0.4 - 2.0
  leftHanded: boolean;
  controls: Record<TouchControlId, TouchControlConfig>;
}

export interface FriendEntry {
  id: string;
  callsign: string;
  rank: string;
  region: string;
  status: 'online' | 'in-match' | 'away';
  role: 'Assault' | 'Marksman' | 'Heavy' | 'Recon';
  inSquad: boolean;
  ready: boolean;
}

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  code: string;
  caliber: string;
  origin: string;
  role: string;
  damage: number;
  fireRateRps: number;
  magSize: number;
  reserveMax: number;
  reloadTimeSec: number;
  pellets: number;
  hipSpreadRad: number;
  adsSpreadRad: number;
  rangeMeters: number;
  adsFov: number;
  recoilKick: number;
  auto: boolean;
  accentHex: string;
}

export interface WeaponRuntimeState {
  id: WeaponId;
  ammoInMag: number;
  reserveAmmo: number;
  reloading: boolean;
  reloadProgress: number; // 0-1
}

export type EnemyArchetype = 'vajra' | 'shakti' | 'kavach';

export interface KillFeedItem {
  id: number;
  killer: string;
  victim: string;
  weaponCode: string;
  isPlayerKiller: boolean;
  timestamp: number;
}

export interface MinimapBlip {
  id: string;
  x: number;
  z: number;
  kind: 'player' | 'ally' | 'enemy' | 'zone';
  yaw?: number;
  archetype?: EnemyArchetype;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  stamina: number;
  isSprinting: boolean;
  isCrouching: boolean;
  isAds: boolean;
  cameraMode: CameraMode;
  activeWeapon: WeaponId;
  weapons: Record<WeaponId, WeaponRuntimeState>;
  mode: GameModeId;
  allyScore: number;
  enemyScore: number;
  targetScore: number;
  zoneProgress: number; // -100 to 100
  zoneOwner: 'neutral' | 'ally' | 'enemy';
  wave: number;
  combo: number;
  score: number;
  eliminations: number;
  shotsFired: number;
  shotsHit: number;
  elapsedSec: number;
  fpsEstimate: number;
  hitMarkerAlpha: number;
  hitMarkerCrit: boolean;
  damageFlashAlpha: number;
  telegraphWarning: string | null;
  combatActive: boolean; // Drives UMG Dynamic Immersion HUD auto-fade
  playerX: number;
  playerZ: number;
  playerYaw: number;
  blips: MinimapBlip[];
  killFeed: KillFeedItem[];
}

export interface MatchSummary {
  victory: boolean;
  mode: GameModeId;
  score: number;
  bestScore: number;
  eliminations: number;
  accuracyPct: number;
  elapsedSec: number;
  waveReached: number;
  allyScore: number;
  enemyScore: number;
  reason: string;
}

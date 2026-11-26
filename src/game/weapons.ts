import type { WeaponId, WeaponRuntimeState, WeaponSpec } from './types';

export const WEAPON_ORDER: WeaponId[] = ['ak203', 'tavor', 'benelli', 'trg42'];

export const WEAPON_SPECS: Record<WeaponId, WeaponSpec> = {
  ak203: {
    id: 'ak203',
    name: 'AK-203 Kalashnikov',
    code: 'AK-203',
    caliber: '7.62×39mm',
    origin: 'Indo-Russian Rifles · Korwa',
    role: 'Frontline Assault Rifle',
    damage: 28,
    fireRateRps: 9.2,
    magSize: 30,
    reserveMax: 150,
    reloadTimeSec: 1.55,
    pellets: 1,
    hipSpreadRad: 0.028,
    adsSpreadRad: 0.007,
    rangeMeters: 95,
    adsFov: 52,
    recoilKick: 0.021,
    auto: true,
    accentHex: '#E87A24',
  },
  tavor: {
    id: 'tavor',
    name: 'IWI Tavor TAR-21',
    code: 'TAR-21',
    caliber: '5.56×45mm NATO',
    origin: 'Para SF / MARCOS Standard',
    role: 'Bullpup CQB Carbine',
    damage: 21,
    fireRateRps: 12.2,
    magSize: 30,
    reserveMax: 180,
    reloadTimeSec: 1.35,
    pellets: 1,
    hipSpreadRad: 0.022,
    adsSpreadRad: 0.006,
    rangeMeters: 80,
    adsFov: 54,
    recoilKick: 0.014,
    auto: true,
    accentHex: '#D8C7AE',
  },
  benelli: {
    id: 'benelli',
    name: 'Benelli M4 Super 90',
    code: 'M4-S90',
    caliber: '12-Gauge Buckshot',
    origin: 'Close-Quarters Breacher',
    role: 'Tactical Semi-Auto Shotgun',
    damage: 18,
    fireRateRps: 1.75,
    magSize: 7,
    reserveMax: 42,
    reloadTimeSec: 1.9,
    pellets: 6,
    hipSpreadRad: 0.072,
    adsSpreadRad: 0.044,
    rangeMeters: 34,
    adsFov: 60,
    recoilKick: 0.056,
    auto: false,
    accentHex: '#F05D3B',
  },
  trg42: {
    id: 'trg42',
    name: 'Sako TRG-42',
    code: 'TRG-42',
    caliber: '.338 Lapua Magnum',
    origin: 'Para SF Precision Sniper',
    role: 'Long-Range Bolt Sniper',
    damage: 88,
    fireRateRps: 0.95,
    magSize: 5,
    reserveMax: 35,
    reloadTimeSec: 2.1,
    pellets: 1,
    hipSpreadRad: 0.042,
    adsSpreadRad: 0.0012,
    rangeMeters: 165,
    adsFov: 28,
    recoilKick: 0.052,
    auto: false,
    accentHex: '#43BCCD',
  },
};

export function createInitialWeaponStates(): Record<WeaponId, WeaponRuntimeState> {
  return {
    ak203: {
      id: 'ak203',
      ammoInMag: WEAPON_SPECS.ak203.magSize,
      reserveAmmo: WEAPON_SPECS.ak203.reserveMax,
      reloading: false,
      reloadProgress: 0,
    },
    tavor: {
      id: 'tavor',
      ammoInMag: WEAPON_SPECS.tavor.magSize,
      reserveAmmo: WEAPON_SPECS.tavor.reserveMax,
      reloading: false,
      reloadProgress: 0,
    },
    benelli: {
      id: 'benelli',
      ammoInMag: WEAPON_SPECS.benelli.magSize,
      reserveAmmo: WEAPON_SPECS.benelli.reserveMax,
      reloading: false,
      reloadProgress: 0,
    },
    trg42: {
      id: 'trg42',
      ammoInMag: WEAPON_SPECS.trg42.magSize,
      reserveAmmo: WEAPON_SPECS.trg42.reserveMax,
      reloading: false,
      reloadProgress: 0,
    },
  };
}

export function canFireWeapon(state: WeaponRuntimeState, cooldownSec: number): boolean {
  return !state.reloading && state.ammoInMag > 0 && cooldownSec <= 0;
}

export function consumeShot(state: WeaponRuntimeState): WeaponRuntimeState {
  if (state.ammoInMag <= 0) return state;
  return {
    ...state,
    ammoInMag: state.ammoInMag - 1,
  };
}

export function startReload(state: WeaponRuntimeState): WeaponRuntimeState {
  const spec = WEAPON_SPECS[state.id];
  if (state.reloading || state.ammoInMag >= spec.magSize || state.reserveAmmo <= 0) {
    return state;
  }
  return {
    ...state,
    reloading: true,
    reloadProgress: 0,
  };
}

export function stepReload(state: WeaponRuntimeState, dt: number): { next: WeaponRuntimeState; completed: boolean } {
  if (!state.reloading) return { next: state, completed: false };
  const spec = WEAPON_SPECS[state.id];
  const progress = state.reloadProgress + dt / spec.reloadTimeSec;
  if (progress >= 1) {
    const needed = spec.magSize - state.ammoInMag;
    const loaded = Math.min(needed, state.reserveAmmo);
    return {
      next: {
        ...state,
        ammoInMag: state.ammoInMag + loaded,
        reserveAmmo: state.reserveAmmo - loaded,
        reloading: false,
        reloadProgress: 0,
      },
      completed: true,
    };
  }
  return {
    next: {
      ...state,
      reloadProgress: progress,
    },
    completed: false,
  };
}

export function computeSpreadRad(
  weaponId: WeaponId,
  isAds: boolean,
  isMoving: boolean,
  isCrouching: boolean,
): number {
  const spec = WEAPON_SPECS[weaponId];
  let spread = isAds ? spec.adsSpreadRad : spec.hipSpreadRad;
  if (isMoving) spread *= isAds ? 1.25 : 1.45;
  if (isCrouching) spread *= 0.72;
  return spread;
}

import type {
  AndroidPerformanceEstimate,
  GraphicsPresetId,
  GraphicsSettings,
  UE5CVarEntry,
} from './types';

export const GRAPHICS_PRESETS: Record<Exclude<GraphicsPresetId, 'custom'>, GraphicsSettings> = {
  low: {
    preset: 'low',
    shadows: 'off',
    textureResolution: 256,
    fpsCap: 30,
    antiAliasing: 'off',
    renderScale: 0.65,
    viewDistance: 'near',
  },
  medium: {
    preset: 'medium',
    shadows: 'low',
    textureResolution: 512,
    fpsCap: 60,
    antiAliasing: 'fxaa',
    renderScale: 0.8,
    viewDistance: 'medium',
  },
  high: {
    preset: 'high',
    shadows: 'medium',
    textureResolution: 1024,
    fpsCap: 60,
    antiAliasing: 'msaa2x',
    renderScale: 0.9,
    viewDistance: 'far',
  },
  ultra: {
    preset: 'ultra',
    shadows: 'high',
    textureResolution: 2048,
    fpsCap: 90,
    antiAliasing: 'taa',
    renderScale: 1.0,
    viewDistance: 'epic',
  },
};

const STORAGE_KEY = 'op_bharat_graphics_v1';

export function getDefaultGraphicsSettings(): GraphicsSettings {
  return { ...GRAPHICS_PRESETS.high };
}

export function applyGraphicsPreset(preset: Exclude<GraphicsPresetId, 'custom'>): GraphicsSettings {
  return { ...GRAPHICS_PRESETS[preset] };
}

export function detectPresetFromSettings(settings: Omit<GraphicsSettings, 'preset'>): GraphicsPresetId {
  const keys: Array<Exclude<GraphicsPresetId, 'custom'>> = ['low', 'medium', 'high', 'ultra'];
  for (const key of keys) {
    const p = GRAPHICS_PRESETS[key];
    if (
      p.shadows === settings.shadows &&
      p.textureResolution === settings.textureResolution &&
      p.fpsCap === settings.fpsCap &&
      p.antiAliasing === settings.antiAliasing &&
      Math.abs(p.renderScale - settings.renderScale) < 0.01 &&
      p.viewDistance === settings.viewDistance
    ) {
      return key;
    }
  }
  return 'custom';
}

export function updateGraphicsSetting<K extends keyof Omit<GraphicsSettings, 'preset'>>(
  current: GraphicsSettings,
  key: K,
  value: GraphicsSettings[K],
): GraphicsSettings {
  const next = { ...current, [key]: value };
  return {
    ...next,
    preset: detectPresetFromSettings(next),
  };
}

export function getUE5ScalabilityProfile(settings: GraphicsSettings): UE5CVarEntry[] {
  const shadowQualityIdx =
    settings.shadows === 'off' ? '0' : settings.shadows === 'low' ? '1' : settings.shadows === 'medium' ? '2' : '3';
  const csmCascades =
    settings.shadows === 'off' ? '0' : settings.shadows === 'low' ? '1' : settings.shadows === 'medium' ? '2' : '3';
  const streamingPoolMb =
    settings.textureResolution === 256
      ? '350'
      : settings.textureResolution === 512
        ? '600'
        : settings.textureResolution === 1024
          ? '1000'
          : '1600';
  const maxAniso =
    settings.textureResolution === 256 ? '2' : settings.textureResolution === 512 ? '4' : settings.textureResolution === 1024 ? '8' : '16';
  const mobileAA =
    settings.antiAliasing === 'off'
      ? '0 (Disabled)'
      : settings.antiAliasing === 'fxaa'
        ? '1 (FXAA)'
        : settings.antiAliasing === 'msaa2x'
          ? '3 (MSAA 2x)'
          : '2 (Temporal AA)';
  const viewDistScale =
    settings.viewDistance === 'near'
      ? '0.6'
      : settings.viewDistance === 'medium'
        ? '0.8'
        : settings.viewDistance === 'far'
          ? '1.0'
          : '1.25';

  return [
    {
      cvar: 'sg.ShadowQuality',
      value: shadowQualityIdx,
      category: 'Shadows',
      purpose: 'Scales UE5 mobile dynamic CSM shadow resolution & penumbra filter',
    },
    {
      cvar: 'r.Shadow.CSM.MaxMobileCascades',
      value: csmCascades,
      category: 'Shadows',
      purpose: 'Limits directional sunlight cascade count for Adreno/Mali bandwidth',
    },
    {
      cvar: 'r.Streaming.PoolSize',
      value: `${streamingPoolMb} MB`,
      category: 'Textures',
      purpose: 'Caps texture mipmap streaming pool for Android unified LPDDR memory',
    },
    {
      cvar: 'r.MaxAnisotropy',
      value: maxAniso,
      category: 'Textures',
      purpose: 'Controls grazing-angle sandstone & pavement texture filtering sharpness',
    },
    {
      cvar: 't.MaxFPS',
      value: `${settings.fpsCap}`,
      category: 'Frame Pacing',
      purpose: 'Syncs Android Swappy / Choreographer frame pacer for battery & thermals',
    },
    {
      cvar: 'r.Mobile.AntiAliasing',
      value: mobileAA,
      category: 'Anti-Aliasing',
      purpose: 'Selects forward mobile MSAA, fast FXAA, or Temporal AA pass',
    },
    {
      cvar: 'r.MobileContentScaleFactor',
      value: `${settings.renderScale.toFixed(2)}`,
      category: 'Scaling',
      purpose: 'Controls native backbuffer resolution scale relative to display DPI',
    },
    {
      cvar: 'r.ViewDistanceScale',
      value: viewDistScale,
      category: 'Scaling',
      purpose: 'Controls HLOD & instanced foliage culling distance in outdoor sectors',
    },
  ];
}

export function estimateAndroidPerformance(settings: GraphicsSettings): AndroidPerformanceEstimate {
  const shadowCost = settings.shadows === 'off' ? 0 : settings.shadows === 'low' ? 1 : settings.shadows === 'medium' ? 2 : 3;
  const texCost = settings.textureResolution === 256 ? 0 : settings.textureResolution === 512 ? 1 : settings.textureResolution === 1024 ? 2 : 3;
  const aaCost = settings.antiAliasing === 'off' ? 0 : settings.antiAliasing === 'fxaa' ? 1 : settings.antiAliasing === 'msaa2x' ? 2 : 3;
  const fpsCost = settings.fpsCap === 30 ? 0 : settings.fpsCap === 60 ? 1.5 : 3;
  const scaleCost = (settings.renderScale - 0.65) * 6;
  const score = shadowCost * 1.4 + texCost * 1.1 + aaCost * 1.2 + fpsCost * 1.3 + scaleCost;

  const estimatedVramMb = Math.round(
    260 +
      (settings.textureResolution / 256) * 145 +
      shadowCost * 75 +
      aaCost * 45 +
      settings.renderScale * 120,
  );
  const drawCallBudget = Math.round(280 + shadowCost * 90 + (settings.viewDistance === 'epic' ? 160 : settings.viewDistance === 'far' ? 100 : 40));
  const frameBudgetMs = Number((1000 / settings.fpsCap).toFixed(1));

  if (score <= 3.5) {
    return {
      targetTier: 'Entry Android (4GB RAM)',
      exampleSoC: 'Snapdragon 680 / Helio G88 (GLES 3.2)',
      estimatedVramMb,
      drawCallBudget,
      thermalProfile: 'Cool',
      frameBudgetMs,
    };
  }
  if (score <= 7.5) {
    return {
      targetTier: 'Mid-Range Android (6-8GB RAM)',
      exampleSoC: 'Snapdragon 7s Gen 2 / Dimensity 7050 (Vulkan)',
      estimatedVramMb,
      drawCallBudget,
      thermalProfile: 'Balanced',
      frameBudgetMs,
    };
  }
  if (score <= 11.2) {
    return {
      targetTier: 'Upper-Tier Android (8-12GB RAM)',
      exampleSoC: 'Snapdragon 8 Gen 2 / Dimensity 8300 (Vulkan)',
      estimatedVramMb,
      drawCallBudget,
      thermalProfile: 'Warm',
      frameBudgetMs,
    };
  }
  return {
    targetTier: 'Flagship Gaming Android (12GB+ RAM)',
    exampleSoC: 'Snapdragon 8 Gen 3 / 8 Elite (Vulkan 1.3)',
    estimatedVramMb,
    drawCallBudget,
    thermalProfile: 'High Load',
    frameBudgetMs,
  };
}

export function loadGraphicsSettings(): GraphicsSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultGraphicsSettings();
    const parsed = JSON.parse(raw) as Partial<GraphicsSettings>;
    const base = getDefaultGraphicsSettings();
    const merged: GraphicsSettings = {
      preset: parsed.preset ?? base.preset,
      shadows: parsed.shadows ?? base.shadows,
      textureResolution: parsed.textureResolution ?? base.textureResolution,
      fpsCap: parsed.fpsCap ?? base.fpsCap,
      antiAliasing: parsed.antiAliasing ?? base.antiAliasing,
      renderScale: typeof parsed.renderScale === 'number' ? parsed.renderScale : base.renderScale,
      viewDistance: parsed.viewDistance ?? base.viewDistance,
    };
    return { ...merged, preset: detectPresetFromSettings(merged) };
  } catch {
    return getDefaultGraphicsSettings();
  }
}

export function saveGraphicsSettings(settings: GraphicsSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors in private frames
  }
}

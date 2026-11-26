import type { TouchControlConfig, TouchControlId, TouchHudLayout, TouchPresetId } from './types';

const STORAGE_KEY = 'op_bharat_touch_hud_v2';

export function clampTouchControl(cfg: TouchControlConfig): TouchControlConfig {
  return {
    ...cfg,
    xPct: Math.min(94, Math.max(6, Math.round(cfg.xPct * 10) / 10)),
    yPct: Math.min(92, Math.max(12, Math.round(cfg.yPct * 10) / 10)),
    scale: Math.min(1.4, Math.max(0.7, Math.round(cfg.scale * 100) / 100)),
    opacity: Math.min(1.0, Math.max(0.3, Math.round(cfg.opacity * 100) / 100)),
  };
}

export function getTouchLayoutPreset(preset: TouchPresetId): TouchHudLayout {
  if (preset === 'claw3') {
    return {
      preset: 'claw3',
      visibility: 'auto',
      dynamicImmersionHud: true,
      cameraSensitivity: 1.15,
      leftHanded: false,
      controls: {
        joystick: { id: 'joystick', label: 'Move Stick', xPct: 12, yPct: 75, scale: 0.96, opacity: 0.82, visible: true },
        leftFire: { id: 'leftFire', label: 'Claw Fire', xPct: 24, yPct: 48, scale: 1.05, opacity: 0.9, visible: true },
        fire: { id: 'fire', label: 'Fire', xPct: 87, yPct: 74, scale: 1.0, opacity: 0.85, visible: true },
        ads: { id: 'ads', label: 'ADS Scope', xPct: 89, yPct: 46, scale: 0.96, opacity: 0.85, visible: true },
        reload: { id: 'reload', label: 'Reload', xPct: 76, yPct: 83, scale: 0.9, opacity: 0.82, visible: true },
        jump: { id: 'jump', label: 'Jump', xPct: 78, yPct: 60, scale: 0.92, opacity: 0.82, visible: true },
        crouch: { id: 'crouch', label: 'Crouch', xPct: 68, yPct: 74, scale: 0.88, opacity: 0.8, visible: true },
        camera: { id: 'camera', label: 'FPP / TPP', xPct: 77, yPct: 36, scale: 0.84, opacity: 0.82, visible: true },
        weapons: { id: 'weapons', label: 'Weapons', xPct: 46, yPct: 89, scale: 0.9, opacity: 0.88, visible: true },
      },
    };
  }

  if (preset === 'claw4') {
    return {
      preset: 'claw4',
      visibility: 'auto',
      dynamicImmersionHud: true,
      cameraSensitivity: 1.3,
      leftHanded: false,
      controls: {
        joystick: { id: 'joystick', label: 'Move Stick', xPct: 12, yPct: 75, scale: 0.94, opacity: 0.8, visible: true },
        leftFire: { id: 'leftFire', label: 'Claw Fire', xPct: 24, yPct: 44, scale: 1.08, opacity: 0.92, visible: true },
        fire: { id: 'fire', label: 'Fire', xPct: 87, yPct: 77, scale: 0.9, opacity: 0.76, visible: true },
        ads: { id: 'ads', label: 'ADS Scope', xPct: 88, yPct: 36, scale: 1.05, opacity: 0.92, visible: true },
        reload: { id: 'reload', label: 'Reload', xPct: 76, yPct: 83, scale: 0.9, opacity: 0.84, visible: true },
        jump: { id: 'jump', label: 'Jump', xPct: 88, yPct: 58, scale: 0.95, opacity: 0.86, visible: true },
        crouch: { id: 'crouch', label: 'Crouch', xPct: 77, yPct: 65, scale: 0.9, opacity: 0.84, visible: true },
        camera: { id: 'camera', label: 'FPP / TPP', xPct: 76, yPct: 36, scale: 0.84, opacity: 0.82, visible: true },
        weapons: { id: 'weapons', label: 'Weapons', xPct: 46, yPct: 89, scale: 0.9, opacity: 0.88, visible: true },
      },
    };
  }

  // Default: 2-Finger Thumb Ergonomic Layout
  return {
    preset: 'thumb2',
    visibility: 'auto',
    dynamicImmersionHud: true,
    cameraSensitivity: 1.0,
    leftHanded: false,
    controls: {
      joystick: { id: 'joystick', label: 'Move Stick', xPct: 12, yPct: 74, scale: 0.96, opacity: 0.84, visible: true },
      leftFire: { id: 'leftFire', label: 'Left Fire', xPct: 24, yPct: 54, scale: 0.86, opacity: 0.78, visible: true },
      fire: { id: 'fire', label: 'Fire', xPct: 87, yPct: 72, scale: 1.06, opacity: 0.92, visible: true },
      ads: { id: 'ads', label: 'ADS Scope', xPct: 89, yPct: 46, scale: 0.92, opacity: 0.86, visible: true },
      reload: { id: 'reload', label: 'Reload', xPct: 75, yPct: 83, scale: 0.88, opacity: 0.84, visible: true },
      jump: { id: 'jump', label: 'Jump', xPct: 77, yPct: 59, scale: 0.9, opacity: 0.84, visible: true },
      crouch: { id: 'crouch', label: 'Crouch', xPct: 67, yPct: 73, scale: 0.86, opacity: 0.82, visible: true },
      camera: { id: 'camera', label: 'FPP / TPP', xPct: 77, yPct: 36, scale: 0.82, opacity: 0.84, visible: true },
      weapons: { id: 'weapons', label: 'Weapons', xPct: 46, yPct: 89, scale: 0.88, opacity: 0.9, visible: true },
    },
  };
}

export function updateTouchControl(
  layout: TouchHudLayout,
  id: TouchControlId,
  patch: Partial<TouchControlConfig>,
): TouchHudLayout {
  const updated = clampTouchControl({
    ...layout.controls[id],
    ...patch,
    id,
  });
  return {
    ...layout,
    controls: {
      ...layout.controls,
      [id]: updated,
    },
  };
}

export function loadTouchHudLayout(): TouchHudLayout {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getTouchLayoutPreset('thumb2');
    const parsed = JSON.parse(raw) as Partial<TouchHudLayout>;
    const fallback = getTouchLayoutPreset(parsed.preset ?? 'thumb2');
    const mergedControls = { ...fallback.controls };
    if (parsed.controls) {
      (Object.keys(fallback.controls) as TouchControlId[]).forEach((key) => {
        if (parsed.controls?.[key]) {
          mergedControls[key] = clampTouchControl({
            ...fallback.controls[key],
            ...parsed.controls[key],
            id: key,
          });
        }
      });
    }
    return {
      preset: parsed.preset ?? fallback.preset,
      visibility: parsed.visibility ?? fallback.visibility,
      dynamicImmersionHud:
        typeof parsed.dynamicImmersionHud === 'boolean'
          ? parsed.dynamicImmersionHud
          : fallback.dynamicImmersionHud,
      cameraSensitivity:
        typeof parsed.cameraSensitivity === 'number'
          ? Math.min(2.0, Math.max(0.4, parsed.cameraSensitivity))
          : fallback.cameraSensitivity,
      leftHanded: Boolean(parsed.leftHanded),
      controls: mergedControls,
    };
  } catch {
    return getTouchLayoutPreset('thumb2');
  }
}

export function saveTouchHudLayout(layout: TouchHudLayout): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  } catch {
    // Ignore storage quota errors
  }
}

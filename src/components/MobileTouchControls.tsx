import React, { useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Crosshair,
  RotateCw,
  Target,
} from 'lucide-react';
import type { TouchInputBridge } from '../game/ThreeGameEngine';
import type { HudSnapshot, TouchHudLayout, WeaponId } from '../game/types';
import { WEAPON_ORDER, WEAPON_SPECS } from '../game/weapons';

interface MobileTouchControlsProps {
  layout: TouchHudLayout;
  hud: HudSnapshot;
  onUpdateTouch: (patch: Partial<TouchInputBridge>) => void;
  onLookDelta: (dx: number, dy: number) => void;
  onToggleCamera: () => void;
  onSwitchWeapon: (weaponId: WeaponId) => void;
}

export const MobileTouchControls: React.FC<MobileTouchControlsProps> = ({
  layout,
  hud,
  onUpdateTouch,
  onLookDelta,
  onToggleCamera,
  onSwitchWeapon,
}) => {
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [sprintLocked, setSprintLocked] = useState(false);
  const [crouchActive, setCrouchActive] = useState(false);
  const [adsActive, setAdsActive] = useState(false);

  const stickPointerId = useRef<number | null>(null);
  const stickOrigin = useRef({ x: 0, y: 0 });
  const camPointerId = useRef<number | null>(null);
  const camLast = useRef({ x: 0, y: 0 });

  const c = layout.controls;
  const maxStickRadius = 46 * c.joystick.scale;

  const mirrorX = (pct: number) => (layout.leftHanded ? 100 - pct : pct);

  // Virtual Joystick Handlers
  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    stickPointerId.current = e.pointerId;
    const rect = e.currentTarget.getBoundingClientRect();
    stickOrigin.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    updateStick(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stickPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    stickPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setSprintLocked(false);
    onUpdateTouch({ moveX: 0, moveZ: 0, sprint: false });
  };

  const updateStick = (clientX: number, clientY: number) => {
    const dx = clientX - stickOrigin.current.x;
    const dy = clientY - stickOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, maxStickRadius);
    const angle = Math.atan2(dy, dx);
    const ox = Math.cos(angle) * clampedDist;
    const oy = Math.sin(angle) * clampedDist;

    setKnobOffset({ x: ox, y: oy });
    const normX = ox / maxStickRadius;
    const normZ = -oy / maxStickRadius; // Up is forward (+Z input)
    const sprint = normZ > 0.82 && Math.abs(normX) < 0.45;
    setSprintLocked(sprint);
    onUpdateTouch({ moveX: normX, moveZ: normZ, sprint });
  };

  // Dynamic Camera Control Zone (open right-half swipe zone)
  const handleCamDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (camPointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    camPointerId.current = e.pointerId;
    camLast.current = { x: e.clientX, y: e.clientY };
  };

  const handleCamMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (camPointerId.current !== e.pointerId) return;
    const dx = (e.clientX - camLast.current.x) * layout.cameraSensitivity;
    const dy = (e.clientY - camLast.current.y) * layout.cameraSensitivity;
    camLast.current = { x: e.clientX, y: e.clientY };
    onLookDelta(dx, dy);
  };

  const handleCamUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (camPointerId.current !== e.pointerId) return;
    camPointerId.current = null;
  };

  const activeSpec = WEAPON_SPECS[hud.activeWeapon];
  const activeState = hud.weapons[hud.activeWeapon];

  return (
    <div
      className="fixed inset-0 z-25 pointer-events-none select-none touch-none"
      data-testid="mobile-touch-controls"
    >
      {/* Dynamic Camera Control Zone (right half on standard, left half on left-handed) */}
      <div
        onPointerDown={handleCamDown}
        onPointerMove={handleCamMove}
        onPointerUp={handleCamUp}
        onPointerCancel={handleCamUp}
        aria-label="Dynamic Camera Aim Zone"
        className={`fixed top-14 bottom-0 pointer-events-auto ${
          layout.leftHanded ? 'left-0 right-1/2' : 'left-1/2 right-0'
        }`}
      />

      {/* 1. Virtual Movement Joystick */}
      {c.joystick.visible && (
        <div
          onPointerDown={handleStickDown}
          onPointerMove={handleStickMove}
          onPointerUp={handleStickUp}
          onPointerCancel={handleStickUp}
          aria-label="Virtual Movement Joystick"
          className="fixed -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#D8C7AE]/40 bg-[#0D131B]/55 pointer-events-auto flex items-center justify-center touch-none"
          style={{
            left: `${mirrorX(c.joystick.xPct)}%`,
            top: `${c.joystick.yPct}%`,
            width: Math.round(118 * c.joystick.scale),
            height: Math.round(118 * c.joystick.scale),
            opacity: c.joystick.opacity,
          }}
        >
          {/* Sprint Lock cue at top of stick */}
          <div
            className={`absolute -top-5 text-[9px] font-display font-bold tracking-wider uppercase ${
              sprintLocked ? 'text-[#E87A24]' : 'text-[#D8C7AE]/60'
            }`}
          >
            Sprint
          </div>
          {/* Movable thumb puck */}
          <div
            className="rounded-full border border-[#F2EFE9]/60 bg-[#E87A24]/85 shadow-md pointer-events-none"
            style={{
              width: Math.round(44 * c.joystick.scale),
              height: Math.round(44 * c.joystick.scale),
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>
      )}

      {/* 2. Primary Right Fire Button */}
      {c.fire.visible && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Fire Weapon"
          onPointerDown={(e) => {
            e.stopPropagation();
            onUpdateTouch({ firing: true });
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            onUpdateTouch({ firing: false });
          }}
          onPointerLeave={() => onUpdateTouch({ firing: false })}
          onPointerCancel={() => onUpdateTouch({ firing: false })}
          className="fixed -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#E87A24]/90 active:scale-95 border-2 border-[#FFF1E0]/75 text-[#0B0F14] pointer-events-auto flex flex-col items-center justify-center shadow-lg cursor-pointer touch-none"
          style={{
            left: `${mirrorX(c.fire.xPct)}%`,
            top: `${c.fire.yPct}%`,
            width: Math.round(74 * c.fire.scale),
            height: Math.round(74 * c.fire.scale),
            opacity: c.fire.opacity,
          }}
        >
          <Crosshair className="w-7 h-7" aria-hidden="true" />
        </button>
      )}

      {/* 3. Secondary Claw / Left Fire Button */}
      {c.leftFire.visible && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Secondary Fire Trigger"
          onPointerDown={(e) => {
            e.stopPropagation();
            onUpdateTouch({ firing: true });
          }}
          onPointerUp={(e) => {
            e.stopPropagation();
            onUpdateTouch({ firing: false });
          }}
          onPointerLeave={() => onUpdateTouch({ firing: false })}
          onPointerCancel={() => onUpdateTouch({ firing: false })}
          className="fixed -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1B2430]/88 active:bg-[#E87A24] border border-[#E87A24]/80 text-[#F2EFE9] pointer-events-auto flex items-center justify-center cursor-pointer touch-none"
          style={{
            left: `${mirrorX(c.leftFire.xPct)}%`,
            top: `${c.leftFire.yPct}%`,
            width: Math.round(56 * c.leftFire.scale),
            height: Math.round(56 * c.leftFire.scale),
            opacity: c.leftFire.opacity,
          }}
        >
          <Crosshair className="w-5 h-5" aria-hidden="true" />
        </button>
      )}

      {/* 4. ADS / Scope Toggle Button */}
      {c.ads.visible && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle Aim Down Sights"
          onPointerDown={(e) => {
            e.stopPropagation();
            const next = !adsActive;
            setAdsActive(next);
            onUpdateTouch({ ads: next });
          }}
          className={`fixed -translate-x-1/2 -translate-y-1/2 rounded-full border pointer-events-auto flex flex-col items-center justify-center cursor-pointer touch-none ${
            adsActive
              ? 'bg-[#E87A24] border-[#FFF1E0] text-[#0B0F14]'
              : 'bg-[#0D131B]/85 border-[#D8C7AE]/45 text-[#F2EFE9]'
          }`}
          style={{
            left: `${mirrorX(c.ads.xPct)}%`,
            top: `${c.ads.yPct}%`,
            width: Math.round(56 * c.ads.scale),
            height: Math.round(56 * c.ads.scale),
            opacity: c.ads.opacity,
          }}
        >
          <Target className="w-5 h-5" aria-hidden="true" />
          <span className="text-[9px] font-display font-bold leading-none mt-0.5">ADS</span>
        </button>
      )}

      {/* 5. Reload Button */}
      {c.reload.visible && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Reload Weapon"
          onPointerDown={(e) => {
            e.stopPropagation();
            onUpdateTouch({ reloadQueued: true });
          }}
          className="fixed -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0D131B]/85 active:bg-[#E87A24] border border-[#D8C7AE]/45 text-[#F2EFE9] pointer-events-auto flex flex-col items-center justify-center cursor-pointer touch-none"
          style={{
            left: `${mirrorX(c.reload.xPct)}%`,
            top: `${c.reload.yPct}%`,
            width: Math.round(50 * c.reload.scale),
            height: Math.round(50 * c.reload.scale),
            opacity: c.reload.opacity,
          }}
        >
          <RotateCw className="w-4 h-4" aria-hidden="true" />
          <span className="text-[8px] font-mono-tabular font-bold mt-0.5">{activeState.ammoInMag}</span>
        </button>
      )}

      {/* 6. Jump Button */}
      {c.jump.visible && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Jump"
          onPointerDown={(e) => {
            e.stopPropagation();
            onUpdateTouch({ jumpQueued: true });
          }}
          className="fixed -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0D131B]/85 active:bg-[#E87A24] border border-[#D8C7AE]/45 text-[#F2EFE9] pointer-events-auto flex flex-col items-center justify-center cursor-pointer touch-none"
          style={{
            left: `${mirrorX(c.jump.xPct)}%`,
            top: `${c.jump.yPct}%`,
            width: Math.round(50 * c.jump.scale),
            height: Math.round(50 * c.jump.scale),
            opacity: c.jump.opacity,
          }}
        >
          <ChevronUp className="w-5 h-5" aria-hidden="true" />
        </button>
      )}

      {/* 7. Crouch Button */}
      {c.crouch.visible && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Toggle Crouch"
          onPointerDown={(e) => {
            e.stopPropagation();
            const next = !crouchActive;
            setCrouchActive(next);
            onUpdateTouch({ crouching: next });
          }}
          className={`fixed -translate-x-1/2 -translate-y-1/2 rounded-full border pointer-events-auto flex items-center justify-center cursor-pointer touch-none ${
            crouchActive
              ? 'bg-[#E87A24] border-[#FFF1E0] text-[#0B0F14]'
              : 'bg-[#0D131B]/85 border-[#D8C7AE]/45 text-[#F2EFE9]'
          }`}
          style={{
            left: `${mirrorX(c.crouch.xPct)}%`,
            top: `${c.crouch.yPct}%`,
            width: Math.round(48 * c.crouch.scale),
            height: Math.round(48 * c.crouch.scale),
            opacity: c.crouch.opacity,
          }}
        >
          <ChevronDown className="w-5 h-5" aria-hidden="true" />
        </button>
      )}

      {/* 8. FPP / TPP Camera Switch Button */}
      {c.camera.visible && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Switch First-Person and Third-Person Camera"
          onPointerDown={(e) => {
            e.stopPropagation();
            onToggleCamera();
          }}
          className="fixed -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#0D131B]/88 border border-[#E87A24]/60 text-[#F2EFE9] pointer-events-auto flex flex-col items-center justify-center cursor-pointer touch-none"
          style={{
            left: `${mirrorX(c.camera.xPct)}%`,
            top: `${c.camera.yPct}%`,
            width: Math.round(50 * c.camera.scale),
            height: Math.round(50 * c.camera.scale),
            opacity: c.camera.opacity,
          }}
        >
          <Camera className="w-3.5 h-3.5 text-[#E87A24]" aria-hidden="true" />
          <span className="text-[9px] font-mono-tabular font-bold leading-none mt-0.5">
            {hud.cameraMode.toUpperCase()}
          </span>
        </button>
      )}

      {/* 9. Bottom Modular Weapon Switch Bar */}
      {c.weapons.visible && (
        <div
          className="fixed flex items-center gap-1.5 px-2 py-1.5 rounded-lg bg-[#0D131B]/90 border border-[#D8C7AE]/22 pointer-events-auto touch-none"
          style={{
            left: `${c.weapons.xPct}%`,
            top: `${c.weapons.yPct}%`,
            transform: `translate(-50%, -50%) scale(${c.weapons.scale})`,
            opacity: c.weapons.opacity,
          }}
        >
          {WEAPON_ORDER.map((wId) => {
            const spec = WEAPON_SPECS[wId];
            const runtime = hud.weapons[wId];
            const active = hud.activeWeapon === wId;
            return (
              <button
                key={wId}
                type="button"
                tabIndex={-1}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSwitchWeapon(wId);
                }}
                className={`px-2 py-1 rounded text-left cursor-pointer border transition-colors ${
                  active
                    ? 'bg-[#E87A24] border-[#E87A24] text-[#0B0F14]'
                    : 'bg-[#151D28] border-[#D8C7AE]/15 text-[#E8E2D8]'
                }`}
              >
                <div className="font-mono-tabular text-[10px] font-bold leading-tight whitespace-nowrap">
                  {spec.code}
                </div>
                <div className={`font-mono-tabular text-[9px] leading-tight ${active ? 'text-[#0B0F14]/80' : 'text-[#A8A196]'}`}>
                  {runtime.ammoInMag}/{runtime.reserveAmmo}
                </div>
              </button>
            );
          })}
          <div className="hidden sm:block pl-1.5 border-l border-[#D8C7AE]/15 text-[10px] text-[#C6B9A5] whitespace-nowrap">
            {activeSpec.caliber}
          </div>
        </div>
      )}
    </div>
  );
};

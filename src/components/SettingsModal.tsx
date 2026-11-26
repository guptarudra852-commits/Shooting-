import React, { useRef, useState } from 'react';
import {
  Cpu,
  Layers,
  RotateCcw,
  Sliders,
  Smartphone,
  X,
} from 'lucide-react';
import {
  applyGraphicsPreset,
  estimateAndroidPerformance,
  getUE5ScalabilityProfile,
  updateGraphicsSetting,
} from '../game/graphicsConfig';
import { getTouchLayoutPreset, updateTouchControl } from '../game/touchLayout';
import type {
  AntiAliasingMode,
  FrameRateCap,
  GraphicsPresetId,
  GraphicsSettings,
  ShadowQuality,
  TextureResolution,
  TouchControlId,
  TouchHudLayout,
  TouchPresetId,
  TouchVisibilityMode,
} from '../game/types';

interface SettingsModalProps {
  graphics: GraphicsSettings;
  touchLayout: TouchHudLayout;
  onChangeGraphics: (next: GraphicsSettings) => void;
  onChangeTouchLayout: (next: TouchHudLayout) => void;
  onClose: () => void;
}

type SettingsTab = 'graphics' | 'touch' | 'ue5_architecture';
type PreviewAspect = '16:9' | '20:9' | '4:3';

const PRESET_LIST: Array<{ id: Exclude<GraphicsPresetId, 'custom'>; label: string; desc: string }> = [
  { id: 'low', label: 'Low', desc: 'Entry 4GB · 30 FPS' },
  { id: 'medium', label: 'Medium', desc: 'Balanced · 60 FPS' },
  { id: 'high', label: 'High', desc: 'Crisp · MSAA 2x' },
  { id: 'ultra', label: 'Ultra', desc: 'Flagship · 90 FPS' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  graphics,
  touchLayout,
  onChangeGraphics,
  onChangeTouchLayout,
  onClose,
}) => {
  const [tab, setTab] = useState<SettingsTab>('graphics');
  const [selectedControl, setSelectedControl] = useState<TouchControlId>('fire');
  const [previewAspect, setPreviewAspect] = useState<PreviewAspect>('20:9');
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragControlRef = useRef<TouchControlId | null>(null);

  const cvars = getUE5ScalabilityProfile(graphics);
  const perf = estimateAndroidPerformance(graphics);
  const selCfg = touchLayout.controls[selectedControl];

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragControlRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    const effectiveX = touchLayout.leftHanded ? 100 - xPct : xPct;
    onChangeTouchLayout(updateTouchControl(touchLayout, dragControlRef.current, { xPct: effectiveX, yPct }));
  };

  const handleStagePointerUp = () => {
    dragControlRef.current = null;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090D]/82 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Game Settings and UE5 Architecture"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-xl bg-[#111720] border border-[#D8C7AE]/24 shadow-2xl overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#D8C7AE]/15 bg-[#0D131B]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F2EFE9] tracking-wide">
              Settings & Technical Architecture
            </h2>
            <p className="text-xs text-[#A8A196]">
              Android Graphics Scalability · Modular Touch HUD · Unreal Engine 5.8 UMG Plan
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="w-9 h-9 rounded-lg bg-[#1A2330] hover:bg-[#243042] text-[#F2EFE9] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-5 py-2.5 border-b border-[#D8C7AE]/15 bg-[#111720] overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab('graphics')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
              tab === 'graphics'
                ? 'bg-[#E87A24] text-[#0B0F14]'
                : 'bg-[#17202C] text-[#D8C7AE] hover:bg-[#1E2A3A]'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Graphics & Performance</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('touch')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
              tab === 'touch'
                ? 'bg-[#E87A24] text-[#0B0F14]'
                : 'bg-[#17202C] text-[#D8C7AE] hover:bg-[#1E2A3A]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Touch Controls & HUD Layout</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('ue5_architecture')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors ${
              tab === 'ue5_architecture'
                ? 'bg-[#E87A24] text-[#0B0F14]'
                : 'bg-[#17202C] text-[#D8C7AE] hover:bg-[#1E2A3A]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>UE5 & UMG Architecture</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto tac-scroll p-5">
          {tab === 'graphics' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Columns: Preset + Individual Scalability Controls */}
              <div className="lg:col-span-2 flex flex-col gap-5">
                {/* Master Quality Presets */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[#D8C7AE]">Master Graphics Preset</span>
                    <span className="font-mono-tabular text-xs text-[#E87A24]">
                      Active: {graphics.preset.toUpperCase()}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PRESET_LIST.map((p) => {
                      const active = graphics.preset === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onChangeGraphics(applyGraphicsPreset(p.id))}
                          className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1E2A3A] border-[#E87A24] text-[#F2EFE9]'
                              : 'bg-[#161E29] border-[#D8C7AE]/14 text-[#B7B0A4] hover:border-[#D8C7AE]/40'
                          }`}
                        >
                          <div className="font-display text-sm font-bold">{p.label}</div>
                          <div className="text-[11px] text-[#9E978B] mt-0.5">{p.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Granular Android Scalability Settings */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Dynamic Shadows */}
                  <div className="p-3.5 rounded-lg bg-[#161E29] border border-[#D8C7AE]/14">
                    <div className="text-xs font-semibold text-[#F2EFE9] mb-2">Dynamic Shadows</div>
                    <div className="grid grid-cols-4 gap-1">
                      {(['off', 'low', 'medium', 'high'] as ShadowQuality[]).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onChangeGraphics(updateGraphicsSetting(graphics, 'shadows', val))}
                          className={`py-1.5 rounded text-xs font-medium capitalize cursor-pointer ${
                            graphics.shadows === val
                              ? 'bg-[#E87A24] text-[#0B0F14] font-bold'
                              : 'bg-[#0F151E] text-[#B7B0A4] hover:text-[#F2EFE9]'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Frame Rate Cap */}
                  <div className="p-3.5 rounded-lg bg-[#161E29] border border-[#D8C7AE]/14">
                    <div className="text-xs font-semibold text-[#F2EFE9] mb-2">Frame Rate Cap (Swappy)</div>
                    <div className="grid grid-cols-3 gap-1">
                      {([30, 60, 90] as FrameRateCap[]).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onChangeGraphics(updateGraphicsSetting(graphics, 'fpsCap', val))}
                          className={`py-1.5 rounded font-mono-tabular text-xs font-medium cursor-pointer ${
                            graphics.fpsCap === val
                              ? 'bg-[#E87A24] text-[#0B0F14] font-bold'
                              : 'bg-[#0F151E] text-[#B7B0A4] hover:text-[#F2EFE9]'
                          }`}
                        >
                          {val} FPS
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Texture Resolution */}
                  <div className="p-3.5 rounded-lg bg-[#161E29] border border-[#D8C7AE]/14">
                    <div className="text-xs font-semibold text-[#F2EFE9] mb-2">Texture Resolution (ASTC)</div>
                    <div className="grid grid-cols-4 gap-1">
                      {([256, 512, 1024, 2048] as TextureResolution[]).map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onChangeGraphics(updateGraphicsSetting(graphics, 'textureResolution', val))}
                          className={`py-1.5 rounded font-mono-tabular text-[11px] font-medium cursor-pointer ${
                            graphics.textureResolution === val
                              ? 'bg-[#E87A24] text-[#0B0F14] font-bold'
                              : 'bg-[#0F151E] text-[#B7B0A4] hover:text-[#F2EFE9]'
                          }`}
                        >
                          {val}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Anti-Aliasing */}
                  <div className="p-3.5 rounded-lg bg-[#161E29] border border-[#D8C7AE]/14">
                    <div className="text-xs font-semibold text-[#F2EFE9] mb-2">Anti-Aliasing</div>
                    <div className="grid grid-cols-4 gap-1">
                      {(
                        [
                          { id: 'off', label: 'Off' },
                          { id: 'fxaa', label: 'FXAA' },
                          { id: 'msaa2x', label: 'MSAA' },
                          { id: 'taa', label: 'TAA' },
                        ] as Array<{ id: AntiAliasingMode; label: string }>
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onChangeGraphics(updateGraphicsSetting(graphics, 'antiAliasing', opt.id))}
                          className={`py-1.5 rounded text-xs font-medium cursor-pointer ${
                            graphics.antiAliasing === opt.id
                              ? 'bg-[#E87A24] text-[#0B0F14] font-bold'
                              : 'bg-[#0F151E] text-[#B7B0A4] hover:text-[#F2EFE9]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Render Resolution Scale */}
                  <div className="p-3.5 rounded-lg bg-[#161E29] border border-[#D8C7AE]/14 sm:col-span-2">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-[#F2EFE9]">Dynamic Render Scale</span>
                      <span className="font-mono-tabular text-xs text-[#E87A24]">
                        {Math.round(graphics.renderScale * 100)}%
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[0.65, 0.8, 0.9, 1.0].map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => onChangeGraphics(updateGraphicsSetting(graphics, 'renderScale', val))}
                          className={`py-1.5 rounded font-mono-tabular text-xs font-medium cursor-pointer ${
                            Math.abs(graphics.renderScale - val) < 0.01
                              ? 'bg-[#E87A24] text-[#0B0F14] font-bold'
                              : 'bg-[#0F151E] text-[#B7B0A4] hover:text-[#F2EFE9]'
                          }`}
                        >
                          {Math.round(val * 100)}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Live Android Hardware Budget & Thermal Estimator */}
              <div className="p-4 rounded-lg bg-[#0D131B] border border-[#D8C7AE]/18 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-display font-bold text-[#E87A24] uppercase tracking-wider">
                    <Cpu className="w-4 h-4" aria-hidden="true" />
                    <span>Android Hardware Target</span>
                  </div>
                  <div className="mt-3 text-sm font-semibold text-[#F2EFE9]">{perf.targetTier}</div>
                  <div className="text-xs text-[#A8A196] mt-0.5">{perf.exampleSoC}</div>

                  <div className="mt-4 space-y-2.5 text-xs">
                    <div className="flex justify-between py-1.5 border-b border-[#D8C7AE]/10">
                      <span className="text-[#A8A196]">Frame Time Budget</span>
                      <span className="font-mono-tabular font-semibold text-[#F2EFE9]">{perf.frameBudgetMs} ms</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#D8C7AE]/10">
                      <span className="text-[#A8A196]">Est. VRAM Footprint</span>
                      <span className="font-mono-tabular font-semibold text-[#F2EFE9]">{perf.estimatedVramMb} MB</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-[#D8C7AE]/10">
                      <span className="text-[#A8A196]">Mobile Draw Call Cap</span>
                      <span className="font-mono-tabular font-semibold text-[#F2EFE9]">{perf.drawCallBudget}</span>
                    </div>
                    <div className="flex justify-between py-1.5">
                      <span className="text-[#A8A196]">Thermal Profile</span>
                      <span
                        className={`font-semibold ${
                          perf.thermalProfile === 'Cool'
                            ? 'text-[#2B9E6B]'
                            : perf.thermalProfile === 'Balanced'
                              ? 'text-[#43BCCD]'
                              : perf.thermalProfile === 'Warm'
                                ? 'text-[#F2B84B]'
                                : 'text-[#EF4444]'
                        }`}
                      >
                        {perf.thermalProfile}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-[#9E978B] leading-relaxed pt-3 border-t border-[#D8C7AE]/12">
                  All changes apply immediately to the live 3D engine (shadow resolution, anisotropy, render scale, fog distance, and frame rate pacer).
                </div>
              </div>
            </div>
          )}

          {tab === 'touch' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Left 2 Columns: Interactive Drag-and-Drop Android HUD Layout Stage */}
              <div className="lg:col-span-2 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { id: 'thumb2', label: '2-Finger Thumb' },
                        { id: 'claw3', label: '3-Finger Claw' },
                        { id: 'claw4', label: '4-Finger Claw' },
                      ] as Array<{ id: TouchPresetId; label: string }>
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          onChangeTouchLayout({
                            ...getTouchLayoutPreset(p.id),
                            visibility: touchLayout.visibility,
                            dynamicImmersionHud: touchLayout.dynamicImmersionHud,
                            leftHanded: touchLayout.leftHanded,
                          })
                        }
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                          touchLayout.preset === p.id
                            ? 'bg-[#E87A24] text-[#0B0F14]'
                            : 'bg-[#161E29] text-[#D8C7AE] hover:bg-[#1E2A3A]'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  {/* Android Screen Resolution / Aspect Ratio Preview Switcher */}
                  <div className="flex items-center gap-1 bg-[#0D131B] p-1 rounded-md border border-[#D8C7AE]/15">
                    {(['16:9', '20:9', '4:3'] as PreviewAspect[]).map((asp) => (
                      <button
                        key={asp}
                        type="button"
                        onClick={() => setPreviewAspect(asp)}
                        className={`px-2 py-1 rounded text-[11px] font-mono-tabular cursor-pointer ${
                          previewAspect === asp ? 'bg-[#1E2A3A] text-[#E87A24] font-bold' : 'text-[#A8A196]'
                        }`}
                      >
                        {asp}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Interactive Drag Stage */}
                <div className="flex justify-center bg-[#090D12] rounded-lg border border-[#D8C7AE]/18 p-3">
                  <div
                    ref={stageRef}
                    onPointerMove={handleStagePointerMove}
                    onPointerUp={handleStagePointerUp}
                    onPointerLeave={handleStagePointerUp}
                    className="relative w-full bg-[#151E29] rounded-lg border border-[#D8C7AE]/28 overflow-hidden select-none touch-none"
                    style={{
                      aspectRatio: previewAspect === '20:9' ? '20 / 9' : previewAspect === '4:3' ? '4 / 3' : '16 / 9',
                      maxHeight: '340px',
                    }}
                  >
                    {/* Visual Safe-Zone & Dynamic Camera Zone indicator */}
                    <div
                      className={`absolute top-0 bottom-0 border-dashed border-[#43BCCD]/30 pointer-events-none flex items-start justify-center pt-2 ${
                        touchLayout.leftHanded
                          ? 'left-0 right-1/2 border-r'
                          : 'left-1/2 right-0 border-l'
                      }`}
                    >
                      <span className="text-[10px] font-mono-tabular text-[#43BCCD]/75">
                        Dynamic Camera Swipe Zone
                      </span>
                    </div>

                    {/* Center Reticle reference */}
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full border border-[#E87A24]/50 pointer-events-none" />

                    {/* Draggable Touch Controls */}
                    {(Object.keys(touchLayout.controls) as TouchControlId[]).map((id) => {
                      const cfg = touchLayout.controls[id];
                      const isSel = selectedControl === id;
                      const displayX = touchLayout.leftHanded ? 100 - cfg.xPct : cfg.xPct;
                      return (
                        <button
                          key={id}
                          type="button"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setSelectedControl(id);
                            dragControlRef.current = id;
                          }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border text-[10px] font-display font-bold flex items-center justify-center cursor-grab active:cursor-grabbing ${
                            isSel
                              ? 'bg-[#E87A24] border-[#FFFFFF] text-[#0B0F14] z-10'
                              : cfg.visible
                                ? 'bg-[#0D131B]/90 border-[#D8C7AE]/50 text-[#F2EFE9]'
                                : 'bg-[#0D131B]/40 border-dashed border-[#D8C7AE]/25 text-[#A8A196]/60'
                          }`}
                          style={{
                            left: `${displayX}%`,
                            top: `${cfg.yPct}%`,
                            width: id === 'joystick' ? 62 * cfg.scale : id === 'weapons' ? 88 * cfg.scale : 42 * cfg.scale,
                            height: id === 'joystick' ? 62 * cfg.scale : id === 'weapons' ? 28 * cfg.scale : 42 * cfg.scale,
                            borderRadius: id === 'weapons' ? 8 : 999,
                            opacity: cfg.visible ? cfg.opacity : 0.35,
                          }}
                        >
                          <span className="truncate px-1">{cfg.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="text-[11px] text-[#A8A196]">
                  Drag any button above to customize its Android screen anchor. Positions normalize cleanly across 16:9, 20:9, and foldable displays.
                </div>
              </div>

              {/* Right Column: Selected Button Inspector + Global Touch Options */}
              <div className="p-4 rounded-lg bg-[#0D131B] border border-[#D8C7AE]/18 flex flex-col gap-4">
                <div>
                  <div className="text-xs font-display font-bold text-[#E87A24] uppercase">
                    Selected: {selCfg.label}
                  </div>
                  <div className="text-[11px] font-mono-tabular text-[#A8A196] mt-0.5">
                    Anchor X {selCfg.xPct}% · Y {selCfg.yPct}%
                  </div>

                  <div className="mt-3 space-y-3">
                    <label className="block">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[#D8C7AE]">Button Scale</span>
                        <span className="font-mono-tabular text-[#F2EFE9]">{Math.round(selCfg.scale * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.7}
                        max={1.4}
                        step={0.05}
                        value={selCfg.scale}
                        onChange={(e) =>
                          onChangeTouchLayout(
                            updateTouchControl(touchLayout, selectedControl, { scale: Number(e.target.value) }),
                          )
                        }
                        className="w-full accent-[#E87A24]"
                      />
                    </label>

                    <label className="block">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[#D8C7AE]">Opacity</span>
                        <span className="font-mono-tabular text-[#F2EFE9]">{Math.round(selCfg.opacity * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min={0.3}
                        max={1.0}
                        step={0.05}
                        value={selCfg.opacity}
                        onChange={(e) =>
                          onChangeTouchLayout(
                            updateTouchControl(touchLayout, selectedControl, { opacity: Number(e.target.value) }),
                          )
                        }
                        className="w-full accent-[#E87A24]"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        onChangeTouchLayout(
                          updateTouchControl(touchLayout, selectedControl, { visible: !selCfg.visible }),
                        )
                      }
                      className="w-full py-2 rounded-md bg-[#17202C] hover:bg-[#1F2B3B] border border-[#D8C7AE]/18 text-xs font-medium text-[#F2EFE9] cursor-pointer"
                    >
                      {selCfg.visible ? 'Hide This Control' : 'Show This Control'}
                    </button>
                  </div>
                </div>

                <div className="border-t border-[#D8C7AE]/14 pt-3 space-y-3">
                  <div>
                    <div className="text-xs font-semibold text-[#F2EFE9] mb-1.5">Touch Overlay Visibility</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['auto', 'always', 'off'] as TouchVisibilityMode[]).map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => onChangeTouchLayout({ ...touchLayout, visibility: v })}
                          className={`py-1.5 rounded text-xs capitalize cursor-pointer ${
                            touchLayout.visibility === v
                              ? 'bg-[#E87A24] text-[#0B0F14] font-bold'
                              : 'bg-[#161E29] text-[#B7B0A4]'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center justify-between gap-2 text-xs text-[#E8E2D8] cursor-pointer">
                    <span>Dynamic Immersion Auto-Hide HUD</span>
                    <input
                      type="checkbox"
                      checked={touchLayout.dynamicImmersionHud}
                      onChange={(e) =>
                        onChangeTouchLayout({ ...touchLayout, dynamicImmersionHud: e.target.checked })
                      }
                      className="accent-[#E87A24] w-4 h-4"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 text-xs text-[#E8E2D8] cursor-pointer">
                    <span>Left-Handed Mirror Layout</span>
                    <input
                      type="checkbox"
                      checked={touchLayout.leftHanded}
                      onChange={(e) => onChangeTouchLayout({ ...touchLayout, leftHanded: e.target.checked })}
                      className="accent-[#E87A24] w-4 h-4"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => onChangeTouchLayout(getTouchLayoutPreset('thumb2'))}
                    className="w-full py-2 rounded-md bg-[#161E29] hover:bg-[#1E2A3A] text-xs text-[#D8C7AE] flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset Layout to Default</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'ue5_architecture' && (
            <div className="space-y-6">
              {/* Live UE5 Scalability.ini & UGameUserSettings CVar Mapping */}
              <div>
                <h3 className="font-display text-base font-bold text-[#F2EFE9]">
                  1. Unreal Engine 5.8 Mobile Graphics Scalability (`UGameUserSettings` + `Scalability.ini`)
                </h3>
                <p className="text-xs text-[#A8A196] mt-0.5">
                  Live CVar bindings reflecting your active <strong className="text-[#E87A24]">{graphics.preset.toUpperCase()}</strong> profile for Android Vulkan / OpenGL ES 3.2 Forward Renderer.
                </p>
                <div className="mt-3 overflow-x-auto rounded-lg border border-[#D8C7AE]/16">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#0D131B] text-[#C6B9A5] border-b border-[#D8C7AE]/15">
                        <th className="py-2.5 px-3 font-semibold">UE5 Console Variable</th>
                        <th className="py-2.5 px-3 font-semibold">Live Value</th>
                        <th className="py-2.5 px-3 font-semibold">System</th>
                        <th className="py-2.5 px-3 font-semibold">Android Optimization Role</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cvars.map((row) => (
                        <tr key={row.cvar} className="border-b border-[#D8C7AE]/10 bg-[#141C27]">
                          <td className="py-2 px-3 font-mono-tabular text-[#E87A24]">{row.cvar}</td>
                          <td className="py-2 px-3 font-mono-tabular font-bold text-[#F2EFE9]">{row.value}</td>
                          <td className="py-2 px-3 text-[#D8C7AE]">{row.category}</td>
                          <td className="py-2 px-3 text-[#A8A196]">{row.purpose}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* UMG UI Architecture & Dynamic Immersion HUD Blueprint */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg bg-[#161E29] border border-[#D8C7AE]/16">
                  <h3 className="font-display text-sm font-bold text-[#F2EFE9]">
                    2. UMG Clean-Premium Modular HUD (`WBP_HUD_Root`)
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-[#C6B9A5] leading-relaxed">
                    <li><strong className="text-[#F2EFE9]">USafeZone + UScaleBox:</strong> Protects Android punch-hole notches & rounded corners across 16:9, 20:9, and foldable aspect ratios using a custom DPI curve.</li>
                    <li><strong className="text-[#F2EFE9]">Dynamic Cinematic Immersion:</strong> Event-driven `UCombatHudSubsystem` keeps `WBP_Reticle` active while smoothly fading `WBP_Minimap`, `WBP_KillFeed`, and secondary slots after 4s out of combat.</li>
                    <li><strong className="text-[#F2EFE9]">Perspective-Adaptive Bindings:</strong> `ACameraManager` broadcasts `OnCameraModeChanged(FPP/TPP)` so reticle style, visor corners, and scope masks adapt seamlessly.</li>
                    <li><strong className="text-[#F2EFE9]">Enhanced Input Mapping:</strong> Layered `UInputMappingContext` (`IMC_TouchVirtual`, `IMC_Gamepad`, `IMC_KBM`) binds virtual stick & touch swipe deltas to identical Gameplay Actions.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-lg bg-[#161E29] border border-[#D8C7AE]/16">
                  <h3 className="font-display text-sm font-bold text-[#F2EFE9]">
                    3. Solo Dev GDD Project Structure & Milestones
                  </h3>
                  <div className="mt-2.5 font-mono-tabular text-[11px] text-[#C6B9A5] bg-[#0D131B] p-3 rounded border border-[#D8C7AE]/12 leading-relaxed">
                    <div>OperationBharat/</div>
                    <div>├── Source/OperationBharat/ (Core, Characters, Camera, UI, Online)</div>
                    <div>├── Content/Maps/ (BHARAT-01 Himalaya, BHARAT-03 Desert)</div>
                    <div>├── Content/UI/ (WBP_MainMenu, WBP_HUD_Root, WBP_TouchLayer)</div>
                    <div>└── Config/DefaultDeviceProfiles.ini (Low/Med/High/Ultra)</div>
                  </div>
                  <div className="mt-2.5 text-xs text-[#A8A196]">
                    <strong className="text-[#E87A24]">Phased Rollout:</strong> MVP 0.1 Offline Core → MVP 0.2 Two-Client Dedicated Server Test → 0.5 Closed Beta (3 Modes + Store/Cosmetics) → 1.0 Play Store AAB Release.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

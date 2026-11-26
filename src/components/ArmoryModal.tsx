import React from 'react';
import { Check, Crosshair, Shield, X } from 'lucide-react';
import type { OperatorFinishId, WeaponId } from '../game/types';
import { WEAPON_ORDER, WEAPON_SPECS } from '../game/weapons';

interface ArmoryModalProps {
  selectedWeapon: WeaponId;
  selectedFinish: OperatorFinishId;
  onSelectWeapon: (id: WeaponId) => void;
  onSelectFinish: (finish: OperatorFinishId) => void;
  onClose: () => void;
}

const FINISHES: Array<{ id: OperatorFinishId; name: string; swatch: string; desc: string }> = [
  { id: 'garuda_olive', name: 'Garuda Tactical Olive', swatch: '#3B4839', desc: 'Para SF forest & alpine cam' },
  { id: 'thar_sandstone', name: 'Thar Desert Sandstone', swatch: '#9C8262', desc: 'Rajasthan arid sector camo' },
  { id: 'night_basalt', name: 'MARCOS Night Basalt', swatch: '#1E2530', desc: 'Stealth coastal & urban matte' },
];

export const ArmoryModal: React.FC<ArmoryModalProps> = ({
  selectedWeapon,
  selectedFinish,
  onSelectWeapon,
  onSelectFinish,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090D]/82 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Real-World Tactical Armory"
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl bg-[#111720] border border-[#D8C7AE]/24 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D8C7AE]/15 bg-[#0D131B]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F2EFE9] tracking-wide">
              Real-World Tactical Armory
            </h2>
            <p className="text-xs text-[#A8A196]">
              Multi-part 3D Firearm Models · Authentic Ballistics · All 4 Weapons Deploy in Your Kit
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Armory"
            className="w-9 h-9 rounded-lg bg-[#1A2330] hover:bg-[#243042] text-[#F2EFE9] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto tac-scroll p-5 space-y-6">
          {/* 4 Real Firearms Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {WEAPON_ORDER.map((id, idx) => {
              const spec = WEAPON_SPECS[id];
              const active = selectedWeapon === id;
              const dmgPct = Math.min(100, Math.round((spec.damage * (spec.pellets > 1 ? 3.5 : 1) / 100) * 100));
              const rofPct = Math.min(100, Math.round((spec.fireRateRps / 13) * 100));
              const rngPct = Math.min(100, Math.round((spec.rangeMeters / 165) * 100));
              return (
                <div
                  key={id}
                  className={`p-4 rounded-lg bg-[#161E29] border flex flex-col justify-between gap-3 ${
                    active ? 'border-[#E87A24]' : 'border-[#D8C7AE]/16'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-mono-tabular text-[11px] text-[#E87A24]">
                          SLOT [{idx + 1}] · {spec.caliber}
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#F2EFE9] mt-0.5">{spec.name}</h3>
                        <div className="text-xs text-[#C6B9A5]">
                          {spec.role} · {spec.origin}
                        </div>
                      </div>
                      <Crosshair className="w-5 h-5 text-[#D8C7AE]/50 shrink-0" aria-hidden="true" />
                    </div>

                    <div className="mt-3.5 space-y-2 text-[11px]">
                      <div>
                        <div className="flex justify-between text-[#A8A196] mb-0.5">
                          <span>Impact Damage</span>
                          <span className="font-mono-tabular text-[#F2EFE9]">
                            {spec.pellets > 1 ? `${spec.damage}×${spec.pellets}` : spec.damage}
                          </span>
                        </div>
                        <div className="h-1.5 rounded bg-[#0D131B] overflow-hidden">
                          <div className="h-full bg-[#E87A24]" style={{ width: `${dmgPct}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[#A8A196] mb-0.5">
                          <span>Fire Rate</span>
                          <span className="font-mono-tabular text-[#F2EFE9]">{spec.fireRateRps} rps</span>
                        </div>
                        <div className="h-1.5 rounded bg-[#0D131B] overflow-hidden">
                          <div className="h-full bg-[#D8C7AE]" style={{ width: `${rofPct}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between text-[#A8A196] mb-0.5">
                          <span>Effective Range · Mag</span>
                          <span className="font-mono-tabular text-[#F2EFE9]">
                            {spec.rangeMeters}m · {spec.magSize} rds
                          </span>
                        </div>
                        <div className="h-1.5 rounded bg-[#0D131B] overflow-hidden">
                          <div className="h-full bg-[#43BCCD]" style={{ width: `${rngPct}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectWeapon(id)}
                    className={`w-full h-9 rounded-md text-xs font-display font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer ${
                      active
                        ? 'bg-[#2B9E6B]/20 border border-[#2B9E6B] text-[#2B9E6B]'
                        : 'bg-[#1E2A3A] hover:bg-[#E87A24] hover:text-[#0B0F14] text-[#F2EFE9]'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    <span>{active ? 'Equipped Starting Primary' : 'Set as Starting Primary'}</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Armor Tactical Finish */}
          <div>
            <div className="flex items-center gap-2 text-xs font-display font-bold text-[#D8C7AE] uppercase mb-2.5">
              <Shield className="w-4 h-4 text-[#E87A24]" aria-hidden="true" />
              <span>3D Operator Tactical Armor Camo</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {FINISHES.map((fin) => {
                const active = selectedFinish === fin.id;
                return (
                  <button
                    key={fin.id}
                    type="button"
                    onClick={() => onSelectFinish(fin.id)}
                    className={`p-3 rounded-lg border text-left flex items-center gap-3 cursor-pointer ${
                      active
                        ? 'bg-[#1D2634] border-[#E87A24]'
                        : 'bg-[#161E29] border-[#D8C7AE]/16 hover:border-[#D8C7AE]/40'
                    }`}
                  >
                    <span
                      className="w-8 h-8 rounded-md border border-[#F2EFE9]/25 shrink-0"
                      style={{ backgroundColor: fin.swatch }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F2EFE9] truncate">{fin.name}</div>
                      <div className="text-[11px] text-[#A8A196] truncate">{fin.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

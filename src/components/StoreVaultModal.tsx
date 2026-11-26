import React, { useState } from 'react';
import { Check, Coins, Gem, Package, Plus, Smile, Sparkles, UserCheck, X } from 'lucide-react';
import {
  CharacterId,
  EMOTE_CATALOG,
  EmoteId,
  OPERATOR_CHARACTERS,
  PlayerWalletState,
  purchaseBundle,
  purchaseCharacter,
  purchaseEmote,
  STORE_BUNDLES,
} from '../game/economyAndStore';

interface StoreVaultModalProps {
  wallet: PlayerWalletState;
  onUpdateWallet: (next: PlayerWalletState) => void;
  onEquipCharacter: (id: CharacterId) => void;
  onPreviewEmote: (id: EmoteId) => void;
  onClose: () => void;
}

type VaultTab = 'characters' | 'bundles' | 'emotes';

export const StoreVaultModal: React.FC<StoreVaultModalProps> = ({
  wallet,
  onUpdateWallet,
  onEquipCharacter,
  onPreviewEmote,
  onClose,
}) => {
  const [tab, setTab] = useState<VaultTab>('characters');
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const handleBuyCharacter = (id: CharacterId, currency: 'coins' | 'diamonds') => {
    const res = purchaseCharacter(wallet, id, currency);
    if (!res.ok) {
      showNotice(res.error || 'Transaction failed');
      return;
    }
    onUpdateWallet(res.wallet);
    onEquipCharacter(id);
    const char = OPERATOR_CHARACTERS.find((c) => c.id === id);
    showNotice(`${char?.name} unlocked & equipped!`);
  };

  const handleBuyBundle = (bundleId: string) => {
    const res = purchaseBundle(wallet, bundleId);
    if (!res.ok) {
      showNotice(res.error || 'Transaction failed');
      return;
    }
    onUpdateWallet(res.wallet);
    onEquipCharacter(res.wallet.equippedCharacter);
    const b = STORE_BUNDLES.find((x) => x.id === bundleId);
    showNotice(`${b?.name} claimed! Operator, Emote & Coins added.`);
  };

  const handleBuyEmote = (id: EmoteId, currency: 'coins' | 'diamonds') => {
    const res = purchaseEmote(wallet, id, currency);
    if (!res.ok) {
      showNotice(res.error || 'Transaction failed');
      return;
    }
    onUpdateWallet(res.wallet);
    const em = EMOTE_CATALOG.find((x) => x.id === id);
    showNotice(`${em?.name} emote unlocked!`);
  };

  const handleClaimTestDiamonds = () => {
    onUpdateWallet({
      ...wallet,
      diamonds: wallet.diamonds + 500,
      coins: wallet.coins + 2500,
    });
    showNotice('+500 Diamonds & +2,500 Bharat Coins credited to Vault');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06090D]/82 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Operators, Bundles, Emotes and Currency Vault"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-xl bg-[#111720] border border-[#D8C7AE]/24 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#D8C7AE]/15 bg-[#0D131B]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#F2EFE9] tracking-wide">
              Bharat Store, Operators & Vault
            </h2>
            <p className="text-xs text-[#A8A196]">
              Iconic Operators · Tactical Bundles · 3D Emotes · Coins & Diamonds
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-3 px-3 py-1.5 rounded-lg bg-[#161E29] border border-[#D8C7AE]/18">
              <span className="flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-[#F2B84B]">
                <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                {wallet.coins.toLocaleString()}
              </span>
              <span className="text-[#D8C7AE]/20">|</span>
              <span className="flex items-center gap-1.5 font-mono-tabular text-xs font-semibold text-[#43BCCD]">
                <Gem className="w-3.5 h-3.5" aria-hidden="true" />
                {wallet.diamonds.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={handleClaimTestDiamonds}
              className="h-9 px-3 rounded-lg bg-[#1D2A3A] hover:bg-[#26384E] border border-[#43BCCD]/45 text-[#43BCCD] text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>+500 Diamonds</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Store and Vault"
              className="w-9 h-9 rounded-lg bg-[#1A2330] hover:bg-[#243042] text-[#F2EFE9] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs & Feedback Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-b border-[#D8C7AE]/15">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('characters')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'characters' ? 'bg-[#E87A24] text-[#0B0F14]' : 'bg-[#17202C] text-[#D8C7AE]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Operators ({wallet.unlockedCharacters.length}/{OPERATOR_CHARACTERS.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('bundles')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'bundles' ? 'bg-[#E87A24] text-[#0B0F14]' : 'bg-[#17202C] text-[#D8C7AE]'
              }`}
            >
              <Package className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Bundles ({STORE_BUNDLES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('emotes')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                tab === 'emotes' ? 'bg-[#E87A24] text-[#0B0F14]' : 'bg-[#17202C] text-[#D8C7AE]'
              }`}
            >
              <Smile className="w-3.5 h-3.5" aria-hidden="true" />
              <span>3D Emotes ({wallet.unlockedEmotes.length}/{EMOTE_CATALOG.length})</span>
            </button>
          </div>

          {notice && (
            <div className="text-xs font-medium text-[#E87A24] bg-[#1E2633] px-3 py-1 rounded border border-[#E87A24]/40">
              {notice}
            </div>
          )}
        </div>

        {/* Content Grid */}
        <div className="flex-1 overflow-y-auto tac-scroll p-5">
          {tab === 'characters' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {OPERATOR_CHARACTERS.map((char) => {
                const owned = wallet.unlockedCharacters.includes(char.id);
                const equipped = wallet.equippedCharacter === char.id;
                return (
                  <div
                    key={char.id}
                    className={`rounded-lg bg-[#161E29] border overflow-hidden flex flex-col ${
                      equipped ? 'border-[#E87A24]' : 'border-[#D8C7AE]/16'
                    }`}
                  >
                    <div className="relative aspect-[16/10] bg-[#0D131B] overflow-hidden">
                      <img
                        src={char.portraitUrl}
                        alt={char.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-[center_18%]"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background: 'linear-gradient(to top, rgba(17,23,32,0.94) 0%, rgba(17,23,32,0.16) 55%, transparent 100%)',
                        }}
                      />
                      <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between">
                        <div>
                          <div className="font-mono-tabular text-[10px] text-[#E87A24]">{char.callsign}</div>
                          <h3 className="font-display text-base font-bold text-[#F2EFE9] leading-tight">
                            {char.name}
                          </h3>
                        </div>
                        {equipped && (
                          <span className="text-[11px] font-semibold text-[#2B9E6B] flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Equipped
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                      <div>
                        <div className="text-xs font-medium text-[#D8C7AE]">{char.role}</div>
                        <div className="text-[11px] text-[#A8A196] mt-0.5">{char.specialty}</div>
                      </div>

                      {owned ? (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateWallet({ ...wallet, equippedCharacter: char.id });
                            onEquipCharacter(char.id);
                            showNotice(`${char.name} equipped for deployment`);
                          }}
                          disabled={equipped}
                          className={`w-full h-9 rounded-md text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${
                            equipped
                              ? 'bg-[#1F2B3B] text-[#9E978B] cursor-default'
                              : 'bg-[#E87A24] hover:bg-[#F18936] text-[#0B0F14]'
                          }`}
                        >
                          {equipped ? 'Active Operator' : 'Equip Operator'}
                        </button>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => handleBuyCharacter(char.id, 'coins')}
                            className="h-9 rounded-md bg-[#1D2634] hover:bg-[#273345] border border-[#F2B84B]/35 text-[#F2B84B] font-mono-tabular text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{char.priceCoins.toLocaleString()}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleBuyCharacter(char.id, 'diamonds')}
                            className="h-9 rounded-md bg-[#1D2A3A] hover:bg-[#273A4F] border border-[#43BCCD]/45 text-[#43BCCD] font-mono-tabular text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Gem className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{char.priceDiamonds}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'bundles' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {STORE_BUNDLES.map((bundle) => {
                const char = OPERATOR_CHARACTERS.find((c) => c.id === bundle.characterId)!;
                const owned = wallet.ownedBundles.includes(bundle.id);
                return (
                  <div
                    key={bundle.id}
                    className="rounded-lg bg-[#161E29] border border-[#D8C7AE]/18 p-4 flex gap-4 items-center"
                  >
                    <img
                      src={char.portraitUrl}
                      alt={bundle.name}
                      referrerPolicy="no-referrer"
                      className="w-24 h-24 rounded-lg object-cover border border-[#D8C7AE]/25 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-[11px] font-semibold" style={{ color: bundle.accentHex }}>
                        {bundle.tier} Bundle · Includes +{bundle.bonusCoins.toLocaleString()} Coins
                      </div>
                      <h3 className="font-display text-base font-bold text-[#F2EFE9] truncate mt-0.5">
                        {bundle.name}
                      </h3>
                      <p className="text-xs text-[#A8A196] mt-1 leading-snug">{bundle.tagline}</p>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <div className="flex items-baseline gap-2 font-mono-tabular">
                          <span className="text-sm font-bold text-[#43BCCD] flex items-center gap-1">
                            <Gem className="w-3.5 h-3.5" aria-hidden="true" />
                            {bundle.priceDiamonds}
                          </span>
                          <span className="text-[11px] text-[#7E786E] line-through">
                            {bundle.originalDiamonds}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => handleBuyBundle(bundle.id)}
                          className={`px-4 h-9 rounded-md text-xs font-display font-bold uppercase tracking-wider cursor-pointer ${
                            owned
                              ? 'bg-[#1F2B3B] text-[#2B9E6B] cursor-default'
                              : 'bg-[#E87A24] hover:bg-[#F18936] text-[#0B0F14]'
                          }`}
                        >
                          {owned ? 'Owned' : 'Unlock Bundle'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'emotes' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {EMOTE_CATALOG.map((em) => {
                const owned = wallet.unlockedEmotes.includes(em.id);
                return (
                  <div
                    key={em.id}
                    className="p-4 rounded-lg bg-[#161E29] border border-[#D8C7AE]/16 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-base font-bold text-[#F2EFE9]">{em.name}</h3>
                        <span className="font-mono-tabular text-[11px] text-[#A8A196]">{em.durationSec}s</span>
                      </div>
                      <p className="text-xs text-[#A8A196] mt-1">{em.subtitle}</p>
                    </div>

                    {owned ? (
                      <button
                        type="button"
                        onClick={() => {
                          onPreviewEmote(em.id);
                          showNotice(`Equipped "${em.name}" in 3D Emote Wheel (Press B in-match)`);
                        }}
                        className="h-9 rounded-md bg-[#1D2A3A] hover:bg-[#26384E] border border-[#E87A24]/45 text-[#E87A24] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Unlocked · Ready in Wheel</span>
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleBuyEmote(em.id, 'coins')}
                          className="h-9 rounded-md bg-[#1D2634] hover:bg-[#273345] border border-[#F2B84B]/35 text-[#F2B84B] font-mono-tabular text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{em.priceCoins.toLocaleString()}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleBuyEmote(em.id, 'diamonds')}
                          className="h-9 rounded-md bg-[#1D2A3A] hover:bg-[#273A4F] border border-[#43BCCD]/45 text-[#43BCCD] font-mono-tabular text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <Gem className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{em.priceDiamonds}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

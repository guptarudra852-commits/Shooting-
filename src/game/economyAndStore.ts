import type { OperatorFinishId, WeaponId } from './types';

export type CharacterId = 'virat' | 'rohit' | 'modi' | 'karan' | 'samay';

export type EmoteId = 'namaste' | 'bat_salute' | 'bhangra' | 'mic_drop' | 'checkmate' | 'garuda_salute';

export type MapId = 'bharat_01_himalaya' | 'bharat_03_desert';

export interface OperatorCharacter {
  id: CharacterId;
  name: string;
  callsign: string;
  role: string;
  specialty: string;
  portraitUrl: string;
  signatureWeapon: WeaponId;
  defaultFinish: OperatorFinishId;
  armorHex: { primary: number; secondary: number; accent: number };
  priceCoins: number;
  priceDiamonds: number;
  unlockedByDefault: boolean;
}

export interface EmoteItem {
  id: EmoteId;
  name: string;
  subtitle: string;
  durationSec: number;
  priceCoins: number;
  priceDiamonds: number;
  unlockedByDefault: boolean;
}

export interface StoreBundle {
  id: string;
  name: string;
  tagline: string;
  tier: 'Epic' | 'Legendary' | 'Mythic';
  characterId: CharacterId;
  emoteId: EmoteId;
  weaponId: WeaponId;
  bonusCoins: number;
  priceDiamonds: number;
  originalDiamonds: number;
  accentHex: string;
}

export interface RegionalMapSpec {
  id: MapId;
  code: string;
  name: string;
  theme: string;
  status: 'Playable' | 'Roadmap';
  skyHex: number;
  fogDensity: number;
  sunHex: number;
  hemiSkyHex: number;
  hemiGroundHex: number;
  courtyardTintHex: number;
}

export interface PlayerWalletState {
  coins: number; // Bharat Coins (earned in matches)
  diamonds: number; // Premium Diamonds
  unlockedCharacters: CharacterId[];
  unlockedEmotes: EmoteId[];
  ownedBundles: string[];
  equippedCharacter: CharacterId;
  equippedEmotes: EmoteId[]; // 4 quick-wheel slots
}

export const OPERATOR_CHARACTERS: OperatorCharacter[] = [
  {
    id: 'virat',
    name: 'Virat Kohli',
    callsign: 'KING-18',
    role: 'Assault Captain',
    specialty: '+12% Sprint Agility · Precision Aggression',
    portraitUrl: '/src/assets/images/op_virat_portrait_1795614333574.jpg',
    signatureWeapon: 'ak203',
    defaultFinish: 'garuda_olive',
    armorHex: { primary: 0x1e324d, secondary: 0x141b26, accent: 0xe87a24 },
    priceCoins: 0,
    priceDiamonds: 0,
    unlockedByDefault: true,
  },
  {
    id: 'rohit',
    name: 'Rohit Sharma',
    callsign: 'HITMAN-45',
    role: 'Squad Commander',
    specialty: 'Steady Recoil Control · Tactical Leadership',
    portraitUrl: '/src/assets/images/op_rohit_portrait_1795614333305.jpg',
    signatureWeapon: 'tavor',
    defaultFinish: 'night_basalt',
    armorHex: { primary: 0x1c2e4a, secondary: 0x181d26, accent: 0xd4a147 },
    priceCoins: 4500,
    priceDiamonds: 280,
    unlockedByDefault: false,
  },
  {
    id: 'modi',
    name: 'Narendra Modi',
    callsign: 'RASHTRA-01',
    role: 'Lead Strategist',
    specialty: 'Fast Zone Capture · Command Aura',
    portraitUrl: '/src/assets/images/op_modi_portrait_1795614334137.jpg',
    signatureWeapon: 'trg42',
    defaultFinish: 'thar_sandstone',
    armorHex: { primary: 0x3b3f46, secondary: 0x1f2228, accent: 0xe87a24 },
    priceCoins: 6000,
    priceDiamonds: 350,
    unlockedByDefault: false,
  },
  {
    id: 'karan',
    name: 'Karan Aujla',
    callsign: 'AUJLA-PB',
    role: 'Street Breacher',
    specialty: 'Close-Quarters Specialist · Rapid Reload',
    portraitUrl: '/src/assets/images/op_karan_portrait_1795614335237.jpg',
    signatureWeapon: 'benelli',
    defaultFinish: 'thar_sandstone',
    armorHex: { primary: 0x1d1f24, secondary: 0x121418, accent: 0xc9a04c },
    priceCoins: 5000,
    priceDiamonds: 320,
    unlockedByDefault: false,
  },
  {
    id: 'samay',
    name: 'Samay Raina',
    callsign: 'GAMBIT-64',
    role: 'Recon Tactician',
    specialty: 'Long-Range Flanking · Sharp Comms',
    portraitUrl: '/src/assets/images/op_samay_portrait_1795614333731.jpg',
    signatureWeapon: 'trg42',
    defaultFinish: 'night_basalt',
    armorHex: { primary: 0x191d24, secondary: 0x0f1318, accent: 0xf59e0b },
    priceCoins: 4000,
    priceDiamonds: 250,
    unlockedByDefault: false,
  },
];

export const EMOTE_CATALOG: EmoteItem[] = [
  {
    id: 'garuda_salute',
    name: 'Garuda Salute',
    subtitle: 'Crisp Indian Special Forces tactical salute',
    durationSec: 2.2,
    priceCoins: 0,
    priceDiamonds: 0,
    unlockedByDefault: true,
  },
  {
    id: 'namaste',
    name: 'Namaste Bow',
    subtitle: 'Respectful dual-hand bow with golden aura ring',
    durationSec: 2.4,
    priceCoins: 0,
    priceDiamonds: 0,
    unlockedByDefault: true,
  },
  {
    id: 'bat_salute',
    name: 'Century Salute',
    subtitle: 'Triumphant skyward raise with stadium gold burst',
    durationSec: 2.6,
    priceCoins: 2400,
    priceDiamonds: 140,
    unlockedByDefault: false,
  },
  {
    id: 'bhangra',
    name: 'Bhangra Victory',
    subtitle: 'High-energy shoulder bounce & victory dance',
    durationSec: 3.0,
    priceCoins: 3000,
    priceDiamonds: 180,
    unlockedByDefault: false,
  },
  {
    id: 'mic_drop',
    name: 'Mic Drop Flex',
    subtitle: 'Confident swagger drop after clearing a sector',
    durationSec: 2.4,
    priceCoins: 2600,
    priceDiamonds: 160,
    unlockedByDefault: false,
  },
  {
    id: 'checkmate',
    name: 'Checkmate Gambit',
    subtitle: 'Mastermind pose with tactical victory pulse',
    durationSec: 2.5,
    priceCoins: 2200,
    priceDiamonds: 130,
    unlockedByDefault: false,
  },
];

export const STORE_BUNDLES: StoreBundle[] = [
  {
    id: 'bundle_king_18',
    name: 'Champion 18 Captain Bundle',
    tagline: 'Virat Kohli + Century Salute Emote + AK-203 Loadout + 2,500 Coins',
    tier: 'Legendary',
    characterId: 'virat',
    emoteId: 'bat_salute',
    weaponId: 'ak203',
    bonusCoins: 2500,
    priceDiamonds: 320,
    originalDiamonds: 480,
    accentHex: '#E87A24',
  },
  {
    id: 'bundle_hitman_45',
    name: 'Hitman 45 Commander Bundle',
    tagline: 'Rohit Sharma + Bhangra Victory Emote + Tavor TAR-21 + 2,000 Coins',
    tier: 'Legendary',
    characterId: 'rohit',
    emoteId: 'bhangra',
    weaponId: 'tavor',
    bonusCoins: 2000,
    priceDiamonds: 390,
    originalDiamonds: 560,
    accentHex: '#D4A147',
  },
  {
    id: 'bundle_rashtra_01',
    name: 'Rashtra Strategist Bundle',
    tagline: 'Narendra Modi + Namaste Aura + Sako TRG-42 + 3,000 Coins',
    tier: 'Mythic',
    characterId: 'modi',
    emoteId: 'namaste',
    weaponId: 'trg42',
    bonusCoins: 3000,
    priceDiamonds: 420,
    originalDiamonds: 620,
    accentHex: '#F97316',
  },
  {
    id: 'bundle_punjabi_drop',
    name: 'Geetan Di Machine Bundle',
    tagline: 'Karan Aujla + Mic Drop Flex Emote + Benelli M4 + 2,000 Coins',
    tier: 'Legendary',
    characterId: 'karan',
    emoteId: 'mic_drop',
    weaponId: 'benelli',
    bonusCoins: 2000,
    priceDiamonds: 380,
    originalDiamonds: 540,
    accentHex: '#C9A04C',
  },
  {
    id: 'bundle_gambit_64',
    name: 'Checkmate Recon Bundle',
    tagline: 'Samay Raina + Checkmate Gambit Emote + Sako TRG-42 + 1,800 Coins',
    tier: 'Epic',
    characterId: 'samay',
    emoteId: 'checkmate',
    weaponId: 'trg42',
    bonusCoins: 1800,
    priceDiamonds: 310,
    originalDiamonds: 450,
    accentHex: '#43BCCD',
  },
];

export const REGIONAL_MAPS: RegionalMapSpec[] = [
  {
    id: 'bharat_01_himalaya',
    code: 'BHARAT-01',
    name: 'Himalayan Valley',
    theme: 'Alpine ridge paths, slate bastions, snow accents & crisp valley air',
    status: 'Playable',
    skyHex: 0xa9c3d8,
    fogDensity: 0.0078,
    sunHex: 0xfff0d9,
    hemiSkyHex: 0xc2e2ff,
    hemiGroundHex: 0x4b5c63,
    courtyardTintHex: 0xb5c2c9,
  },
  {
    id: 'bharat_03_desert',
    code: 'BHARAT-03',
    name: 'Desert Kingdom',
    theme: 'Rajasthan sandstone fortress, chhatri domes, dunes & golden hour haze',
    status: 'Playable',
    skyHex: 0xd9b38c,
    fogDensity: 0.0082,
    sunHex: 0xffe1b8,
    hemiSkyHex: 0xaad4f5,
    hemiGroundHex: 0x7b5638,
    courtyardTintHex: 0xffffff,
  },
];

export const ROADMAP_MAPS = [
  { code: 'BHARAT-02', name: 'Metro District', theme: 'Modern Indian city markets, rooftops & public squares' },
  { code: 'BHARAT-04', name: 'Green Valley', theme: 'Tropical foliage, rivers, footbridges & village shrines' },
  { code: 'BHARAT-05', name: 'Coastal City', theme: 'Waterfront ports, beaches & coastal defense highways' },
];

const WALLET_KEY = 'op_bharat_wallet_v1';

export function getInitialWallet(): PlayerWalletState {
  return {
    coins: 8500,
    diamonds: 1200,
    unlockedCharacters: ['virat'],
    unlockedEmotes: ['garuda_salute', 'namaste'],
    ownedBundles: [],
    equippedCharacter: 'virat',
    equippedEmotes: ['garuda_salute', 'namaste', 'bat_salute', 'bhangra'],
  };
}

export function purchaseCharacter(
  wallet: PlayerWalletState,
  characterId: CharacterId,
  currency: 'coins' | 'diamonds',
): { wallet: PlayerWalletState; ok: boolean; error?: string } {
  const char = OPERATOR_CHARACTERS.find((c) => c.id === characterId);
  if (!char) return { wallet, ok: false, error: 'Character not found' };
  if (wallet.unlockedCharacters.includes(characterId)) {
    return { wallet: { ...wallet, equippedCharacter: characterId }, ok: true };
  }
  const cost = currency === 'coins' ? char.priceCoins : char.priceDiamonds;
  if (currency === 'coins' && wallet.coins < cost) {
    return { wallet, ok: false, error: 'Not enough Bharat Coins' };
  }
  if (currency === 'diamonds' && wallet.diamonds < cost) {
    return { wallet, ok: false, error: 'Not enough Diamonds' };
  }
  return {
    ok: true,
    wallet: {
      ...wallet,
      coins: currency === 'coins' ? wallet.coins - cost : wallet.coins,
      diamonds: currency === 'diamonds' ? wallet.diamonds - cost : wallet.diamonds,
      unlockedCharacters: [...wallet.unlockedCharacters, characterId],
      equippedCharacter: characterId,
    },
  };
}

export function purchaseEmote(
  wallet: PlayerWalletState,
  emoteId: EmoteId,
  currency: 'coins' | 'diamonds',
): { wallet: PlayerWalletState; ok: boolean; error?: string } {
  const emote = EMOTE_CATALOG.find((e) => e.id === emoteId);
  if (!emote) return { wallet, ok: false, error: 'Emote not found' };
  if (wallet.unlockedEmotes.includes(emoteId)) return { wallet, ok: true };

  const cost = currency === 'coins' ? emote.priceCoins : emote.priceDiamonds;
  if (currency === 'coins' && wallet.coins < cost) {
    return { wallet, ok: false, error: 'Not enough Bharat Coins' };
  }
  if (currency === 'diamonds' && wallet.diamonds < cost) {
    return { wallet, ok: false, error: 'Not enough Diamonds' };
  }
  return {
    ok: true,
    wallet: {
      ...wallet,
      coins: currency === 'coins' ? wallet.coins - cost : wallet.coins,
      diamonds: currency === 'diamonds' ? wallet.diamonds - cost : wallet.diamonds,
      unlockedEmotes: [...wallet.unlockedEmotes, emoteId],
    },
  };
}

export function purchaseBundle(
  wallet: PlayerWalletState,
  bundleId: string,
): { wallet: PlayerWalletState; ok: boolean; error?: string } {
  const bundle = STORE_BUNDLES.find((b) => b.id === bundleId);
  if (!bundle) return { wallet, ok: false, error: 'Bundle not found' };
  if (wallet.ownedBundles.includes(bundleId)) return { wallet, ok: false, error: 'Already owned' };
  if (wallet.diamonds < bundle.priceDiamonds) {
    return { wallet, ok: false, error: 'Not enough Diamonds' };
  }

  const nextChars = wallet.unlockedCharacters.includes(bundle.characterId)
    ? wallet.unlockedCharacters
    : [...wallet.unlockedCharacters, bundle.characterId];
  const nextEmotes = wallet.unlockedEmotes.includes(bundle.emoteId)
    ? wallet.unlockedEmotes
    : [...wallet.unlockedEmotes, bundle.emoteId];

  return {
    ok: true,
    wallet: {
      ...wallet,
      diamonds: wallet.diamonds - bundle.priceDiamonds,
      coins: wallet.coins + bundle.bonusCoins,
      unlockedCharacters: nextChars,
      unlockedEmotes: nextEmotes,
      ownedBundles: [...wallet.ownedBundles, bundleId],
      equippedCharacter: bundle.characterId,
    },
  };
}

export function awardMatchRewards(
  wallet: PlayerWalletState,
  params: { victory: boolean; eliminations: number; score: number },
): { wallet: PlayerWalletState; coinsEarned: number; diamondsEarned: number } {
  const coinsEarned = Math.round((params.victory ? 650 : 280) + params.eliminations * 75 + params.score * 0.15);
  const diamondsEarned = params.victory ? 35 : 10;
  return {
    coinsEarned,
    diamondsEarned,
    wallet: {
      ...wallet,
      coins: wallet.coins + coinsEarned,
      diamonds: wallet.diamonds + diamondsEarned,
    },
  };
}

export function loadWallet(): PlayerWalletState {
  try {
    const raw = window.localStorage.getItem(WALLET_KEY);
    if (!raw) return getInitialWallet();
    const parsed = JSON.parse(raw) as Partial<PlayerWalletState>;
    const base = getInitialWallet();
    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : base.coins,
      diamonds: typeof parsed.diamonds === 'number' ? parsed.diamonds : base.diamonds,
      unlockedCharacters: Array.isArray(parsed.unlockedCharacters) && parsed.unlockedCharacters.length > 0
        ? parsed.unlockedCharacters
        : base.unlockedCharacters,
      unlockedEmotes: Array.isArray(parsed.unlockedEmotes) && parsed.unlockedEmotes.length > 0
        ? parsed.unlockedEmotes
        : base.unlockedEmotes,
      ownedBundles: Array.isArray(parsed.ownedBundles) ? parsed.ownedBundles : [],
      equippedCharacter: parsed.equippedCharacter ?? base.equippedCharacter,
      equippedEmotes: Array.isArray(parsed.equippedEmotes) ? parsed.equippedEmotes : base.equippedEmotes,
    };
  } catch {
    return getInitialWallet();
  }
}

export function saveWallet(wallet: PlayerWalletState): void {
  try {
    window.localStorage.setItem(WALLET_KEY, JSON.stringify(wallet));
  } catch {
    // Ignore storage errors
  }
}

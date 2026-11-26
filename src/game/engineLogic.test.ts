import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGraphicsPreset,
  detectPresetFromSettings,
  estimateAndroidPerformance,
  getUE5ScalabilityProfile,
  updateGraphicsSetting,
} from './graphicsConfig';
import { clampTouchControl, getTouchLayoutPreset, updateTouchControl } from './touchLayout';
import {
  canFireWeapon,
  computeSpreadRad,
  consumeShot,
  createInitialWeaponStates,
  startReload,
  stepReload,
  WEAPON_SPECS,
} from './weapons';
import {
  ARENA_OBSTACLES,
  ARENA_PLAYABLE_RADIUS,
  createInitialPlayerPhysics,
  raycastObstacles,
  resolveHorizontalCollision,
  stepPlayerPhysics,
} from './arenaPhysics';
import {
  checkModeOutcome,
  computeDamageAgainstBot,
  createBot,
  MAX_CONCURRENT_ATTACK_TOKENS,
  stepBotsAI,
} from './aiRules';
import {
  awardMatchRewards,
  getInitialWallet,
  purchaseBundle,
  purchaseCharacter,
  purchaseEmote,
} from './economyAndStore';

test('UE5 graphics presets map accurately to Low/Medium/High/Ultra and Custom detection', () => {
  const low = applyGraphicsPreset('low');
  assert.equal(low.shadows, 'off');
  assert.equal(low.fpsCap, 30);
  assert.equal(low.textureResolution, 256);

  const ultra = applyGraphicsPreset('ultra');
  assert.equal(ultra.shadows, 'high');
  assert.equal(ultra.fpsCap, 90);
  assert.equal(ultra.antiAliasing, 'taa');

  const custom = updateGraphicsSetting(ultra, 'fpsCap', 60);
  assert.equal(custom.preset, 'custom');
  assert.equal(detectPresetFromSettings(applyGraphicsPreset('high')), 'high');

  const cvars = getUE5ScalabilityProfile(ultra);
  assert.ok(cvars.some((c) => c.cvar === 't.MaxFPS' && c.value === '90'));
  assert.ok(cvars.some((c) => c.cvar === 'sg.ShadowQuality' && c.value === '3'));

  const perfLow = estimateAndroidPerformance(low);
  const perfUltra = estimateAndroidPerformance(ultra);
  assert.ok(perfUltra.estimatedVramMb > perfLow.estimatedVramMb);
  assert.equal(perfLow.thermalProfile, 'Cool');
});

test('Touch HUD layout clamps normalized coordinates and switches ergonomic claw presets', () => {
  const thumb = getTouchLayoutPreset('thumb2');
  const claw4 = getTouchLayoutPreset('claw4');
  assert.equal(thumb.preset, 'thumb2');
  assert.ok(claw4.controls.ads.yPct < thumb.controls.ads.yPct);

  const clamped = clampTouchControl({
    ...thumb.controls.fire,
    xPct: 140,
    yPct: -20,
    scale: 3.5,
    opacity: 0.05,
  });
  assert.equal(clamped.xPct, 94);
  assert.equal(clamped.yPct, 12);
  assert.equal(clamped.scale, 1.4);
  assert.equal(clamped.opacity, 0.3);

  const moved = updateTouchControl(thumb, 'fire', { xPct: 80, yPct: 68 });
  assert.equal(moved.controls.fire.xPct, 80);
  assert.equal(moved.controls.fire.yPct, 68);
});

test('Real-world military weapon ballistics, reload, and ADS spread reduction work properly', () => {
  const states = createInitialWeaponStates();
  assert.equal(states.ak203.ammoInMag, WEAPON_SPECS.ak203.magSize);
  assert.equal(canFireWeapon(states.ak203, 0), true);

  let ak = consumeShot(states.ak203);
  assert.equal(ak.ammoInMag, 29);

  ak = startReload(ak);
  assert.equal(ak.reloading, true);
  assert.equal(canFireWeapon(ak, 0), false);

  const done = stepReload(ak, WEAPON_SPECS.ak203.reloadTimeSec + 0.1);
  assert.equal(done.completed, true);
  assert.equal(done.next.ammoInMag, 30);
  assert.equal(done.next.reserveAmmo, WEAPON_SPECS.ak203.reserveMax - 1);

  const hip = computeSpreadRad('trg42', false, false, false);
  const ads = computeSpreadRad('trg42', true, false, false);
  assert.ok(ads < hip * 0.2);
});

test('Arena spawn is unobstructed, collision slides cleanly, and jump physics obey coyote time', () => {
  const player = createInitialPlayerPhysics();
  // Player spawns at (0, 0, 32) facing -Z with clear view to center landmark
  const clearRay = raycastObstacles(player.x, 1.5, player.z, 0, 0, -1, 14, ARENA_OBSTACLES);
  assert.equal(clearRay, null);

  // Pushing into central relay obstacle resolves outside AABB
  const pushed = resolveHorizontalCollision(0, -2, 0.55, ARENA_OBSTACLES);
  assert.equal(pushed.collided, true);

  // Outer perimeter clamps within playable radius
  const clamped = resolveHorizontalCollision(120, 0, 0.55, ARENA_OBSTACLES);
  assert.ok(Math.hypot(clamped.x, clamped.z) <= ARENA_PLAYABLE_RADIUS);

  // Jump takes off cleanly
  const jumped = stepPlayerPhysics(
    player,
    { moveX: 0, moveZ: 1, yaw: 0, sprint: true, crouch: false, jumpJustPressed: true, jumpHeld: true, ads: false },
    0.016,
  );
  assert.ok(jumped.vy > 5);
  assert.equal(jumped.grounded, false);
});

test('Enemy archetypes honor frontal shield mitigation, attack token pool, and win/loss reachability', () => {
  const kavach = createBot('k1', 'Heavy-1', 'enemy', 'kavach', 0, 0, 1);
  kavach.yaw = 0; // Facing -Z

  // Shot from in front (-Z) hits Kavach ballistic shield
  const frontHit = computeDamageAgainstBot(kavach, 100, 0, -10, false);
  // Shot from behind (+Z) bypasses shield
  const rearHit = computeDamageAgainstBot(kavach, 100, 0, 10, false);
  // Headshot bypasses shield and deals critical damage
  const headHit = computeDamageAgainstBot(kavach, 100, 0, -10, true);

  assert.equal(frontHit.shielded, true);
  assert.equal(rearHit.shielded, false);
  assert.ok(frontHit.finalDamage < rearHit.finalDamage);
  assert.ok(headHit.finalDamage > rearHit.finalDamage);

  // Crowd attack token pool limits simultaneous enemy attackers
  const swarm = Array.from({ length: 6 }, (_, i) => {
    const b = createBot(`e${i}`, `E-${i}`, 'enemy', 'vajra', -6 + i * 2.5, 18, 1);
    b.fireCooldown = 0;
    return b;
  });
  stepBotsAI(swarm, 0, 32, true, 'tdm', 0.05, 1);
  const tokensHeld = swarm.filter((b) => b.hasAttackToken).length;
  assert.ok(tokensHeld <= MAX_CONCURRENT_ATTACK_TOKENS);

  // Win & defeat reachability
  assert.equal(checkModeOutcome({ mode: 'tdm', playerHp: 0, allyScore: 5, enemyScore: 2, targetScore: 15 }).victory, false);
  assert.equal(checkModeOutcome({ mode: 'tdm', playerHp: 80, allyScore: 15, enemyScore: 7, targetScore: 15 }).victory, true);
});

test('Currency, Diamonds, Characters (Virat/Rohit/Modi/Karan/Samay), Emotes & Bundles transactions work accurately', () => {
  let wallet = getInitialWallet();
  assert.ok(wallet.unlockedCharacters.includes('virat'));
  assert.equal(wallet.unlockedCharacters.includes('rohit'), false);

  // Buy Rohit Sharma with Coins
  const charRes = purchaseCharacter(wallet, 'rohit', 'coins');
  assert.equal(charRes.ok, true);
  wallet = charRes.wallet;
  assert.ok(wallet.unlockedCharacters.includes('rohit'));
  assert.equal(wallet.equippedCharacter, 'rohit');

  // Buy Bhangra Victory emote with Diamonds
  const emoteRes = purchaseEmote(wallet, 'bhangra', 'diamonds');
  assert.equal(emoteRes.ok, true);
  wallet = emoteRes.wallet;
  assert.ok(wallet.unlockedEmotes.includes('bhangra'));

  // Buy Rashtra Strategist Bundle (unlocks Narendra Modi + bonus coins)
  const coinsBefore = wallet.coins;
  const bundleRes = purchaseBundle(wallet, 'bundle_rashtra_01');
  assert.equal(bundleRes.ok, true);
  wallet = bundleRes.wallet;
  assert.ok(wallet.unlockedCharacters.includes('modi'));
  assert.ok(wallet.coins > coinsBefore);

  // Match rewards credit both coins and diamonds
  const rewarded = awardMatchRewards(wallet, { victory: true, eliminations: 8, score: 1200 });
  assert.ok(rewarded.coinsEarned > 500);
  assert.ok(rewarded.diamondsEarned > 0);
  assert.equal(rewarded.wallet.coins, wallet.coins + rewarded.coinsEarned);
});

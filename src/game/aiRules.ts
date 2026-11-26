import { ARENA_OBSTACLES, raycastObstacles, resolveHorizontalCollision, ZONE_CENTER } from './arenaPhysics';
import type { EnemyArchetype, GameModeId } from './types';

export interface CombatBot {
  id: string;
  callsign: string;
  team: 'ally' | 'enemy';
  archetype: EnemyArchetype;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  preferredRange: number;
  fireCooldown: number;
  telegraphTimer: number; // >0 means winding up high-impact attack
  telegraphMax: number;
  strafeDir: number;
  strafeSwitchTimer: number;
  hitFlashTimer: number;
  alive: boolean;
  koTimer: number; // >0 during topple/dissolve KO animation
  gaitDistance: number;
  hasAttackToken: boolean;
}

export interface BotAttackEvent {
  botId: string;
  botCallsign: string;
  archetype: EnemyArchetype;
  team: 'ally' | 'enemy';
  fromX: number;
  fromZ: number;
  targetX: number;
  targetZ: number;
  damage: number;
  hitsPlayer: boolean;
  targetBotId?: string;
}

export const ARCHETYPE_CONFIG: Record<
  EnemyArchetype,
  {
    maxHp: number;
    speed: number;
    preferredRange: number;
    damage: number;
    fireInterval: number;
    telegraphDuration: number;
    scoreValue: number;
    frontShieldMultiplier: number;
    label: string;
  }
> = {
  // 1. Chaser / Flanker
  vajra: {
    maxHp: 90,
    speed: 6.4,
    preferredRange: 10,
    damage: 9,
    fireInterval: 1.2,
    telegraphDuration: 0.25,
    scoreValue: 120,
    frontShieldMultiplier: 1.0,
    label: 'Vajra Flanker',
  },
  // 2. Kiter / Ranged Sniper with visible laser telegraph
  shakti: {
    maxHp: 75,
    speed: 5.0,
    preferredRange: 27,
    damage: 22,
    fireInterval: 2.6,
    telegraphDuration: 0.65,
    scoreValue: 160,
    frontShieldMultiplier: 1.0,
    label: 'Shakti Marksman',
  },
  // 3. Shielded Front Heavy with area burst telegraph
  kavach: {
    maxHp: 175,
    speed: 3.7,
    preferredRange: 16,
    damage: 18,
    fireInterval: 2.1,
    telegraphDuration: 0.52,
    scoreValue: 220,
    frontShieldMultiplier: 0.55,
    label: 'Kavach Heavy',
  },
};

export const MAX_CONCURRENT_ATTACK_TOKENS = 3;

export function createBot(
  id: string,
  callsign: string,
  team: 'ally' | 'enemy',
  archetype: EnemyArchetype,
  x: number,
  z: number,
  difficultyScale = 1,
): CombatBot {
  const cfg = ARCHETYPE_CONFIG[archetype];
  const scaledHp = Math.round(cfg.maxHp * (team === 'enemy' ? 0.9 + 0.1 * difficultyScale : 1.15));
  return {
    id,
    callsign,
    team,
    archetype,
    x,
    z,
    yaw: team === 'enemy' ? 0 : Math.PI,
    hp: scaledHp,
    maxHp: scaledHp,
    speed: cfg.speed * (team === 'enemy' ? Math.min(1.25, 0.92 + 0.08 * difficultyScale) : 1.0),
    preferredRange: cfg.preferredRange,
    fireCooldown: 0.8 + Math.random() * 0.9,
    telegraphTimer: 0,
    telegraphMax: cfg.telegraphDuration,
    strafeDir: Math.random() > 0.5 ? 1 : -1,
    strafeSwitchTimer: 1.5 + Math.random() * 2,
    hitFlashTimer: 0,
    alive: true,
    koTimer: 0,
    gaitDistance: 0,
    hasAttackToken: false,
  };
}

// Compute effective damage factoring in Kavach frontal energy shield orientation & headshots
export function computeDamageAgainstBot(
  bot: CombatBot,
  baseDamage: number,
  shooterX: number,
  shooterZ: number,
  isHeadshot: boolean,
): { finalDamage: number; shielded: boolean } {
  const cfg = ARCHETYPE_CONFIG[bot.archetype];
  let mult = isHeadshot ? 1.65 : 1.0;
  let shielded = false;

  if (cfg.frontShieldMultiplier < 1.0 && !isHeadshot) {
    const toShooterX = shooterX - bot.x;
    const toShooterZ = shooterZ - bot.z;
    const dist = Math.hypot(toShooterX, toShooterZ) || 1;
    // Bot faces (-sin(yaw), -cos(yaw))
    const fwdX = -Math.sin(bot.yaw);
    const fwdZ = -Math.cos(bot.yaw);
    const facingDot = (toShooterX / dist) * fwdX + (toShooterZ / dist) * fwdZ;
    if (facingDot > 0.45) {
      mult *= cfg.frontShieldMultiplier;
      shielded = true;
    }
  }

  return {
    finalDamage: Math.max(1, Math.round(baseDamage * mult)),
    shielded,
  };
}

export function pickArchetypeForWave(wave: number, index: number): EnemyArchetype {
  if (wave <= 1) {
    return index % 3 === 2 ? 'shakti' : 'vajra';
  }
  const mod = (index + wave) % 5;
  if (mod === 0) return 'kavach';
  if (mod === 2 || mod === 4) return 'shakti';
  return 'vajra';
}

export function stepBotsAI(
  bots: CombatBot[],
  playerX: number,
  playerZ: number,
  playerAlive: boolean,
  mode: GameModeId,
  dt: number,
  difficultyScale: number,
): { events: BotAttackEvent[]; telegraphWarning: string | null } {
  const events: BotAttackEvent[] = [];
  let telegraphWarning: string | null = null;

  // Maintain crowd attack token pool for enemy bots
  let activeEnemyTokens = 0;
  for (const b of bots) {
    if (!b.alive) b.hasAttackToken = false;
    if (b.team === 'enemy' && b.alive && b.hasAttackToken) {
      activeEnemyTokens++;
    }
  }

  for (const bot of bots) {
    if (bot.hitFlashTimer > 0) {
      bot.hitFlashTimer = Math.max(0, bot.hitFlashTimer - dt);
    }

    if (!bot.alive) {
      if (bot.koTimer > 0) {
        bot.koTimer = Math.max(0, bot.koTimer - dt);
      }
      continue;
    }

    const cfg = ARCHETYPE_CONFIG[bot.archetype];

    // Pick target: enemies target player or nearest live ally; allies target nearest live enemy
    let targetX = playerX;
    let targetZ = playerZ;
    let targetIsPlayer = bot.team === 'enemy' && playerAlive;
    let targetBot: CombatBot | null = null;
    let bestDist = targetIsPlayer ? Math.hypot(playerX - bot.x, playerZ - bot.z) : Infinity;

    for (const other of bots) {
      if (!other.alive || other.team === bot.team) continue;
      const d = Math.hypot(other.x - bot.x, other.z - bot.z);
      if (d < bestDist) {
        bestDist = d;
        targetX = other.x;
        targetZ = other.z;
        targetIsPlayer = false;
        targetBot = other;
      }
    }

    // In Zone Control, bias unengaged bots toward the central Suryagarh Relay zone
    const goalX = mode === 'zone' && bestDist > 26 ? ZONE_CENTER.x : targetX;
    const goalZ = mode === 'zone' && bestDist > 26 ? ZONE_CENTER.z : targetZ;

    const toGoalX = goalX - bot.x;
    const toGoalZ = goalZ - bot.z;
    const distToGoal = Math.hypot(toGoalX, toGoalZ) || 0.001;
    const dirX = toGoalX / distToGoal;
    const dirZ = toGoalZ / distToGoal;

    // Face target smoothly
    const toTargetX = targetX - bot.x;
    const toTargetZ = targetZ - bot.z;
    const distToTarget = Math.hypot(toTargetX, toTargetZ) || 0.001;
    const desiredYaw = Math.atan2(-toTargetX, -toTargetZ);
    let yawDiff = desiredYaw - bot.yaw;
    while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
    while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
    bot.yaw += yawDiff * Math.min(1, dt * 8);

    // Distinct movement policies per archetype
    bot.strafeSwitchTimer -= dt;
    if (bot.strafeSwitchTimer <= 0) {
      bot.strafeDir *= -1;
      bot.strafeSwitchTimer = 1.6 + Math.random() * 2.1;
    }

    let moveX = 0;
    let moveZ = 0;
    const perpX = -dirZ * bot.strafeDir;
    const perpZ = dirX * bot.strafeDir;

    if (bot.archetype === 'vajra') {
      // Flanker / Chaser: closes distance aggressively at an angle to flank around cover
      if (distToGoal > bot.preferredRange) {
        moveX = dirX * 0.8 + perpX * 0.55;
        moveZ = dirZ * 0.8 + perpZ * 0.55;
      } else {
        moveX = perpX * 0.95 - dirX * 0.15;
        moveZ = perpZ * 0.95 - dirZ * 0.15;
      }
    } else if (bot.archetype === 'shakti') {
      // Kiter / Marksman: retreats if player gets close, strafes at long range, stands steady during laser telegraph
      if (bot.telegraphTimer > 0) {
        moveX = perpX * 0.2;
        moveZ = perpZ * 0.2;
      } else if (distToTarget < 16) {
        moveX = -dirX * 0.85 + perpX * 0.45;
        moveZ = -dirZ * 0.85 + perpZ * 0.45;
      } else if (distToTarget > bot.preferredRange + 6) {
        moveX = dirX * 0.7 + perpX * 0.4;
        moveZ = dirZ * 0.7 + perpZ * 0.4;
      } else {
        moveX = perpX * 0.8;
        moveZ = perpZ * 0.8;
      }
    } else {
      // Kavach Heavy: steady disciplined frontal advance with shield up
      if (distToGoal > bot.preferredRange) {
        moveX = dirX * 0.88 + perpX * 0.2;
        moveZ = dirZ * 0.88 + perpZ * 0.2;
      } else {
        moveX = perpX * 0.45;
        moveZ = perpZ * 0.45;
      }
    }

    const mLen = Math.hypot(moveX, moveZ);
    if (mLen > 0.01) {
      const step = bot.speed * dt;
      const resolved = resolveHorizontalCollision(
        bot.x + (moveX / mLen) * step,
        bot.z + (moveZ / mLen) * step,
        0.65,
        ARENA_OBSTACLES,
      );
      bot.gaitDistance += Math.hypot(resolved.x - bot.x, resolved.z - bot.z);
      bot.x = resolved.x;
      bot.z = resolved.z;
      if (resolved.collided) {
        bot.strafeDir *= -1;
      }
    }

    // Line-of-sight check before attacking
    const losHit = raycastObstacles(
      bot.x,
      1.35,
      bot.z,
      toTargetX / distToTarget,
      0,
      toTargetZ / distToTarget,
      distToTarget,
      ARENA_OBSTACLES,
    );
    const hasLos = losHit === null && distToTarget < 46;

    // Attack token & telegraph flow
    bot.fireCooldown = Math.max(0, bot.fireCooldown - dt);

    if (bot.telegraphTimer > 0) {
      bot.telegraphTimer -= dt;
      if (targetIsPlayer && bot.team === 'enemy') {
        telegraphWarning =
          bot.archetype === 'shakti'
            ? 'SNIPER LOCK — BREAK LINE OF SIGHT'
            : bot.archetype === 'kavach'
              ? 'HEAVY BURST INCOMING — TAKE COVER'
              : telegraphWarning;
      }
      if (bot.telegraphTimer <= 0) {
        // Release active attack
        if (hasLos) {
          const accuracyFactor = bot.archetype === 'shakti' ? 0.72 : bot.archetype === 'kavach' ? 0.6 : 0.52;
          const hitRoll = Math.random() < accuracyFactor;
          events.push({
            botId: bot.id,
            botCallsign: bot.callsign,
            archetype: bot.archetype,
            team: bot.team,
            fromX: bot.x,
            fromZ: bot.z,
            targetX,
            targetZ,
            damage: hitRoll ? Math.round(cfg.damage * (0.9 + 0.1 * difficultyScale)) : 0,
            hitsPlayer: targetIsPlayer,
            targetBotId: targetBot?.id,
          });
        }
        bot.fireCooldown = cfg.fireInterval / Math.min(1.3, 0.92 + 0.08 * difficultyScale);
        if (bot.hasAttackToken) {
          bot.hasAttackToken = false;
          activeEnemyTokens = Math.max(0, activeEnemyTokens - 1);
        }
      }
    } else if (hasLos && bot.fireCooldown <= 0 && (targetIsPlayer || targetBot)) {
      if (bot.team === 'ally') {
        bot.telegraphTimer = 0.18;
      } else if (activeEnemyTokens < MAX_CONCURRENT_ATTACK_TOKENS) {
        bot.hasAttackToken = true;
        activeEnemyTokens++;
        bot.telegraphTimer = cfg.telegraphDuration;
      }
    }
  }

  return { events, telegraphWarning };
}

export function checkModeOutcome(params: {
  mode: GameModeId;
  playerHp: number;
  allyScore: number;
  enemyScore: number;
  targetScore: number;
}): { ended: boolean; victory: boolean; reason: string } {
  if (params.playerHp <= 0) {
    return {
      ended: true,
      victory: false,
      reason: params.mode === 'survival' ? 'Operator Down in Kila Sector 04' : 'Squad Leader Eliminated',
    };
  }
  if (params.mode === 'tdm') {
    if (params.allyScore >= params.targetScore) {
      return { ended: true, victory: true, reason: 'Garuda Squad Secured Sector Dominance' };
    }
    if (params.enemyScore >= params.targetScore) {
      return { ended: true, victory: false, reason: 'Hostile Syndicate Reached Elimination Target' };
    }
  }
  if (params.mode === 'zone') {
    if (params.allyScore >= params.targetScore) {
      return { ended: true, victory: true, reason: 'Suryagarh Relay Uplinks 100% Secured' };
    }
    if (params.enemyScore >= params.targetScore) {
      return { ended: true, victory: false, reason: 'Hostile Forces Compromised Relay Control' };
    }
  }
  return { ended: false, victory: false, reason: '' };
}

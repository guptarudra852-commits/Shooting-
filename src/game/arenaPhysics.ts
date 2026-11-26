export interface ArenaObstacle {
  id: string;
  kind: 'bastion' | 'chhatri_pillar' | 'barricade' | 'crate_cluster' | 'relay_core';
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  height: number;
}

export interface PlayerPhysicsState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  crouching: boolean;
  sprinting: boolean;
  stamina: number;
  gaitDistance: number;
}

export interface PlayerMoveInput {
  moveX: number; // -1..1 right
  moveZ: number; // -1..1 forward
  yaw: number;
  sprint: boolean;
  crouch: boolean;
  jumpJustPressed: boolean;
  jumpHeld: boolean;
  ads: boolean;
}

export const ARENA_PLAYABLE_RADIUS = 52;
export const PLAYER_RADIUS = 0.55;
export const ZONE_CENTER = { x: 0, z: -2, radius: 9.2 };

// Kila Sector 04 (Jaipur Skyline) symmetrical tactical cover layout.
// Player spawns at (0, 0, 32) facing -Z with >14m unobstructed sightline to the central Suryagarh Relay Spire.
export const ARENA_OBSTACLES: ArenaObstacle[] = [
  // Central Suryagarh Relay Core pedestal (tall landmark spire stands on this)
  { id: 'relay_core', kind: 'relay_core', x: 0, z: -2, halfW: 2.1, halfD: 2.1, height: 14.5 },

  // Inner courtyard sandstone cover barricades flanking the capture zone
  { id: 'bar_n', kind: 'barricade', x: 0, z: -13.5, halfW: 3.4, halfD: 0.7, height: 1.45 },
  { id: 'bar_s', kind: 'barricade', x: 0, z: 10.5, halfW: 3.4, halfD: 0.7, height: 1.45 },
  { id: 'bar_w', kind: 'barricade', x: -12.5, z: -2, halfW: 0.8, halfD: 3.6, height: 1.45 },
  { id: 'bar_e', kind: 'barricade', x: 12.5, z: -2, halfW: 0.8, halfD: 3.6, height: 1.45 },

  // Four Rajasthani sandstone bastions forming tactical lanes
  { id: 'bastion_nw', kind: 'bastion', x: -22, z: -18, halfW: 4.5, halfD: 2.4, height: 5.2 },
  { id: 'bastion_ne', kind: 'bastion', x: 22, z: -18, halfW: 4.5, halfD: 2.4, height: 5.2 },
  { id: 'bastion_sw', kind: 'bastion', x: -22, z: 16, halfW: 4.5, halfD: 2.4, height: 5.2 },
  { id: 'bastion_se', kind: 'bastion', x: 22, z: 16, halfW: 4.5, halfD: 2.4, height: 5.2 },

  // Side chhatri pavilion pillars (west and east elevated flanks)
  { id: 'chhatri_w', kind: 'chhatri_pillar', x: -34, z: -2, halfW: 2.6, halfD: 2.6, height: 6.4 },
  { id: 'chhatri_e', kind: 'chhatri_pillar', x: 34, z: -2, halfW: 2.6, halfD: 2.6, height: 6.4 },

  // North & South flank bastion walls (open lanes on both sides, never blocking spawn)
  { id: 'bastion_n_arch_l', kind: 'bastion', x: -11, z: -34, halfW: 3.8, halfD: 1.8, height: 4.8 },
  { id: 'bastion_n_arch_r', kind: 'bastion', x: 11, z: -34, halfW: 3.8, halfD: 1.8, height: 4.8 },
  { id: 'bastion_s_arch_l', kind: 'bastion', x: -12, z: 27, halfW: 3.6, halfD: 1.6, height: 4.2 },
  { id: 'bastion_s_arch_r', kind: 'bastion', x: 12, z: 27, halfW: 3.6, halfD: 1.6, height: 4.2 },

  // Grounded tactical military crate clusters anchored near bastions
  { id: 'crates_nw', kind: 'crate_cluster', x: -15.5, z: -14, halfW: 1.4, halfD: 1.4, height: 1.6 },
  { id: 'crates_ne', kind: 'crate_cluster', x: 15.5, z: -14, halfW: 1.4, halfD: 1.4, height: 1.6 },
  { id: 'crates_sw', kind: 'crate_cluster', x: -15.5, z: 12, halfW: 1.4, halfD: 1.4, height: 1.6 },
  { id: 'crates_se', kind: 'crate_cluster', x: 15.5, z: 12, halfW: 1.4, halfD: 1.4, height: 1.6 },
];

export function groundHeightAt(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  // Flat playable sandstone citadel courtyard inside radius 54m, gentle desert dunes outside
  if (dist <= 54) return 0;
  const edge = Math.min(1, (dist - 54) / 42);
  const undulation = Math.sin(x * 0.055) * Math.cos(z * 0.055) * 3.8 + edge * edge * 14.5;
  return Math.max(0, undulation);
}

export function resolveHorizontalCollision(
  x: number,
  z: number,
  radius: number,
  obstacles: ArenaObstacle[] = ARENA_OBSTACLES,
): { x: number; z: number; collided: boolean } {
  let nx = x;
  let nz = z;
  let collided = false;

  for (let i = 0; i < obstacles.length; i++) {
    const ob = obstacles[i];
    const minX = ob.x - ob.halfW;
    const maxX = ob.x + ob.halfW;
    const minZ = ob.z - ob.halfD;
    const maxZ = ob.z + ob.halfD;

    const closestX = Math.max(minX, Math.min(nx, maxX));
    const closestZ = Math.max(minZ, Math.min(nz, maxZ));
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      collided = true;
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        nx += (dx / dist) * push;
        nz += (dz / dist) * push;
      } else {
        // Inside AABB fallback: push out along shortest axis
        const penL = Math.abs(nx - minX);
        const penR = Math.abs(maxX - nx);
        const penT = Math.abs(nz - minZ);
        const penB = Math.abs(maxZ - nz);
        const minPen = Math.min(penL, penR, penT, penB);
        if (minPen === penL) nx = minX - radius;
        else if (minPen === penR) nx = maxX + radius;
        else if (minPen === penT) nz = minZ - radius;
        else nz = maxZ + radius;
      }
    }
  }

  // Clamp within natural cliff perimeter radius
  const radialDist = Math.hypot(nx, nz);
  if (radialDist > ARENA_PLAYABLE_RADIUS - radius) {
    collided = true;
    const scale = (ARENA_PLAYABLE_RADIUS - radius) / radialDist;
    nx *= scale;
    nz *= scale;
  }

  return { x: nx, z: nz, collided };
}

export function createInitialPlayerPhysics(): PlayerPhysicsState {
  return {
    x: 0,
    y: 0,
    z: 32,
    vx: 0,
    vy: 0,
    vz: 0,
    grounded: true,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    crouching: false,
    sprinting: false,
    stamina: 100,
    gaitDistance: 0,
  };
}

export function stepPlayerPhysics(
  state: PlayerPhysicsState,
  input: PlayerMoveInput,
  dt: number,
  obstacles: ArenaObstacle[] = ARENA_OBSTACLES,
): PlayerPhysicsState {
  const clampedDt = Math.min(dt, 0.05);
  const next: PlayerPhysicsState = { ...state };

  next.crouching = input.crouch && next.grounded;
  const inputMag = Math.hypot(input.moveX, input.moveZ);
  const normX = inputMag > 1 ? input.moveX / inputMag : input.moveX;
  const normZ = inputMag > 1 ? input.moveZ / inputMag : input.moveZ;

  // Forward is -Z rotated by yaw; Right is +X rotated by yaw
  const sinY = Math.sin(input.yaw);
  const cosY = Math.cos(input.yaw);
  const wishX = normX * cosY - normZ * sinY;
  const wishZ = -normX * sinY - normZ * cosY;

  const wantsSprint = input.sprint && !next.crouching && !input.ads && normZ > 0.25 && next.stamina > 8;
  next.sprinting = wantsSprint;
  if (wantsSprint && inputMag > 0.1) {
    next.stamina = Math.max(0, next.stamina - 22 * clampedDt);
  } else {
    next.stamina = Math.min(100, next.stamina + 26 * clampedDt);
  }

  let maxSpeed = 7.6;
  if (next.sprinting) maxSpeed = 11.4;
  else if (next.crouching) maxSpeed = 4.1;
  else if (input.ads) maxSpeed = 4.9;

  const targetVx = wishX * maxSpeed;
  const targetVz = wishZ * maxSpeed;
  const accel = next.grounded ? 15.0 : 5.5;
  const lerpAlpha = 1 - Math.exp(-accel * clampedDt);
  next.vx += (targetVx - next.vx) * lerpAlpha;
  next.vz += (targetVz - next.vz) * lerpAlpha;

  // Coyote time + jump buffering + variable jump cut
  if (next.grounded) {
    next.coyoteTimer = 0.11;
  } else {
    next.coyoteTimer = Math.max(0, next.coyoteTimer - clampedDt);
  }

  if (input.jumpJustPressed) {
    next.jumpBufferTimer = 0.13;
  } else {
    next.jumpBufferTimer = Math.max(0, next.jumpBufferTimer - clampedDt);
  }

  if (next.jumpBufferTimer > 0 && next.coyoteTimer > 0) {
    next.vy = 8.4;
    next.grounded = false;
    next.coyoteTimer = 0;
    next.jumpBufferTimer = 0;
    next.crouching = false;
  }

  if (!input.jumpHeld && next.vy > 2.2) {
    next.vy *= 0.68;
  }

  // Gravity & vertical integration
  next.vy -= 22.5 * clampedDt;
  next.y += next.vy * clampedDt;

  const resolved = resolveHorizontalCollision(
    next.x + next.vx * clampedDt,
    next.z + next.vz * clampedDt,
    PLAYER_RADIUS,
    obstacles,
  );
  const movedDist = Math.hypot(resolved.x - next.x, resolved.z - next.z);
  next.x = resolved.x;
  next.z = resolved.z;

  const floorY = groundHeightAt(next.x, next.z);
  if (next.y <= floorY) {
    next.y = floorY;
    next.vy = 0;
    next.grounded = true;
  } else {
    next.grounded = false;
  }

  if (next.grounded) {
    next.gaitDistance += movedDist;
  }

  return next;
}

// Ray vs AABB intersection for TPP camera wall pull-in and enemy line-of-sight
export function raycastObstacles(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  obstacles: ArenaObstacle[] = ARENA_OBSTACLES,
): number | null {
  let closestT: number | null = null;

  for (let i = 0; i < obstacles.length; i++) {
    const ob = obstacles[i];
    const minX = ob.x - ob.halfW;
    const maxX = ob.x + ob.halfW;
    const minY = 0;
    const maxY = ob.height;
    const minZ = ob.z - ob.halfD;
    const maxZ = ob.z + ob.halfD;

    let tmin = 0;
    let tmax = maxDist;

    // X slab
    if (Math.abs(dx) < 1e-6) {
      if (ox < minX || ox > maxX) continue;
    } else {
      const invD = 1 / dx;
      let t1 = (minX - ox) * invD;
      let t2 = (maxX - ox) * invD;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    // Y slab
    if (Math.abs(dy) < 1e-6) {
      if (oy < minY || oy > maxY) continue;
    } else {
      const invD = 1 / dy;
      let t1 = (minY - oy) * invD;
      let t2 = (maxY - oy) * invD;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    // Z slab
    if (Math.abs(dz) < 1e-6) {
      if (oz < minZ || oz > maxZ) continue;
    } else {
      const invD = 1 / dz;
      let t1 = (minZ - oz) * invD;
      let t2 = (maxZ - oz) * invD;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) continue;
    }

    if (tmin >= 0 && tmin <= maxDist && (closestT === null || tmin < closestT)) {
      closestT = tmin;
    }
  }

  return closestT;
}

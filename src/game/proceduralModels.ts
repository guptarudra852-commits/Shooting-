import * as THREE from 'three';
import type { EnemyArchetype, OperatorFinishId, WeaponId } from './types';

export interface OperatorRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  rightArm: THREE.Group;
  weaponMount: THREE.Group;
  headMesh: THREE.Mesh;
  shieldMesh?: THREE.Mesh;
  hitFlashMaterials: THREE.MeshStandardMaterial[];
  muzzlePoint: THREE.Object3D;
}

export interface RealWeaponModel {
  group: THREE.Group;
  muzzlePoint: THREE.Object3D;
  opticGlow?: THREE.Mesh;
}

const FINISH_PALETTES: Record<OperatorFinishId, { primary: number; secondary: number; accent: number }> = {
  garuda_olive: { primary: 0x3b4839, secondary: 0x242a26, accent: 0xe87a24 },
  thar_sandstone: { primary: 0x9c8262, secondary: 0x3d332a, accent: 0xe87a24 },
  night_basalt: { primary: 0x1e2530, secondary: 0x12161d, accent: 0x38bdf8 },
};

// Composite 6-11 part realistic 3D models of real-world Indian military & tactical firearms
export function createRealWeaponModel(weaponId: WeaponId): RealWeaponModel {
  const group = new THREE.Group();

  const matteSteel = new THREE.MeshStandardMaterial({ color: 0x232830, roughness: 0.42, metalness: 0.82 });
  const darkPolymer = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.78, metalness: 0.14 });
  const anodizedRail = new THREE.MeshStandardMaterial({ color: 0x333a44, roughness: 0.34, metalness: 0.76 });
  const oliveChassis = new THREE.MeshStandardMaterial({ color: 0x45503e, roughness: 0.72, metalness: 0.18 });
  const bakeliteAccent = new THREE.MeshStandardMaterial({ color: 0x3b2c24, roughness: 0.65, metalness: 0.15 });
  const opticGlass = new THREE.MeshStandardMaterial({
    color: 0x1e3a4c,
    roughness: 0.12,
    metalness: 0.4,
    emissive: 0x143344,
    emissiveIntensity: 0.6,
  });
  const redDotEmissive = new THREE.MeshStandardMaterial({
    color: 0xff5a2a,
    emissive: 0xff4818,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });

  const muzzlePoint = new THREE.Object3D();
  let opticGlow: THREE.Mesh | undefined;

  if (weaponId === 'ak203') {
    // AK-203 Kalashnikov (7.62x39mm) — modern Korwa tactical variant
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.088, 0.34), matteSteel);
    receiver.position.set(0, 0, -0.02);
    group.add(receiver);

    // Picatinny top dust cover rail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.3), anodizedRail);
    rail.position.set(0, 0.052, -0.03);
    group.add(rail);

    // Quad-rail tactical handguard
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.072, 0.25), darkPolymer);
    handguard.position.set(0, 0.004, -0.31);
    group.add(handguard);

    // Gas tube above barrel
    const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 10), matteSteel);
    gasTube.rotation.x = Math.PI / 2;
    gasTube.position.set(0, 0.034, -0.32);
    group.add(gasTube);

    // Cold-hammer forged barrel + AK-203 slotted muzzle brake
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.36, 12), matteSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.01, -0.52);
    group.add(barrel);

    const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.075, 12), anodizedRail);
    muzzleBrake.rotation.x = Math.PI / 2;
    muzzleBrake.position.set(0, 0.01, -0.71);
    group.add(muzzleBrake);

    // Front sight post
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.048, 0.022), matteSteel);
    frontSight.position.set(0, 0.042, -0.63);
    group.add(frontSight);

    // Iconic curved 7.62x39mm banana magazine (2 angled segments)
    const magUpper = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.12, 0.072), bakeliteAccent);
    magUpper.position.set(0, -0.095, -0.11);
    magUpper.rotation.x = 0.2;
    group.add(magUpper);

    const magLower = new THREE.Mesh(new THREE.BoxGeometry(0.043, 0.11, 0.068), bakeliteAccent);
    magLower.position.set(0, -0.188, -0.145);
    magLower.rotation.x = 0.44;
    group.add(magLower);

    // Ergonomic pistol grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.125, 0.056), darkPolymer);
    grip.position.set(0, -0.092, 0.085);
    grip.rotation.x = -0.28;
    group.add(grip);

    // Collapsible AK-203 tactical stock
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.095, 0.24), darkPolymer);
    stock.position.set(0, -0.018, 0.25);
    group.add(stock);

    // Tactical open-window EOTech holographic sight (dark frame + tinted lens + crisp red dot)
    const opticBase = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.014, 0.095), anodizedRail);
    opticBase.position.set(0, 0.068, 0.01);
    group.add(opticBase);
    const opticSideL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.042, 0.088), anodizedRail);
    opticSideL.position.set(-0.022, 0.092, 0.01);
    const opticSideR = opticSideL.clone();
    opticSideR.position.x = 0.022;
    const opticTop = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.008, 0.088), anodizedRail);
    opticTop.position.set(0, 0.112, 0.01);
    group.add(opticSideL, opticSideR, opticTop);

    const opticLens = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.03, 0.006), opticGlass);
    opticLens.position.set(0, 0.092, 0.032);
    group.add(opticLens);

    opticGlow = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.005, 0.004), redDotEmissive);
    opticGlow.position.set(0, 0.092, 0.038);
    group.add(opticGlow);

    muzzlePoint.position.set(0, 0.01, -0.76);
  } else if (weaponId === 'tavor') {
    // IWI Tavor TAR-21 (5.56x45mm) — Para SF / MARCOS compact bullpup
    const bullpupBody = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.135, 0.56), darkPolymer);
    bullpupBody.position.set(0, -0.005, -0.02);
    group.add(bullpupBody);

    // Upper stepped spine & full Picatinny top rail
    const upperSpine = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.034, 0.44), anodizedRail);
    upperSpine.position.set(0, 0.072, -0.05);
    group.add(upperSpine);

    // Tapered front handguard nose
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.095, 0.18), oliveChassis);
    nose.position.set(0, 0.0, -0.36);
    group.add(nose);

    // Protruding 5.56mm barrel + birdcage flash hider
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.19, 10), matteSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.018, -0.52);
    group.add(barrel);

    const flashHider = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.014, 0.055, 10), anodizedRail);
    flashHider.rotation.x = Math.PI / 2;
    flashHider.position.set(0, 0.018, -0.63);
    group.add(flashHider);

    // Rear bullpup 5.56 STANAG magazine (behind grip)
    const rearMag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.07), matteSteel);
    rearMag.position.set(0, -0.12, 0.16);
    rearMag.rotation.x = 0.12;
    group.add(rearMag);

    // Forward pistol grip + iconic full-length knuckle guard
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.125, 0.058), darkPolymer);
    grip.position.set(0, -0.115, -0.12);
    grip.rotation.x = -0.18;
    group.add(grip);

    const knuckleGuard = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.024), darkPolymer);
    knuckleGuard.position.set(0, -0.11, -0.23);
    knuckleGuard.rotation.x = 0.16;
    group.add(knuckleGuard);

    // MARS / Meprolight reflex sight
    const marsOptic = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.058, 0.11), matteSteel);
    marsOptic.position.set(0, 0.11, -0.08);
    group.add(marsOptic);
    opticGlow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.01), opticGlass);
    opticGlow.position.set(0, 0.11, -0.025);
    group.add(opticGlow);

    muzzlePoint.position.set(0, 0.018, -0.68);
  } else if (weaponId === 'benelli') {
    // Benelli M4 Super 90 (12-Gauge Tactical Combat Shotgun)
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.092, 0.28), anodizedRail);
    receiver.position.set(0, 0.0, 0.0);
    group.add(receiver);

    // Heavy 12-gauge cylindrical upper barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.021, 0.56, 12), matteSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.026, -0.4);
    group.add(barrel);

    // Full-length underbarrel 7-shell tubular magazine
    const magTube = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.5, 12), matteSteel);
    magTube.rotation.x = Math.PI / 2;
    magTube.position.set(0, -0.015, -0.37);
    group.add(magTube);

    // Ribbed polymer forend
    const forend = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.068, 0.26), darkPolymer);
    forend.position.set(0, -0.008, -0.29);
    group.add(forend);

    // Top Picatinny rail + ghost-ring sight
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.016, 0.22), matteSteel);
    topRail.position.set(0, 0.054, -0.01);
    group.add(topRail);

    const ghostRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.004, 8, 16), anodizedRail);
    ghostRing.position.set(0, 0.074, 0.07);
    group.add(ghostRing);

    // Pistol grip + collapsible M4 tactical stock
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.13, 0.054), darkPolymer);
    grip.position.set(0, -0.095, 0.13);
    grip.rotation.x = -0.32;
    group.add(grip);

    const bufferTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 10), matteSteel);
    bufferTube.rotation.x = Math.PI / 2;
    bufferTube.position.set(0, 0.0, 0.24);
    group.add(bufferTube);

    const buttpad = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.135, 0.09), darkPolymer);
    buttpad.position.set(0, -0.025, 0.34);
    group.add(buttpad);

    muzzlePoint.position.set(0, 0.026, -0.71);
  } else {
    // Sako TRG-42 (.338 Lapua Magnum Precision Bolt-Action Sniper)
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.088, 0.52), oliveChassis);
    chassis.position.set(0, -0.005, -0.06);
    group.add(chassis);

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.064, 0.28), matteSteel);
    receiver.position.set(0, 0.036, 0.02);
    group.add(receiver);

    // Long heavy free-floating precision barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.66, 12), matteSteel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.032, -0.52);
    group.add(barrel);

    // Iconic TRG-42 dual-baffle rectangular muzzle brake
    const muzzleBrake = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.032, 0.09), anodizedRail);
    muzzleBrake.position.set(0, 0.032, -0.88);
    group.add(muzzleBrake);

    // High-magnification telescopic scope + dual rings + sunshade
    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 14), matteSteel);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.118, -0.05);
    group.add(scopeTube);

    const scopeObjective = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.1, 14), anodizedRail);
    scopeObjective.rotation.x = Math.PI / 2;
    scopeObjective.position.set(0, 0.118, -0.25);
    group.add(scopeObjective);

    opticGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.01, 12), opticGlass);
    opticGlow.rotation.x = Math.PI / 2;
    opticGlow.position.set(0, 0.118, 0.13);
    group.add(opticGlow);

    const ringFront = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.046, 0.024), anodizedRail);
    ringFront.position.set(0, 0.082, -0.12);
    group.add(ringFront);

    const ringRear = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.046, 0.024), anodizedRail);
    ringRear.position.set(0, 0.082, 0.04);
    group.add(ringRear);

    // Bolt handle protruding right
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.06, 8), anodizedRail);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0.048, 0.036, 0.09);
    group.add(bolt);

    // Detachable 5-round .338 box mag
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.09), matteSteel);
    mag.position.set(0, -0.085, -0.04);
    group.add(mag);

    // Skeletonized TRG rear stock + cheek riser
    const rearStock = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.11, 0.28), oliveChassis);
    rearStock.position.set(0, -0.018, 0.31);
    group.add(rearStock);

    // Folded front bipod legs
    const bipodL = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 8), matteSteel);
    bipodL.rotation.x = Math.PI / 2;
    bipodL.position.set(-0.035, -0.038, -0.44);
    group.add(bipodL);
    const bipodR = bipodL.clone();
    bipodR.position.x = 0.035;
    group.add(bipodR);

    muzzlePoint.position.set(0, 0.032, -0.94);
  }

  group.add(muzzlePoint);
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
    }
  });

  return { group, muzzlePoint, opticGlow };
}

// Composite 10-part 3D Military Operator (bottom-center pivot y=0, grounded contact shadow)
export function createOperatorRig(options: {
  team: 'player' | 'ally' | 'enemy';
  archetype?: EnemyArchetype;
  finish?: OperatorFinishId;
  weaponId: WeaponId;
  contactShadowTex: THREE.CanvasTexture;
}): OperatorRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  let primaryHex = 0x3b4839;
  let secondaryHex = 0x20262e;
  let accentHex = 0xe87a24;
  let visorHex = 0x38bdf8;
  let scaleFactor = 1.0;

  if (options.team === 'player') {
    const pal = FINISH_PALETTES[options.finish ?? 'garuda_olive'];
    primaryHex = pal.primary;
    secondaryHex = pal.secondary;
    accentHex = pal.accent;
    visorHex = 0xf59e0b;
  } else if (options.team === 'ally') {
    primaryHex = 0x2e4a44;
    secondaryHex = 0x1b242a;
    accentHex = 0x2b9e6b;
    visorHex = 0x34d399;
  } else if (options.archetype === 'shakti') {
    primaryHex = 0x2a3644;
    secondaryHex = 0x151b24;
    accentHex = 0x43bccd;
    visorHex = 0x22d3ee;
    scaleFactor = 0.96;
  } else if (options.archetype === 'kavach') {
    primaryHex = 0x3c2c28;
    secondaryHex = 0x1b1615;
    accentHex = 0xd9463e;
    visorHex = 0xf97316;
    scaleFactor = 1.18;
  } else {
    // Vajra flanker
    primaryHex = 0x4b2628;
    secondaryHex = 0x1b181d;
    accentHex = 0xef4444;
    visorHex = 0xf87171;
  }

  const armorMat = new THREE.MeshStandardMaterial({ color: primaryHex, roughness: 0.72, metalness: 0.22 });
  const underMat = new THREE.MeshStandardMaterial({ color: secondaryHex, roughness: 0.84, metalness: 0.12 });
  const trimMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35, metalness: 0.55 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: visorHex,
    roughness: 0.14,
    metalness: 0.85,
    emissive: visorHex,
    emissiveIntensity: 0.55,
  });

  const hitFlashMaterials = [armorMat, underMat, trimMat];

  // Grounded radial contact shadow disc at y=0.018
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.68 * scaleFactor, 20),
    new THREE.MeshBasicMaterial({
      map: options.contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.018;
  root.add(shadowDisc);

  // Articulated legs (pivoted at hip y = 0.84)
  const makeLeg = (xOff: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOff, 0.84, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.44, 0.22), underMat);
    thigh.position.y = -0.22;
    legGroup.add(thigh);
    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.25), armorMat);
    knee.position.set(0, -0.42, -0.02);
    legGroup.add(knee);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.38, 0.27), armorMat);
    boot.position.set(0, -0.65, -0.02);
    legGroup.add(boot);
    return legGroup;
  };
  const leftLeg = makeLeg(-0.16);
  const rightLeg = makeLeg(0.16);
  bodyGroup.add(leftLeg, rightLeg);

  // Pelvis & tactical utility belt
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.2, 0.28), underMat);
  pelvis.position.set(0, 0.88, 0);
  bodyGroup.add(pelvis);

  // Armored chest plate carrier
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.56, 0.32), armorMat);
  torso.position.set(0, 1.24, 0);
  bodyGroup.add(torso);

  const chestRig = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.08), trimMat);
  chestRig.position.set(0, 1.22, -0.17);
  bodyGroup.add(chestRig);

  // Tactical comms backpack + antenna
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.16), underMat);
  pack.position.set(0, 1.25, 0.22);
  bodyGroup.add(pack);

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.42, 6), trimMat);
  antenna.position.set(0.12, 1.62, 0.24);
  bodyGroup.add(antenna);

  // Sculpted curved shoulder pauldrons + trim bevels
  const pauldronGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.22, 10);
  const pauldronL = new THREE.Mesh(pauldronGeo, armorMat);
  pauldronL.position.set(-0.34, 1.39, 0);
  pauldronL.rotation.z = 0.22;
  const pauldronR = new THREE.Mesh(pauldronGeo, armorMat);
  pauldronR.position.set(0.34, 1.39, 0);
  pauldronR.rotation.z = -0.22;
  bodyGroup.add(pauldronL, pauldronR);

  // Left support arm
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.44, 8), underMat);
  leftArm.position.set(-0.32, 1.15, -0.16);
  leftArm.rotation.x = 0.65;
  leftArm.rotation.z = 0.18;
  bodyGroup.add(leftArm);

  // Right weapon arm + real 3D weapon mount
  const rightArm = new THREE.Group();
  rightArm.position.set(0.32, 1.36, -0.02);
  const armMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.068, 0.42, 8), underMat);
  armMesh.position.set(0, -0.18, -0.12);
  armMesh.rotation.x = 0.95;
  rightArm.add(armMesh);

  const weaponMount = new THREE.Group();
  weaponMount.position.set(-0.08, -0.16, -0.34);
  const weapon = createRealWeaponModel(options.weaponId);
  weapon.group.scale.setScalar(0.82);
  weaponMount.add(weapon.group);
  rightArm.add(weaponMount);
  bodyGroup.add(rightArm);

  // Sculpted tactical FAST ballistic helmet (rounded dome + lower collar + glowing visor)
  const headMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.22, 12), underMat);
  headMesh.position.set(0, 1.65, 0);
  bodyGroup.add(headMesh);

  const helmetDome = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), armorMat);
  helmetDome.position.set(0, 1.71, 0);
  bodyGroup.add(helmetDome);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.085, 0.06), visorMat);
  visor.position.set(0, 1.68, -0.14);
  bodyGroup.add(visor);

  const helmetBand = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.018, 6, 16), trimMat);
  helmetBand.rotation.x = Math.PI / 2;
  helmetBand.position.set(0, 1.74, 0);
  bodyGroup.add(helmetBand);

  // Kavach Heavy frontal ballistic riot shield
  let shieldMesh: THREE.Mesh | undefined;
  if (options.team === 'enemy' && options.archetype === 'kavach') {
    const shieldMat = new THREE.MeshStandardMaterial({
      color: 0x262c36,
      roughness: 0.35,
      metalness: 0.72,
    });
    shieldMesh = new THREE.Mesh(new THREE.BoxGeometry(0.78, 1.25, 0.07), shieldMat);
    shieldMesh.position.set(-0.22, 1.05, -0.52);
    const viewportSlit = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.12, 0.085),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.1,
        roughness: 0.2,
      }),
    );
    viewportSlit.position.set(0, 0.32, 0);
    shieldMesh.add(viewportSlit);
    bodyGroup.add(shieldMesh);
  }

  bodyGroup.scale.setScalar(scaleFactor);
  bodyGroup.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    rightArm,
    weaponMount,
    headMesh,
    shieldMesh,
    hitFlashMaterials,
    muzzlePoint: weapon.muzzlePoint,
  };
}

// Build composite Rajasthani / Bharat modern military architecture props
export function createSuryagarhRelaySpire(
  sandstoneMat: THREE.MeshStandardMaterial,
  darkMetalMat: THREE.MeshStandardMaterial,
  saffronTrimMat: THREE.MeshStandardMaterial,
): { group: THREE.Group; radarDish: THREE.Group; beaconMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();

  // Stepped Rajasthani sandstone octagonal plinth
  const basePlinth = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.3, 1.1, 8), sandstoneMat);
  basePlinth.position.y = 0.55;
  group.add(basePlinth);

  const midTower = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.6, 3.4), sandstoneMat);
  midTower.position.y = 2.9;
  group.add(midTower);

  // Decorative cornice & saffron tactical band
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.35, 3.9), darkMetalMat);
  cornice.position.y = 4.8;
  group.add(cornice);

  const band = new THREE.Mesh(new THREE.BoxGeometry(3.55, 0.24, 3.55), saffronTrimMat);
  band.position.y = 4.4;
  group.add(band);

  // Steel tactical communications lattice mast
  const mastCore = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.85, 8.8, 8), darkMetalMat);
  mastCore.position.y = 9.3;
  group.add(mastCore);

  // Solar defense array fins (4 radial wings)
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.6, 1.15), darkMetalMat);
    const angle = (i * Math.PI) / 2 + Math.PI / 4;
    fin.position.set(Math.cos(angle) * 1.1, 8.2, Math.sin(angle) * 1.1);
    fin.rotation.y = -angle;
    group.add(fin);
  }

  // Rotating radar dish assembly on top
  const radarDish = new THREE.Group();
  radarDish.position.y = 14.1;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 0.8, 10), darkMetalMat);
  radarDish.add(hub);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.65, 0.22), saffronTrimMat);
  wing.position.y = 0.25;
  radarDish.add(wing);
  group.add(radarDish);

  // Zone ownership beacon crystal
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xe87a24,
    emissive: 0xe87a24,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), beaconMat);
  beacon.position.y = 15.6;
  group.add(beacon);

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return { group, radarDish, beaconMat };
}

export function createRajasthaniBastion(
  width: number,
  depth: number,
  height: number,
  sandstoneMat: THREE.MeshStandardMaterial,
  darkTrimMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const group = new THREE.Group();

  // Main sandstone wall body
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(width, height - 0.65, depth), sandstoneMat);
  mainBody.position.y = (height - 0.65) / 2;
  group.add(mainBody);

  // Moulded horizontal sandstone cornice ledge
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.32, depth + 0.35), sandstoneMat);
  cornice.position.y = height - 0.65;
  group.add(cornice);

  // Recessed dark jaali window panels on front/back
  const jaali = new THREE.Mesh(new THREE.BoxGeometry(width * 0.55, height * 0.32, depth + 0.08), darkTrimMat);
  jaali.position.y = height * 0.48;
  group.add(jaali);

  // Crenellated kangura merlons along the top
  const merlonCount = Math.max(3, Math.floor(width / 1.7));
  const step = width / merlonCount;
  for (let i = 0; i < merlonCount; i++) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(step * 0.58, 0.65, depth * 0.82), sandstoneMat);
    merlon.position.set(-width / 2 + step * (i + 0.5), height - 0.18, 0);
    group.add(merlon);
  }

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

export function createChhatriPavilion(
  sandstoneMat: THREE.MeshStandardMaterial,
  accentMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const group = new THREE.Group();

  // Elevated plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.8, 5.2), sandstoneMat);
  plinth.position.y = 0.4;
  group.add(plinth);

  // 4 carved corner pillars
  const offsets = [
    [-1.85, -1.85],
    [1.85, -1.85],
    [-1.85, 1.85],
    [1.85, 1.85],
  ];
  offsets.forEach(([px, pz]) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.8, 8), sandstoneMat);
    pillar.position.set(px, 2.7, pz);
    group.add(pillar);
  });

  // Roof eaves (chhajja)
  const roof = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, 5.6), sandstoneMat);
  roof.position.y = 4.7;
  group.add(roof);

  // Octagonal Chhatri dome + golden kalasha finial
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.15, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), sandstoneMat);
  dome.position.y = 4.85;
  group.add(dome);

  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.95, 8), accentMat);
  finial.position.y = 7.35;
  group.add(finial);

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

export function createTacticalBarricade(
  width: number,
  depth: number,
  height: number,
  concreteMat: THREE.MeshStandardMaterial,
  saffronMat: THREE.MeshStandardMaterial,
  emeraldMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const group = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.62, depth), concreteMat);
  base.position.y = (height * 0.62) / 2;
  group.add(base);

  const topShield = new THREE.Mesh(new THREE.BoxGeometry(width * 0.94, height * 0.38, depth * 0.65), concreteMat);
  topShield.position.y = height * 0.62 + (height * 0.38) / 2;
  group.add(topShield);

  // Subtle Indian military tricolor tactical stripe marker on barrier
  const stripeLen = Math.min(width, depth) > 1.2 ? width * 0.36 : Math.max(width, depth) * 0.36;
  const isHorizontal = width >= depth;
  const saffronStripe = new THREE.Mesh(
    new THREE.BoxGeometry(isHorizontal ? stripeLen : depth + 0.05, 0.14, isHorizontal ? depth + 0.05 : stripeLen),
    saffronMat,
  );
  saffronStripe.position.y = height * 0.56;
  group.add(saffronStripe);

  const emeraldStripe = new THREE.Mesh(
    new THREE.BoxGeometry(isHorizontal ? stripeLen : depth + 0.05, 0.12, isHorizontal ? depth + 0.05 : stripeLen),
    emeraldMat,
  );
  emeraldStripe.position.y = height * 0.38;
  group.add(emeraldStripe);

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

export function createCrateCluster(
  oliveMat: THREE.MeshStandardMaterial,
  sandMat: THREE.MeshStandardMaterial,
  metalMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const group = new THREE.Group();
  const crateA = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.4), oliveMat);
  crateA.position.set(-0.35, 0.55, 0.25);
  group.add(crateA);

  const crateB = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.95, 1.25), sandMat);
  crateB.position.set(0.55, 0.475, -0.35);
  crateB.rotation.y = 0.25;
  group.add(crateB);

  const crateTop = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.72, 1.05), metalMat);
  crateTop.position.set(-0.22, 1.46, 0.18);
  crateTop.rotation.y = -0.18;
  group.add(crateTop);

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
  return group;
}

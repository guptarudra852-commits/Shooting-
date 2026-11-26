import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ARCHETYPE_CONFIG,
  checkModeOutcome,
  CombatBot,
  computeDamageAgainstBot,
  createBot,
  pickArchetypeForWave,
  stepBotsAI,
} from './aiRules';
import {
  ARENA_OBSTACLES,
  createInitialPlayerPhysics,
  groundHeightAt,
  PlayerPhysicsState,
  raycastObstacles,
  stepPlayerPhysics,
  ZONE_CENTER,
} from './arenaPhysics';
import {
  createChhatriPavilion,
  createCrateCluster,
  createOperatorRig,
  createRajasthaniBastion,
  createRealWeaponModel,
  createSuryagarhRelaySpire,
  createTacticalBarricade,
  OperatorRig,
  RealWeaponModel,
} from './proceduralModels';
import { createProceduralTextureSet, ProceduralTextureSet } from './proceduralTextures';
import { soundEngine } from './sound';
import type {
  CameraMode,
  GameModeId,
  GamePhase,
  GraphicsSettings,
  HudSnapshot,
  KillFeedItem,
  MatchSummary,
  MinimapBlip,
  OperatorFinishId,
  WeaponId,
  WeaponRuntimeState,
} from './types';
import {
  CharacterId,
  EMOTE_CATALOG,
  EmoteId,
  MapId,
  OPERATOR_CHARACTERS,
  REGIONAL_MAPS,
} from './economyAndStore';
import {
  canFireWeapon,
  computeSpreadRad,
  consumeShot,
  createInitialWeaponStates,
  startReload,
  stepReload,
  WEAPON_ORDER,
  WEAPON_SPECS,
} from './weapons';

export interface TouchInputBridge {
  moveX: number;
  moveZ: number;
  sprint: boolean;
  firing: boolean;
  ads: boolean;
  crouching: boolean;
  jumpQueued: boolean;
  reloadQueued: boolean;
  lookDeltaX: number;
  lookDeltaY: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onPhaseChange: (phase: GamePhase) => void;
  onMatchEnd: (summary: MatchSummary) => void;
}

interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface TracerBeam {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

const PARTICLE_POOL_SIZE = 110;
const TRACER_POOL_SIZE = 24;
const BEST_SCORE_STORAGE = 'op_bharat_best_score_v1';

// Module-level scratch vectors to avoid GC inside animation loop
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _raycaster = new THREE.Raycaster();
const _color = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ThreeGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private courtyardMat!: THREE.MeshStandardMaterial;
  private desertMat!: THREE.MeshStandardMaterial;
  private sandstoneMat!: THREE.MeshStandardMaterial;
  private textures: ProceduralTextureSet;
  private resizeObserver: ResizeObserver;

  private phase: GamePhase = 'title';
  private mode: GameModeId = 'tdm';
  private mapId: MapId = 'bharat_03_desert';
  private cameraMode: CameraMode = 'tpp';
  private finish: OperatorFinishId = 'garuda_olive';
  private activeCharacterId: CharacterId = 'virat';
  private activeEmote: { id: EmoteId; timer: number; duration: number } | null = null;
  private squadNames: string[] = ['Vikram-02', 'Rohan-03'];
  private graphicsSettings: GraphicsSettings;

  // Player state
  private player: PlayerPhysicsState = createInitialPlayerPhysics();
  private playerYaw = 0; // 0 faces -Z directly at Suryagarh Relay Spire
  private playerPitch = -0.04;
  private playerHp = 100;
  private playerMaxHp = 100;
  private playerShield = 60;
  private playerMaxShield = 60;
  private shieldRegenDelay = 0;
  private playerRig!: OperatorRig;

  // Weapons
  private activeWeapon: WeaponId = 'ak203';
  private weaponStates: Record<WeaponId, WeaponRuntimeState> = createInitialWeaponStates();
  private fireCooldown = 0;
  private recoilOffset = 0;
  private fppWeaponRoot = new THREE.Group();
  private fppModels: Record<WeaponId, RealWeaponModel> = {} as Record<WeaponId, RealWeaponModel>;

  // Combat & Bots
  private bots: CombatBot[] = [];
  private botRigs: Map<string, OperatorRig> = new Map();
  private botTelegraphLines: Map<string, THREE.Mesh> = new Map();
  private nextBotUid = 1;
  private allyScore = 0;
  private enemyScore = 0;
  private targetScore = 15;
  private zoneProgress = 0;
  private zoneOwner: 'neutral' | 'ally' | 'enemy' = 'neutral';
  private wave = 1;
  private combo = 0;
  private comboTimer = 0;
  private score = 0;
  private eliminations = 0;
  private shotsFired = 0;
  private shotsHit = 0;
  private elapsedSec = 0;
  private spawnTimer = 0;
  private defeatBeatTimer = 0;
  private pendingDefeat = false;
  private killFeed: KillFeedItem[] = [];
  private killFeedSeq = 1;

  // Feel / Juice / Immersion
  private hitstopTimer = 0;
  private trauma = 0;
  private hitMarkerAlpha = 0;
  private hitMarkerCrit = false;
  private damageFlashAlpha = 0;
  private combatActivityTimer = 5;
  private lastFootstepGait = 0;
  private telegraphWarning: string | null = null;

  // Camera damping state
  private smoothCamPos = new THREE.Vector3(0, 12, 48);
  private smoothCamLook = new THREE.Vector3(0, 4, -2);
  private titleOrbitAngle = 0.28;

  // Scene animated landmarks & pools
  private radarDish!: THREE.Group;
  private beaconMat!: THREE.MeshStandardMaterial;
  private zoneRingMat!: THREE.MeshBasicMaterial;
  private dustMesh!: THREE.InstancedMesh;
  private dustData: Array<{ x: number; y: number; z: number; speed: number; phase: number }> = [];
  private particleMesh!: THREE.InstancedMesh;
  private particles: PooledParticle[] = [];
  private particleCursor = 0;
  private tracers: TracerBeam[] = [];
  private tracerCursor = 0;

  // Input state
  private keys = new Set<string>();
  private jumpJustPressed = false;
  private fireHeldMouse = false;
  private fireJustPressed = false;
  private adsHeldMouse = false;
  private pointerDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private touchBridge: TouchInputBridge = {
    moveX: 0,
    moveZ: 0,
    sprint: false,
    firing: false,
    ads: false,
    crouching: false,
    jumpQueued: false,
    reloadQueued: false,
    lookDeltaX: 0,
    lookDeltaY: 0,
  };

  // Loop & pacing
  private disposed = false;
  private frameId = 0;
  private lastTickTime = performance.now();
  private lastRenderTime = performance.now();
  private hudEmitAccum = 0;
  private fpsSmoothed = 60;

  // Bound event listeners
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onMouseDownBound: (e: MouseEvent) => void;
  private onMouseUpBound: (e: MouseEvent) => void;
  private onMouseMoveBound: (e: MouseEvent) => void;
  private onWheelBound: (e: WheelEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;
  private onWindowBlurBound: () => void;
  private onVisibilityBound: () => void;

  constructor(
    container: HTMLElement,
    initialSettings: GraphicsSettings,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.graphicsSettings = initialSettings;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && initialSettings.antiAliasing !== 'off',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.setAttribute('data-testid', 'game-canvas');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xd9b38c);
    this.scene.fog = new THREE.FogExp2(0xd9b38c, 0.0085);

    this.camera = new THREE.PerspectiveCamera(68, width / height, 0.12, 260);
    this.scene.add(this.camera);

    // Studio PMREM reflection environment on GPU devices so metallic firearms gleam naturally;
    // software WebGL skips PMREM bake so first-paint 3D title flyover appears instantaneously
    if (!this.isSoftwareGl) {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextureSet(
      this.isSoftwareGl ? Math.min(512, initialSettings.textureResolution) : initialSettings.textureResolution,
      maxAniso,
    );

    this.setupLighting();
    this.buildKilaSectorWorld();
    this.buildPlayerAndViewmodels();
    this.buildPools();
    this.applyGraphicsSettings(initialSettings);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.onKeyDownBound = this.handleKeyDown.bind(this);
    this.onKeyUpBound = this.handleKeyUp.bind(this);
    this.onMouseDownBound = this.handleMouseDown.bind(this);
    this.onMouseUpBound = this.handleMouseUp.bind(this);
    this.onMouseMoveBound = this.handleMouseMove.bind(this);
    this.onWheelBound = this.handleWheel.bind(this);
    this.onContextMenuBound = (e: MouseEvent) => e.preventDefault();
    this.onWindowBlurBound = () => this.clearHeldInputs();
    this.onVisibilityBound = () => {
      if (document.hidden) this.clearHeldInputs();
    };

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    this.renderer.domElement.addEventListener('mousedown', this.onMouseDownBound);
    window.addEventListener('mouseup', this.onMouseUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    this.renderer.domElement.addEventListener('wheel', this.onWheelBound, { passive: true });
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenuBound);
    window.addEventListener('blur', this.onWindowBlurBound);
    document.addEventListener('visibilitychange', this.onVisibilityBound);

    // Spawn ambient units for the live title world tour and draw immediate first frame
    this.spawnTitleShowcaseUnits();
    this.updateTitleFlyover(0);
    this.renderer.render(this.scene, this.camera);
    this.startLoop();
  }

  private setupLighting(): void {
    // Warm golden-hour Rajasthani sunlight + cool desert sky/earth hemisphere bounce
    this.hemiLight = new THREE.HemisphereLight(0xaad4f5, 0x7b5638, this.isSoftwareGl ? 1.08 : 0.78);
    this.hemiLight.position.set(0, 50, 0);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffe1b8, this.isSoftwareGl ? 2.25 : 2.05);
    this.keyLight.position.set(42, 58, 28);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 10;
    this.keyLight.shadow.camera.far = 155;
    const d = 56;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.scene.add(this.keyLight);

    // Cool rim backlight for silhouette separation on operators & weapons
    const rim = new THREE.DirectionalLight(0x7fb4e8, 0.55);
    rim.position.set(-48, 26, -42);
    this.scene.add(rim);
  }

  private buildKilaSectorWorld(): void {
    // 1. Extended Desert Terrain (out to 220m, natural sandstone dune & cliff horizon)
    const desertGeo = new THREE.PlaneGeometry(360, 360, 44, 44);
    desertGeo.rotateX(-Math.PI / 2);
    const pos = desertGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const h = groundHeightAt(vx, vz);
      pos.setY(i, h > 0 ? h - 0.15 : -0.15);
    }
    desertGeo.computeVertexNormals();
    this.desertMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.desertMap,
      roughness: 0.92,
      metalness: 0.04,
    });
    const desertMesh = new THREE.Mesh(desertGeo, this.desertMat);
    desertMesh.receiveShadow = true;
    this.scene.add(desertMesh);

    // 2. Paved Sandstone Citadel Courtyard Floor (offset +0.02 above base to prevent Z-fighting)
    this.courtyardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.courtyardMap,
      bumpMap: this.textures.courtyardBump,
      bumpScale: 0.08,
      roughness: 0.85,
      metalness: 0.06,
    });
    const courtyard = new THREE.Mesh(new THREE.CircleGeometry(54, 48), this.courtyardMat);
    courtyard.rotation.x = -Math.PI / 2;
    courtyard.position.y = 0.0;
    courtyard.receiveShadow = true;
    this.scene.add(courtyard);

    // Subtle tactical capture zone ring around Suryagarh Relay
    this.zoneRingMat = new THREE.MeshBasicMaterial({
      color: 0xe87a24,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const zoneRing = new THREE.Mesh(new THREE.RingGeometry(ZONE_CENTER.radius - 0.35, ZONE_CENTER.radius, 48), this.zoneRingMat);
    zoneRing.rotation.x = -Math.PI / 2;
    zoneRing.position.set(ZONE_CENTER.x, 0.04, ZONE_CENTER.z);
    this.scene.add(zoneRing);

    // 3. Shared Architectural PBR Materials
    this.sandstoneMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.sandstoneMap,
      bumpMap: this.textures.sandstoneBump,
      bumpScale: 0.12,
      roughness: 0.82,
      metalness: 0.05,
    });
    const sandstoneMat = this.sandstoneMat;
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x242b34, roughness: 0.42, metalness: 0.72 });
    const saffronTrimMat = new THREE.MeshStandardMaterial({ color: 0xe87a24, roughness: 0.45, metalness: 0.35 });
    const emeraldTrimMat = new THREE.MeshStandardMaterial({ color: 0x2b9e6b, roughness: 0.48, metalness: 0.3 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x6f6860, roughness: 0.86, metalness: 0.08 });
    const oliveMat = new THREE.MeshStandardMaterial({ color: 0x4b5642, roughness: 0.76, metalness: 0.15 });
    const sandCrateMat = new THREE.MeshStandardMaterial({ color: 0xa48a69, roughness: 0.8, metalness: 0.12 });

    // 4. Populate arena obstacles with composite Rajasthani & military models
    for (const ob of ARENA_OBSTACLES) {
      if (ob.kind === 'relay_core') {
        const spire = createSuryagarhRelaySpire(sandstoneMat, darkMetalMat, saffronTrimMat);
        spire.group.position.set(ob.x, 0, ob.z);
        this.radarDish = spire.radarDish;
        this.beaconMat = spire.beaconMat;
        this.scene.add(spire.group);
      } else if (ob.kind === 'bastion') {
        const bastion = createRajasthaniBastion(ob.halfW * 2, ob.halfD * 2, ob.height, sandstoneMat, darkMetalMat);
        bastion.position.set(ob.x, 0, ob.z);
        this.scene.add(bastion);
      } else if (ob.kind === 'chhatri_pillar') {
        const chhatri = createChhatriPavilion(sandstoneMat, saffronTrimMat);
        chhatri.position.set(ob.x, 0, ob.z);
        this.scene.add(chhatri);
      } else if (ob.kind === 'barricade') {
        const bar = createTacticalBarricade(
          ob.halfW * 2,
          ob.halfD * 2,
          ob.height,
          concreteMat,
          saffronTrimMat,
          emeraldTrimMat,
        );
        bar.position.set(ob.x, 0, ob.z);
        this.scene.add(bar);
      } else if (ob.kind === 'crate_cluster') {
        const crates = createCrateCluster(oliveMat, sandCrateMat, darkMetalMat);
        crates.position.set(ob.x, 0, ob.z);
        this.scene.add(crates);
      }
    }

    // 5. Natural Outdoor Perimeter: Ring of Aravalli Sandstone Cliffs & Desert Palms (InstancedMesh)
    const cliffGeo = new THREE.DodecahedronGeometry(9.5, 1);
    const cliffMat = new THREE.MeshStandardMaterial({ color: 0x9b6e4e, roughness: 0.92, metalness: 0.04 });
    const cliffCount = 34;
    const cliffInst = new THREE.InstancedMesh(cliffGeo, cliffMat, cliffCount);
    cliffInst.receiveShadow = true;
    for (let i = 0; i < cliffCount; i++) {
      const ang = (i / cliffCount) * Math.PI * 2;
      const rad = 64 + (i % 3) * 8;
      const sx = 1.1 + ((i * 7) % 5) * 0.22;
      const sy = 0.85 + ((i * 11) % 6) * 0.28;
      const sz = 0.95 + ((i * 5) % 4) * 0.25;
      _dummy.position.set(Math.cos(ang) * rad, sy * 3.8, Math.sin(ang) * rad);
      _dummy.rotation.set((i % 3) * 0.15, ang + i, 0);
      _dummy.scale.set(sx, sy, sz);
      _dummy.updateMatrix();
      cliffInst.setMatrixAt(i, _dummy.matrix);
      _color.setHex(i % 2 === 0 ? 0xa97957 : 0x8f6244);
      cliffInst.setColorAt(i, _color);
    }
    cliffInst.computeBoundingSphere();
    this.scene.add(cliffInst);

    // Instanced Desert Palms / Aravalli Acacia trees along outer courtyard rim
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 5.4, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4430, roughness: 0.92 });
    const crownGeo = new THREE.ConeGeometry(2.5, 2.2, 7);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x45633a, roughness: 0.84 });
    const treeCount = 26;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    for (let i = 0; i < treeCount; i++) {
      const ang = (i / treeCount) * Math.PI * 2 + 0.14;
      const rad = 52.5 + (i % 2) * 3.2;
      const tx = Math.cos(ang) * rad;
      const tz = Math.sin(ang) * rad;
      const scale = 0.85 + ((i * 13) % 7) * 0.06;
      _dummy.position.set(tx, 2.6 * scale, tz);
      _dummy.rotation.set(0, ang, (i % 2 === 0 ? 1 : -1) * 0.06);
      _dummy.scale.set(scale, scale, scale);
      _dummy.updateMatrix();
      trunks.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(tx, 5.5 * scale, tz);
      _dummy.rotation.set(0, ang * 1.7, 0);
      _dummy.scale.set(scale * 1.1, scale * 0.9, scale * 1.1);
      _dummy.updateMatrix();
      crowns.setMatrixAt(i, _dummy.matrix);
      _color.setHex(i % 3 === 0 ? 0x4c6b3f : i % 3 === 1 ? 0x3f5a35 : 0x567346);
      crowns.setColorAt(i, _color);
    }
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.scene.add(trunks, crowns);

    // 6. Ambient Golden Thar Dust Motes (InstancedMesh)
    const dustCount = 48;
    const dustGeo = new THREE.OctahedronGeometry(0.11, 0);
    const dustMat = new THREE.MeshBasicMaterial({ color: 0xf6d5a3, transparent: true, opacity: 0.45 });
    this.dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustCount);
    this.dustMesh.frustumCulled = false;
    for (let i = 0; i < dustCount; i++) {
      this.dustData.push({
        x: (Math.random() - 0.5) * 90,
        y: 1.2 + Math.random() * 14,
        z: (Math.random() - 0.5) * 90,
        speed: 0.4 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
      });
    }
    this.scene.add(this.dustMesh);
  }

  private buildPlayerAndViewmodels(): void {
    this.rebuildPlayerRig();

    // First-person detailed real-world weapon viewmodels attached to camera
    this.fppWeaponRoot.position.set(0.24, -0.22, -0.44);
    this.camera.add(this.fppWeaponRoot);

    for (const id of WEAPON_ORDER) {
      const model = createRealWeaponModel(id);
      model.group.visible = id === this.activeWeapon;
      this.fppModels[id] = model;
      this.fppWeaponRoot.add(model.group);
    }
    this.syncCameraPerspectiveVisibility();
  }

  private rebuildPlayerRig(): void {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
    }
    this.playerRig = createOperatorRig({
      team: 'player',
      finish: this.finish,
      weaponId: this.activeWeapon,
      contactShadowTex: this.textures.contactShadowMap,
    });
    this.playerRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.scene.add(this.playerRig.root);
    this.syncCameraPerspectiveVisibility();
  }

  private buildPools(): void {
    const pGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, PARTICLE_POOL_SIZE);
    this.particleMesh.frustumCulled = false;
    this.scene.add(this.particleMesh);

    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.4,
        scale: 1,
        color: new THREE.Color(0xe87a24),
      });
      _dummy.position.set(0, -50, 0);
      _dummy.scale.setScalar(0.001);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
    }

    const tGeo = new THREE.CylinderGeometry(0.025, 0.025, 1, 6);
    tGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < TRACER_POOL_SIZE; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffc66d, transparent: true, opacity: 0 });
      const mesh = new THREE.Mesh(tGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.tracers.push({ mesh, mat, life: 0, maxLife: 0.09 });
    }
  }

  private spawnParticles(x: number, y: number, z: number, count: number, colorHex: number, speed = 6.5): void {
    for (let i = 0; i < count; i++) {
      const p = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      const a = Math.random() * Math.PI * 2;
      const up = 0.2 + Math.random() * 0.9;
      const spd = speed * (0.4 + Math.random() * 0.8);
      p.vx = Math.cos(a) * spd;
      p.vy = up * spd;
      p.vz = Math.sin(a) * spd;
      p.maxLife = 0.24 + Math.random() * 0.24;
      p.life = p.maxLife;
      p.scale = 0.65 + Math.random() * 0.9;
      p.color.setHex(colorHex);
    }
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3, colorHex: number): void {
    const beam = this.tracers[this.tracerCursor];
    this.tracerCursor = (this.tracerCursor + 1) % TRACER_POOL_SIZE;
    const dist = Math.max(0.2, from.distanceTo(to));
    beam.mesh.position.copy(from).lerp(to, 0.5);
    beam.mesh.lookAt(to);
    beam.mesh.scale.set(1, 1, dist);
    beam.mat.color.setHex(colorHex);
    beam.mat.opacity = 0.92;
    beam.maxLife = 0.085;
    beam.life = beam.maxLife;
    beam.mesh.visible = true;
  }

  private spawnTitleShowcaseUnits(): void {
    this.clearAllBots();
    // Place 2 allied Garuda operators and 3 patrol hostiles so the live title tour feels alive
    this.spawnBotUnit('ally', 'Vikram-02', 'vajra', -9, 14, 1);
    this.spawnBotUnit('ally', 'Rohan-03', 'shakti', 10, 16, 1);
    this.spawnBotUnit('enemy', 'Hostile-A', 'vajra', -16, -20, 1);
    this.spawnBotUnit('enemy', 'Hostile-B', 'shakti', 16, -24, 1);
    this.spawnBotUnit('enemy', 'Hostile-C', 'kavach', 0, -25, 1);
  }

  private clearAllBots(): void {
    for (const rig of this.botRigs.values()) {
      this.scene.remove(rig.root);
    }
    this.botRigs.clear();
    for (const line of this.botTelegraphLines.values()) {
      this.scene.remove(line);
    }
    this.botTelegraphLines.clear();
    this.bots = [];
  }

  private spawnBotUnit(
    team: 'ally' | 'enemy',
    callsign: string,
    archetype: 'vajra' | 'shakti' | 'kavach',
    x: number,
    z: number,
    diffScale: number,
  ): void {
    const id = `bot_${this.nextBotUid++}`;
    const bot = createBot(id, callsign, team, archetype, x, z, diffScale);
    this.bots.push(bot);

    const weaponId: WeaponId = archetype === 'shakti' ? 'trg42' : archetype === 'kavach' ? 'benelli' : team === 'ally' ? 'tavor' : 'ak203';
    const rig = createOperatorRig({
      team,
      archetype,
      weaponId,
      contactShadowTex: this.textures.contactShadowMap,
    });
    rig.root.position.set(x, 0, z);
    this.scene.add(rig.root);
    this.botRigs.set(id, rig);

    // Visible laser-sight telegraph beam for high-damage enemies
    const tGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 6);
    tGeo.rotateX(Math.PI / 2);
    const tMat = new THREE.MeshBasicMaterial({
      color: archetype === 'shakti' ? 0x22d3ee : 0xf97316,
      transparent: true,
      opacity: 0.78,
    });
    const tLine = new THREE.Mesh(tGeo, tMat);
    tLine.visible = false;
    this.scene.add(tLine);
    this.botTelegraphLines.set(id, tLine);
  }

  // --- Public API for React Game Shell ---

  public setGraphicsSettings(settings: GraphicsSettings): void {
    this.graphicsSettings = settings;
    this.applyGraphicsSettings(settings);
  }

  private applyGraphicsSettings(settings: GraphicsSettings): void {
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2) * settings.renderScale;
    this.renderer.setPixelRatio(Math.max(0.65, dpr));

    const shadowsOn = !this.isSoftwareGl && settings.shadows !== 'off';
    this.renderer.shadowMap.enabled = shadowsOn;
    if (this.keyLight) {
      this.keyLight.castShadow = shadowsOn;
      const mapSize = settings.shadows === 'high' ? 2048 : settings.shadows === 'medium' ? 1024 : 512;
      if (this.keyLight.shadow.mapSize.width !== mapSize) {
        this.keyLight.shadow.mapSize.set(mapSize, mapSize);
        if (this.keyLight.shadow.map) {
          this.keyLight.shadow.map.dispose();
          this.keyLight.shadow.map = null;
        }
      }
    }

    const aniso =
      settings.textureResolution >= 2048
        ? 16
        : settings.textureResolution >= 1024
          ? 8
          : settings.textureResolution >= 512
            ? 4
            : 1;
    this.textures.setAnisotropy(aniso);

    const fogDensity =
      settings.viewDistance === 'near'
        ? 0.0145
        : settings.viewDistance === 'medium'
          ? 0.0105
          : settings.viewDistance === 'far'
            ? 0.0082
            : 0.0062;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = fogDensity;
    }

    this.handleResize();
  }

  public setMode(mode: GameModeId): void {
    this.mode = mode;
  }

  public setMapId(mapId: MapId): void {
    this.mapId = mapId;
    const spec = REGIONAL_MAPS.find((m) => m.id === mapId) ?? REGIONAL_MAPS[1];
    this.scene.background = new THREE.Color(spec.skyHex);
    this.scene.fog = new THREE.FogExp2(spec.skyHex, spec.fogDensity);
    if (this.keyLight) this.keyLight.color.setHex(spec.sunHex);
    if (this.hemiLight) {
      this.hemiLight.color.setHex(spec.hemiSkyHex);
      this.hemiLight.groundColor.setHex(spec.hemiGroundHex);
    }
    if (this.courtyardMat) this.courtyardMat.color.setHex(spec.courtyardTintHex);
    if (this.desertMat) {
      this.desertMat.color.setHex(mapId === 'bharat_01_himalaya' ? 0xdbe7ef : 0xffffff);
    }
    if (this.sandstoneMat) {
      this.sandstoneMat.color.setHex(mapId === 'bharat_01_himalaya' ? 0xb4bec7 : 0xffffff);
    }
  }

  public setCharacter(characterId: CharacterId): void {
    this.activeCharacterId = characterId;
    const char = OPERATOR_CHARACTERS.find((c) => c.id === characterId);
    if (char) {
      this.finish = char.defaultFinish;
      this.rebuildPlayerRig();
      if (this.playerRig && this.playerRig.hitFlashMaterials.length >= 3) {
        this.playerRig.hitFlashMaterials[0].color.setHex(char.armorHex.primary);
        this.playerRig.hitFlashMaterials[1].color.setHex(char.armorHex.secondary);
        this.playerRig.hitFlashMaterials[2].color.setHex(char.armorHex.accent);
      }
    }
  }

  public triggerEmote(emoteId: EmoteId): void {
    const emote = EMOTE_CATALOG.find((e) => e.id === emoteId);
    if (!emote) return;
    this.activeEmote = { id: emoteId, timer: emote.durationSec, duration: emote.durationSec };
    if (this.phase === 'playing' && this.cameraMode === 'fpp') {
      this.setCameraMode('tpp');
    }
    this.spawnParticles(this.player.x, this.player.y + 1.4, this.player.z, 14, 0xf59e0b, 4.8);
    soundEngine.playKillConfirm();
  }

  public setSquadNames(names: string[]): void {
    this.squadNames = names.slice(0, 3);
  }

  public setOperatorFinish(finish: OperatorFinishId): void {
    this.finish = finish;
    this.rebuildPlayerRig();
  }

  public setStartingWeapon(weaponId: WeaponId): void {
    this.switchWeapon(weaponId);
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    this.syncCameraPerspectiveVisibility();
    this.emitHudSnapshot();
  }

  public toggleCameraMode(): CameraMode {
    this.cameraMode = this.cameraMode === 'tpp' ? 'fpp' : 'tpp';
    this.syncCameraPerspectiveVisibility();
    this.emitHudSnapshot();
    return this.cameraMode;
  }

  private syncCameraPerspectiveVisibility(): void {
    const showFpp = this.phase === 'playing' && this.cameraMode === 'fpp';
    this.fppWeaponRoot.visible = showFpp;
    if (this.playerRig) {
      this.playerRig.root.visible = !showFpp;
    }
    for (const id of WEAPON_ORDER) {
      if (this.fppModels[id]) {
        this.fppModels[id].group.visible = id === this.activeWeapon;
      }
    }
  }

  public startMatch(mode?: GameModeId): void {
    if (mode) this.mode = mode;
    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.callbacks.onPhaseChange('playing');

    this.clearHeldInputs();
    this.player = createInitialPlayerPhysics();
    this.playerYaw = 0; // Face directly north toward the Suryagarh Relay Spire
    this.playerPitch = -0.02;
    this.playerHp = this.playerMaxHp;
    this.playerShield = this.playerMaxShield;
    this.shieldRegenDelay = 0;
    this.weaponStates = createInitialWeaponStates();
    this.fireCooldown = 0;
    this.recoilOffset = 0;
    this.allyScore = 0;
    this.enemyScore = 0;
    this.targetScore = this.mode === 'zone' ? 100 : 15;
    this.zoneProgress = 0;
    this.zoneOwner = 'neutral';
    this.wave = 1;
    this.combo = 0;
    this.comboTimer = 0;
    this.score = 0;
    this.eliminations = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.elapsedSec = 0;
    this.spawnTimer = 0;
    this.defeatBeatTimer = 0;
    this.pendingDefeat = false;
    this.hitstopTimer = 0;
    this.trauma = 0;
    this.hitMarkerAlpha = 0;
    this.damageFlashAlpha = 0;
    this.combatActivityTimer = 6;
    this.killFeed = [];

    this.clearAllBots();
    // Spawn allied Garuda squadmates (for TDM & Zone Control)
    if (this.mode !== 'survival') {
      const allySpawns = [
        { x: -7, z: 28 },
        { x: 7, z: 28 },
        { x: -16, z: 22 },
      ];
      const count = Math.max(2, Math.min(3, this.squadNames.length));
      for (let i = 0; i < count; i++) {
        const name = this.squadNames[i] || `Garuda-0${i + 2}`;
        const sp = allySpawns[i];
        this.spawnBotUnit('ally', name, i === 1 ? 'shakti' : 'vajra', sp.x, sp.z, 1);
      }
    }

    // Spawn opening enemy squad with clear separation so player survives first seconds comfortably
    this.spawnEnemyWave(1, 4);

    // Snap camera smoothly into gameplay rig behind player
    this.smoothCamPos.set(this.player.x + 1.2, this.player.y + 2.4, this.player.z + 4.8);
    this.smoothCamLook.set(this.player.x, this.player.y + 1.5, this.player.z - 12);
    this.syncCameraPerspectiveVisibility();
    this.emitHudSnapshot();
  }

  public pauseMatch(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    document.body.dataset.state = 'paused';
    this.clearHeldInputs();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.callbacks.onPhaseChange('paused');
  }

  public resumeMatch(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    document.body.dataset.state = 'playing';
    this.clearHeldInputs();
    this.syncCameraPerspectiveVisibility();
    this.callbacks.onPhaseChange('playing');
  }

  public returnToTitle(): void {
    this.phase = 'title';
    document.body.dataset.state = 'title';
    this.clearHeldInputs();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.spawnTitleShowcaseUnits();
    this.syncCameraPerspectiveVisibility();
    this.callbacks.onPhaseChange('title');
  }

  public switchWeapon(weaponId: WeaponId): void {
    if (this.activeWeapon === weaponId) return;
    this.activeWeapon = weaponId;
    this.fireCooldown = 0.14;
    this.combatActivityTimer = 5;
    // Update TPP weapon model on player rig
    if (this.playerRig) {
      while (this.playerRig.weaponMount.children.length > 0) {
        this.playerRig.weaponMount.remove(this.playerRig.weaponMount.children[0]);
      }
      const nextModel = createRealWeaponModel(weaponId);
      nextModel.group.scale.setScalar(0.82);
      this.playerRig.weaponMount.add(nextModel.group);
      this.playerRig.muzzlePoint = nextModel.muzzlePoint;
    }
    this.syncCameraPerspectiveVisibility();
    soundEngine.playReloadClick();
    this.emitHudSnapshot();
  }

  public triggerReload(): void {
    const cur = this.weaponStates[this.activeWeapon];
    const next = startReload(cur);
    if (next !== cur) {
      this.weaponStates[this.activeWeapon] = next;
      this.combatActivityTimer = 5;
      soundEngine.playReloadClick();
      this.emitHudSnapshot();
    }
  }

  public updateTouchInput(patch: Partial<TouchInputBridge>): void {
    Object.assign(this.touchBridge, patch);
  }

  public addTouchLookDelta(dx: number, dy: number): void {
    this.touchBridge.lookDeltaX += dx;
    this.touchBridge.lookDeltaY += dy;
  }

  private spawnEnemyWave(waveNum: number, count: number): void {
    const enemySpawnPoints = [
      { x: -18, z: -36 },
      { x: 18, z: -36 },
      { x: 0, z: -40 },
      { x: -34, z: -18 },
      { x: 34, z: -18 },
      { x: -28, z: -30 },
      { x: 28, z: -30 },
    ];
    const callsigns = ['Kala-01', 'Rakshak-02', 'Vayu-03', 'Naga-04', 'Bheem-05', 'Shikari-06'];
    const diffScale = 1 + (waveNum - 1) * 0.18;

    for (let i = 0; i < count; i++) {
      const sp = enemySpawnPoints[(i + waveNum * 2) % enemySpawnPoints.length];
      const archetype = pickArchetypeForWave(waveNum, i);
      const jitterX = (Math.random() - 0.5) * 4;
      const jitterZ = (Math.random() - 0.5) * 4;
      const label = callsigns[(this.nextBotUid + i) % callsigns.length];
      this.spawnBotUnit('enemy', label, archetype, sp.x + jitterX, sp.z + jitterZ, diffScale);
    }
  }

  private clearHeldInputs(): void {
    this.keys.clear();
    this.fireHeldMouse = false;
    this.fireJustPressed = false;
    this.adsHeldMouse = false;
    this.pointerDragging = false;
    this.jumpJustPressed = false;
    this.touchBridge.moveX = 0;
    this.touchBridge.moveZ = 0;
    this.touchBridge.firing = false;
    this.touchBridge.ads = false;
    this.touchBridge.sprint = false;
  }

  // --- Event Listeners ---

  private handleResize(): void {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    // Ignore typing inside input elements (e.g., Add Friend input)
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }

    if (this.phase === 'paused') {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        this.resumeMatch();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      this.pauseMatch();
      return;
    }

    if (!this.keys.has(e.code)) {
      if (e.code === 'Space') {
        e.preventDefault();
        this.jumpJustPressed = true;
      }
      if (e.code === 'KeyR') {
        this.triggerReload();
      }
      if (e.code === 'KeyV') {
        this.toggleCameraMode();
      }
      if (e.code === 'Digit1') this.switchWeapon('ak203');
      if (e.code === 'Digit2') this.switchWeapon('tavor');
      if (e.code === 'Digit3') this.switchWeapon('benelli');
      if (e.code === 'Digit4') this.switchWeapon('trg42');
    }

    this.keys.add(e.code);
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.phase !== 'playing') return;
    if (e.button === 0) {
      this.fireHeldMouse = true;
      this.fireJustPressed = true;
      this.pointerDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    } else if (e.button === 2) {
      this.adsHeldMouse = true;
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (e.button === 0) {
      this.fireHeldMouse = false;
      this.pointerDragging = false;
    } else if (e.button === 2) {
      this.adsHeldMouse = false;
    }
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.phase !== 'playing') return;
    const isLocked = document.pointerLockElement === this.renderer.domElement;
    if (isLocked) {
      this.applyLookDelta(e.movementX, e.movementY, 0.0022);
    } else if (this.pointerDragging || e.buttons === 1 || e.buttons === 2) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.applyLookDelta(dx, dy, 0.0042);
    }
  }

  private handleWheel(e: WheelEvent): void {
    if (this.phase !== 'playing') return;
    const idx = WEAPON_ORDER.indexOf(this.activeWeapon);
    const nextIdx = (idx + (e.deltaY > 0 ? 1 : -1) + WEAPON_ORDER.length) % WEAPON_ORDER.length;
    this.switchWeapon(WEAPON_ORDER[nextIdx]);
  }

  private applyLookDelta(dx: number, dy: number, sens: number): void {
    this.playerYaw -= dx * sens;
    this.playerPitch = Math.max(-0.78, Math.min(0.68, this.playerPitch - dy * sens));
  }

  // --- Shooting & Hitscan Ballistics ---

  private fireActiveWeapon(isAds: boolean): void {
    const spec = WEAPON_SPECS[this.activeWeapon];
    const wState = this.weaponStates[this.activeWeapon];
    if (!canFireWeapon(wState, this.fireCooldown)) {
      if (wState.ammoInMag === 0 && !wState.reloading) {
        this.triggerReload();
      }
      return;
    }

    this.weaponStates[this.activeWeapon] = consumeShot(wState);
    this.fireCooldown = 1 / spec.fireRateRps;
    this.recoilOffset = Math.min(0.18, this.recoilOffset + spec.recoilKick * 2.2);
    this.playerPitch = Math.min(0.68, this.playerPitch + spec.recoilKick * (isAds ? 0.55 : 0.9));
    this.trauma = Math.min(1, this.trauma + (this.activeWeapon === 'benelli' || this.activeWeapon === 'trg42' ? 0.34 : 0.14));
    this.combatActivityTimer = 6;
    this.shotsFired++;

    soundEngine.playGunshot(this.activeWeapon);

    // Muzzle world origin
    if (this.cameraMode === 'fpp') {
      this.fppModels[this.activeWeapon].muzzlePoint.getWorldPosition(_vecA);
    } else {
      this.playerRig.muzzlePoint.getWorldPosition(_vecA);
    }

    const isMoving = Math.hypot(this.player.vx, this.player.vz) > 0.6;
    const spread = computeSpreadRad(this.activeWeapon, isAds, isMoving, this.player.crouching);

    let anyHit = false;
    let anyCrit = false;

    for (let p = 0; p < spec.pellets; p++) {
      // Camera center ray with weapon spread
      _raycaster.setFromCamera(
        new THREE.Vector2((Math.random() - 0.5) * spread * 2.2, (Math.random() - 0.5) * spread * 2.2),
        this.camera,
      );
      const rayOrig = _raycaster.ray.origin;
      const rayDir = _raycaster.ray.direction;

      // Check obstacle distance first
      const wallDist = raycastObstacles(
        rayOrig.x,
        rayOrig.y,
        rayOrig.z,
        rayDir.x,
        rayDir.y,
        rayDir.z,
        spec.rangeMeters,
        ARENA_OBSTACLES,
      );
      let bestDist = wallDist ?? spec.rangeMeters;
      let hitBot: CombatBot | null = null;
      let isHeadshot = false;

      // Analytical ray vs enemy cylinder/headsphere intersection (zero scene traversal cost!)
      for (const bot of this.bots) {
        if (!bot.alive || bot.team !== 'enemy') continue;
        const botScale = bot.archetype === 'kavach' ? 1.18 : 1.0;
        const toBotX = bot.x - rayOrig.x;
        const toBotY = 1.1 * botScale - rayOrig.y;
        const toBotZ = bot.z - rayOrig.z;
        const proj = toBotX * rayDir.x + toBotY * rayDir.y + toBotZ * rayDir.z;
        if (proj <= 0.4 || proj >= bestDist) continue;

        const px = rayOrig.x + rayDir.x * proj;
        const py = rayOrig.y + rayDir.y * proj;
        const pz = rayOrig.z + rayDir.z * proj;
        const horizDist = Math.hypot(px - bot.x, pz - bot.z);

        const headY = 1.68 * botScale;
        const headDist = Math.hypot(px - bot.x, py - headY, pz - bot.z);
        if (headDist <= 0.34 * botScale) {
          bestDist = proj;
          hitBot = bot;
          isHeadshot = true;
        } else if (horizDist <= 0.56 * botScale && py >= 0.05 && py <= 1.72 * botScale) {
          bestDist = proj;
          hitBot = bot;
          isHeadshot = false;
        }
      }

      _vecB.copy(rayOrig).addScaledVector(rayDir, bestDist);
      const tracerColor = this.activeWeapon === 'trg42' ? 0x67e8f9 : 0xffcb74;
      this.spawnTracer(_vecA, _vecB, tracerColor);

      if (hitBot) {
        anyHit = true;
        if (isHeadshot) anyCrit = true;
        const { finalDamage, shielded } = computeDamageAgainstBot(
          hitBot,
          spec.damage,
          this.player.x,
          this.player.z,
          isHeadshot,
        );
        hitBot.hp -= finalDamage;
        hitBot.hitFlashTimer = 0.08;
        this.spawnParticles(_vecB.x, _vecB.y, _vecB.z, isHeadshot ? 12 : 6, shielded ? 0x60a5fa : 0xe87a24, 6.2);

        if (hitBot.hp <= 0 && hitBot.alive) {
          this.handleBotEliminated(hitBot, 'GARUDA-01', spec.code, true);
        }
      } else {
        // Sandstone dust impact spark
        this.spawnParticles(_vecB.x, _vecB.y, _vecB.z, 4, 0xd8b48a, 4.2);
      }
    }

    // Muzzle flash particles
    this.spawnParticles(_vecA.x, _vecA.y, _vecA.z, 3, 0xffd27d, 3.0);

    if (anyHit) {
      this.shotsHit++;
      this.hitMarkerAlpha = 1.0;
      this.hitMarkerCrit = anyCrit;
      soundEngine.playHitMarker(anyCrit);
    }

    if (this.weaponStates[this.activeWeapon].ammoInMag === 0) {
      this.triggerReload();
    }
  }

  private handleBotEliminated(bot: CombatBot, killerName: string, weaponCode: string, isPlayerKiller: boolean): void {
    bot.alive = false;
    bot.koTimer = 0.45;
    bot.hasAttackToken = false;

    this.killFeed.unshift({
      id: this.killFeedSeq++,
      killer: killerName,
      victim: bot.callsign,
      weaponCode,
      isPlayerKiller,
      timestamp: this.elapsedSec,
    });
    if (this.killFeed.length > 4) this.killFeed.pop();

    if (bot.team === 'enemy') {
      if (this.mode === 'tdm') this.allyScore++;
      if (isPlayerKiller) {
        this.eliminations++;
        this.combo++;
        this.comboTimer = 5.5;
        const cfg = ARCHETYPE_CONFIG[bot.archetype];
        this.score += cfg.scoreValue * Math.min(4, 1 + Math.floor(this.combo / 2));
        this.hitstopTimer = 0.042;
        this.trauma = Math.min(1, this.trauma + 0.25);
        soundEngine.playKillConfirm();
      }
      this.spawnParticles(bot.x, 1.15, bot.z, 18, 0xe87a24, 7.5);
    } else {
      if (this.mode === 'tdm') this.enemyScore++;
      this.spawnParticles(bot.x, 1.15, bot.z, 14, 0x2b9e6b, 6.5);
    }
  }

  // --- Main Simulation & Render Loop ---

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      const elapsedSinceRender = now - this.lastRenderTime;
      const minFrameMs = 1000 / this.graphicsSettings.fpsCap;

      // Enforce Android FPS cap (30 / 60 / 90 FPS) cleanly on GPU devices
      if (!this.isSoftwareGl && elapsedSinceRender < minFrameMs - 1.2) {
        this.frameId = requestAnimationFrame(tick);
        return;
      }

      const rawDt = (now - this.lastTickTime) / 1000;
      this.lastTickTime = now;
      this.lastRenderTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      const instFps = rawDt > 0 ? Math.min(this.graphicsSettings.fpsCap, 1 / rawDt) : this.graphicsSettings.fpsCap;
      this.fpsSmoothed = this.fpsSmoothed * 0.9 + instFps * 0.1;

      this.updateScene(dt);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.scheduleAfterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      this.frameId = window.setTimeout(tick, 16);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private scheduleAfterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateScene(dt: number): void {
    // Rotate central Suryagarh radar dish & drift golden dust motes in all non-paused phases
    if (this.phase !== 'paused') {
      if (this.radarDish) {
        this.radarDish.rotation.y += dt * 0.65;
      }
      const timeSec = performance.now() * 0.001;
      for (let i = 0; i < this.dustData.length; i++) {
        const d = this.dustData[i];
        d.x += dt * d.speed * 0.9;
        if (d.x > 46) d.x = -46;
        const bobY = d.y + Math.sin(timeSec * 0.9 + d.phase) * 0.55;
        _dummy.position.set(d.x, bobY, d.z);
        _dummy.rotation.set(timeSec * 0.4 + d.phase, timeSec * 0.6, 0);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        this.dustMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.dustMesh.instanceMatrix.needsUpdate = true;
    }

    if (this.phase === 'title') {
      this.updateTitleFlyover(dt);
      return;
    }

    if (this.phase === 'paused' || this.phase === 'gameover') {
      return;
    }

    // Active Playing Simulation
    this.hitMarkerAlpha = Math.max(0, this.hitMarkerAlpha - dt * 4.5);
    this.damageFlashAlpha = Math.max(0, this.damageFlashAlpha - dt * 2.4);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    this.recoilOffset = Math.max(0, this.recoilOffset - dt * 0.72);
    this.combatActivityTimer = Math.max(0, this.combatActivityTimer - dt);

    // Hitstop pauses gameplay kinematics briefly while particles/shake stay alive
    let simDt = dt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      simDt = 0;
    }

    if (this.pendingDefeat) {
      this.defeatBeatTimer -= dt;
      this.updateParticlesAndTracers(dt);
      if (this.defeatBeatTimer <= 0) {
        this.finalizeMatch(false, this.mode === 'survival' ? 'Operator Down in Kila Sector 04' : 'Squad Leader Eliminated');
      }
      return;
    }

    if (simDt > 0) {
      this.elapsedSec += simDt;
      this.fireCooldown = Math.max(0, this.fireCooldown - simDt);

      if (this.comboTimer > 0) {
        this.comboTimer -= simDt;
        if (this.comboTimer <= 0) this.combo = 0;
      }

      // Shield recharge after 4s out of fire
      if (this.shieldRegenDelay > 0) {
        this.shieldRegenDelay = Math.max(0, this.shieldRegenDelay - simDt);
      } else if (this.playerShield < this.playerMaxShield) {
        this.playerShield = Math.min(this.playerMaxShield, this.playerShield + 14 * simDt);
      }

      // Apply queued touch look delta
      if (this.touchBridge.lookDeltaX !== 0 || this.touchBridge.lookDeltaY !== 0) {
        this.applyLookDelta(this.touchBridge.lookDeltaX, this.touchBridge.lookDeltaY, 0.0052);
        this.touchBridge.lookDeltaX = 0;
        this.touchBridge.lookDeltaY = 0;
      }

      if (this.touchBridge.reloadQueued) {
        this.touchBridge.reloadQueued = false;
        this.triggerReload();
      }

      // Active weapon reload tick
      const rel = stepReload(this.weaponStates[this.activeWeapon], simDt);
      this.weaponStates[this.activeWeapon] = rel.next;
      if (rel.completed) {
        soundEngine.playReloadClick();
      }

      // Combine Keyboard + Touch movement input
      let moveX = this.touchBridge.moveX;
      let moveZ = this.touchBridge.moveZ;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ += 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ -= 1;

      const isAds = this.adsHeldMouse || this.keys.has('KeyE') || this.touchBridge.ads;
      const isSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchBridge.sprint;
      const isCrouch = this.keys.has('KeyC') || this.keys.has('ControlLeft') || this.touchBridge.crouching;
      const jumpPressed = this.jumpJustPressed || this.touchBridge.jumpQueued;
      this.jumpJustPressed = false;
      this.touchBridge.jumpQueued = false;

      if (isAds) this.combatActivityTimer = Math.max(this.combatActivityTimer, 2.2);

      this.player = stepPlayerPhysics(
        this.player,
        {
          moveX,
          moveZ,
          yaw: this.playerYaw,
          sprint: isSprint,
          crouch: isCrouch,
          jumpJustPressed: jumpPressed,
          jumpHeld: this.keys.has('Space'),
          ads: isAds,
        },
        simDt,
      );

      // Gait-synced footsteps
      if (this.player.grounded && this.player.gaitDistance - this.lastFootstepGait > 2.35) {
        this.lastFootstepGait = this.player.gaitDistance;
        soundEngine.playFootstep();
      }

      // Firing logic (auto vs semi-auto edge)
      const spec = WEAPON_SPECS[this.activeWeapon];
      const wantsFire = spec.auto
        ? this.fireHeldMouse || this.touchBridge.firing
        : this.fireJustPressed || this.touchBridge.firing;
      this.fireJustPressed = false;
      if (wantsFire) {
        this.fireActiveWeapon(isAds);
      }

      // Update player TPP 3D character rig & active 3D Emote animation
      this.updateOperatorRigVisuals(this.playerRig, this.player.x, this.player.y, this.player.z, this.playerYaw, this.player.gaitDistance, this.player.crouching, 0, true, 0);
      if (this.activeEmote) {
        this.activeEmote.timer -= simDt;
        const t = this.activeEmote.duration - Math.max(0, this.activeEmote.timer);
        if (this.activeEmote.id === 'bhangra') {
          this.playerRig.bodyGroup.position.y += Math.abs(Math.sin(t * 9.5)) * 0.24;
          this.playerRig.bodyGroup.rotation.z = Math.sin(t * 9.5) * 0.16;
          this.playerRig.rightArm.rotation.x = -1.6 + Math.sin(t * 11) * 0.45;
        } else if (this.activeEmote.id === 'namaste') {
          this.playerRig.bodyGroup.rotation.x = Math.sin(Math.min(1, t / 0.8) * Math.PI) * 0.28;
          this.playerRig.rightArm.rotation.x = -0.85;
        } else if (this.activeEmote.id === 'bat_salute' || this.activeEmote.id === 'garuda_salute') {
          this.playerRig.rightArm.rotation.x = -2.2;
          this.playerRig.bodyGroup.position.y += Math.sin(t * 4) * 0.06;
        } else {
          this.playerRig.bodyGroup.rotation.y = Math.sin(t * 5) * 0.35;
          this.playerRig.rightArm.rotation.x = -1.2;
        }
        if (this.activeEmote.timer <= 0) {
          this.activeEmote = null;
          this.playerRig.bodyGroup.rotation.set(0, 0, 0);
          this.playerRig.rightArm.rotation.set(0, 0, 0);
        }
      } else {
        this.playerRig.bodyGroup.rotation.z = 0;
        this.playerRig.bodyGroup.rotation.y = 0;
        this.playerRig.rightArm.rotation.x = 0;
      }

      // Step AI Bots
      const diffScale = 1 + (this.wave - 1) * 0.16 + this.elapsedSec * 0.003;
      const aiResult = stepBotsAI(this.bots, this.player.x, this.player.z, this.playerHp > 0, this.mode, simDt, diffScale);
      this.telegraphWarning = aiResult.telegraphWarning;
      if (this.telegraphWarning) this.combatActivityTimer = Math.max(this.combatActivityTimer, 2.5);

      for (const evt of aiResult.events) {
        _vecA.set(evt.fromX, 1.38, evt.fromZ);
        _vecB.set(evt.targetX, 1.25, evt.targetZ);
        this.spawnTracer(_vecA, _vecB, evt.team === 'ally' ? 0x34d399 : evt.archetype === 'shakti' ? 0x22d3ee : 0xf97316);

        if (evt.damage <= 0) continue;
        if (evt.hitsPlayer) {
          this.applyDamageToPlayer(evt.damage);
        } else if (evt.targetBotId) {
          const tb = this.bots.find((b) => b.id === evt.targetBotId);
          if (tb && tb.alive) {
            tb.hp -= evt.damage;
            tb.hitFlashTimer = 0.08;
            if (tb.hp <= 0) {
              this.handleBotEliminated(tb, evt.botCallsign, evt.team === 'ally' ? 'TAR-21' : 'AK-203', false);
            }
          }
        }
      }

      // Update bot 3D visuals, KO topple animations & telegraph laser lines
      this.updateBotsVisuals(simDt);

      // Zone Control & Wave / Respawn director
      this.updateModeDirector(simDt);

      // Check Victory / Defeat outcome
      const outcome = checkModeOutcome({
        mode: this.mode,
        playerHp: this.playerHp,
        allyScore: Math.floor(this.allyScore),
        enemyScore: Math.floor(this.enemyScore),
        targetScore: this.targetScore,
      });
      if (outcome.ended) {
        if (!outcome.victory && this.playerHp <= 0) {
          this.pendingDefeat = true;
          this.defeatBeatTimer = 0.52;
        } else {
          this.finalizeMatch(outcome.victory, outcome.reason);
          return;
        }
      }

      this.updateGameplayCamera(simDt, isAds);
    }

    this.updateParticlesAndTracers(dt);

    // Throttled HUD snapshot push (~12Hz)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private applyDamageToPlayer(dmg: number): void {
    this.combatActivityTimer = 6;
    this.shieldRegenDelay = 4.0;
    this.damageFlashAlpha = 0.9;
    this.trauma = Math.min(1, this.trauma + 0.38);
    soundEngine.playPlayerHurt();

    let remaining = dmg;
    if (this.playerShield > 0) {
      const absorbed = Math.min(this.playerShield, remaining);
      this.playerShield -= absorbed;
      remaining -= absorbed;
    }
    if (remaining > 0) {
      this.playerHp = Math.max(0, this.playerHp - remaining);
    }
  }

  private updateModeDirector(dt: number): void {
    const aliveEnemies = this.bots.filter((b) => b.alive && b.team === 'enemy').length;
    const aliveAllies = this.bots.filter((b) => b.alive && b.team === 'ally').length;

    // Remove finished KO bodies
    for (let i = this.bots.length - 1; i >= 0; i--) {
      const b = this.bots[i];
      if (!b.alive && b.koTimer <= 0) {
        const rig = this.botRigs.get(b.id);
        if (rig) {
          this.scene.remove(rig.root);
          this.botRigs.delete(b.id);
        }
        const line = this.botTelegraphLines.get(b.id);
        if (line) {
          this.scene.remove(line);
          this.botTelegraphLines.delete(b.id);
        }
        this.bots.splice(i, 1);
      }
    }

    if (this.mode === 'zone') {
      const playerInZone = Math.hypot(this.player.x - ZONE_CENTER.x, this.player.z - ZONE_CENTER.z) <= ZONE_CENTER.radius;
      let alliesInZone = playerInZone ? 1 : 0;
      let enemiesInZone = 0;
      for (const b of this.bots) {
        if (!b.alive) continue;
        if (Math.hypot(b.x - ZONE_CENTER.x, b.z - ZONE_CENTER.z) <= ZONE_CENTER.radius) {
          if (b.team === 'ally') alliesInZone++;
          else enemiesInZone++;
        }
      }
      const delta = (alliesInZone - enemiesInZone) * 18 * dt;
      this.zoneProgress = Math.max(-100, Math.min(100, this.zoneProgress + delta));
      if (this.zoneProgress >= 55) this.zoneOwner = 'ally';
      else if (this.zoneProgress <= -55) this.zoneOwner = 'enemy';
      else this.zoneOwner = 'neutral';

      if (this.zoneOwner === 'ally') {
        this.allyScore = Math.min(this.targetScore, this.allyScore + 5.8 * dt);
        this.zoneRingMat.color.setHex(0x2b9e6b);
        this.beaconMat.color.setHex(0x2b9e6b);
        this.beaconMat.emissive.setHex(0x2b9e6b);
      } else if (this.zoneOwner === 'enemy') {
        this.enemyScore = Math.min(this.targetScore, this.enemyScore + 4.8 * dt);
        this.zoneRingMat.color.setHex(0xd9463e);
        this.beaconMat.color.setHex(0xd9463e);
        this.beaconMat.emissive.setHex(0xd9463e);
      } else {
        this.zoneRingMat.color.setHex(0xe87a24);
        this.beaconMat.color.setHex(0xe87a24);
        this.beaconMat.emissive.setHex(0xe87a24);
      }
    }

    // Spawn reinforcement logic
    this.spawnTimer += dt;
    if (this.mode === 'survival') {
      if (aliveEnemies === 0) {
        this.wave++;
        this.score += 300;
        this.playerShield = this.playerMaxShield;
        this.playerHp = Math.min(this.playerMaxHp, this.playerHp + 25);
        // Resupply reserve ammo on new wave
        for (const id of WEAPON_ORDER) {
          this.weaponStates[id].reserveAmmo = WEAPON_SPECS[id].reserveMax;
        }
        this.spawnEnemyWave(this.wave, Math.min(7, 3 + this.wave));
      }
    } else {
      if (aliveEnemies < 4 && this.spawnTimer > 3.2) {
        this.spawnTimer = 0;
        this.spawnEnemyWave(this.wave, 1);
      }
      if (aliveAllies < 2 && this.spawnTimer > 2.5) {
        const name = this.squadNames[aliveAllies % this.squadNames.length] || 'Garuda-02';
        this.spawnBotUnit('ally', name, 'vajra', (Math.random() - 0.5) * 16, 28, 1);
      }
    }
  }

  private updateTitleFlyover(dt: number): void {
    this.titleOrbitAngle += dt * 0.14;
    const radius = 37;
    const camX = Math.sin(this.titleOrbitAngle) * radius;
    const camZ = Math.cos(this.titleOrbitAngle) * radius;
    const camY = 12.5 + Math.sin(this.titleOrbitAngle * 1.4) * 1.8;
    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(0, 4.5, -2);
    if (this.camera.fov !== 58) {
      this.camera.fov = 58;
      this.camera.updateProjectionMatrix();
    }

    // Gently idle showcase operators
    const t = performance.now() * 0.001;
    for (const bot of this.bots) {
      const rig = this.botRigs.get(bot.id);
      if (rig) {
        rig.root.position.set(bot.x, 0, bot.z);
        rig.root.rotation.y = bot.yaw + Math.sin(t * 0.7 + bot.x) * 0.2;
      }
    }
  }

  private updateGameplayCamera(dt: number, isAds: boolean): void {
    const spec = WEAPON_SPECS[this.activeWeapon];
    const targetFov = isAds ? spec.adsFov : this.player.sprinting ? 74 : 66;
    const fovAlpha = 1 - Math.exp(-12 * dt);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * fovAlpha;
      this.camera.updateProjectionMatrix();
    }

    const eyeHeight = this.player.crouching ? 1.18 : 1.66;
    const sinY = Math.sin(this.playerYaw);
    const cosY = Math.cos(this.playerYaw);
    const cosP = Math.cos(this.playerPitch);
    const sinP = Math.sin(this.playerPitch);

    // Forward look vector
    _dir.set(-sinY * cosP, sinP, -cosY * cosP).normalize();

    const shakeMag = this.trauma * this.trauma * 0.16;
    const shakeX = (Math.random() - 0.5) * shakeMag;
    const shakeY = (Math.random() - 0.5) * shakeMag;

    if (this.cameraMode === 'fpp') {
      const bob = this.player.grounded && Math.hypot(this.player.vx, this.player.vz) > 0.5
        ? Math.sin(this.player.gaitDistance * 2.6) * 0.045
        : 0;
      this.camera.position.set(this.player.x + shakeX * 0.4, this.player.y + eyeHeight + bob + shakeY * 0.4, this.player.z);
      _vecC.copy(this.camera.position).addScaledVector(_dir, 20);
      this.camera.lookAt(_vecC);

      // Smooth FPP real gun viewmodel ADS centering & recoil kick
      const targetX = isAds ? 0.0 : 0.23;
      const targetY = isAds ? -0.145 : -0.215 + bob * 0.35;
      const targetZ = isAds ? -0.34 + this.recoilOffset * 0.5 : -0.44 + this.recoilOffset;
      const wAlpha = 1 - Math.exp(-16 * dt);
      this.fppWeaponRoot.position.x += (targetX - this.fppWeaponRoot.position.x) * wAlpha;
      this.fppWeaponRoot.position.y += (targetY - this.fppWeaponRoot.position.y) * wAlpha;
      this.fppWeaponRoot.position.z += (targetZ - this.fppWeaponRoot.position.z) * wAlpha;
      this.fppWeaponRoot.rotation.x = this.recoilOffset * 1.15;
    } else {
      // Third-Person over-the-right-shoulder tactical camera with raycast wall pull-in
      const shoulderDist = isAds ? 2.45 : 4.25;
      const shoulderRight = isAds ? 0.72 : 0.92;
      const pivotX = this.player.x;
      const pivotY = this.player.y + eyeHeight + 0.18;
      const pivotZ = this.player.z;

      const rightX = cosY;
      const rightZ = -sinY;

      const desiredX = pivotX - _dir.x * shoulderDist + rightX * shoulderRight;
      const desiredY = Math.max(0.75, pivotY - _dir.y * shoulderDist + 0.38);
      const desiredZ = pivotZ - _dir.z * shoulderDist + rightZ * shoulderRight;

      const toCamX = desiredX - pivotX;
      const toCamY = desiredY - pivotY;
      const toCamZ = desiredZ - pivotZ;
      const camLen = Math.hypot(toCamX, toCamY, toCamZ) || 1;
      const hitT = raycastObstacles(
        pivotX,
        pivotY,
        pivotZ,
        toCamX / camLen,
        toCamY / camLen,
        toCamZ / camLen,
        camLen,
        ARENA_OBSTACLES,
      );
      const finalRatio = hitT !== null ? Math.max(0.28, (hitT - 0.35) / camLen) : 1;

      _vecA.set(pivotX + toCamX * finalRatio + shakeX, pivotY + toCamY * finalRatio + shakeY, pivotZ + toCamZ * finalRatio);
      const camDamp = 1 - Math.exp(-18 * dt);
      this.smoothCamPos.lerp(_vecA, camDamp);
      this.camera.position.copy(this.smoothCamPos);

      // Look forward along player aim line
      _vecB.set(pivotX + rightX * 0.25, pivotY - 0.08, pivotZ + rightZ * 0.25).addScaledVector(_dir, 28);
      this.smoothCamLook.lerp(_vecB, camDamp);
      this.camera.lookAt(this.smoothCamLook);
    }
  }

  private updateOperatorRigVisuals(
    rig: OperatorRig,
    x: number,
    y: number,
    z: number,
    yaw: number,
    gaitDist: number,
    crouching: boolean,
    hitFlashTimer: number,
    alive: boolean,
    koTimer: number,
  ): void {
    rig.root.position.set(x, y, z);
    rig.root.rotation.y = yaw;

    if (!alive) {
      const p = 1 - Math.max(0, koTimer) / 0.45;
      rig.bodyGroup.rotation.x = p * 1.45;
      rig.bodyGroup.position.y = -p * 0.35;
      return;
    }

    rig.bodyGroup.rotation.x = 0;
    const stride = Math.sin(gaitDist * 2.4) * 0.55;
    rig.leftLeg.rotation.x = stride;
    rig.rightLeg.rotation.x = -stride;
    rig.bodyGroup.position.y = (crouching ? -0.34 : 0) + Math.abs(stride) * 0.06;

    const flash = hitFlashTimer > 0;
    for (const mat of rig.hitFlashMaterials) {
      mat.emissive.setHex(flash ? 0xffffff : 0x000000);
      mat.emissiveIntensity = flash ? 0.85 : 0;
    }
  }

  private updateBotsVisuals(_dt: number): void {
    for (const bot of this.bots) {
      const rig = this.botRigs.get(bot.id);
      if (rig) {
        this.updateOperatorRigVisuals(rig, bot.x, 0, bot.z, bot.yaw, bot.gaitDistance, false, bot.hitFlashTimer, bot.alive, bot.koTimer);
      }
      const line = this.botTelegraphLines.get(bot.id);
      if (line) {
        if (bot.alive && bot.team === 'enemy' && bot.telegraphTimer > 0 && (bot.archetype === 'shakti' || bot.archetype === 'kavach')) {
          _vecA.set(bot.x, 1.4, bot.z);
          _vecB.set(this.player.x, this.player.y + 1.25, this.player.z);
          const dist = Math.max(0.5, _vecA.distanceTo(_vecB));
          line.position.copy(_vecA).lerp(_vecB, 0.5);
          line.lookAt(_vecB);
          line.scale.set(1, 1, dist);
          line.visible = true;
        } else {
          line.visible = false;
        }
      }
    }
  }

  private updateParticlesAndTracers(dt: number): void {
    let anyDirty = false;
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyDirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -50, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 14 * dt;
      p.x += p.vx * dt;
      p.y = Math.max(0.05, p.y + p.vy * dt);
      p.z += p.vz * dt;
      const frac = p.life / p.maxLife;
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 6, p.life * 4, 0);
      _dummy.scale.setScalar(p.scale * frac);
      _dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, _dummy.matrix);
      this.particleMesh.setColorAt(i, p.color);
    }
    if (anyDirty) {
      this.particleMesh.instanceMatrix.needsUpdate = true;
      if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
    }

    for (const beam of this.tracers) {
      if (!beam.mesh.visible) continue;
      beam.life -= dt;
      if (beam.life <= 0) {
        beam.mesh.visible = false;
      } else {
        beam.mat.opacity = (beam.life / beam.maxLife) * 0.9;
      }
    }
  }

  private finalizeMatch(victory: boolean, reason: string): void {
    this.phase = 'gameover';
    document.body.dataset.state = 'gameover';
    this.clearHeldInputs();
    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    soundEngine.playOutcome(victory);

    let bestScore = this.score;
    try {
      const prev = Number(window.localStorage.getItem(BEST_SCORE_STORAGE) || '0');
      bestScore = Math.max(prev, this.score);
      window.localStorage.setItem(BEST_SCORE_STORAGE, String(bestScore));
    } catch {
      // ignore
    }

    const summary: MatchSummary = {
      victory,
      mode: this.mode,
      score: Math.round(this.score),
      bestScore: Math.round(bestScore),
      eliminations: this.eliminations,
      accuracyPct: this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0,
      elapsedSec: Math.round(this.elapsedSec),
      waveReached: this.wave,
      allyScore: Math.round(this.allyScore),
      enemyScore: Math.round(this.enemyScore),
      reason,
    };

    this.callbacks.onPhaseChange('gameover');
    this.callbacks.onMatchEnd(summary);
  }

  private emitHudSnapshot(): void {
    const blips: MinimapBlip[] = [
      { id: 'zone', x: ZONE_CENTER.x, z: ZONE_CENTER.z, kind: 'zone' },
      { id: 'player', x: this.player.x, z: this.player.z, kind: 'player', yaw: this.playerYaw },
    ];
    for (const b of this.bots) {
      if (!b.alive) continue;
      blips.push({
        id: b.id,
        x: b.x,
        z: b.z,
        kind: b.team === 'ally' ? 'ally' : 'enemy',
        archetype: b.archetype,
      });
    }

    const activeWeaponState = this.weaponStates[this.activeWeapon];
    const combatActive =
      this.combatActivityTimer > 0 ||
      this.playerHp < 65 ||
      activeWeaponState.reloading ||
      Boolean(this.telegraphWarning);

    const snapshot: HudSnapshot = {
      hp: Math.round(this.playerHp),
      maxHp: this.playerMaxHp,
      shield: Math.round(this.playerShield),
      maxShield: this.playerMaxShield,
      stamina: Math.round(this.player.stamina),
      isSprinting: this.player.sprinting,
      isCrouching: this.player.crouching,
      isAds: this.adsHeldMouse || this.keys.has('KeyE') || this.touchBridge.ads,
      cameraMode: this.cameraMode,
      activeWeapon: this.activeWeapon,
      weapons: {
        ak203: { ...this.weaponStates.ak203 },
        tavor: { ...this.weaponStates.tavor },
        benelli: { ...this.weaponStates.benelli },
        trg42: { ...this.weaponStates.trg42 },
      },
      mode: this.mode,
      allyScore: Math.round(this.allyScore),
      enemyScore: Math.round(this.enemyScore),
      targetScore: this.targetScore,
      zoneProgress: Math.round(this.zoneProgress),
      zoneOwner: this.zoneOwner,
      wave: this.wave,
      combo: this.combo,
      score: Math.round(this.score),
      eliminations: this.eliminations,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      elapsedSec: Math.round(this.elapsedSec),
      fpsEstimate: Math.round(this.fpsSmoothed),
      hitMarkerAlpha: this.hitMarkerAlpha,
      hitMarkerCrit: this.hitMarkerCrit,
      damageFlashAlpha: this.damageFlashAlpha,
      telegraphWarning: this.telegraphWarning,
      combatActive,
      playerX: this.player.x,
      playerZ: this.player.z,
      playerYaw: this.playerYaw,
      blips,
      killFeed: [...this.killFeed],
    };

    this.callbacks.onHudUpdate(snapshot);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDownBound);
    window.removeEventListener('mouseup', this.onMouseUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    this.renderer.domElement.removeEventListener('wheel', this.onWheelBound);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenuBound);
    window.removeEventListener('blur', this.onWindowBlurBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    this.textures.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}

import * as THREE from 'three';

export interface ProceduralTextureSet {
  sandstoneMap: THREE.CanvasTexture;
  sandstoneBump: THREE.CanvasTexture;
  courtyardMap: THREE.CanvasTexture;
  courtyardBump: THREE.CanvasTexture;
  desertMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
  setAnisotropy: (anisotropy: number) => void;
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function createSandstoneTextures(size: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [albedoC, ctx] = makeCanvas(size);
  const [bumpC, bctx] = makeCanvas(size);

  // Warm Jaipur sandstone base
  ctx.fillStyle = '#c89b74';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  const rows = 8;
  const cols = 4;
  const rowH = size / rows;
  const colW = size / cols;

  // Deterministic pseudo-random helper
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset;
      const y = r * rowH;
      const tone = Math.floor(rand() * 24 - 12);
      const red = Math.min(255, Math.max(0, 198 + tone));
      const grn = Math.min(255, Math.max(0, 146 + Math.floor(tone * 0.85)));
      const blu = Math.min(255, Math.max(0, 108 + Math.floor(tone * 0.7)));
      ctx.fillStyle = `rgb(${red},${grn},${blu})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);

      const bumpVal = Math.floor(155 + rand() * 55);
      bctx.fillStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
      bctx.fillRect(x + 3, y + 3, colW - 6, rowH - 6);

      // Subtle mineral grain
      for (let g = 0; g < 18; g++) {
        const gx = x + 4 + rand() * (colW - 8);
        const gy = y + 4 + rand() * (rowH - 8);
        const gw = 2 + rand() * 8;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 82, 52, 0.14)' : 'rgba(242, 215, 185, 0.14)';
        ctx.fillRect(gx, gy, gw, 2);
      }
    }
    // Mortar lines
    ctx.fillStyle = 'rgba(72, 46, 30, 0.55)';
    ctx.fillRect(0, r * rowH, size, 3);
    bctx.fillStyle = '#323232';
    bctx.fillRect(0, r * rowH, size, 4);
  }

  const map = new THREE.CanvasTexture(albedoC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;

  const bump = new THREE.CanvasTexture(bumpC);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;

  return { map, bump };
}

function createCourtyardTextures(size: number): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [albedoC, ctx] = makeCanvas(size);
  const [bumpC, bctx] = makeCanvas(size);

  // Sun-baked sandstone & basalt paving slabs
  ctx.fillStyle = '#9e8972';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  let seed = 8831;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const grid = 4;
  const cell = size / grid;
  for (let y = 0; y < grid; y++) {
    for (let x = 0; x < grid; x++) {
      const v = Math.floor(rand() * 20 - 10);
      ctx.fillStyle = `rgb(${156 + v}, ${138 + v}, ${118 + v})`;
      ctx.fillRect(x * cell + 3, y * cell + 3, cell - 6, cell - 6);

      const bv = Math.floor(165 + rand() * 30);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x * cell + 4, y * cell + 4, cell - 8, cell - 8);

      // Subtle sandstone inlay diamond corner
      ctx.strokeStyle = 'rgba(84, 70, 58, 0.25)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x * cell + 10, y * cell + 10, cell - 20, cell - 20);
    }
  }

  // Fine wind-blown Thar dust speckles
  for (let i = 0; i < 420; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const r = 1 + rand() * 2.5;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(218, 192, 155, 0.16)' : 'rgba(65, 52, 42, 0.14)';
    ctx.fillRect(px, py, r, r);
  }

  const map = new THREE.CanvasTexture(albedoC);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(22, 22);

  const bump = new THREE.CanvasTexture(bumpC);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(22, 22);

  return { map, bump };
}

function createDesertTexture(size: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(size);
  ctx.fillStyle = '#b99268';
  ctx.fillRect(0, 0, size, size);

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let y = 0; y < size; y += 6) {
    const wave = Math.sin((y / size) * Math.PI * 8) * 10;
    ctx.fillStyle = `rgba(${170 + wave}, ${126 + wave * 0.7}, ${86 + wave * 0.5}, 0.35)`;
    ctx.fillRect(0, y, size, 4);
  }
  for (let i = 0; i < 360; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(232, 196, 150, 0.15)' : 'rgba(116, 78, 48, 0.14)';
    ctx.fillRect(rand() * size, rand() * size, 3 + rand() * 7, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 28);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(8, 10, 14, 0.72)');
  grad.addColorStop(0.55, 'rgba(8, 10, 14, 0.32)');
  grad.addColorStop(1, 'rgba(8, 10, 14, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

export function createProceduralTextureSet(resolution: number, maxAnisotropy: number): ProceduralTextureSet {
  const safeSize = Math.min(512, Math.max(128, resolution >= 1024 ? 512 : resolution >= 512 ? 256 : 128));
  const sandstone = createSandstoneTextures(safeSize);
  const courtyard = createCourtyardTextures(safeSize);
  const desertMap = createDesertTexture(safeSize);
  const contactShadowMap = createContactShadowTexture();

  const allMaps = [sandstone.map, sandstone.bump, courtyard.map, courtyard.bump, desertMap];
  const applyAniso = (aniso: number) => {
    const clamped = Math.max(1, Math.min(maxAnisotropy, aniso));
    allMaps.forEach((t) => {
      t.anisotropy = clamped;
      t.needsUpdate = true;
    });
  };
  applyAniso(maxAnisotropy);

  return {
    sandstoneMap: sandstone.map,
    sandstoneBump: sandstone.bump,
    courtyardMap: courtyard.map,
    courtyardBump: courtyard.bump,
    desertMap,
    contactShadowMap,
    setAnisotropy: applyAniso,
    dispose: () => {
      sandstone.map.dispose();
      sandstone.bump.dispose();
      courtyard.map.dispose();
      courtyard.bump.dispose();
      desertMap.dispose();
      contactShadowMap.dispose();
    },
  };
}

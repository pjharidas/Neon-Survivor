import * as THREE from 'three';
import { PALETTE } from '../data/palette';

export interface MaterialBank {
  floorBase: THREE.MeshStandardMaterial;
  floorAlt: THREE.MeshStandardMaterial;
  floorSeam: THREE.MeshStandardMaterial;
  charcoalArmor: THREE.MeshStandardMaterial;
  darkArmor: THREE.MeshStandardMaterial;
  slateArmor: THREE.MeshStandardMaterial;
  heroJacket: THREE.MeshStandardMaterial;
  heroSkin: THREE.MeshStandardMaterial;
  heroBlush: THREE.MeshStandardMaterial;
  heroHair: THREE.MeshStandardMaterial;
  villainArmor: THREE.MeshStandardMaterial;
  villainSpikes: THREE.MeshStandardMaterial;
  villainEye: THREE.MeshStandardMaterial;
  skylineHull: THREE.MeshStandardMaterial;
  skylineWindowMat: THREE.MeshStandardMaterial;
  hologramBarrierMat: THREE.MeshBasicMaterial;
  cyanEmissive: THREE.MeshStandardMaterial;
  cyanSoftEmissive: THREE.MeshStandardMaterial;
  magentaEmissive: THREE.MeshStandardMaterial;
  violetEmissive: THREE.MeshStandardMaterial;
  orangeEmissive: THREE.MeshStandardMaterial;
  redEmissive: THREE.MeshStandardMaterial;
  xpCrystal: THREE.MeshStandardMaterial;
  hitFlash: THREE.MeshStandardMaterial;
  glowCyanMat: THREE.MeshBasicMaterial;
  glowMagentaMat: THREE.MeshBasicMaterial;
  glowVioletMat: THREE.MeshBasicMaterial;
  glowOrangeMat: THREE.MeshBasicMaterial;
  glowTealMat: THREE.MeshBasicMaterial;
  glowWhiteMat: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function createFloorPanelTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Base metallic graphite
  ctx.fillStyle = '#D8E3F6';
  ctx.fillRect(0, 0, size, size);

  // Crisp metallic bevel: lighter top-left edges, dark bottom-right recess
  ctx.fillStyle = 'rgba(200, 232, 255, 0.24)';
  ctx.fillRect(0, 0, size, 6);
  ctx.fillRect(0, 0, 6, size);
  ctx.fillStyle = 'rgba(6, 10, 20, 0.56)';
  ctx.fillRect(0, size - 7, size, 7);
  ctx.fillRect(size - 7, 0, 7, size);

  // Subtle recessed inner bevel
  ctx.strokeStyle = 'rgba(10, 15, 28, 0.42)';
  ctx.lineWidth = 8;
  ctx.strokeRect(5, 5, size - 10, size - 10);

  // Inner geometric sub-grid & diagonal corner notches
  ctx.strokeStyle = 'rgba(12, 20, 36, 0.26)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, size - 48, size - 48);
  ctx.beginPath();
  ctx.moveTo(size / 2, 24);
  ctx.lineTo(size / 2, size - 24);
  ctx.moveTo(24, size / 2);
  ctx.lineTo(size - 24, size / 2);
  ctx.moveTo(24, 46);
  ctx.lineTo(46, 24);
  ctx.moveTo(size - 46, size - 24);
  ctx.lineTo(size - 24, size - 46);
  ctx.stroke();

  // Corner structural bolts
  ctx.fillStyle = 'rgba(10, 16, 30, 0.52)';
  const bolts: Array<[number, number]> = [
    [16, 16],
    [size - 16, 16],
    [16, size - 16],
    [size - 16, size - 16]
  ];
  for (const [bx, by] of bolts) {
    ctx.beginPath();
    ctx.arc(bx, by, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Faint cyan edge & circuit trace accents
  ctx.fillStyle = 'rgba(0, 240, 255, 0.34)';
  ctx.fillRect(size / 2 - 28, 8, 56, 3);
  ctx.fillRect(size / 2 - 28, size - 11, 56, 3);
  ctx.fillRect(size / 2 - 3, size / 2 - 3, 6, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createFloorBumpTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#B8B8B8';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#383838';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, size - 10, size - 10);
  ctx.strokeStyle = '#686868';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, size - 48, size - 48);
  ctx.beginPath();
  ctx.moveTo(size / 2, 24);
  ctx.lineTo(size / 2, size - 24);
  ctx.moveTo(24, size / 2);
  ctx.lineTo(size - 24, size / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 4;
  return tex;
}

function createSkylineWindowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0B1020';
  ctx.fillRect(0, 0, size, size);

  const colors = ['rgba(0, 240, 255, 0.65)', 'rgba(255, 43, 214, 0.55)', 'rgba(255, 107, 26, 0.55)'];
  for (let col = 0; col < 6; col++) {
    const x = 10 + col * 19;
    const bandColor = colors[col % colors.length]!;
    for (let row = 0; row < 12; row++) {
      if ((col * 7 + row * 5) % 3 === 0) {
        ctx.fillStyle = bandColor;
        ctx.fillRect(x, 6 + row * 10, 9, 4);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGlowSpriteTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.42)');
  grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMaterialBank(): MaterialBank {
  const floorTex = createFloorPanelTexture();
  const floorBumpTex = createFloorBumpTexture();
  const windowTex = createSkylineWindowTexture();
  const glowTex = createGlowSpriteTexture();

  const floorBase = new THREE.MeshStandardMaterial({
    color: PALETTE.graphiteFloor,
    map: floorTex,
    bumpMap: floorBumpTex,
    bumpScale: 0.08,
    roughness: 0.56,
    metalness: 0.38,
    flatShading: true
  });

  const floorAlt = new THREE.MeshStandardMaterial({
    color: 0x243048,
    map: floorTex,
    bumpMap: floorBumpTex,
    bumpScale: 0.08,
    roughness: 0.54,
    metalness: 0.4,
    flatShading: true
  });

  const floorSeam = new THREE.MeshStandardMaterial({
    color: PALETTE.deepNavy,
    roughness: 0.92,
    metalness: 0.1,
    flatShading: true
  });

  const charcoalArmor = new THREE.MeshStandardMaterial({
    color: PALETTE.structuralCharcoal,
    roughness: 0.46,
    metalness: 0.5,
    flatShading: true
  });

  const darkArmor = new THREE.MeshStandardMaterial({
    color: PALETTE.armorDark,
    roughness: 0.44,
    metalness: 0.54,
    flatShading: true
  });

  const slateArmor = new THREE.MeshStandardMaterial({
    color: PALETTE.armorSlate,
    roughness: 0.45,
    metalness: 0.55,
    flatShading: true
  });

  const heroJacket = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.42,
    metalness: 0.22,
    flatShading: true
  });

  const heroSkin = new THREE.MeshStandardMaterial({
    color: 0xf3c3a1,
    roughness: 0.62,
    metalness: 0.05,
    flatShading: true
  });

  const heroBlush = new THREE.MeshStandardMaterial({
    color: 0xff8fab,
    emissive: 0xff6b9d,
    emissiveIntensity: 0.55,
    roughness: 0.5,
    flatShading: true
  });

  const heroHair = new THREE.MeshStandardMaterial({
    color: 0x263352,
    roughness: 0.55,
    metalness: 0.18,
    flatShading: true
  });

  const villainArmor = new THREE.MeshStandardMaterial({
    color: 0x1b1426,
    roughness: 0.42,
    metalness: 0.62,
    flatShading: true
  });

  const villainSpikes = new THREE.MeshStandardMaterial({
    color: 0x422540,
    roughness: 0.36,
    metalness: 0.72,
    flatShading: true
  });

  const villainEye = new THREE.MeshStandardMaterial({
    color: 0xff1e42,
    emissive: 0xff1e42,
    emissiveIntensity: 1.45,
    roughness: 0.2,
    flatShading: true
  });

  const skylineHull = new THREE.MeshStandardMaterial({
    color: PALETTE.deepNavy,
    roughness: 0.88,
    metalness: 0.16,
    flatShading: true
  });

  const skylineWindowMat = new THREE.MeshStandardMaterial({
    color: 0x131d36,
    map: windowTex,
    emissive: 0xffffff,
    emissiveMap: windowTex,
    emissiveIntensity: 0.85,
    roughness: 0.72,
    metalness: 0.25,
    flatShading: true
  });

  const hologramBarrierMat = new THREE.MeshBasicMaterial({
    color: PALETTE.primaryCyan,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });

  const cyanEmissive = new THREE.MeshStandardMaterial({
    color: PALETTE.primaryCyan,
    emissive: PALETTE.primaryCyan,
    emissiveIntensity: 1.0,
    roughness: 0.22,
    metalness: 0.1,
    flatShading: true
  });

  const cyanSoftEmissive = new THREE.MeshStandardMaterial({
    color: 0x1096b0,
    emissive: PALETTE.primaryCyan,
    emissiveIntensity: 0.52,
    roughness: 0.32,
    metalness: 0.2,
    flatShading: true
  });

  const magentaEmissive = new THREE.MeshStandardMaterial({
    color: PALETTE.secondaryMagenta,
    emissive: PALETTE.secondaryMagenta,
    emissiveIntensity: 0.95,
    roughness: 0.26,
    metalness: 0.1,
    flatShading: true
  });

  const violetEmissive = new THREE.MeshStandardMaterial({
    color: PALETTE.enemyViolet,
    emissive: PALETTE.enemyViolet,
    emissiveIntensity: 0.88,
    roughness: 0.28,
    metalness: 0.2,
    flatShading: true
  });

  const orangeEmissive = new THREE.MeshStandardMaterial({
    color: PALETTE.dangerOrange,
    emissive: PALETTE.dangerOrange,
    emissiveIntensity: 0.98,
    roughness: 0.24,
    metalness: 0.1,
    flatShading: true
  });

  const redEmissive = new THREE.MeshStandardMaterial({
    color: PALETTE.criticalRed,
    emissive: PALETTE.criticalRed,
    emissiveIntensity: 0.98,
    roughness: 0.24,
    metalness: 0.1,
    flatShading: true
  });

  const xpCrystal = new THREE.MeshStandardMaterial({
    color: PALETTE.xpTeal,
    emissive: PALETTE.xpTeal,
    emissiveIntensity: 0.82,
    roughness: 0.2,
    metalness: 0.2,
    transparent: true,
    opacity: 0.94,
    flatShading: true
  });

  const hitFlash = new THREE.MeshStandardMaterial({
    color: PALETTE.softWhite,
    emissive: PALETTE.softWhite,
    emissiveIntensity: 2.2,
    roughness: 0.2,
    flatShading: true
  });

  const makeGlowMat = (hex: number, opacity: number): THREE.MeshBasicMaterial =>
    new THREE.MeshBasicMaterial({
      color: hex,
      map: glowTex,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });

  const glowCyanMat = makeGlowMat(PALETTE.primaryCyan, 0.55);
  const glowMagentaMat = makeGlowMat(PALETTE.secondaryMagenta, 0.45);
  const glowVioletMat = makeGlowMat(PALETTE.enemyViolet, 0.45);
  const glowOrangeMat = makeGlowMat(PALETTE.dangerOrange, 0.62);
  const glowTealMat = makeGlowMat(PALETTE.xpTeal, 0.48);
  const glowWhiteMat = makeGlowMat(PALETTE.softWhite, 0.72);

  const allMats: THREE.Material[] = [
    floorBase,
    floorAlt,
    floorSeam,
    charcoalArmor,
    darkArmor,
    slateArmor,
    heroJacket,
    heroSkin,
    heroBlush,
    heroHair,
    villainArmor,
    villainSpikes,
    villainEye,
    skylineHull,
    skylineWindowMat,
    hologramBarrierMat,
    cyanEmissive,
    cyanSoftEmissive,
    magentaEmissive,
    violetEmissive,
    orangeEmissive,
    redEmissive,
    xpCrystal,
    hitFlash,
    glowCyanMat,
    glowMagentaMat,
    glowVioletMat,
    glowOrangeMat,
    glowTealMat,
    glowWhiteMat
  ];

  return {
    floorBase,
    floorAlt,
    floorSeam,
    charcoalArmor,
    darkArmor,
    slateArmor,
    heroJacket,
    heroSkin,
    heroBlush,
    heroHair,
    villainArmor,
    villainSpikes,
    villainEye,
    skylineHull,
    skylineWindowMat,
    hologramBarrierMat,
    cyanEmissive,
    cyanSoftEmissive,
    magentaEmissive,
    violetEmissive,
    orangeEmissive,
    redEmissive,
    xpCrystal,
    hitFlash,
    glowCyanMat,
    glowMagentaMat,
    glowVioletMat,
    glowOrangeMat,
    glowTealMat,
    glowWhiteMat,
    dispose: () => {
      for (const mat of allMats) {
        mat.dispose();
      }
      floorTex?.dispose();
      floorBumpTex?.dispose();
      windowTex?.dispose();
      glowTex?.dispose();
    }
  };
}

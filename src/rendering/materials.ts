import * as THREE from 'three';
import { PALETTE } from '../data/palette';

export interface MaterialBank {
  floorBase: THREE.MeshStandardMaterial;
  floorAlt: THREE.MeshStandardMaterial;
  floorSeam: THREE.MeshStandardMaterial;
  charcoalArmor: THREE.MeshStandardMaterial;
  darkArmor: THREE.MeshStandardMaterial;
  slateArmor: THREE.MeshStandardMaterial;
  skylineHull: THREE.MeshStandardMaterial;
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
  ctx.fillStyle = '#E4ECFA';
  ctx.fillRect(0, 0, size, size);

  // Subtle recessed inner bevel
  ctx.strokeStyle = 'rgba(10, 15, 28, 0.36)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, size - 8, size - 8);

  // Inner geometric sub-grid & circuit trace
  ctx.strokeStyle = 'rgba(12, 20, 36, 0.2)';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 24, size - 48, size - 48);
  ctx.beginPath();
  ctx.moveTo(size / 2, 24);
  ctx.lineTo(size / 2, size - 24);
  ctx.moveTo(24, size / 2);
  ctx.lineTo(size - 24, size / 2);
  ctx.stroke();

  // Corner structural bolts
  ctx.fillStyle = 'rgba(10, 16, 30, 0.45)';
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

  // Faint cyan edge accent tick
  ctx.fillStyle = 'rgba(0, 240, 255, 0.24)';
  ctx.fillRect(size / 2 - 26, 8, 52, 3);
  ctx.fillRect(size / 2 - 26, size - 11, 52, 3);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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
  const glowTex = createGlowSpriteTexture();

  const floorBase = new THREE.MeshStandardMaterial({
    color: PALETTE.graphiteFloor,
    map: floorTex,
    roughness: 0.78,
    metalness: 0.24,
    flatShading: true
  });

  const floorAlt = new THREE.MeshStandardMaterial({
    color: 0x243048,
    map: floorTex,
    roughness: 0.76,
    metalness: 0.26,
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
    roughness: 0.56,
    metalness: 0.38,
    flatShading: true
  });

  const darkArmor = new THREE.MeshStandardMaterial({
    color: PALETTE.armorDark,
    roughness: 0.52,
    metalness: 0.44,
    flatShading: true
  });

  const slateArmor = new THREE.MeshStandardMaterial({
    color: PALETTE.armorSlate,
    roughness: 0.5,
    metalness: 0.48,
    flatShading: true
  });

  const skylineHull = new THREE.MeshStandardMaterial({
    color: PALETTE.deepNavy,
    roughness: 0.88,
    metalness: 0.16,
    flatShading: true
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

  const allMats: THREE.Material[] = [
    floorBase,
    floorAlt,
    floorSeam,
    charcoalArmor,
    darkArmor,
    slateArmor,
    skylineHull,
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
    glowTealMat
  ];

  return {
    floorBase,
    floorAlt,
    floorSeam,
    charcoalArmor,
    darkArmor,
    slateArmor,
    skylineHull,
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
    dispose: () => {
      for (const mat of allMats) {
        mat.dispose();
      }
      floorTex?.dispose();
      glowTex?.dispose();
    }
  };
}

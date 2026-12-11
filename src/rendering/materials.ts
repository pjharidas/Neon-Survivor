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
  dispose: () => void;
}

export function createMaterialBank(): MaterialBank {
  const floorBase = new THREE.MeshStandardMaterial({
    color: PALETTE.graphiteFloor,
    roughness: 0.88,
    metalness: 0.16,
    flatShading: true
  });

  const floorAlt = new THREE.MeshStandardMaterial({
    color: 0x243048,
    roughness: 0.84,
    metalness: 0.18,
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
    roughness: 0.62,
    metalness: 0.35,
    flatShading: true
  });

  const darkArmor = new THREE.MeshStandardMaterial({
    color: PALETTE.armorDark,
    roughness: 0.58,
    metalness: 0.42,
    flatShading: true
  });

  const slateArmor = new THREE.MeshStandardMaterial({
    color: PALETTE.armorSlate,
    roughness: 0.54,
    metalness: 0.45,
    flatShading: true
  });

  const skylineHull = new THREE.MeshStandardMaterial({
    color: PALETTE.deepNavy,
    roughness: 0.9,
    metalness: 0.15,
    flatShading: true
  });

  const cyanEmissive = new THREE.MeshStandardMaterial({
    color: PALETTE.primaryCyan,
    emissive: PALETTE.primaryCyan,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.1,
    flatShading: true
  });

  const cyanSoftEmissive = new THREE.MeshStandardMaterial({
    color: 0x1096b0,
    emissive: PALETTE.primaryCyan,
    emissiveIntensity: 0.5,
    roughness: 0.35,
    metalness: 0.2,
    flatShading: true
  });

  const magentaEmissive = new THREE.MeshStandardMaterial({
    color: PALETTE.secondaryMagenta,
    emissive: PALETTE.secondaryMagenta,
    emissiveIntensity: 0.9,
    roughness: 0.28,
    metalness: 0.1,
    flatShading: true
  });

  const violetEmissive = new THREE.MeshStandardMaterial({
    color: PALETTE.enemyViolet,
    emissive: PALETTE.enemyViolet,
    emissiveIntensity: 0.85,
    roughness: 0.3,
    metalness: 0.2,
    flatShading: true
  });

  const orangeEmissive = new THREE.MeshStandardMaterial({
    color: PALETTE.dangerOrange,
    emissive: PALETTE.dangerOrange,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.1,
    flatShading: true
  });

  const redEmissive = new THREE.MeshStandardMaterial({
    color: PALETTE.criticalRed,
    emissive: PALETTE.criticalRed,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.1,
    flatShading: true
  });

  const xpCrystal = new THREE.MeshStandardMaterial({
    color: PALETTE.xpTeal,
    emissive: PALETTE.xpTeal,
    emissiveIntensity: 0.78,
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

  const all = [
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
    hitFlash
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
    dispose: () => {
      for (const mat of all) {
        mat.dispose();
      }
    }
  };
}

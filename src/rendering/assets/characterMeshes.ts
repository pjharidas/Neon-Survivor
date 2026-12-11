import * as THREE from 'three';
import type { BossKind, EnemyArchetype } from '../../core/types';
import type { MaterialBank } from '../materials';

export interface AnimatedEntityMesh {
  group: THREE.Group;
  bodyMeshes: THREE.Mesh[];
  originalMaterials: THREE.Material[];
  coreMesh?: THREE.Mesh;
  thrusterMesh?: THREE.Object3D;
  spinMesh?: THREE.Object3D;
  headGroup?: THREE.Group;
  stage0Group?: THREE.Group;
  stage1Group?: THREE.Group;
  stage2Group?: THREE.Group;
  stage3Group?: THREE.Group;
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  leftLimb?: THREE.Object3D;
  rightLimb?: THREE.Object3D;
  rightGunGroup?: THREE.Group;
  leftGunGroup?: THREE.Group;
  gunRifleGroup?: THREE.Group;
  gunShotgunGroup?: THREE.Group;
  gunSmgGroup?: THREE.Group;
  gunRailGroup?: THREE.Group;
  gunLaserMesh?: THREE.Mesh;
  railUpgradeGroup?: THREE.Group;
  muzzleFlashMesh?: THREE.Mesh;
  leftMuzzleFlashMesh?: THREE.Mesh;
  groundGlow?: THREE.Mesh;
}

export class CharacterMeshFactory {
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: MaterialBank;
  private glowPlaneGeo?: THREE.BufferGeometry;

  public constructor(materials: MaterialBank) {
    this.materials = materials;
  }

  private track<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.push(geo);
    return geo;
  }

  private addGroundGlow(
    group: THREE.Group,
    size: number,
    mat: THREE.MeshBasicMaterial
  ): THREE.Mesh {
    if (!this.glowPlaneGeo) {
      this.glowPlaneGeo = this.track(new THREE.PlaneGeometry(1, 1));
    }
    const mesh = new THREE.Mesh(this.glowPlaneGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.03;
    mesh.scale.set(size, size, 1);
    group.add(mesh);
    return mesh;
  }

  private playerGeos?: {
    head: THREE.BufferGeometry;
    hairCap: THREE.BufferGeometry;
    hairBang: THREE.BufferGeometry;
    eye: THREE.BufferGeometry;
    blush: THREE.BufferGeometry;
    beanie: THREE.BufferGeometry;
    antennaStalk: THREE.BufferGeometry;
    antennaBob: THREE.BufferGeometry;
    scarf: THREE.BufferGeometry;
    torso: THREE.BufferGeometry;
    core: THREE.BufferGeometry;
    pauldron: THREE.BufferGeometry;
    coat: THREE.BufferGeometry;
    arm: THREE.BufferGeometry;
    hand: THREE.BufferGeometry;
    leg: THREE.BufferGeometry;
    bootTrim: THREE.BufferGeometry;
    visor: THREE.BufferGeometry;
    wingBlade: THREE.BufferGeometry;
    crownHorn: THREE.BufferGeometry;
    haloRing: THREE.BufferGeometry;
    gunBody: THREE.BufferGeometry;
    gunBarrel: THREE.BufferGeometry;
    gunShroud: THREE.BufferGeometry;
    gunMag: THREE.BufferGeometry;
    gunOptic: THREE.BufferGeometry;
    gunLaser: THREE.BufferGeometry;
    shotgunBody: THREE.BufferGeometry;
    smgDrum: THREE.BufferGeometry;
    railFork: THREE.BufferGeometry;
    railCore: THREE.BufferGeometry;
    railCoil: THREE.BufferGeometry;
    muzzleFlash: THREE.BufferGeometry;
  };

  private scrapperGeos?: {
    body: THREE.BufferGeometry;
    eye: THREE.BufferGeometry;
    brow: THREE.BufferGeometry;
    fang: THREE.BufferGeometry;
    spine: THREE.BufferGeometry;
    claw: THREE.BufferGeometry;
  };

  private needleGeos?: {
    hull: THREE.BufferGeometry;
    fin: THREE.BufferGeometry;
    mandible: THREE.BufferGeometry;
    stinger: THREE.BufferGeometry;
    core: THREE.BufferGeometry;
  };

  private sentryGeos?: {
    hull: THREE.BufferGeometry;
    ring: THREE.BufferGeometry;
    pod: THREE.BufferGeometry;
    emitter: THREE.BufferGeometry;
    spike: THREE.BufferGeometry;
    talon: THREE.BufferGeometry;
    tether: THREE.BufferGeometry;
  };

  private bulwarkGeos?: {
    torso: THREE.BufferGeometry;
    shield: THREE.BufferGeometry;
    pauldron: THREE.BufferGeometry;
    horn: THREE.BufferGeometry;
    spike: THREE.BufferGeometry;
    eye: THREE.BufferGeometry;
    core: THREE.BufferGeometry;
    vent: THREE.BufferGeometry;
  };

  private bossGeos?: {
    torso: THREE.BufferGeometry;
    head: THREE.BufferGeometry;
    shoulder: THREE.BufferGeometry;
    stack: THREE.BufferGeometry;
    horn: THREE.BufferGeometry;
    jaw: THREE.BufferGeometry;
    core: THREE.BufferGeometry;
    arm: THREE.BufferGeometry;
    leg: THREE.BufferGeometry;
  };

  private aegisGeos?: {
    shell: THREE.BufferGeometry;
    eye: THREE.BufferGeometry;
    ring: THREE.BufferGeometry;
  };

  private weaverGeos?: {
    body: THREE.BufferGeometry;
    drum: THREE.BufferGeometry;
    leg: THREE.BufferGeometry;
    eye: THREE.BufferGeometry;
  };

  private breakerGeos?: {
    body: THREE.BufferGeometry;
    core: THREE.BufferGeometry;
    hammerArm: THREE.BufferGeometry;
    hammerHead: THREE.BufferGeometry;
    leg: THREE.BufferGeometry;
  };

  private harvesterGeos?: {
    hull: THREE.BufferGeometry;
    wing: THREE.BufferGeometry;
    eye: THREE.BufferGeometry;
    pod: THREE.BufferGeometry;
    fin: THREE.BufferGeometry;
    tether: THREE.BufferGeometry;
  };

  private xpCrystalGeo?: THREE.BufferGeometry;

  public createPlayer(): AnimatedEntityMesh {
    if (!this.playerGeos) {
      this.playerGeos = {
        head: this.track(new THREE.IcosahedronGeometry(0.26, 1)),
        hairCap: this.track(new THREE.CylinderGeometry(0.27, 0.29, 0.19, 8)),
        hairBang: this.track(new THREE.BoxGeometry(0.38, 0.1, 0.14)),
        eye: this.track(new THREE.BoxGeometry(0.08, 0.09, 0.06)),
        blush: this.track(new THREE.BoxGeometry(0.09, 0.05, 0.05)),
        beanie: this.track(new THREE.ConeGeometry(0.32, 0.28, 8)),
        antennaStalk: this.track(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 6)),
        antennaBob: this.track(new THREE.OctahedronGeometry(0.085, 0)),
        scarf: this.track(new THREE.BoxGeometry(0.36, 0.1, 0.56)),
        torso: this.track(new THREE.CylinderGeometry(0.28, 0.34, 0.68, 6)),
        core: this.track(new THREE.OctahedronGeometry(0.15, 0)),
        pauldron: this.track(new THREE.BoxGeometry(0.26, 0.14, 0.34)),
        coat: this.track(new THREE.CylinderGeometry(0.34, 0.46, 0.52, 6, 1, false)),
        arm: this.track(new THREE.BoxGeometry(0.15, 0.46, 0.16)),
        hand: this.track(new THREE.BoxGeometry(0.13, 0.13, 0.13)),
        leg: this.track(new THREE.BoxGeometry(0.17, 0.52, 0.18)),
        bootTrim: this.track(new THREE.BoxGeometry(0.2, 0.1, 0.24)),
        visor: this.track(new THREE.BoxGeometry(0.42, 0.11, 0.24)),
        wingBlade: this.track(new THREE.BoxGeometry(0.75, 0.06, 0.18)),
        crownHorn: this.track(new THREE.ConeGeometry(0.07, 0.34, 4)),
        haloRing: this.track(new THREE.TorusGeometry(0.56, 0.04, 4, 12)),
        gunBody: this.track(new THREE.BoxGeometry(0.16, 0.19, 0.58)),
        gunBarrel: this.track(new THREE.CylinderGeometry(0.052, 0.058, 0.55, 6)),
        gunShroud: this.track(new THREE.BoxGeometry(0.18, 0.08, 0.48)),
        gunMag: this.track(new THREE.BoxGeometry(0.09, 0.22, 0.14)),
        gunOptic: this.track(new THREE.BoxGeometry(0.1, 0.09, 0.16)),
        gunLaser: this.track(new THREE.BoxGeometry(0.018, 0.018, 5.5)),
        shotgunBody: this.track(new THREE.BoxGeometry(0.24, 0.21, 0.56)),
        smgDrum: this.track(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 8)),
        railFork: this.track(new THREE.BoxGeometry(0.12, 0.055, 0.96)),
        railCore: this.track(new THREE.CylinderGeometry(0.045, 0.045, 0.98, 6)),
        railCoil: this.track(new THREE.BoxGeometry(0.2, 0.09, 0.52)),
        muzzleFlash: this.track(new THREE.OctahedronGeometry(0.14, 0))
      };
    }

    const g = this.playerGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const groundGlow = this.addGroundGlow(group, 2.5, this.materials.glowCyanMat);

    const addPart = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number],
      rot?: [number, number, number],
      parent: THREE.Object3D = group,
      flashable = true,
      castShadow = false
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
      mesh.castShadow = castShadow;
      parent.add(mesh);
      if (flashable) {
        bodyMeshes.push(mesh);
        originalMaterials.push(mat);
      }
      return mesh;
    };

    // Legs & glowing cyan boots
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.14, 0.54, 0);
    addPart(g.leg, this.materials.darkArmor, [0, -0.25, 0], undefined, leftLegPivot);
    addPart(g.bootTrim, this.materials.cyanEmissive, [0, -0.49, 0.02], undefined, leftLegPivot, false);
    group.add(leftLegPivot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.14, 0.54, 0);
    addPart(g.leg, this.materials.darkArmor, [0, -0.25, 0], undefined, rightLegPivot);
    addPart(g.bootTrim, this.materials.cyanEmissive, [0, -0.49, 0.02], undefined, rightLegPivot, false);
    group.add(rightLegPivot);

    // Humanized bright cool silver-white jacket & coat (high contrast vs dark villains)
    addPart(g.coat, this.materials.heroJacket, [0, 0.72, 0], undefined, group, true, true);
    addPart(g.torso, this.materials.heroJacket, [0, 1.12, 0], undefined, group, true, true);

    const coreMesh = addPart(
      g.core,
      this.materials.cyanEmissive,
      [0, 1.18, 0.27],
      undefined,
      group,
      false
    );

    const thrusterMesh = addPart(
      g.bootTrim,
      this.materials.cyanEmissive,
      [0, 1.24, -0.26],
      undefined,
      group,
      false
    );
    thrusterMesh.scale.set(1.1, 1.0, 1.1);

    // Right arm (local -X, camera-facing side) raised forward in aiming stance + Left arm
    addPart(g.arm, this.materials.heroJacket, [-0.37, 1.14, 0.14], [-1.25, 0, -0.08]);
    addPart(g.hand, this.materials.heroSkin, [-0.44, 1.06, 0.34]);
    addPart(g.arm, this.materials.heroJacket, [0.37, 1.12, 0.08], [0.28, 0, -0.14]);
    addPart(g.hand, this.materials.heroSkin, [0.42, 0.96, 0.24]);

    // Camera-visible 3D Gun Arsenal mounted cleanly on Kai's right hand (local -X)
    const rightGunGroup = new THREE.Group();
    rightGunGroup.position.set(-0.48, 1.08, 0.46);
    group.add(rightGunGroup);

    // 1. Pulse Carbine (Default)
    const gunRifleGroup = new THREE.Group();
    addPart(g.gunBody, this.materials.charcoalArmor, [0, 0, 0.04], undefined, gunRifleGroup, false);
    addPart(g.gunShroud, this.materials.heroJacket, [0, 0.11, 0.06], undefined, gunRifleGroup, false);
    addPart(g.gunBarrel, this.materials.cyanEmissive, [0, 0.03, 0.42], [Math.PI / 2, 0, 0], gunRifleGroup, false);
    addPart(g.gunMag, this.materials.cyanEmissive, [0, -0.14, 0.08], [0.22, 0, 0], gunRifleGroup, false);
    addPart(g.gunOptic, this.materials.cyanSoftEmissive, [0, 0.17, 0.02], undefined, gunRifleGroup, false);
    rightGunGroup.add(gunRifleGroup);

    // 2. Scatter Shotgun (Wide twin-barrel orange heavy blaster)
    const gunShotgunGroup = new THREE.Group();
    gunShotgunGroup.visible = false;
    addPart(g.shotgunBody, this.materials.charcoalArmor, [0, 0, 0.06], undefined, gunShotgunGroup, false);
    addPart(g.gunShroud, this.materials.heroJacket, [0, 0.12, 0.06], undefined, gunShotgunGroup, false);
    addPart(g.gunBarrel, this.materials.orangeEmissive, [-0.065, 0.03, 0.4], [Math.PI / 2, 0, 0], gunShotgunGroup, false);
    addPart(g.gunBarrel, this.materials.orangeEmissive, [0.065, 0.03, 0.4], [Math.PI / 2, 0, 0], gunShotgunGroup, false);
    addPart(g.gunMag, this.materials.orangeEmissive, [0, -0.12, 0.2], [0.1, 0, 0], gunShotgunGroup, false);
    rightGunGroup.add(gunShotgunGroup);

    // 3. Neon SMG (Compact magenta twin-drum rapid shooter)
    const gunSmgGroup = new THREE.Group();
    gunSmgGroup.visible = false;
    addPart(g.gunBody, this.materials.charcoalArmor, [0, 0, 0.02], undefined, gunSmgGroup, false);
    addPart(g.gunShroud, this.materials.heroJacket, [0, 0.1, 0.04], undefined, gunSmgGroup, false);
    addPart(g.gunBarrel, this.materials.magentaEmissive, [0, 0.02, 0.34], [Math.PI / 2, 0, 0], gunSmgGroup, false);
    addPart(g.smgDrum, this.materials.magentaEmissive, [-0.11, -0.06, 0.08], [0, 0, Math.PI / 2], gunSmgGroup, false);
    addPart(g.smgDrum, this.materials.magentaEmissive, [0.11, -0.06, 0.08], [0, 0, Math.PI / 2], gunSmgGroup, false);
    rightGunGroup.add(gunSmgGroup);

    // 4. Rail Cannon (Long twin-prong electromagnetic lance)
    const gunRailGroup = new THREE.Group();
    gunRailGroup.visible = false;
    addPart(g.shotgunBody, this.materials.charcoalArmor, [0, 0.01, -0.04], undefined, gunRailGroup, false);
    addPart(g.railFork, this.materials.heroJacket, [0, 0.075, 0.46], undefined, gunRailGroup, false);
    addPart(g.railFork, this.materials.heroJacket, [0, -0.055, 0.46], undefined, gunRailGroup, false);
    addPart(g.railCore, this.materials.violetEmissive, [0, 0.01, 0.48], [Math.PI / 2, 0, 0], gunRailGroup, false);
    addPart(g.gunOptic, this.materials.cyanEmissive, [0, 0.15, 0.04], undefined, gunRailGroup, false);
    rightGunGroup.add(gunRailGroup);

    const gunLaserMesh = addPart(
      g.gunLaser,
      this.materials.hologramBarrierMat,
      [0, 0.03, 3.25],
      undefined,
      rightGunGroup,
      false
    );

    const railUpgradeGroup = new THREE.Group();
    railUpgradeGroup.visible = false;
    addPart(g.railCoil, this.materials.magentaEmissive, [0, 0.06, 0.36], undefined, railUpgradeGroup, false);
    rightGunGroup.add(railUpgradeGroup);

    const muzzleFlashMesh = new THREE.Mesh(g.muzzleFlash, this.materials.orangeEmissive);
    muzzleFlashMesh.position.set(0, 0.03, 0.72);
    muzzleFlashMesh.visible = false;
    rightGunGroup.add(muzzleFlashMesh);

    const leftGunGroup = new THREE.Group();
    leftGunGroup.position.set(0.46, 1.04, 0.42);
    leftGunGroup.visible = false;
    addPart(g.gunBody, this.materials.charcoalArmor, [0, 0, 0.04], undefined, leftGunGroup, false);
    addPart(g.gunShroud, this.materials.heroJacket, [0, 0.1, 0.05], undefined, leftGunGroup, false);
    addPart(g.gunBarrel, this.materials.magentaEmissive, [0, 0.02, 0.34], [Math.PI / 2, 0, 0], leftGunGroup, false);
    const leftMuzzleFlashMesh = new THREE.Mesh(g.muzzleFlash, this.materials.magentaEmissive);
    leftMuzzleFlashMesh.position.set(0, 0.02, 0.56);
    leftMuzzleFlashMesh.visible = false;
    leftGunGroup.add(leftMuzzleFlashMesh);
    group.add(leftGunGroup);

    // Humanized head group (scaled chibi -> heroic by SyncPlayer)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.62, 0.02);
    group.add(headGroup);

    addPart(g.head, this.materials.heroSkin, [0, 0, 0], undefined, headGroup, true, true);
    addPart(g.hairCap, this.materials.heroHair, [0, 0.12, -0.02], undefined, headGroup);
    addPart(g.hairBang, this.materials.heroHair, [0, 0.14, 0.18], [0.22, 0, 0], headGroup);
    // Expressive bright cyan friendly eyes
    addPart(g.eye, this.materials.cyanEmissive, [-0.1, 0.01, 0.23], undefined, headGroup, false);
    addPart(g.eye, this.materials.cyanEmissive, [0.1, 0.01, 0.23], undefined, headGroup, false);

    // Stage 0 (Cute Rookie): rosy cheek blushes + oversized beanie + bouncy cyan antenna
    const stage0Group = new THREE.Group();
    headGroup.add(stage0Group);
    // Put blushes and beanie cleanly inside stage0Group using head-relative offsets OR reparent into headGroup?
    // Wait: keep stage0Group synced cleanly! Put head cute hat on stage0Group at base head height, OR attach stage0Head inside headGroup and body parts on stage0Group.
    // Let's keep all head-attached cute parts directly inside headGroup or sync head scale uniformly:
    // Actually, placing `cuteTop` inside `headGroup`? No, if stage0Group is ONLY visible at stage === 0 when headGroup scale is fixed 1.26, offsets at `y = 1.62 + offset * 1.26` stay exact OR even cleaner: scale `stage0Head` or let headGroup stay simple and keep cute beanie/blushes inside `stage0Group` positioned around `1.62 * ...`? Let's put stage0 accessories directly at headGroup coordinates by grouping inside `headGroup`? No: keep `stage0HeadGroup` inside `headGroup` AND toggle `stage0Group.visible` & `stage0HeadGroup.visible` — OR just keep `stage0Group` inside `headGroup` for headwear, and backpack in `stage1Group`/torso!
    // Wait: `stage0Group` in `headGroup` means beanie, antenna, bobble, and cheek blushes automatically match `headGroup.scale` at every height! Let's do that for `stage0Group` (headwear + blushes) and keep `stage1Group`, `stage2Group`, `stage3Group` for torso/armor/wings, plus add visor/crown directly cleanly!
    const leftBlush = new THREE.Mesh(g.blush, this.materials.heroBlush);
    leftBlush.position.set(-0.15, -0.06, 0.22);
    stage0Group.add(leftBlush);
    const rightBlush = new THREE.Mesh(g.blush, this.materials.heroBlush);
    rightBlush.position.set(0.15, -0.06, 0.22);
    stage0Group.add(rightBlush);

    addPart(g.beanie, this.materials.cyanSoftEmissive, [0, 0.24, -0.02], [-0.14, 0, 0], stage0Group, false);
    addPart(g.antennaStalk, this.materials.heroJacket, [0, 0.38, -0.04], undefined, stage0Group, false);
    addPart(g.antennaBob, this.materials.cyanEmissive, [0, 0.52, -0.04], undefined, stage0Group, false);

    // Stage 1 (Striker): Cyber Scarf + Shoulder Guards + Forearm Bracers
    const stage1Group = new THREE.Group();
    stage1Group.visible = false;
    group.add(stage1Group);
    addPart(g.scarf, this.materials.cyanSoftEmissive, [0, 1.38, -0.18], [-0.38, 0, 0], stage1Group, false);
    addPart(g.pauldron, this.materials.charcoalArmor, [-0.38, 1.44, 0], [0, 0, 0.18], stage1Group);
    addPart(g.pauldron, this.materials.charcoalArmor, [0.38, 1.44, 0], [0, 0, -0.18], stage1Group);
    addPart(g.bootTrim, this.materials.cyanEmissive, [-0.42, 1.0, 0.08], [0.2, 0, 0.16], stage1Group, false);
    addPart(g.bootTrim, this.materials.cyanEmissive, [0.42, 1.0, 0.08], [-0.2, 0, -0.16], stage1Group, false);

    // Stage 2 (Cyber Knight): Sleek Battle V-Visor + Glowing Pauldron Trims + Twin Jetpack Fins
    const stage2Group = new THREE.Group();
    stage2Group.visible = false;
    group.add(stage2Group);
    addPart(g.visor, this.materials.cyanEmissive, [0, 1.63, 0.19], [0.12, 0, 0], stage2Group, false);
    addPart(g.bootTrim, this.materials.cyanEmissive, [-0.4, 1.52, 0.02], [0, 0, 0.18], stage2Group, false);
    addPart(g.bootTrim, this.materials.cyanEmissive, [0.4, 1.52, 0.02], [0, 0, -0.18], stage2Group, false);
    addPart(g.bootTrim, this.materials.cyanSoftEmissive, [-0.4, 0.64, -0.1], [0, 0, 0.14], stage2Group, false);
    addPart(g.bootTrim, this.materials.cyanSoftEmissive, [0.4, 0.64, -0.1], [0, 0, -0.14], stage2Group, false);

    // Stage 3 (Apex Overlord): Articulated Cyan/Magenta Energy Wings + Cyber Crown + Dorsal Halo
    const stage3Group = new THREE.Group();
    stage3Group.visible = false;
    group.add(stage3Group);

    const leftWing = new THREE.Group();
    leftWing.position.set(-0.22, 1.32, -0.22);
    stage3Group.add(leftWing);
    addPart(g.wingBlade, this.materials.cyanEmissive, [-0.45, 0.24, -0.08], [0, 0.25, 0.28], leftWing, false);
    addPart(g.wingBlade, this.materials.magentaEmissive, [-0.38, 0.02, -0.06], [0, 0.2, 0.05], leftWing, false);
    addPart(g.wingBlade, this.materials.cyanSoftEmissive, [-0.3, -0.18, -0.04], [0, 0.15, -0.2], leftWing, false);

    const rightWing = new THREE.Group();
    rightWing.position.set(0.22, 1.32, -0.22);
    stage3Group.add(rightWing);
    addPart(g.wingBlade, this.materials.cyanEmissive, [0.45, 0.24, -0.08], [0, -0.25, -0.28], rightWing, false);
    addPart(g.wingBlade, this.materials.magentaEmissive, [0.38, 0.02, -0.06], [0, -0.2, -0.05], rightWing, false);
    addPart(g.wingBlade, this.materials.cyanSoftEmissive, [0.3, -0.18, -0.04], [0, -0.15, 0.2], rightWing, false);

    addPart(g.crownHorn, this.materials.cyanEmissive, [-0.18, 1.92, 0.02], [0, 0, 0.24], stage3Group, false);
    addPart(g.crownHorn, this.materials.cyanEmissive, [0.18, 1.92, 0.02], [0, 0, -0.24], stage3Group, false);
    addPart(g.haloRing, this.materials.magentaEmissive, [0, 1.54, -0.34], [0.15, 0, 0], stage3Group, false);

    return {
      group,
      bodyMeshes,
      originalMaterials,
      coreMesh,
      thrusterMesh,
      headGroup,
      stage0Group,
      stage1Group,
      stage2Group,
      stage3Group,
      leftWing,
      rightWing,
      leftLimb: leftLegPivot,
      rightLimb: rightLegPivot,
      rightGunGroup,
      leftGunGroup,
      gunRifleGroup,
      gunShotgunGroup,
      gunSmgGroup,
      gunRailGroup,
      gunLaserMesh,
      railUpgradeGroup,
      muzzleFlashMesh,
      leftMuzzleFlashMesh,
      groundGlow
    };
  }

  public createEnemy(archetype: EnemyArchetype): AnimatedEntityMesh {
    switch (archetype) {
      case 'scrapper':
        return this.createScrapper();
      case 'needle':
        return this.createNeedle();
      case 'sentry':
        return this.createSentry();
      case 'bulwark':
        return this.createBulwark();
      case 'aegis_node':
        return this.createAegisNode();
      case 'mine_weaver':
        return this.createMineWeaver();
    }
  }

  public createBoss(kind: BossKind): AnimatedEntityMesh {
    switch (kind) {
      case 'foundry_breaker':
        return this.createFoundryBreaker();
      case 'aerial_harvester':
        return this.createAerialHarvester();
      case 'reactor_warden':
        return this.createReactorWarden();
    }
  }

  private createScrapper(): AnimatedEntityMesh {
    if (!this.scrapperGeos) {
      this.scrapperGeos = {
        body: this.track(new THREE.DodecahedronGeometry(0.44, 0)),
        eye: this.track(new THREE.BoxGeometry(0.14, 0.07, 0.08)),
        brow: this.track(new THREE.BoxGeometry(0.48, 0.1, 0.2)),
        fang: this.track(new THREE.ConeGeometry(0.06, 0.2, 4)),
        spine: this.track(new THREE.ConeGeometry(0.11, 0.36, 4)),
        claw: this.track(new THREE.ConeGeometry(0.15, 0.56, 4))
      };
    }
    const g = this.scrapperGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const groundGlow = this.addGroundGlow(group, 1.85, this.materials.glowMagentaMat);

    const body = new THREE.Mesh(g.body, this.materials.villainArmor);
    body.position.set(0, 0.48, 0);
    body.scale.set(1.18, 0.92, 1.04);
    group.add(body);
    bodyMeshes.push(body);
    originalMaterials.push(this.materials.villainArmor);

    // Angry slanted brow + twin glaring crimson eyes + jagged predator fangs
    const brow = new THREE.Mesh(g.brow, this.materials.villainSpikes);
    brow.position.set(0, 0.68, 0.36);
    brow.rotation.x = 0.35;
    group.add(brow);

    const leftEye = new THREE.Mesh(g.eye, this.materials.villainEye);
    leftEye.position.set(-0.14, 0.56, 0.4);
    leftEye.rotation.z = -0.32;
    group.add(leftEye);

    const rightEye = new THREE.Mesh(g.eye, this.materials.villainEye);
    rightEye.position.set(0.14, 0.56, 0.4);
    rightEye.rotation.z = 0.32;
    group.add(rightEye);

    for (const fx of [-0.14, 0, 0.14]) {
      const fang = new THREE.Mesh(g.fang, this.materials.villainSpikes);
      fang.position.set(fx, 0.36, 0.42);
      fang.rotation.x = Math.PI * 0.85;
      group.add(fang);
    }

    // 3 jagged dorsal back spikes
    for (let s = 0; s < 3; s++) {
      const spine = new THREE.Mesh(g.spine, this.materials.villainSpikes);
      spine.position.set(0, 0.82 - s * 0.14, -0.08 - s * 0.18);
      spine.rotation.x = -0.38 - s * 0.2;
      group.add(spine);
    }

    const leftClaw = new THREE.Mesh(g.claw, this.materials.villainArmor);
    leftClaw.position.set(-0.48, 0.44, 0.26);
    leftClaw.rotation.set(Math.PI / 2.1, 0, 0.28);
    group.add(leftClaw);
    bodyMeshes.push(leftClaw);
    originalMaterials.push(this.materials.villainArmor);

    const rightClaw = new THREE.Mesh(g.claw, this.materials.villainArmor);
    rightClaw.position.set(0.48, 0.44, 0.26);
    rightClaw.rotation.set(Math.PI / 2.1, 0, -0.28);
    group.add(rightClaw);
    bodyMeshes.push(rightClaw);
    originalMaterials.push(this.materials.villainArmor);

    const leftTip = new THREE.Mesh(g.fang, this.materials.magentaEmissive);
    leftTip.position.set(-0.56, 0.42, 0.52);
    leftTip.rotation.x = Math.PI / 2;
    group.add(leftTip);

    const rightTip = new THREE.Mesh(g.fang, this.materials.magentaEmissive);
    rightTip.position.set(0.56, 0.42, 0.52);
    rightTip.rotation.x = Math.PI / 2;
    group.add(rightTip);

    return {
      group,
      bodyMeshes,
      originalMaterials,
      coreMesh: leftEye,
      leftLimb: leftClaw,
      rightLimb: rightClaw,
      groundGlow
    };
  }

  private createNeedle(): AnimatedEntityMesh {
    if (!this.needleGeos) {
      this.needleGeos = {
        hull: this.track(new THREE.ConeGeometry(0.32, 1.12, 4)),
        fin: this.track(new THREE.BoxGeometry(0.95, 0.07, 0.26)),
        mandible: this.track(new THREE.ConeGeometry(0.06, 0.36, 4)),
        stinger: this.track(new THREE.ConeGeometry(0.08, 0.48, 4)),
        core: this.track(new THREE.BoxGeometry(0.14, 0.14, 0.52))
      };
    }
    const g = this.needleGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const groundGlow = this.addGroundGlow(group, 1.75, this.materials.glowVioletMat);

    const hull = new THREE.Mesh(g.hull, this.materials.villainArmor);
    hull.position.set(0, 0.55, 0.05);
    hull.rotation.x = Math.PI / 2;
    group.add(hull);
    bodyMeshes.push(hull);
    originalMaterials.push(this.materials.villainArmor);

    // Swept jagged razor wings + angry glowing violet edge
    const fin = new THREE.Mesh(g.fin, this.materials.villainSpikes);
    fin.position.set(0, 0.56, -0.18);
    group.add(fin);

    // Angry crimson predator eyes + twin curved forward mandibles
    const lEye = new THREE.Mesh(g.core, this.materials.villainEye);
    lEye.position.set(-0.11, 0.64, 0.22);
    lEye.scale.set(0.7, 0.4, 0.35);
    lEye.rotation.z = -0.35;
    group.add(lEye);

    const rEye = new THREE.Mesh(g.core, this.materials.villainEye);
    rEye.position.set(0.11, 0.64, 0.22);
    rEye.scale.set(0.7, 0.4, 0.35);
    rEye.rotation.z = 0.35;
    group.add(rEye);

    const lMandible = new THREE.Mesh(g.mandible, this.materials.villainSpikes);
    lMandible.position.set(-0.18, 0.5, 0.55);
    lMandible.rotation.set(Math.PI / 2, 0, -0.25);
    group.add(lMandible);

    const rMandible = new THREE.Mesh(g.mandible, this.materials.villainSpikes);
    rMandible.position.set(0.18, 0.5, 0.55);
    rMandible.rotation.set(Math.PI / 2, 0, 0.25);
    group.add(rMandible);

    // Curved overhead scorpion stinger tail with crimson tip
    const stingerBase = new THREE.Mesh(g.stinger, this.materials.villainSpikes);
    stingerBase.position.set(0, 0.88, -0.35);
    stingerBase.rotation.x = 0.6;
    group.add(stingerBase);

    const stingerTip = new THREE.Mesh(g.mandible, this.materials.villainEye);
    stingerTip.position.set(0, 1.06, -0.16);
    stingerTip.rotation.x = Math.PI * 0.65;
    group.add(stingerTip);

    const core = new THREE.Mesh(g.core, this.materials.violetEmissive);
    core.position.set(0, 0.65, -0.06);
    group.add(core);

    return { group, bodyMeshes, originalMaterials, coreMesh: core, groundGlow };
  }

  private createSentry(): AnimatedEntityMesh {
    if (!this.sentryGeos) {
      this.sentryGeos = {
        hull: this.track(new THREE.OctahedronGeometry(0.48, 0)),
        ring: this.track(new THREE.TorusGeometry(0.58, 0.06, 4, 8)),
        pod: this.track(new THREE.CylinderGeometry(0.12, 0.15, 0.52, 6)),
        emitter: this.track(new THREE.OctahedronGeometry(0.22, 0)),
        spike: this.track(new THREE.ConeGeometry(0.09, 0.42, 4)),
        talon: this.track(new THREE.ConeGeometry(0.07, 0.38, 4)),
        tether: this.track(new THREE.CylinderGeometry(0.02, 0.04, 4.4, 4))
      };
    }
    const g = this.sentryGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const groundGlow = this.addGroundGlow(group, 2.5, this.materials.glowMagentaMat);
    const tether = new THREE.Mesh(g.tether, this.materials.violetEmissive);
    tether.position.set(0, -1.6, 0);
    group.add(tether);

    const hull = new THREE.Mesh(g.hull, this.materials.villainArmor);
    hull.position.set(0, 0.95, 0);
    group.add(hull);
    bodyMeshes.push(hull);
    originalMaterials.push(this.materials.villainArmor);

    // 6-spike jagged dread crown around upper dome
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(g.spike, this.materials.villainSpikes);
      sp.position.set(Math.cos(a) * 0.34, 1.32, Math.sin(a) * 0.34);
      sp.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
      group.add(sp);
    }

    // 3 hanging predator talons below
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const tal = new THREE.Mesh(g.talon, this.materials.villainSpikes);
      tal.position.set(Math.cos(a) * 0.28, 0.5, Math.sin(a) * 0.28);
      tal.rotation.x = Math.PI;
      group.add(tal);
    }

    const ring = new THREE.Mesh(g.ring, this.materials.magentaEmissive);
    ring.position.set(0, 0.95, 0);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    const leftPod = new THREE.Mesh(g.pod, this.materials.villainSpikes);
    leftPod.position.set(-0.58, 0.92, 0.16);
    leftPod.rotation.x = Math.PI / 2;
    group.add(leftPod);
    bodyMeshes.push(leftPod);
    originalMaterials.push(this.materials.villainSpikes);

    const rightPod = new THREE.Mesh(g.pod, this.materials.villainSpikes);
    rightPod.position.set(0.58, 0.92, 0.16);
    rightPod.rotation.x = Math.PI / 2;
    group.add(rightPod);
    bodyMeshes.push(rightPod);
    originalMaterials.push(this.materials.villainSpikes);

    const emitter = new THREE.Mesh(g.emitter, this.materials.villainEye);
    emitter.position.set(0, 0.95, 0.45);
    group.add(emitter);

    const underCore = new THREE.Mesh(g.emitter, this.materials.magentaEmissive);
    underCore.position.set(0, 0.56, 0);
    underCore.scale.set(0.85, 1.25, 0.85);
    group.add(underCore);

    return { group, bodyMeshes, originalMaterials, coreMesh: emitter, spinMesh: ring, groundGlow };
  }

  private createBulwark(): AnimatedEntityMesh {
    if (!this.bulwarkGeos) {
      this.bulwarkGeos = {
        torso: this.track(new THREE.BoxGeometry(1.18, 1.38, 0.98)),
        shield: this.track(new THREE.BoxGeometry(1.42, 1.48, 0.24)),
        pauldron: this.track(new THREE.BoxGeometry(0.46, 0.58, 0.74)),
        horn: this.track(new THREE.ConeGeometry(0.14, 0.68, 5)),
        spike: this.track(new THREE.ConeGeometry(0.08, 0.34, 4)),
        eye: this.track(new THREE.BoxGeometry(0.18, 0.08, 0.1)),
        core: this.track(new THREE.OctahedronGeometry(0.28, 0)),
        vent: this.track(new THREE.CylinderGeometry(0.18, 0.22, 0.55, 6))
      };
    }
    const g = this.bulwarkGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const groundGlow = this.addGroundGlow(group, 3.0, this.materials.glowOrangeMat);

    const torso = new THREE.Mesh(g.torso, this.materials.villainArmor);
    torso.position.set(0, 0.92, 0);
    torso.castShadow = true;
    group.add(torso);
    bodyMeshes.push(torso);
    originalMaterials.push(this.materials.villainArmor);

    const shield = new THREE.Mesh(g.shield, this.materials.villainSpikes);
    shield.position.set(0, 0.92, 0.56);
    group.add(shield);
    bodyMeshes.push(shield);
    originalMaterials.push(this.materials.villainSpikes);

    // Battering-ram spikes on front of riot shield
    for (const sx of [-0.42, 0, 0.42]) {
      const sp = new THREE.Mesh(g.spike, this.materials.villainArmor);
      sp.position.set(sx, 0.72, 0.8);
      sp.rotation.x = Math.PI / 2;
      group.add(sp);
    }

    const leftPauldron = new THREE.Mesh(g.pauldron, this.materials.villainSpikes);
    leftPauldron.position.set(-0.76, 1.42, 0);
    group.add(leftPauldron);

    const rightPauldron = new THREE.Mesh(g.pauldron, this.materials.villainSpikes);
    rightPauldron.position.set(0.76, 1.42, 0);
    group.add(rightPauldron);

    // Twin curved demonic horns jutting forward/upward
    const leftHorn = new THREE.Mesh(g.horn, this.materials.villainSpikes);
    leftHorn.position.set(-0.56, 1.92, 0.14);
    leftHorn.rotation.set(0.45, 0, 0.35);
    group.add(leftHorn);

    const rightHorn = new THREE.Mesh(g.horn, this.materials.villainSpikes);
    rightHorn.position.set(0.56, 1.92, 0.14);
    rightHorn.rotation.set(0.45, 0, -0.35);
    group.add(rightHorn);

    // Glaring crimson eyes on skull-mask visor
    const lEye = new THREE.Mesh(g.eye, this.materials.villainEye);
    lEye.position.set(-0.22, 1.54, 0.56);
    lEye.rotation.z = -0.24;
    group.add(lEye);

    const rEye = new THREE.Mesh(g.eye, this.materials.villainEye);
    rEye.position.set(0.22, 1.54, 0.56);
    rEye.rotation.z = 0.24;
    group.add(rEye);

    // Volatile dorsal reactor vents telegraph explosive death hazard
    const leftVent = new THREE.Mesh(g.vent, this.materials.orangeEmissive);
    leftVent.position.set(-0.36, 1.68, -0.34);
    leftVent.rotation.x = -0.25;
    group.add(leftVent);

    const rightVent = new THREE.Mesh(g.vent, this.materials.orangeEmissive);
    rightVent.position.set(0.36, 1.68, -0.34);
    rightVent.rotation.x = -0.25;
    group.add(rightVent);

    const core = new THREE.Mesh(g.core, this.materials.orangeEmissive);
    core.position.set(0, 1.05, 0.76);
    group.add(core);

    return { group, bodyMeshes, originalMaterials, coreMesh: core, groundGlow };
  }

  private createAegisNode(): AnimatedEntityMesh {
    if (!this.aegisGeos) {
      this.aegisGeos = {
        shell: this.track(new THREE.OctahedronGeometry(0.42, 0)),
        eye: this.track(new THREE.OctahedronGeometry(0.18, 0)),
        ring: this.track(new THREE.RingGeometry(3.55, 3.8, 6))
      };
    }
    const g = this.aegisGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const groundGlow = this.addGroundGlow(group, 1.9, this.materials.glowVioletMat);

    const shell = new THREE.Mesh(g.shell, this.materials.villainArmor);
    shell.position.set(0, 0.35, 0);
    shell.scale.set(1.15, 0.8, 1.15);
    group.add(shell);
    bodyMeshes.push(shell);
    originalMaterials.push(this.materials.villainArmor);

    const eye = new THREE.Mesh(g.eye, this.materials.orangeEmissive);
    eye.position.set(0, 0.35, 0.32);
    group.add(eye);

    const shieldRing = new THREE.Mesh(g.ring, this.materials.orangeEmissive);
    shieldRing.rotation.x = -Math.PI / 2;
    shieldRing.position.set(0, -1.22, 0);
    group.add(shieldRing);

    return { group, bodyMeshes, originalMaterials, coreMesh: eye, spinMesh: shieldRing, groundGlow };
  }

  private createMineWeaver(): AnimatedEntityMesh {
    if (!this.weaverGeos) {
      this.weaverGeos = {
        body: this.track(new THREE.BoxGeometry(0.7, 0.38, 0.85)),
        drum: this.track(new THREE.CylinderGeometry(0.24, 0.28, 0.34, 6)),
        leg: this.track(new THREE.BoxGeometry(0.45, 0.1, 0.12)),
        eye: this.track(new THREE.BoxGeometry(0.14, 0.08, 0.08))
      };
    }
    const g = this.weaverGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const groundGlow = this.addGroundGlow(group, 1.9, this.materials.glowOrangeMat);

    const body = new THREE.Mesh(g.body, this.materials.villainArmor);
    body.position.set(0, 0.42, 0);
    group.add(body);
    bodyMeshes.push(body);
    originalMaterials.push(this.materials.villainArmor);

    const drum = new THREE.Mesh(g.drum, this.materials.orangeEmissive);
    drum.position.set(0, 0.68, -0.18);
    group.add(drum);

    for (const sx of [-1, 1]) {
      for (const sz of [-0.26, 0.22]) {
        const leg = new THREE.Mesh(g.leg, this.materials.villainSpikes);
        leg.position.set(sx * 0.48, 0.3, sz);
        leg.rotation.z = sx * -0.42;
        group.add(leg);
      }
    }

    const eyeL = new THREE.Mesh(g.eye, this.materials.villainEye);
    eyeL.position.set(-0.15, 0.48, 0.44);
    group.add(eyeL);
    const eyeR = new THREE.Mesh(g.eye, this.materials.villainEye);
    eyeR.position.set(0.15, 0.48, 0.44);
    group.add(eyeR);

    return { group, bodyMeshes, originalMaterials, coreMesh: drum, groundGlow };
  }

  public createFoundryBreaker(): AnimatedEntityMesh {
    if (!this.breakerGeos) {
      this.breakerGeos = {
        body: this.track(new THREE.BoxGeometry(2.15, 1.45, 1.65)),
        core: this.track(new THREE.OctahedronGeometry(0.46, 0)),
        hammerArm: this.track(new THREE.BoxGeometry(0.46, 1.35, 0.46)),
        hammerHead: this.track(new THREE.BoxGeometry(0.88, 0.72, 1.15)),
        leg: this.track(new THREE.BoxGeometry(0.32, 0.68, 0.36))
      };
    }
    const g = this.breakerGeos;
    const group = new THREE.Group();
    group.scale.setScalar(1.48);
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const groundGlow = this.addGroundGlow(group, 6.2, this.materials.glowOrangeMat);

    const torso = new THREE.Mesh(g.body, this.materials.villainArmor);
    torso.position.set(0, 1.35, 0);
    torso.castShadow = true;
    group.add(torso);
    bodyMeshes.push(torso);
    originalMaterials.push(this.materials.villainArmor);

    for (const sx of [-0.95, 0.95]) {
      for (const sz of [-0.55, 0, 0.55]) {
        const leg = new THREE.Mesh(g.leg, this.materials.villainSpikes);
        leg.position.set(sx, 0.45, sz);
        group.add(leg);
      }
    }

    const core = new THREE.Mesh(g.core, this.materials.orangeEmissive);
    core.position.set(0, 1.35, 0.88);
    group.add(core);

    const makeHammer = (side: -1 | 1): THREE.Group => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 1.42, 1.65, 0.15);
      const arm = new THREE.Mesh(g.hammerArm, this.materials.villainSpikes);
      arm.position.set(0, -0.45, 0.25);
      arm.castShadow = true;
      pivot.add(arm);
      bodyMeshes.push(arm);
      originalMaterials.push(this.materials.villainSpikes);

      const head = new THREE.Mesh(g.hammerHead, this.materials.villainArmor);
      head.position.set(0, -1.05, 0.45);
      pivot.add(head);
      bodyMeshes.push(head);
      originalMaterials.push(this.materials.villainArmor);
      return pivot;
    };

    const leftHammer = makeHammer(-1);
    const rightHammer = makeHammer(1);
    group.add(leftHammer, rightHammer);

    return {
      group,
      bodyMeshes,
      originalMaterials,
      coreMesh: core,
      leftLimb: leftHammer,
      rightLimb: rightHammer,
      groundGlow
    };
  }

  public createAerialHarvester(): AnimatedEntityMesh {
    if (!this.harvesterGeos) {
      this.harvesterGeos = {
        hull: this.track(new THREE.ConeGeometry(1.15, 2.2, 5)),
        wing: this.track(new THREE.BoxGeometry(3.4, 0.22, 1.05)),
        eye: this.track(new THREE.OctahedronGeometry(0.42, 0)),
        pod: this.track(new THREE.CylinderGeometry(0.18, 0.24, 0.55, 6)),
        fin: this.track(new THREE.TorusGeometry(1.45, 0.08, 4, 12)),
        tether: this.track(new THREE.CylinderGeometry(0.03, 0.05, 3.8, 4))
      };
    }
    const g = this.harvesterGeos;
    const group = new THREE.Group();
    group.scale.setScalar(1.52);
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const groundGlow = this.addGroundGlow(group, 6.0, this.materials.glowMagentaMat);
    const tether = new THREE.Mesh(g.tether, this.materials.violetEmissive);
    tether.position.set(0, -1.7, 0);
    group.add(tether);

    const hull = new THREE.Mesh(g.hull, this.materials.villainArmor);
    hull.position.set(0, 0.45, 0);
    hull.rotation.x = Math.PI / 2;
    group.add(hull);
    bodyMeshes.push(hull);
    originalMaterials.push(this.materials.villainArmor);

    const wing = new THREE.Mesh(g.wing, this.materials.villainSpikes);
    wing.position.set(0, 0.45, -0.2);
    group.add(wing);
    bodyMeshes.push(wing);
    originalMaterials.push(this.materials.villainSpikes);

    const eye = new THREE.Mesh(g.eye, this.materials.villainEye);
    eye.position.set(0, 0.45, 0.95);
    group.add(eye);

    const leftPod = new THREE.Mesh(g.pod, this.materials.orangeEmissive);
    leftPod.position.set(-1.35, 0.3, -0.2);
    group.add(leftPod);
    const rightPod = new THREE.Mesh(g.pod, this.materials.orangeEmissive);
    rightPod.position.set(1.35, 0.3, -0.2);
    group.add(rightPod);

    const spinRing = new THREE.Mesh(g.fin, this.materials.magentaEmissive);
    spinRing.rotation.x = Math.PI / 2;
    spinRing.position.set(0, 0.48, 0);
    group.add(spinRing);

    return {
      group,
      bodyMeshes,
      originalMaterials,
      coreMesh: eye,
      spinMesh: spinRing,
      groundGlow
    };
  }

  public createReactorWarden(): AnimatedEntityMesh {
    if (!this.bossGeos) {
      this.bossGeos = {
        torso: this.track(new THREE.BoxGeometry(2.15, 2.15, 1.54)),
        head: this.track(new THREE.CylinderGeometry(0.56, 0.74, 0.78, 6)),
        shoulder: this.track(new THREE.BoxGeometry(0.98, 1.12, 1.38)),
        stack: this.track(new THREE.CylinderGeometry(0.28, 0.36, 1.55, 6)),
        horn: this.track(new THREE.ConeGeometry(0.22, 1.25, 5)),
        jaw: this.track(new THREE.BoxGeometry(0.68, 0.16, 0.42)),
        core: this.track(new THREE.OctahedronGeometry(0.54, 0)),
        arm: this.track(new THREE.BoxGeometry(0.64, 1.68, 0.7)),
        leg: this.track(new THREE.BoxGeometry(0.7, 1.38, 0.78))
      };
    }
    const g = this.bossGeos;
    const group = new THREE.Group();
    group.scale.setScalar(1.58);
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const groundGlow = this.addGroundGlow(group, 7.6, this.materials.glowOrangeMat);

    const addPart = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number],
      rot?: [number, number, number],
      flashable = true,
      castShadow = false
    ): THREE.Mesh => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      m.castShadow = castShadow;
      group.add(m);
      if (flashable) {
        bodyMeshes.push(m);
        originalMaterials.push(mat);
      }
      return m;
    };

    addPart(g.leg, this.materials.villainArmor, [-0.62, 0.68, 0]);
    addPart(g.leg, this.materials.villainArmor, [0.62, 0.68, 0]);
    addPart(g.torso, this.materials.villainArmor, [0, 2.25, 0], undefined, true, true);
    addPart(g.head, this.materials.villainSpikes, [0, 3.65, 0.1], undefined, true, true);

    // Massive tyrant crown horns + glaring crimson eyes + armored jaw grille
    addPart(g.horn, this.materials.villainSpikes, [-0.55, 4.35, 0.16], [0.4, 0, 0.36]);
    addPart(g.horn, this.materials.villainSpikes, [0.55, 4.35, 0.16], [0.4, 0, -0.36]);
    const bossEyeL = addPart(g.jaw, this.materials.villainEye, [-0.24, 3.74, 0.62], [0, 0, -0.22], false);
    bossEyeL.scale.set(0.36, 0.6, 0.35);
    const bossEyeR = addPart(g.jaw, this.materials.villainEye, [0.24, 3.74, 0.62], [0, 0, 0.22], false);
    bossEyeR.scale.set(0.36, 0.6, 0.35);
    addPart(g.jaw, this.materials.redEmissive, [0, 3.42, 0.6], undefined, false);

    addPart(g.shoulder, this.materials.villainSpikes, [-1.48, 2.95, 0]);
    addPart(g.shoulder, this.materials.villainSpikes, [1.48, 2.95, 0]);
    addPart(g.stack, this.materials.orangeEmissive, [-1.25, 3.85, -0.35], [0, 0, 0.32], false);
    addPart(g.stack, this.materials.orangeEmissive, [1.25, 3.85, -0.35], [0, 0, -0.32], false);

    const leftArm = addPart(g.arm, this.materials.villainArmor, [-1.65, 1.85, 0.15], undefined, true, true);
    const rightArm = addPart(g.arm, this.materials.villainArmor, [1.65, 1.85, 0.15], undefined, true, true);

    const core = addPart(g.core, this.materials.orangeEmissive, [0, 2.32, 0.85], undefined, false);
    const shoulderRing = addPart(g.core, this.materials.orangeEmissive, [0, 2.32, 0.85], undefined, false);
    shoulderRing.scale.set(1.45, 1.45, 0.35);

    const leftVentCap = addPart(g.core, this.materials.redEmissive, [-1.45, 4.55, -0.58], undefined, false);
    leftVentCap.scale.set(0.55, 0.55, 0.55);
    const rightVentCap = addPart(g.core, this.materials.redEmissive, [1.45, 4.55, -0.58], undefined, false);
    rightVentCap.scale.set(0.55, 0.55, 0.55);

    // Phase 2 exposed reactor nodes
    const stage2Group = new THREE.Group();
    stage2Group.visible = false;
    const pNodeL = new THREE.Mesh(g.core, this.materials.redEmissive);
    pNodeL.position.set(-2.3, 2.7, 0);
    pNodeL.scale.set(0.75, 0.75, 0.75);
    const pNodeR = new THREE.Mesh(g.core, this.materials.redEmissive);
    pNodeR.position.set(2.3, 2.7, 0);
    pNodeR.scale.set(0.75, 0.75, 0.75);
    stage2Group.add(pNodeL, pNodeR);
    group.add(stage2Group);

    return {
      group,
      bodyMeshes,
      originalMaterials,
      coreMesh: core,
      spinMesh: shoulderRing,
      stage2Group,
      leftLimb: leftArm,
      rightLimb: rightArm,
      groundGlow
    };
  }

  public createXpCrystal(): THREE.Group {
    if (!this.xpCrystalGeo) {
      const geo = new THREE.OctahedronGeometry(0.24, 0);
      geo.scale(0.85, 1.45, 0.85);
      this.xpCrystalGeo = this.track(geo);
    }
    if (!this.glowPlaneGeo) {
      this.glowPlaneGeo = this.track(new THREE.PlaneGeometry(1, 1));
    }
    const grp = new THREE.Group();
    const mesh = new THREE.Mesh(this.xpCrystalGeo, this.materials.xpCrystal);
    mesh.position.y = 0;
    grp.add(mesh);

    const halo = new THREE.Mesh(this.glowPlaneGeo, this.materials.glowTealMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.26;
    halo.scale.set(1.25, 1.25, 1);
    grp.add(halo);
    return grp;
  }

  public dispose(): void {
    for (const geo of this.geometries) {
      geo.dispose();
    }
    this.geometries.length = 0;
  }
}

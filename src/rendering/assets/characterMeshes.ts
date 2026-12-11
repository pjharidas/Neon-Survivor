import * as THREE from 'three';
import type { EnemyArchetype } from '../../core/types';
import type { MaterialBank } from '../materials';

export interface AnimatedEntityMesh {
  group: THREE.Group;
  bodyMeshes: THREE.Mesh[];
  originalMaterials: THREE.Material[];
  coreMesh?: THREE.Mesh;
  leftLimb?: THREE.Object3D;
  rightLimb?: THREE.Object3D;
}

export class CharacterMeshFactory {
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: MaterialBank;

  public constructor(materials: MaterialBank) {
    this.materials = materials;
  }

  private track<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.push(geo);
    return geo;
  }

  // Lazy-cached shared geometries so thousands of spawns never allocate new GPU buffers
  private playerGeos?: {
    hood: THREE.BufferGeometry;
    visor: THREE.BufferGeometry;
    torso: THREE.BufferGeometry;
    core: THREE.BufferGeometry;
    coat: THREE.BufferGeometry;
    arm: THREE.BufferGeometry;
    leg: THREE.BufferGeometry;
    bootTrim: THREE.BufferGeometry;
  };

  private scrapperGeos?: {
    body: THREE.BufferGeometry;
    eye: THREE.BufferGeometry;
    claw: THREE.BufferGeometry;
  };

  private needleGeos?: {
    hull: THREE.BufferGeometry;
    fin: THREE.BufferGeometry;
    core: THREE.BufferGeometry;
  };

  private sentryGeos?: {
    hull: THREE.BufferGeometry;
    ring: THREE.BufferGeometry;
    pod: THREE.BufferGeometry;
    emitter: THREE.BufferGeometry;
  };

  private bulwarkGeos?: {
    torso: THREE.BufferGeometry;
    shield: THREE.BufferGeometry;
    pauldron: THREE.BufferGeometry;
    core: THREE.BufferGeometry;
  };

  private bossGeos?: {
    torso: THREE.BufferGeometry;
    head: THREE.BufferGeometry;
    shoulder: THREE.BufferGeometry;
    stack: THREE.BufferGeometry;
    core: THREE.BufferGeometry;
    arm: THREE.BufferGeometry;
    leg: THREE.BufferGeometry;
  };

  private xpCrystalGeo?: THREE.BufferGeometry;

  public createPlayer(): AnimatedEntityMesh {
    if (!this.playerGeos) {
      this.playerGeos = {
        hood: this.track(new THREE.ConeGeometry(0.32, 0.48, 6)),
        visor: this.track(new THREE.BoxGeometry(0.36, 0.1, 0.24)),
        torso: this.track(new THREE.CylinderGeometry(0.28, 0.34, 0.72, 6)),
        core: this.track(new THREE.OctahedronGeometry(0.14, 0)),
        coat: this.track(new THREE.CylinderGeometry(0.35, 0.48, 0.56, 6, 1, false)),
        arm: this.track(new THREE.BoxGeometry(0.16, 0.52, 0.18)),
        leg: this.track(new THREE.BoxGeometry(0.18, 0.56, 0.2)),
        bootTrim: this.track(new THREE.BoxGeometry(0.21, 0.1, 0.24))
      };
    }

    const g = this.playerGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const addPart = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number],
      rot?: [number, number, number],
      parent: THREE.Object3D = group,
      flashable = true
    ): THREE.Mesh => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
      mesh.castShadow = true;
      parent.add(mesh);
      if (flashable) {
        bodyMeshes.push(mesh);
        originalMaterials.push(mat);
      }
      return mesh;
    };

    // Legs & cyan boot trim (pivot at y = 0)
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.14, 0.56, 0);
    addPart(g.leg, this.materials.darkArmor, [0, -0.28, 0], undefined, leftLegPivot);
    addPart(g.bootTrim, this.materials.cyanEmissive, [0, -0.51, 0.02], undefined, leftLegPivot, false);
    group.add(leftLegPivot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.14, 0.56, 0);
    addPart(g.leg, this.materials.darkArmor, [0, -0.28, 0], undefined, rightLegPivot);
    addPart(g.bootTrim, this.materials.cyanEmissive, [0, -0.51, 0.02], undefined, rightLegPivot, false);
    group.add(rightLegPivot);

    // Coat flare & charcoal torso
    addPart(g.coat, this.materials.charcoalArmor, [0, 0.72, 0]);
    addPart(g.torso, this.materials.charcoalArmor, [0, 1.15, 0]);

    // Bright cyan chest energy core & shoulder trim (readable from isometric top-down)
    const coreMesh = addPart(
      g.core,
      this.materials.cyanEmissive,
      [0, 1.24, 0.28],
      undefined,
      group,
      false
    );
    addPart(g.bootTrim, this.materials.cyanEmissive, [0, 1.48, -0.02], undefined, group, false);

    // Arms with cyan cuff accent
    addPart(g.arm, this.materials.darkArmor, [-0.39, 1.12, 0.05], [0.2, 0, 0.16]);
    addPart(g.arm, this.materials.darkArmor, [0.39, 1.12, 0.05], [-0.2, 0, -0.16]);

    // Hooded head + cyan V-visor
    addPart(g.hood, this.materials.charcoalArmor, [0, 1.68, -0.02]);
    addPart(g.visor, this.materials.cyanEmissive, [0, 1.6, 0.21], [0.15, 0, 0], group, false);

    return {
      group,
      bodyMeshes,
      originalMaterials,
      coreMesh,
      leftLimb: leftLegPivot,
      rightLimb: rightLegPivot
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
    }
  }

  private createScrapper(): AnimatedEntityMesh {
    if (!this.scrapperGeos) {
      this.scrapperGeos = {
        body: this.track(new THREE.DodecahedronGeometry(0.42, 0)),
        eye: this.track(new THREE.OctahedronGeometry(0.16, 0)),
        claw: this.track(new THREE.ConeGeometry(0.14, 0.44, 4))
      };
    }
    const g = this.scrapperGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const body = new THREE.Mesh(g.body, this.materials.charcoalArmor);
    body.position.set(0, 0.46, 0);
    body.scale.set(1.15, 0.9, 1.0);
    body.castShadow = true;
    group.add(body);
    bodyMeshes.push(body);
    originalMaterials.push(this.materials.charcoalArmor);

    const eye = new THREE.Mesh(g.eye, this.materials.magentaEmissive);
    eye.position.set(0, 0.52, 0.38);
    group.add(eye);

    const leftClaw = new THREE.Mesh(g.claw, this.materials.darkArmor);
    leftClaw.position.set(-0.46, 0.44, 0.24);
    leftClaw.rotation.set(Math.PI / 2.2, 0, 0.25);
    leftClaw.castShadow = true;
    group.add(leftClaw);
    bodyMeshes.push(leftClaw);
    originalMaterials.push(this.materials.darkArmor);

    const rightClaw = new THREE.Mesh(g.claw, this.materials.darkArmor);
    rightClaw.position.set(0.46, 0.44, 0.24);
    rightClaw.rotation.set(Math.PI / 2.2, 0, -0.25);
    rightClaw.castShadow = true;
    group.add(rightClaw);
    bodyMeshes.push(rightClaw);
    originalMaterials.push(this.materials.darkArmor);

    return {
      group,
      bodyMeshes,
      originalMaterials,
      coreMesh: eye,
      leftLimb: leftClaw,
      rightLimb: rightClaw
    };
  }

  private createNeedle(): AnimatedEntityMesh {
    if (!this.needleGeos) {
      this.needleGeos = {
        hull: this.track(new THREE.ConeGeometry(0.32, 1.05, 4)),
        fin: this.track(new THREE.BoxGeometry(0.75, 0.08, 0.28)),
        core: this.track(new THREE.BoxGeometry(0.14, 0.14, 0.55))
      };
    }
    const g = this.needleGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const hull = new THREE.Mesh(g.hull, this.materials.slateArmor);
    hull.position.set(0, 0.55, 0.05);
    hull.rotation.x = Math.PI / 2;
    hull.castShadow = true;
    group.add(hull);
    bodyMeshes.push(hull);
    originalMaterials.push(this.materials.slateArmor);

    const fin = new THREE.Mesh(g.fin, this.materials.violetEmissive);
    fin.position.set(0, 0.56, -0.18);
    group.add(fin);

    const core = new THREE.Mesh(g.core, this.materials.violetEmissive);
    core.position.set(0, 0.65, 0);
    group.add(core);

    return { group, bodyMeshes, originalMaterials, coreMesh: core };
  }

  private createSentry(): AnimatedEntityMesh {
    if (!this.sentryGeos) {
      this.sentryGeos = {
        hull: this.track(new THREE.OctahedronGeometry(0.46, 0)),
        ring: this.track(new THREE.TorusGeometry(0.54, 0.06, 4, 8)),
        pod: this.track(new THREE.CylinderGeometry(0.11, 0.14, 0.48, 6)),
        emitter: this.track(new THREE.OctahedronGeometry(0.19, 0))
      };
    }
    const g = this.sentryGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const hull = new THREE.Mesh(g.hull, this.materials.darkArmor);
    hull.position.set(0, 0.95, 0);
    hull.castShadow = true;
    group.add(hull);
    bodyMeshes.push(hull);
    originalMaterials.push(this.materials.darkArmor);

    const ring = new THREE.Mesh(g.ring, this.materials.magentaEmissive);
    ring.position.set(0, 0.95, 0);
    ring.rotation.x = Math.PI / 2;
    group.add(ring);

    const leftPod = new THREE.Mesh(g.pod, this.materials.charcoalArmor);
    leftPod.position.set(-0.56, 0.92, 0.14);
    leftPod.rotation.x = Math.PI / 2;
    group.add(leftPod);
    bodyMeshes.push(leftPod);
    originalMaterials.push(this.materials.charcoalArmor);

    const rightPod = new THREE.Mesh(g.pod, this.materials.charcoalArmor);
    rightPod.position.set(0.56, 0.92, 0.14);
    rightPod.rotation.x = Math.PI / 2;
    group.add(rightPod);
    bodyMeshes.push(rightPod);
    originalMaterials.push(this.materials.charcoalArmor);

    // Central emitter shifts to orange during wind-up telegraph
    const emitter = new THREE.Mesh(g.emitter, this.materials.magentaEmissive);
    emitter.position.set(0, 0.95, 0.42);
    group.add(emitter);

    return { group, bodyMeshes, originalMaterials, coreMesh: emitter };
  }

  private createBulwark(): AnimatedEntityMesh {
    if (!this.bulwarkGeos) {
      this.bulwarkGeos = {
        torso: this.track(new THREE.BoxGeometry(1.15, 1.35, 0.95)),
        shield: this.track(new THREE.BoxGeometry(1.38, 1.45, 0.24)),
        pauldron: this.track(new THREE.BoxGeometry(0.45, 0.55, 0.72)),
        core: this.track(new THREE.OctahedronGeometry(0.24, 0))
      };
    }
    const g = this.bulwarkGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const torso = new THREE.Mesh(g.torso, this.materials.charcoalArmor);
    torso.position.set(0, 0.92, 0);
    torso.castShadow = true;
    group.add(torso);
    bodyMeshes.push(torso);
    originalMaterials.push(this.materials.charcoalArmor);

    const shield = new THREE.Mesh(g.shield, this.materials.darkArmor);
    shield.position.set(0, 0.92, 0.55);
    shield.castShadow = true;
    group.add(shield);
    bodyMeshes.push(shield);
    originalMaterials.push(this.materials.darkArmor);

    const leftPauldron = new THREE.Mesh(g.pauldron, this.materials.violetEmissive);
    leftPauldron.position.set(-0.74, 1.42, 0);
    group.add(leftPauldron);

    const rightPauldron = new THREE.Mesh(g.pauldron, this.materials.violetEmissive);
    rightPauldron.position.set(0.74, 1.42, 0);
    group.add(rightPauldron);

    const core = new THREE.Mesh(g.core, this.materials.violetEmissive);
    core.position.set(0, 1.05, 0.7);
    group.add(core);

    return { group, bodyMeshes, originalMaterials, coreMesh: core };
  }

  public createReactorWarden(): AnimatedEntityMesh {
    if (!this.bossGeos) {
      this.bossGeos = {
        torso: this.track(new THREE.BoxGeometry(2.1, 2.1, 1.5)),
        head: this.track(new THREE.CylinderGeometry(0.55, 0.72, 0.75, 6)),
        shoulder: this.track(new THREE.BoxGeometry(0.95, 1.1, 1.35)),
        stack: this.track(new THREE.CylinderGeometry(0.28, 0.36, 1.5, 6)),
        core: this.track(new THREE.OctahedronGeometry(0.52, 0)),
        arm: this.track(new THREE.BoxGeometry(0.62, 1.65, 0.68)),
        leg: this.track(new THREE.BoxGeometry(0.68, 1.35, 0.76))
      };
    }
    const g = this.bossGeos;
    const group = new THREE.Group();
    const bodyMeshes: THREE.Mesh[] = [];
    const originalMaterials: THREE.Material[] = [];

    const addPart = (
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      pos: [number, number, number],
      rot?: [number, number, number],
      flashable = true
    ): THREE.Mesh => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(pos[0], pos[1], pos[2]);
      if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
      m.castShadow = true;
      group.add(m);
      if (flashable) {
        bodyMeshes.push(m);
        originalMaterials.push(mat);
      }
      return m;
    };

    // Legs
    addPart(g.leg, this.materials.darkArmor, [-0.62, 0.68, 0]);
    addPart(g.leg, this.materials.darkArmor, [0.62, 0.68, 0]);

    // Heavy torso & armored head
    addPart(g.torso, this.materials.charcoalArmor, [0, 2.25, 0]);
    addPart(g.head, this.materials.darkArmor, [0, 3.65, 0.1]);

    // Broad shoulder pauldrons & twin angled dorsal exhaust stacks (Ref #7 silhouette)
    addPart(g.shoulder, this.materials.darkArmor, [-1.48, 2.95, 0]);
    addPart(g.shoulder, this.materials.darkArmor, [1.48, 2.95, 0]);
    addPart(g.stack, this.materials.orangeEmissive, [-1.25, 3.85, -0.35], [0, 0, 0.32], false);
    addPart(g.stack, this.materials.orangeEmissive, [1.25, 3.85, -0.35], [0, 0, -0.32], false);

    // Massive arms
    const leftArm = addPart(g.arm, this.materials.charcoalArmor, [-1.65, 1.85, 0.15]);
    const rightArm = addPart(g.arm, this.materials.charcoalArmor, [1.65, 1.85, 0.15]);

    // Blazing orange central reactor core
    const core = addPart(g.core, this.materials.orangeEmissive, [0, 2.32, 0.85], undefined, false);

    return {
      group,
      bodyMeshes,
      originalMaterials,
      coreMesh: core,
      leftLimb: leftArm,
      rightLimb: rightArm
    };
  }

  public createXpCrystal(): THREE.Mesh {
    if (!this.xpCrystalGeo) {
      // Faceted hexagonal crystal silhouette (Ref #8)
      const geo = new THREE.OctahedronGeometry(0.24, 0);
      geo.scale(0.85, 1.45, 0.85);
      this.xpCrystalGeo = this.track(geo);
    }
    const mesh = new THREE.Mesh(this.xpCrystalGeo, this.materials.xpCrystal);
    mesh.position.y = 0.42;
    return mesh;
  }

  public dispose(): void {
    for (const geo of this.geometries) {
      geo.dispose();
    }
    this.geometries.length = 0;
  }
}

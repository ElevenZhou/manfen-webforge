import * as THREE from 'three';
import {
  createAudioSynth,
  createGame,
  createInput,
  type GamePhase,
} from '../kernel';
import { BEACON_RUN_CONFIG as CFG } from './config';

interface BeaconEntity {
  group: THREE.Group;
  crystal: THREE.Mesh;
  ring: THREE.Mesh;
  x: number;
  z: number;
  collected: boolean;
  phaseOffset: number;
}

interface HazardEntity {
  group: THREE.Group;
  core: THREE.Mesh;
  x: number;
  z: number;
  laneIndex: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  active: boolean;
}

function getEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing HUD element #${id}`);
  return el as T;
}

const mountEl = getEl<HTMLDivElement>('canvas-mount');
const hudTopEl = getEl<HTMLDivElement>('hud-top');
const hudHintEl = getEl<HTMLDivElement>('hud-hint');
const overlayTitleEl = getEl<HTMLDivElement>('overlay-title');
const overlayPauseEl = getEl<HTMLDivElement>('overlay-pause');
const overlayEndEl = getEl<HTMLDivElement>('overlay-end');

const hudBeaconsEl = getEl<HTMLSpanElement>('hud-beacons');
const hudScoreEl = getEl<HTMLSpanElement>('hud-score');
const hudTimerEl = getEl<HTMLSpanElement>('hud-timer');
const hudShieldsEl = getEl<HTMLDivElement>('hud-shields');
const hudDashFillEl = getEl<HTMLDivElement>('hud-dash-fill');
const endBadgeEl = getEl<HTMLDivElement>('end-badge');
const endTitleEl = getEl<HTMLHeadingElement>('end-title');
const endSummaryEl = getEl<HTMLParagraphElement>('end-summary');

const btnStartEl = getEl<HTMLButtonElement>('btn-start');
const btnResumeEl = getEl<HTMLButtonElement>('btn-resume');
const btnRestartPauseEl = getEl<HTMLButtonElement>('btn-restart-pause');
const btnRestartEndEl = getEl<HTMLButtonElement>('btn-restart-end');
const btnPauseHudEl = getEl<HTMLButtonElement>('btn-hud-pause');
const btnMuteHudEl = getEl<HTMLButtonElement>('btn-hud-mute');

const input = createInput(window);
const audio = createAudioSynth(false);
const visualTimer = new THREE.Timer();

let renderer: THREE.WebGLRenderer;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;

let roverGroup: THREE.Group;
let roverBodyMesh: THREE.Mesh;
let roverCoreMesh: THREE.Mesh;
let roverHoverRing: THREE.Mesh;

const beacons: BeaconEntity[] = [];
const hazards: HazardEntity[] = [];
const particles: SparkParticle[] = [];
const geometries: THREE.BufferGeometry[] = [];
const materials: THREE.Material[] = [];

const camTarget = new THREE.Vector3();
const camDesired = new THREE.Vector3();
const lookTarget = new THREE.Vector3();

let phase: GamePhase = 'title';
let simTime = 0;
let timeRemaining: number = CFG.meta.timeLimitSeconds;
let score = 0;
let collectedCount = 0;
let comboCount = 0;
let comboTimer = 0;
let shields: number = CFG.player.maxShields;

const player = {
  x: 0,
  y: 0,
  z: 9.5,
  vx: 0,
  vy: 0,
  vz: 0,
  facingAngle: Math.PI,
  grounded: true,
  dashTimer: 0,
  dashCooldown: 0,
  dashDirX: 0,
  dashDirZ: -1,
  invulnTimer: 0,
  squashY: 1,
};

let cameraShake = 0;

function trackGeo<T extends THREE.BufferGeometry>(g: T): T {
  geometries.push(g);
  return g;
}

function trackMat<T extends THREE.Material>(m: T): T {
  materials.push(m);
  return m;
}

function spawnParticles(
  x: number,
  y: number,
  z: number,
  colorHex: number,
  count: number,
  speed: number,
): void {
  let spawned = 0;
  for (let i = 0; i < particles.length && spawned < count; i += 1) {
    const p = particles[i];
    if (p.active) continue;
    const angle = Math.random() * Math.PI * 2;
    const up = 0.4 + Math.random() * 0.9;
    const mag = speed * (0.55 + Math.random() * 0.7);
    p.active = true;
    p.life = 0.35 + Math.random() * 0.35;
    p.maxLife = p.life;
    p.vx = Math.cos(angle) * mag;
    p.vy = up * mag;
    p.vz = Math.sin(angle) * mag;
    p.mesh.position.set(x, y, z);
    p.mesh.scale.setScalar(1);
    (p.mesh.material as THREE.MeshBasicMaterial).color.setHex(colorHex);
    p.mesh.visible = true;
    spawned += 1;
  }
}

function buildArena(): void {
  const half = CFG.arena.halfExtent;
  const size = half * 2;

  const baseGeo = trackGeo(new THREE.BoxGeometry(size + 2, 1.4, size + 2));
  const baseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: CFG.arena.floorColor,
      roughness: 0.78,
      metalness: 0.25,
    }),
  );
  const floor = new THREE.Mesh(baseGeo, baseMat);
  floor.position.y = -0.7;
  floor.receiveShadow = true;
  scene.add(floor);

  const inlayGeo = trackGeo(new THREE.PlaneGeometry(size - 0.6, size - 0.6));
  const inlayMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: CFG.arena.floorAccentColor,
      roughness: 0.62,
      metalness: 0.3,
    }),
  );
  const inlay = new THREE.Mesh(inlayGeo, inlayMat);
  inlay.rotation.x = -Math.PI / 2;
  inlay.position.y = 0.01;
  inlay.receiveShadow = true;
  scene.add(inlay);

  const grid = new THREE.GridHelper(
    size,
    CFG.arena.gridDivisions,
    CFG.arena.gridPrimaryColor,
    CFG.arena.gridSecondaryColor,
  );
  grid.position.y = 0.03;
  const gridMats = Array.isArray(grid.material) ? grid.material : [grid.material];
  for (const gm of gridMats) {
    gm.transparent = true;
    gm.opacity = 0.32;
  }
  scene.add(grid);

  const railMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: CFG.arena.borderGlowColor,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.6,
    }),
  );
  const railLongGeo = trackGeo(new THREE.BoxGeometry(size + 1.2, 0.35, 0.45));
  const railSideGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.35, size + 1.2));

  const northRail = new THREE.Mesh(railLongGeo, railMat);
  northRail.position.set(0, 0.18, -half - 0.35);
  northRail.castShadow = true;
  northRail.receiveShadow = true;
  scene.add(northRail);

  const southRail = new THREE.Mesh(railLongGeo, railMat);
  southRail.position.set(0, 0.18, half + 0.35);
  southRail.castShadow = true;
  southRail.receiveShadow = true;
  scene.add(southRail);

  const westRail = new THREE.Mesh(railSideGeo, railMat);
  westRail.position.set(-half - 0.35, 0.18, 0);
  westRail.castShadow = true;
  westRail.receiveShadow = true;
  scene.add(westRail);

  const eastRail = new THREE.Mesh(railSideGeo, railMat);
  eastRail.position.set(half + 0.35, 0.18, 0);
  eastRail.castShadow = true;
  eastRail.receiveShadow = true;
  scene.add(eastRail);

  const pylonGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.48, 2.8, 6));
  const pylonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.65,
    }),
  );
  const capGeo = trackGeo(new THREE.OctahedronGeometry(0.34, 0));
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: CFG.arena.borderGlowColor,
      emissive: CFG.arena.borderGlowColor,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    }),
  );

  const cornerCoords: ReadonlyArray<[number, number]> = [
    [-half - 0.5, -half - 0.5],
    [half + 0.5, -half - 0.5],
    [half + 0.5, half + 0.5],
    [-half - 0.5, half + 0.5],
    [0, -half - 0.6],
    [0, half + 0.6],
    [-half - 0.6, 0],
    [half + 0.6, 0],
  ];

  for (const [px, pz] of cornerCoords) {
    const pylon = new THREE.Mesh(pylonGeo, pylonMat);
    pylon.position.set(px, 1.4, pz);
    pylon.castShadow = true;
    pylon.receiveShadow = true;
    scene.add(pylon);

    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(px, 3.05, pz);
    scene.add(cap);
  }
}

function buildRover(): void {
  roverGroup = new THREE.Group();

  const bodyGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.46, 1.42));
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: CFG.player.bodyColor,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.55,
    }),
  );
  roverBodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  roverBodyMesh.castShadow = true;
  roverBodyMesh.receiveShadow = true;
  roverGroup.add(roverBodyMesh);

  const canopyGeo = trackGeo(new THREE.OctahedronGeometry(0.42, 0));
  const canopyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: CFG.player.coreColor,
      emissive: CFG.player.coreColor,
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.2,
    }),
  );
  roverCoreMesh = new THREE.Mesh(canopyGeo, canopyMat);
  roverCoreMesh.position.set(0, 0.36, -0.08);
  roverCoreMesh.scale.set(0.95, 0.72, 1.15);
  roverCoreMesh.castShadow = true;
  roverGroup.add(roverCoreMesh);

  const noseGeo = trackGeo(new THREE.ConeGeometry(0.32, 0.65, 4));
  const noseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.7,
    }),
  );
  const nose = new THREE.Mesh(noseGeo, noseMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.04, 0.92);
  nose.castShadow = true;
  roverGroup.add(nose);

  const ringGeo = trackGeo(new THREE.RingGeometry(0.68, 0.92, 24));
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: CFG.player.coreColor,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    }),
  );
  roverHoverRing = new THREE.Mesh(ringGeo, ringMat);
  roverHoverRing.rotation.x = -Math.PI / 2;
  roverHoverRing.position.y = -0.48;
  roverGroup.add(roverHoverRing);

  scene.add(roverGroup);
}

function buildBeacons(): void {
  const crystalGeo = trackGeo(new THREE.OctahedronGeometry(0.52, 0));
  const crystalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: CFG.beacons.color,
      emissive: CFG.beacons.emissive,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.3,
    }),
  );
  const ringGeo = trackGeo(new THREE.RingGeometry(0.7, 0.95, 24));
  const ringMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: CFG.beacons.color,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
    }),
  );
  const pillarGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.14, 0.85, 8));
  const pillarMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.35,
    }),
  );

  CFG.beacons.spawnPoints.forEach((pt, idx) => {
    const group = new THREE.Group();
    group.position.set(pt.x, 0, pt.z);

    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    crystal.position.y = CFG.beacons.hoverY;
    crystal.castShadow = true;
    group.add(crystal);

    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    group.add(ring);

    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.y = 0.48;
    group.add(pillar);

    scene.add(group);
    beacons.push({
      group,
      crystal,
      ring,
      x: pt.x,
      z: pt.z,
      collected: false,
      phaseOffset: idx * 0.75,
    });
  });
}

function buildHazards(): void {
  const coreGeo = trackGeo(new THREE.DodecahedronGeometry(0.62, 0));
  const coreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: CFG.hazards.color,
      emissive: CFG.hazards.emissive,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.45,
    }),
  );
  const haloGeo = trackGeo(new THREE.RingGeometry(0.74, 0.96, 24));
  const haloMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: CFG.hazards.color,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
    }),
  );

  CFG.hazards.lanes.forEach((lane, idx) => {
    const group = new THREE.Group();

    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = lane.hoverY;
    core.castShadow = true;
    group.add(core);

    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.06;
    group.add(halo);

    scene.add(group);
    hazards.push({
      group,
      core,
      x: lane.centerX + Math.cos(lane.initialPhase) * lane.radiusX,
      z: lane.centerZ + Math.sin(lane.initialPhase) * lane.radiusZ,
      laneIndex: idx,
    });
  });
}

function buildParticles(): void {
  const sparkGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.18));
  for (let i = 0; i < CFG.particles.poolSize; i += 1) {
    const mat = trackMat(new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const mesh = new THREE.Mesh(sparkGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    particles.push({
      mesh,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      active: false,
    });
  }
}

function syncHud(): void {
  hudBeaconsEl.textContent = `${collectedCount} / ${CFG.meta.targetBeacons}`;
  hudScoreEl.textContent = `${score}`;
  hudTimerEl.textContent = `${Math.max(0, Math.ceil(timeRemaining))}s`;

  const shieldPips = hudShieldsEl.children;
  for (let i = 0; i < shieldPips.length; i += 1) {
    shieldPips[i].classList.toggle('active', i < shields);
  }

  const dashRatio =
    player.dashCooldown <= 0
      ? 1
      : Math.max(0, 1 - player.dashCooldown / CFG.player.dashCooldown);
  hudDashFillEl.style.transform = `scaleX(${dashRatio.toFixed(3)})`;
  btnMuteHudEl.textContent = audio.isMuted() ? 'SFX OFF' : 'SFX ON';
}

function setPhase(nextPhase: GamePhase): void {
  phase = nextPhase;
  const isPlaying = phase === 'playing';
  const isPaused = phase === 'paused';
  const isTitle = phase === 'title';
  const isEnd = phase === 'victory' || phase === 'gameover';

  hudTopEl.classList.toggle('hidden', isTitle);
  hudHintEl.classList.toggle('hidden', !isPlaying);
  overlayTitleEl.classList.toggle('hidden', !isTitle);
  overlayPauseEl.classList.toggle('hidden', !isPaused);
  overlayEndEl.classList.toggle('hidden', !isEnd);

  if (phase === 'victory') {
    endBadgeEl.textContent = 'MISSION COMPLETE';
    endBadgeEl.className = 'badge badge-win';
    endTitleEl.textContent = 'All Beacons Secured';
    const timeBonus = Math.round(timeRemaining * 15);
    endSummaryEl.textContent = `Score ${score + timeBonus} (includes +${timeBonus} speed bonus) · Shields ${shields}/${CFG.player.maxShields}`;
  } else if (phase === 'gameover') {
    endBadgeEl.textContent = 'SIGNAL LOST';
    endBadgeEl.className = 'badge badge-loss';
    endTitleEl.textContent = shields <= 0 ? 'Shields Depleted' : 'Time Expired';
    endSummaryEl.textContent = `Beacons ${collectedCount}/${CFG.meta.targetBeacons} · Final Score ${score}`;
  }
  syncHud();
}

function resetRun(): void {
  simTime = 0;
  timeRemaining = CFG.meta.timeLimitSeconds;
  score = 0;
  collectedCount = 0;
  comboCount = 0;
  comboTimer = 0;
  shields = CFG.player.maxShields;
  cameraShake = 0;

  player.x = 0;
  player.y = 0;
  player.z = 9.5;
  player.vx = 0;
  player.vy = 0;
  player.vz = 0;
  player.facingAngle = Math.PI;
  player.grounded = true;
  player.dashTimer = 0;
  player.dashCooldown = 0;
  player.invulnTimer = 0;
  player.squashY = 1;

  for (const b of beacons) {
    b.collected = false;
    b.group.visible = true;
  }

  for (const p of particles) {
    p.active = false;
    p.mesh.visible = false;
  }

  updateRoverTransform();
  updateHazards(0);
  syncHud();
}

function updateRoverTransform(): void {
  roverGroup.position.set(player.x, CFG.player.hoverHeight + player.y, player.z);
  roverGroup.rotation.y = player.facingAngle;

  const speedTilt = Math.min(0.2, Math.hypot(player.vx, player.vz) * 0.012);
  roverGroup.rotation.x = speedTilt;
  roverGroup.scale.set(1 + (1 - player.squashY) * 0.5, player.squashY, 1 + (1 - player.squashY) * 0.5);

  const blinkHidden =
    player.invulnTimer > 0 && Math.floor(player.invulnTimer * 18) % 2 === 0;
  roverBodyMesh.visible = !blinkHidden;
  roverCoreMesh.visible = !blinkHidden;

  roverHoverRing.position.y = -CFG.player.hoverHeight - player.y + 0.05;
  const ringScale = Math.max(0.55, 1 - player.y * 0.14);
  roverHoverRing.scale.setScalar(ringScale);
}

function updateHazards(t: number): void {
  for (const h of hazards) {
    const lane = CFG.hazards.lanes[h.laneIndex];
    const angle = lane.initialPhase + t * lane.angularSpeed;
    h.x = lane.centerX + Math.cos(angle) * lane.radiusX;
    h.z = lane.centerZ + Math.sin(angle) * lane.radiusZ;
    h.group.position.set(h.x, 0, h.z);
    h.core.rotation.x = t * 2.2 + h.laneIndex;
    h.core.rotation.y = t * 2.8;
  }
}

function updateParticles(dt: number): void {
  for (const p of particles) {
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      p.mesh.visible = false;
      continue;
    }
    p.vy -= CFG.particles.gravity * dt;
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.y = Math.max(0.08, p.mesh.position.y + p.vy * dt);
    p.mesh.position.z += p.vz * dt;
    const ratio = p.life / p.maxLife;
    p.mesh.scale.setScalar(ratio);
  }
}

function stepGameplay(dt: number): void {
  if (input.wasPressed('Escape') || input.wasPressed('KeyP')) {
    if (phase === 'playing') {
      audio.play('ui');
      setPhase('paused');
      input.endFrame();
      return;
    }
    if (phase === 'paused') {
      audio.play('ui');
      setPhase('playing');
      input.endFrame();
      return;
    }
  }

  if (phase === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space')) {
      audio.play('ui');
      resetRun();
      setPhase('playing');
    }
    simTime += dt;
    updateHazards(simTime);
    input.endFrame();
    return;
  }

  if (phase === 'victory' || phase === 'gameover') {
    if (input.wasPressed('Enter') || input.wasPressed('KeyR')) {
      audio.play('ui');
      resetRun();
      setPhase('playing');
    }
    updateParticles(dt);
    input.endFrame();
    return;
  }

  if (phase !== 'playing') {
    input.endFrame();
    return;
  }

  simTime += dt;
  timeRemaining -= dt;
  if (timeRemaining <= 0) {
    timeRemaining = 0;
    audio.play('gameover');
    setPhase('gameover');
    input.endFrame();
    return;
  }

  if (comboTimer > 0) {
    comboTimer = Math.max(0, comboTimer - dt);
    if (comboTimer === 0) comboCount = 0;
  }
  if (player.dashCooldown > 0) {
    player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  }
  if (player.invulnTimer > 0) {
    player.invulnTimer = Math.max(0, player.invulnTimer - dt);
  }
  if (cameraShake > 0) {
    cameraShake = Math.max(0, cameraShake - CFG.camera.shakeDecay * dt);
  }

  const moveX = input.getAxis(['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight']);
  const moveZ = input.getAxis(['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown']);
  const len = Math.hypot(moveX, moveZ);
  const normX = len > 0 ? moveX / len : 0;
  const normZ = len > 0 ? moveZ / len : 0;

  if (
    (input.wasPressed('ShiftLeft') || input.wasPressed('ShiftRight') || input.wasPressed('KeyJ')) &&
    player.dashCooldown <= 0
  ) {
    player.dashTimer = CFG.player.dashDuration;
    player.dashCooldown = CFG.player.dashCooldown;
    if (len > 0) {
      player.dashDirX = normX;
      player.dashDirZ = normZ;
    } else {
      player.dashDirX = Math.sin(player.facingAngle);
      player.dashDirZ = Math.cos(player.facingAngle);
    }
    cameraShake = Math.max(cameraShake, 0.28);
    audio.play('dash');
    spawnParticles(player.x, player.y + 0.5, player.z, 0x38bdf8, 12, 6.5);
  }

  if (player.dashTimer > 0) {
    player.dashTimer = Math.max(0, player.dashTimer - dt);
    player.vx = player.dashDirX * CFG.player.dashSpeed;
    player.vz = player.dashDirZ * CFG.player.dashSpeed;
    spawnParticles(player.x, player.y + 0.45, player.z, 0x67e8f9, 2, 2.2);
  } else if (len > 0) {
    player.vx += (normX * CFG.player.moveSpeed - player.vx) * Math.min(1, CFG.player.acceleration * dt * 0.25);
    player.vz += (normZ * CFG.player.moveSpeed - player.vz) * Math.min(1, CFG.player.acceleration * dt * 0.25);
  } else {
    const damp = Math.exp(-CFG.player.friction * dt);
    player.vx *= damp;
    player.vz *= damp;
  }

  if (input.wasPressed('Space') && player.grounded) {
    player.vy = CFG.player.jumpSpeed;
    player.grounded = false;
    player.squashY = 1.28;
    audio.play('jump');
    spawnParticles(player.x, 0.15, player.z, 0x7dd3fc, 8, 4.2);
  }

  player.vy -= CFG.player.gravity * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.z += player.vz * dt;

  if (player.y <= 0) {
    if (!player.grounded) {
      player.squashY = 0.78;
    }
    player.y = 0;
    player.vy = 0;
    player.grounded = true;
  }

  player.squashY += (1 - player.squashY) * Math.min(1, 14 * dt);

  const bound = CFG.arena.halfExtent - CFG.player.radius;
  if (player.x < -bound) {
    player.x = -bound;
    player.vx = Math.max(0, player.vx);
  } else if (player.x > bound) {
    player.x = bound;
    player.vx = Math.min(0, player.vx);
  }
  if (player.z < -bound) {
    player.z = -bound;
    player.vz = Math.max(0, player.vz);
  } else if (player.z > bound) {
    player.z = bound;
    player.vz = Math.min(0, player.vz);
  }

  if (Math.hypot(player.vx, player.vz) > 0.35) {
    const targetAngle = Math.atan2(player.vx, player.vz);
    let diff = targetAngle - player.facingAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.facingAngle += diff * Math.min(1, 14 * dt);
  }

  updateRoverTransform();
  updateHazards(simTime);
  updateParticles(dt);

  for (const b of beacons) {
    if (b.collected) continue;
    const dist = Math.hypot(player.x - b.x, player.z - b.z);
    if (dist <= CFG.beacons.collectRadius) {
      b.collected = true;
      b.group.visible = false;
      collectedCount += 1;
      comboCount += 1;
      comboTimer = CFG.beacons.comboWindowSeconds;
      score += CFG.beacons.pointsPerBeacon + (comboCount - 1) * CFG.beacons.comboBonus;
      audio.play('pickup');
      spawnParticles(b.x, CFG.beacons.hoverY, b.z, CFG.beacons.color, 18, 7.5);
      if (collectedCount >= CFG.meta.targetBeacons) {
        audio.play('victory');
        setPhase('victory');
        input.endFrame();
        return;
      }
    }
  }

  if (player.invulnTimer <= 0 && player.y < CFG.hazards.safeJumpHeight) {
    for (const h of hazards) {
      const lane = CFG.hazards.lanes[h.laneIndex];
      const dist = Math.hypot(player.x - h.x, player.z - h.z);
      if (dist <= CFG.player.radius + lane.hitRadius) {
        shields -= 1;
        comboCount = 0;
        comboTimer = 0;
        player.invulnTimer = CFG.player.invulnDuration;
        cameraShake = 1;
        const pushAngle = Math.atan2(player.x - h.x, player.z - h.z);
        player.vx = Math.sin(pushAngle) * 11;
        player.vz = Math.cos(pushAngle) * 11;
        player.vy = 4.5;
        player.grounded = false;
        audio.play('hit');
        spawnParticles(player.x, player.y + 0.6, player.z, CFG.hazards.color, 20, 8.5);
        if (shields <= 0) {
          audio.play('gameover');
          setPhase('gameover');
          input.endFrame();
          return;
        }
        break;
      }
    }
  }

  syncHud();
  input.endFrame();
}

function renderScene(_alpha: number): void {
  visualTimer.update();
  const elapsed = visualTimer.getElapsed();
  const dt = Math.min(visualTimer.getDelta(), 0.05);

  for (const b of beacons) {
    if (b.collected) continue;
    b.crystal.position.y =
      CFG.beacons.hoverY +
      Math.sin(elapsed * CFG.beacons.bobSpeed + b.phaseOffset) * CFG.beacons.bobAmplitude;
    b.crystal.rotation.y = elapsed * CFG.beacons.spinSpeed + b.phaseOffset;
    const pulse = 0.92 + Math.sin(elapsed * 3.5 + b.phaseOffset) * 0.1;
    b.ring.scale.setScalar(pulse);
  }

  if (phase === 'title') {
    const orbit = elapsed * CFG.camera.titleOrbitSpeed;
    camera.position.set(
      Math.cos(orbit) * CFG.camera.titleOrbitRadius,
      CFG.camera.titleOrbitHeight,
      Math.sin(orbit) * CFG.camera.titleOrbitRadius,
    );
    camera.lookAt(0, 0.8, 0);
  } else {
    const [ox, oy, oz] = CFG.camera.playOffset;
    camDesired.set(
      player.x + ox + player.vx * CFG.camera.lookAheadFactor,
      oy,
      player.z + oz + player.vz * CFG.camera.lookAheadFactor,
    );
    camTarget.lerp(camDesired, Math.min(1, CFG.camera.followLerp * Math.max(dt, 1 / 60)));

    const shakeMag = cameraShake * cameraShake * CFG.camera.shakeMaxOffset;
    const sx = shakeMag > 0.001 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    const sy = shakeMag > 0.001 ? (Math.random() - 0.5) * 2 * shakeMag : 0;
    camera.position.set(camTarget.x + sx, camTarget.y + sy, camTarget.z);

    lookTarget.set(player.x, 0.65, player.z - 0.6);
    camera.lookAt(lookTarget);
  }

  renderer.render(scene, camera);
}

const kernel = createGame(
  {
    title: CFG.meta.title,
    backend: 'three-webgl2',
    maxDeltaSeconds: CFG.kernel.maxDeltaSeconds,
    maxPixelRatio: CFG.kernel.maxPixelRatio,
    fixedStepSeconds: CFG.kernel.fixedStepSeconds,
  },
  {
    onInit: () => {
      scene = new THREE.Scene();
      scene.background = new THREE.Color(CFG.arena.backgroundColor);
      scene.fog = new THREE.Fog(
        CFG.arena.backgroundColor,
        CFG.arena.fogNear,
        CFG.arena.fogFar,
      );

      camera = new THREE.PerspectiveCamera(
        CFG.camera.fov,
        window.innerWidth / Math.max(1, window.innerHeight),
        CFG.camera.near,
        CFG.camera.far,
      );

      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(kernel.getPixelRatio());
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = CFG.lighting.exposure;
      mountEl.appendChild(renderer.domElement);

      const hemiLight = new THREE.HemisphereLight(
        CFG.lighting.hemiSkyColor,
        CFG.lighting.hemiGroundColor,
        CFG.lighting.hemiIntensity,
      );
      scene.add(hemiLight);

      const dirLight = new THREE.DirectionalLight(
        CFG.lighting.dirColor,
        CFG.lighting.dirIntensity,
      );
      dirLight.position.set(
        CFG.lighting.dirPosition[0],
        CFG.lighting.dirPosition[1],
        CFG.lighting.dirPosition[2],
      );
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(
        CFG.lighting.shadowMapSize,
        CFG.lighting.shadowMapSize,
      );
      dirLight.shadow.camera.near = 2;
      dirLight.shadow.camera.far = 55;
      const ext = CFG.lighting.shadowExtent;
      dirLight.shadow.camera.left = -ext;
      dirLight.shadow.camera.right = ext;
      dirLight.shadow.camera.top = ext;
      dirLight.shadow.camera.bottom = -ext;
      dirLight.shadow.bias = -0.0006;
      scene.add(dirLight);

      buildArena();
      buildRover();
      buildBeacons();
      buildHazards();
      buildParticles();

      camTarget.set(
        CFG.camera.playOffset[0],
        CFG.camera.playOffset[1],
        9.5 + CFG.camera.playOffset[2],
      );
      resetRun();
      setPhase('title');

      btnStartEl.addEventListener('click', () => {
        audio.play('ui');
        resetRun();
        setPhase('playing');
      });
      btnResumeEl.addEventListener('click', () => {
        audio.play('ui');
        setPhase('playing');
      });
      btnRestartPauseEl.addEventListener('click', () => {
        audio.play('ui');
        resetRun();
        setPhase('playing');
      });
      btnRestartEndEl.addEventListener('click', () => {
        audio.play('ui');
        resetRun();
        setPhase('playing');
      });
      btnPauseHudEl.addEventListener('click', () => {
        if (phase === 'playing') {
          audio.play('ui');
          setPhase('paused');
        } else if (phase === 'paused') {
          audio.play('ui');
          setPhase('playing');
        }
      });
      btnMuteHudEl.addEventListener('click', () => {
        audio.toggleMute();
        if (!audio.isMuted()) audio.play('ui');
        syncHud();
      });
    },
    onFixedUpdate: stepGameplay,
    onRender: renderScene,
    onResize: (width, height, pixelRatio) => {
      if (!renderer || !camera) return;
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(width, height);
    },
    getDebugSnapshot: () => ({
      backend: 'three-webgl2',
      phase,
      entities: 1 + beacons.filter((b) => !b.collected).length + hazards.length,
      custom: {
        playerX: Number(player.x.toFixed(3)),
        playerY: Number(player.y.toFixed(3)),
        playerZ: Number(player.z.toFixed(3)),
        score,
        beaconsCollected: collectedCount,
        beaconsTotal: CFG.meta.targetBeacons,
        shields,
        timeRemaining: Number(timeRemaining.toFixed(2)),
        muted: audio.isMuted(),
      },
    }),
    onDispose: () => {
      input.dispose();
      audio.dispose();
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      renderer?.dispose();
    },
  },
);

void kernel.start();

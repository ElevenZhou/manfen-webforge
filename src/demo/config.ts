export interface HazardLaneConfig {
  id: string;
  centerX: number;
  centerZ: number;
  radiusX: number;
  radiusZ: number;
  angularSpeed: number;
  initialPhase: number;
  hoverY: number;
  hitRadius: number;
}

export interface BeaconPointConfig {
  x: number;
  z: number;
}

export const BEACON_RUN_CONFIG = {
  meta: {
    title: 'Manfen Beacon Run',
    subtitle: 'Manfen WebForge · Three.js r187 Micro-Kernel Starter Kit',
    targetBeacons: 8,
    timeLimitSeconds: 90,
  },
  kernel: {
    maxDeltaSeconds: 0.05,
    maxPixelRatio: 2,
    fixedStepSeconds: 1 / 60,
  },
  arena: {
    halfExtent: 15,
    wallHeight: 1.2,
    gridDivisions: 30,
    pillarCount: 8,
    backgroundColor: 0x0b1222,
    fogNear: 24,
    fogFar: 64,
    floorColor: 0x131d33,
    floorAccentColor: 0x1e2d4d,
    gridPrimaryColor: 0x26d0ce,
    gridSecondaryColor: 0x1f3256,
    borderGlowColor: 0x38bdf8,
  },
  lighting: {
    hemiSkyColor: 0x8ec5ff,
    hemiGroundColor: 0x182238,
    hemiIntensity: 1.05,
    dirColor: 0xfff3dc,
    dirIntensity: 2.1,
    dirPosition: [14, 24, 12] as readonly [number, number, number],
    shadowMapSize: 1024,
    shadowExtent: 20,
    exposure: 1.15,
  },
  camera: {
    fov: 50,
    near: 0.1,
    far: 120,
    playOffset: [0, 13.5, 13.5] as readonly [number, number, number],
    lookAheadFactor: 0.22,
    followLerp: 8.5,
    titleOrbitRadius: 19,
    titleOrbitHeight: 11.5,
    titleOrbitSpeed: 0.22,
    shakeDecay: 3.4,
    shakeMaxOffset: 0.45,
  },
  player: {
    moveSpeed: 9.8,
    acceleration: 42,
    friction: 11,
    jumpSpeed: 10.6,
    gravity: 28,
    dashSpeed: 22,
    dashDuration: 0.18,
    dashCooldown: 1.25,
    radius: 0.72,
    hoverHeight: 0.55,
    maxShields: 3,
    invulnDuration: 1.35,
    bodyColor: 0x38bdf8,
    coreColor: 0x67e8f9,
    accentColor: 0x0f172a,
  },
  beacons: {
    collectRadius: 1.35,
    hoverY: 1.25,
    bobAmplitude: 0.22,
    bobSpeed: 2.8,
    spinSpeed: 2.1,
    pointsPerBeacon: 250,
    comboWindowSeconds: 5.5,
    comboBonus: 75,
    color: 0x34d399,
    emissive: 0x10b981,
    spawnPoints: [
      { x: 0, z: -8 },
      { x: 8.5, z: -6.5 },
      { x: 10.5, z: 2.5 },
      { x: 5.5, z: 10 },
      { x: -4.5, z: 10.5 },
      { x: -10.5, z: 4 },
      { x: -9, z: -5.5 },
      { x: 0, z: 0.5 },
    ] as readonly BeaconPointConfig[],
  },
  hazards: {
    color: 0xf43f5e,
    emissive: 0xe11d48,
    safeJumpHeight: 1.45,
    lanes: [
      {
        id: 'sentinel-alpha',
        centerX: 0,
        centerZ: -4.5,
        radiusX: 6.5,
        radiusZ: 3.5,
        angularSpeed: 1.15,
        initialPhase: 0,
        hoverY: 0.85,
        hitRadius: 0.88,
      },
      {
        id: 'sentinel-beta',
        centerX: 5.5,
        centerZ: 5.5,
        radiusX: 5.0,
        radiusZ: 5.0,
        angularSpeed: -1.3,
        initialPhase: 1.4,
        hoverY: 0.85,
        hitRadius: 0.88,
      },
      {
        id: 'sentinel-gamma',
        centerX: -6.0,
        centerZ: 4.5,
        radiusX: 4.8,
        radiusZ: 5.6,
        angularSpeed: 1.25,
        initialPhase: 3.1,
        hoverY: 0.85,
        hitRadius: 0.88,
      },
      {
        id: 'sentinel-delta',
        centerX: 0,
        centerZ: 0,
        radiusX: 11.2,
        radiusZ: 10.4,
        angularSpeed: -0.78,
        initialPhase: 2.2,
        hoverY: 0.85,
        hitRadius: 0.92,
      },
    ] as readonly HazardLaneConfig[],
  },
  particles: {
    poolSize: 64,
    gravity: 14,
  },
} as const;

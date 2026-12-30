export type RenderBackend = 'three-webgpu' | 'three-webgl2' | 'pixi-2d' | 'canvas-2d';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export interface ManfenDebugSnapshot {
  brand: 'Manfen WebForge';
  backend: RenderBackend;
  phase: GamePhase;
  fps: number;
  frame: number;
  entities: number;
  custom: Record<string, number | string | boolean>;
}

export interface ManfenGameConfig {
  title: string;
  backend: RenderBackend;
  maxDeltaSeconds?: number;
  maxPixelRatio?: number;
  fixedStepSeconds?: number;
}

export interface ManfenSceneHooks {
  onInit?: () => void | Promise<void>;
  onFixedUpdate?: (dt: number) => void;
  onRender?: (alpha: number, elapsedDt: number) => void;
  onResize?: (width: number, height: number, pixelRatio: number) => void;
  getDebugSnapshot?: () => Partial<ManfenDebugSnapshot>;
  onDispose?: () => void;
}

export interface ManfenKernelHandle {
  start: () => Promise<void>;
  pause: () => void;
  resume: () => void;
  isPaused: () => boolean;
  getPixelRatio: () => number;
  dispose: () => void;
}

export interface PointerState {
  x: number;
  y: number;
  ndcX: number;
  ndcY: number;
  down: boolean;
}

export interface InputManager {
  isDown: (code: string) => boolean;
  wasPressed: (code: string) => boolean;
  getAxis: (negativeCodes: readonly string[], positiveCodes: readonly string[]) => number;
  getPointer: () => Readonly<PointerState>;
  endFrame: () => void;
  clear: () => void;
  dispose: () => void;
}

export type SoundEffect = 'pickup' | 'dash' | 'jump' | 'hit' | 'victory' | 'gameover' | 'ui';

export interface AudioSynth {
  play: (effect: SoundEffect) => void;
  isMuted: () => boolean;
  setMuted: (muted: boolean) => void;
  toggleMute: () => boolean;
  dispose: () => void;
}

export interface ManfenDebugProbe {
  readonly brand: 'Manfen WebForge';
  readonly title: string;
  readonly backend: RenderBackend;
  getSnapshot: () => ManfenDebugSnapshot;
  pause: () => void;
  resume: () => void;
}

declare global {
  interface Window {
    __MANFEN_DEBUG__?: ManfenDebugProbe;
  }
}
